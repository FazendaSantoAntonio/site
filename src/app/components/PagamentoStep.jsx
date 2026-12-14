"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { gerarPixCopiaECola } from "../../lib/pix";
import { evento } from "../../lib/analytics";
import Link from "next/link";
import { supabase } from "../../../config/supabase";
import CardPaymentForm from "./CardPaymentForm";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faQrcode, faBarcode, faCreditCard, faCopy, faCheck,
  faArrowRotateRight, faCircleCheck, faTriangleExclamation, faArrowLeft, faArrowRight,
} from "@fortawesome/free-solid-svg-icons";

// Sem chave configurada o Pix fica indisponível (nunca usamos uma chave padrão no código).
const PIX_CHAVE = (process.env.NEXT_PUBLIC_PIX_CHAVE || "").trim();
// Pagar.me (Pix automático, cartão e boleto) aparece sempre que a chave pública
// está configurada na Vercel. Sem a chave, fica só o Pix manual.
const PAGARME_ATIVO = !!process.env.NEXT_PUBLIC_PAGARME_PUBLIC_KEY;
// Débito: flag própria, porque depende de liberação extra na Stone/Pagar.me.
const DEBITO_ATIVO = PAGARME_ATIVO && process.env.NEXT_PUBLIC_PAGARME_DEBITO_HABILITADO === "true";
const PIX_NOME = "Queijo Fazenda Santo Antônio";
const PIX_CIDADE = "Alagoa";

const formatBRL = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function OpcaoPagamento({ icon, titulo, detalhe, destaque, onClick, disabled, carregando }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="group flex w-full items-center gap-4 rounded-2xl border border-cardBorder bg-white p-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:shadow-card disabled:opacity-60"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg text-gold">
        <FontAwesomeIcon icon={icon} />
      </span>
      <span className="flex-1">
        <span className="flex items-center gap-2 font-display text-lg text-primary">
          {titulo}
          {destaque && (
            <span className="rounded-full bg-olive px-2 py-0.5 font-sans text-xs font-semibold text-cream">{destaque}</span>
          )}
        </span>
        <span className="block text-xs text-primary/70">{carregando ? "Gerando..." : detalhe}</span>
      </span>
      <FontAwesomeIcon icon={faArrowRight} className="text-primary/70 transition-transform duration-300 group-hover:translate-x-1" />
    </button>
  );
}

function CopiarBotao({ texto }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(texto);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 1500);
      }}
      className="flex items-center gap-1.5 text-xs font-semibold text-terracotta"
    >
      <FontAwesomeIcon icon={copiado ? faCheck : faCopy} />
      {copiado ? "Copiado" : "Copiar"}
    </button>
  );
}

export default function PagamentoStep({ order, profileCpf }) {
  const [metodo, setMetodo] = useState(null);
  const [mostrarFormCartao, setMostrarFormCartao] = useState(false);
  const [cpf, setCpf] = useState("");
  const [processando, setProcessando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState("");
  const [statusAtual, setStatusAtual] = useState(order.status);
  const [statusPagamento, setStatusPagamento] = useState(null);
  const [verificando, setVerificando] = useState(false);

  const mensagemWhats = encodeURIComponent(
    `Olá! Fiz o pedido #${order.id.slice(0, 8)} no site (total ${formatBRL(order.total)}) e preciso de ajuda com o pagamento.`
  );

  const cpfValido = () => (profileCpf || cpf).replace(/\D/g, "").length === 11;

  const criarPagamento = async (novoMetodo, cardToken, installments) => {
    setErro("");
    if (!cpfValido()) {
      setErro("Informe um CPF válido para continuar.");
      return;
    }

    setMetodo(novoMetodo);
    setProcessando(true);

    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;

    try {
      const res = await fetch("/api/pagamentos/criar", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ orderId: order.id, paymentMethod: novoMetodo, cardToken, cpf, installments }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao gerar pagamento.");

      setResultado(data.pagamento);
      setStatusPagamento(data.status);
      if (data.status === "pago") setStatusAtual("pago");
    } catch (e) {
      setErro(e.message);
      setMetodo(null);
      setMostrarFormCartao(false);
    } finally {
      setProcessando(false);
    }
  };

  const verificarPagamento = async () => {
    setVerificando(true);
    const { data } = await supabase.from("orders").select("status, payment_status").eq("id", order.id).single();
    if (data) setStatusAtual(data.status);
    setVerificando(false);
  };

  const gerarPixEstatico = async () => {
    setErro("");
    if (!PIX_CHAVE) {
      setErro("Pix indisponível no momento. Fale com a gente pelo WhatsApp.");
      return;
    }
    setMetodo("pix");
    try {
      const codigo = gerarPixCopiaECola({
        chave: PIX_CHAVE, nome: PIX_NOME, cidade: PIX_CIDADE, valor: order.total, txid: order.id,
      });
      const qr = await QRCode.toDataURL(codigo, { margin: 1, width: 320 });
      setResultado({ tipo: "pix", qrCode: codigo, qrCodeUrl: qr });
      await supabase.rpc("salvar_dados_pagamento", {
        pedido_id: order.id, metodo: "pix", detalhes: { copiaECola: codigo },
      });
    } catch {
      setErro("Não foi possível gerar o Pix. Fale com a gente pelo WhatsApp.");
      setMetodo(null);
    }
  };

  // Acompanha o pedido sozinho: quando o webhook (Pix automático/boleto/cartão)
  // ou o admin (Pix manual) marcar como pago, a tela muda sem o cliente fazer nada.
  const ehCartao = resultado?.tipo === "credit_card" || resultado?.tipo === "debit_card";
  const cartaoEmAnalise = ehCartao && statusPagamento === "pendente";
  const aguardando = (resultado?.tipo === "pix" || resultado?.tipo === "boleto" || cartaoEmAnalise) && statusAtual !== "pago";
  useEffect(() => {
    if (!aguardando) return;
    const inicio = Date.now();
    const timer = setInterval(async () => {
      if (document.hidden) return;
      if (Date.now() - inicio > 30 * 60 * 1000) {
        clearInterval(timer);
        return;
      }
      const { data } = await supabase.from("orders").select("status, payment_status").eq("id", order.id).single();
      if (data?.status === "pago" || data?.payment_status === "pago") {
        setStatusAtual("pago");
        clearInterval(timer);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [aguardando, order.id]);

  const reiniciar = () => {
    setMetodo(null);
    setMostrarFormCartao(false);
    setResultado(null);
    setStatusPagamento(null);
    setErro("");
  };

  // compra confirmada (pago): o GA4 ignora repetições do mesmo transaction_id
  useEffect(() => {
    if (statusAtual === "pago") {
      evento("purchase", { transaction_id: order.id, currency: "BRL", value: Number(order.total) });
    }
  }, [statusAtual, order.id, order.total]);

  if (statusAtual === "pago") {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <FontAwesomeIcon icon={faCircleCheck} className="text-4xl text-olive" />
        <h2 className="font-display text-2xl text-primary">Pagamento confirmado!</h2>
        <p className="max-w-sm text-primary/70">
          Recebemos seu pagamento
          {resultado?.tipo === "credit_card" && resultado.parcelas > 1
            ? ` em ${resultado.parcelas}x`
            : ""}
          . Vamos preparar seu pedido com carinho.
        </p>
        <Link href="/conta" className="btn-primary">Ver meus pedidos</Link>
      </div>
    );
  }

  if ((metodo === "credit_card" || metodo === "debit_card") && statusPagamento === "falhou") {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <FontAwesomeIcon icon={faTriangleExclamation} className="text-4xl text-terracotta" />
        <h2 className="font-display text-2xl text-primary">Pagamento não aprovado</h2>
        <p className="max-w-sm text-primary/70">
          O cartão foi recusado. Você pode tentar outro cartão ou escolher outra forma de pagamento.
        </p>
        {resultado?.mensagem && (
          <p className="max-w-sm text-xs text-primary/70">Motivo informado pelo banco: {resultado.mensagem}</p>
        )}
        <button onClick={reiniciar} className="btn-primary">
          <FontAwesomeIcon icon={faArrowLeft} />
          Tentar de novo
        </button>
      </div>
    );
  }

  if (cartaoEmAnalise) {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <h2 className="font-display text-2xl text-primary">Pagamento em análise</h2>
        <p className="max-w-sm text-primary/70">
          O banco ainda está processando o pagamento. Esta tela atualiza sozinha quando for confirmado.
        </p>
        <button onClick={verificarPagamento} disabled={verificando} className="btn-outline text-sm">
          <FontAwesomeIcon icon={faArrowRotateRight} className={verificando ? "animate-spin" : ""} />
          {verificando ? "Verificando..." : "Verificar agora"}
        </button>
        <Link href={`https://wa.me/5535998647172?text=${mensagemWhats}`} target="_blank" className="text-xs font-semibold text-terracotta">
          Falar no WhatsApp
        </Link>
      </div>
    );
  }

  if (resultado?.tipo === "pix") {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <h2 className="font-display text-2xl text-primary">Pague com Pix</h2>
        <p className="text-primary/70">Escaneie o QR Code ou copie o código abaixo no app do seu banco.</p>
        {resultado.qrCodeUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={resultado.qrCodeUrl} alt="QR Code Pix" className="h-56 w-56 rounded-xl border border-cardBorder" />
        )}
        <div className="flex w-full max-w-md items-center justify-between gap-3 rounded-lg border border-cardBorder bg-cream px-4 py-3">
          <span className="truncate text-xs text-primary/70">{resultado.qrCode}</span>
          <CopiarBotao texto={resultado.qrCode} />
        </div>
        <button onClick={verificarPagamento} disabled={verificando} className="btn-outline text-sm">
          <FontAwesomeIcon icon={faArrowRotateRight} className={verificando ? "animate-spin" : ""} />
          {verificando ? "Verificando..." : "Já paguei, verificar"}
        </button>
        <p className="text-xs text-primary/70">
          Pague <strong>{formatBRL(order.total)}</strong>.{" "}
          {resultado.expiraEm
            ? "A confirmação é automática, em poucos segundos. Esta tela atualiza sozinha. "
            : "A confirmação do Pix é manual: envie o comprovante para agilizar. "}
          <Link href={`https://wa.me/5535998647172?text=${mensagemWhats}`} target="_blank" className="font-semibold text-terracotta">
            Enviar no WhatsApp
          </Link>
        </p>
      </div>
    );
  }

  if (resultado?.tipo === "boleto") {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <h2 className="font-display text-2xl text-primary">Boleto gerado</h2>
        <p className="text-primary/70">
          Vencimento em {new Date(resultado.vencimento).toLocaleDateString("pt-BR")}. Após o pagamento, pode levar até 3 dias úteis para confirmar.
        </p>
        <Link href={resultado.url} target="_blank" className="btn-primary">Ver / imprimir boleto</Link>
        <div className="flex w-full max-w-md items-center justify-between gap-3 rounded-lg border border-cardBorder bg-cream px-4 py-3">
          <span className="truncate text-xs text-primary/70">{resultado.linhaDigitavel}</span>
          <CopiarBotao texto={resultado.linhaDigitavel} />
        </div>
        <button onClick={verificarPagamento} disabled={verificando} className="btn-outline text-sm">
          <FontAwesomeIcon icon={faArrowRotateRight} className={verificando ? "animate-spin" : ""} />
          {verificando ? "Verificando..." : "Já paguei, verificar"}
        </button>
      </div>
    );
  }

  if (mostrarFormCartao) {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <h2 className="font-display text-2xl text-primary">
          {mostrarFormCartao === "debit_card" ? "Pagar com cartão de débito" : "Pagar com cartão de crédito"}
        </h2>
        {!profileCpf && (
          <input
            value={cpf}
            onChange={(e) => setCpf(e.target.value)}
            placeholder="Seu CPF (só números)"
            maxLength={14}
            className="w-full max-w-xs rounded-lg border border-cardBorder bg-white px-4 py-2.5 text-center outline-none focus:border-gold"
          />
        )}
        <CardPaymentForm
          processando={processando}
          valorTotal={order.total}
          debito={mostrarFormCartao === "debit_card"}
          onToken={(token, installments) => criarPagamento(mostrarFormCartao, token, installments)}
        />
        {erro && (
          <p className="flex items-center gap-2 text-sm text-terracotta">
            <FontAwesomeIcon icon={faTriangleExclamation} />
            {erro}
          </p>
        )}
        <button onClick={reiniciar} className="text-xs font-medium text-primary/70">Voltar</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <h2 className="font-display text-2xl text-primary">Pedido #{order.id.slice(0, 8)} registrado!</h2>
      <p className="max-w-sm text-primary/70">
        Total <strong>{formatBRL(order.total)}</strong>. Escolha como prefere pagar:
      </p>

      {PAGARME_ATIVO && !profileCpf && (
        <div className="w-full max-w-sm text-left">
          <label htmlFor="cpf-pagamento" className="text-sm font-medium text-primary">CPF do pagador</label>
          <input
            id="cpf-pagamento"
            inputMode="numeric"
            value={cpf}
            onChange={(e) => setCpf(e.target.value)}
            placeholder="Somente números"
            maxLength={14}
            className="mt-1 w-full rounded-lg border border-cardBorder bg-white px-4 py-2.5 outline-none focus:border-gold"
          />
          <p className="mt-1 text-xs text-primary/70">Exigido pelo banco para Pix automático, boleto e cartão.</p>
        </div>
      )}

      <div className="flex w-full max-w-sm flex-col gap-3 text-left">
        {PAGARME_ATIVO ? (
          <>
            <OpcaoPagamento
              icon={faQrcode}
              titulo="Pix"
              detalhe="Confirmação automática em segundos"
              destaque="Recomendado"
              carregando={processando && metodo === "pix"}
              disabled={processando}
              onClick={() => criarPagamento("pix")}
            />
            <OpcaoPagamento
              icon={faCreditCard}
              titulo="Cartão de crédito"
              detalhe="Em até 12x"
              onClick={() => {
                if (!cpfValido()) {
                  setErro("Informe um CPF válido para continuar.");
                  return;
                }
                setErro("");
                setMostrarFormCartao("credit_card");
              }}
            />
            {DEBITO_ATIVO && (
              <OpcaoPagamento
                icon={faCreditCard}
                titulo="Cartão de débito"
                detalhe="Débito à vista"
                onClick={() => {
                  if (!cpfValido()) {
                    setErro("Informe um CPF válido para continuar.");
                    return;
                  }
                  setErro("");
                  setMostrarFormCartao("debit_card");
                }}
              />
            )}
            <OpcaoPagamento
              icon={faBarcode}
              titulo="Boleto"
              detalhe="Vence em 3 dias · compensa em até 3 dias úteis"
              carregando={processando && metodo === "boleto"}
              disabled={processando}
              onClick={() => criarPagamento("boleto")}
            />
            {PIX_CHAVE && (
              <button onClick={gerarPixEstatico} className="self-center text-xs font-semibold text-terracotta underline">
                Pix direto na chave da fazenda (confirmação manual, com comprovante)
              </button>
            )}
          </>
        ) : (
          <OpcaoPagamento
            icon={faQrcode}
            titulo="Pix"
            detalhe="QR Code e copia e cola · confirmamos após o comprovante"
            destaque={PIX_CHAVE ? "Recomendado" : "Indisponível"}
            onClick={gerarPixEstatico}
          />
        )}
      </div>

      {erro && (
        <p className="flex items-center gap-2 text-sm text-terracotta">
          <FontAwesomeIcon icon={faTriangleExclamation} />
          {erro}
        </p>
      )}

      <p className="text-xs text-primary/70">
        Prefere combinar direto?{" "}
        <Link href={`https://wa.me/5535998647172?text=${mensagemWhats}`} target="_blank" className="font-semibold text-terracotta">
          Fale no WhatsApp
        </Link>
      </p>
    </div>
  );
}
