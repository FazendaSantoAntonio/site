"use client";
import { PONTOS_RETIRADA } from "../../lib/site";
import { rotuloQuantidade } from "../../lib/preco";
import { evento, itemGA } from "../../lib/analytics";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { supabase } from "../../../config/supabase";
import AddressForm from "../components/AddressForm";
import PagamentoStep from "../components/PagamentoStep";
import CadastroRapido from "../components/CadastroRapido";
import FreteIndisponivel from "../components/FreteIndisponivel";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrashAlt, faMinus, faPlus, faTruckFast, faTag, faCartShopping, faPlus as faPlusIcon, faStore,
} from "@fortawesome/free-solid-svg-icons";

const RETIRADA_SERVICO = "Retirada no local";

const formatBRL = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function useFreteReal(cep, itens) {
  const [opcoes, setOpcoes] = useState([]);
  const [selecionada, setSelecionada] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    const cepLimpo = (cep || "").replace(/\D/g, "");
    if (cepLimpo.length !== 8 || itens.length === 0) {
      setOpcoes([]);
      setSelecionada(null);
      return;
    }

    let cancelado = false;
    async function calcular() {
      setLoading(true);
      setAviso("");
      try {
        const res = await fetch("/api/frete/calcular", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cep: cepLimpo,
            itens: itens.map((i) => ({ id: i.id, quantidade: i.quantidade })),
          }),
        });
        const data = await res.json();
        if (cancelado) return;
        setOpcoes(data.opcoes ?? []);
        setSelecionada(data.opcoes?.[0] ?? null);
        if (data.aviso) setAviso(data.aviso);
      } catch {
        if (!cancelado) {
          setOpcoes([]);
          setSelecionada(null);
          setAviso("Não foi possível calcular o frete agora.");
        }
      }
      if (!cancelado) setLoading(false);
    }
    calcular();
    return () => { cancelado = true; };
  }, [cep, JSON.stringify(itens.map((i) => ({ id: i.id, quantidade: i.quantidade })))]);

  return { opcoes, selecionada, setSelecionada, loadingFrete: loading, aviso };
}

export default function Carrinho() {
  const { user, profile, loading: authLoading } = useAuth();
  const { items, updateQuantity, removeItem, subtotal, clearCart } = useCart();

  const [cep, setCep] = useState("");
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [tipoEntrega, setTipoEntrega] = useState("entrega");
  const [pontoId, setPontoId] = useState(PONTOS_RETIRADA[0].id);

  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);

  const [coupon, setCoupon] = useState("");
  const [couponResult, setCouponResult] = useState(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const [finalizando, setFinalizando] = useState(false);
  const [pedidoCriado, setPedidoCriado] = useState(null);
  const [erro, setErro] = useState("");

  const cepAtivo = tipoEntrega === "retirada" ? "" : selectedAddress?.cep || cep;
  const { opcoes, selecionada, setSelecionada, loadingFrete, aviso } = useFreteReal(cepAtivo, items);

  useEffect(() => {
    async function loadAddresses() {
      if (!user) return;
      const { data } = await supabase.from("addresses").select("*").eq("profile_id", user.id);
      setAddresses(data ?? []);
      if (data?.length) setSelectedAddress(data.find((a) => a.is_default) ?? data[0]);
    }
    loadAddresses();
  }, [user]);

  const handleCepBlur = async () => {
    // o próprio hook de frete já dispara com o CEP digitado
  };

  const handleApplyCoupon = async () => {
    if (!coupon.trim()) return;
    setCheckingCoupon(true);
    const { data, error } = await supabase.rpc("validate_coupon", {
      coupon_code: coupon.trim(),
      order_subtotal: subtotal,
    });
    setCheckingCoupon(false);
    if (error || !data?.[0]) {
      setCouponResult({ valid: false, message: "Erro ao validar cupom." });
      return;
    }
    setCouponResult(data[0]);
  };

  const desconto = couponResult?.valid
    ? couponResult.discount_type === "percent"
      ? (subtotal * Number(couponResult.discount_value)) / 100
      : Number(couponResult.discount_value)
    : 0;

  const freteGratisPorValor = subtotal >= 1000;
  const freteValor = tipoEntrega === "retirada" ? 0 : freteGratisPorValor ? 0 : (selecionada?.preco ?? 0);
  const total = Math.max(0, subtotal - desconto) + freteValor;

  const handleFinalizar = async () => {
    setErro("");

    if (!user) {
      setErro("Crie sua conta ou entre para finalizar a compra.");
      document.getElementById("identificacao")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (tipoEntrega === "entrega") {
      if (!selectedAddress) {
        setErro("Selecione ou cadastre um endereço de entrega.");
        return;
      }
      if (!selecionada && !freteGratisPorValor) {
        setErro("Não foi possível calcular o frete. Fale com a gente pelo WhatsApp (aviso acima) ou escolha retirar na loja.");
        return;
      }
    }

    setFinalizando(true);
    evento("begin_checkout", {
      currency: "BRL",
      value: subtotal,
      items: items.map((i) => itemGA(i.id, i.titulo, i.preco, i.quantidade)),
    });

    // O servidor recalcula preços, cupom, frete e total; aqui só dizemos o que foi escolhido.
    const { data: sessao } = await supabase.auth.getSession();
    const res = await fetch("/api/pedidos/criar", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessao.session?.access_token}` },
      body: JSON.stringify({
        itens: items.map((i) => ({ id: i.id, quantidade: i.quantidade })),
        tipoEntrega,
        pontoRetirada: tipoEntrega === "retirada" ? pontoId : null,
        addressId: tipoEntrega === "entrega" ? selectedAddress.id : null,
        freteServico: tipoEntrega === "entrega" ? selecionada?.servico ?? null : null,
        cupom: couponResult?.valid ? coupon.trim() : null,
      }),
    });
    const resultado = await res.json().catch(() => ({}));

    if (!res.ok || !resultado.order) {
      setErro(resultado.error || "Não foi possível registrar o pedido.");
      setFinalizando(false);
      return;
    }

    const order = resultado.order;
    evento("pedido_criado", { currency: "BRL", value: Number(order.total), transaction_id: order.id, metodo_entrega: tipoEntrega });
    setPedidoCriado(order);
    clearCart();
    setFinalizando(false);
  };

  if (pedidoCriado) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-light px-5 py-16">
        <div className="card-surface w-full max-w-lg p-8">
          <PagamentoStep order={pedidoCriado} profileCpf={profile?.cpf} />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-light px-5 py-16 text-center">
        <FontAwesomeIcon icon={faCartShopping} className="text-4xl text-primary/30" />
        <h1 className="font-display text-2xl text-primary">Seu carrinho está vazio</h1>
        <Link href="/#produtos" className="btn-primary">Ver produtos</Link>
      </div>
    );
  }

  return (
    <div className="bg-light py-12 md:py-16">
      <div className="container-page grid grid-cols-1 gap-10 md:grid-cols-[1.6fr_1fr]">
        <div>
          <h1 className="section-title">Carrinho</h1>

          <div className="mt-6 flex flex-col gap-4">
            {items.map((item) => (
              <div key={item.id} className="card-surface flex items-center gap-4 p-4">
                {item.foto && (
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-cream">
                    <Image src={item.foto} alt={item.titulo} fill sizes="64px" className="object-cover" />
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-display text-base text-primary">{item.titulo}</p>
                  <p className="text-sm text-terracotta">
                    {item.passo ? `${formatBRL(item.preco / item.passo)}/kg` : formatBRL(item.preco)}
                  </p>
                </div>
                <div className="flex items-center gap-3 rounded-full border border-cardBorder px-3 py-1.5">
                  <button aria-label="Diminuir" onClick={() => updateQuantity(item.id, item.quantidade - 1)} className="text-primary/70 hover:text-terracotta">
                    <FontAwesomeIcon icon={faMinus} />
                  </button>
                  <span className={`${item.passo ? "w-14" : "w-5"} text-center text-sm`}>{rotuloQuantidade(item.passo, item.quantidade)}</span>
                  <button aria-label="Aumentar" onClick={() => updateQuantity(item.id, item.quantidade + 1)} className="text-primary/70 hover:text-terracotta">
                    <FontAwesomeIcon icon={faPlus} />
                  </button>
                </div>
                <p className="w-20 text-right font-semibold text-primary">{formatBRL(item.preco * item.quantidade)}</p>
                <button aria-label="Remover" onClick={() => removeItem(item.id)} className="text-primary/70 hover:text-terracotta">
                  <FontAwesomeIcon icon={faTrashAlt} />
                </button>
              </div>
            ))}
          </div>

          {!user && !authLoading && <CadastroRapido />}

          <div className="mt-8">
            <h2 className="flex items-center gap-2 font-display text-lg text-primary">
              <FontAwesomeIcon icon={faTruckFast} className="text-terracotta" />
              Entrega
            </h2>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setTipoEntrega("entrega")}
                className={`flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                  tipoEntrega === "entrega"
                    ? "border-gold bg-gold/10 text-primary"
                    : "border-cardBorder text-primary/70"
                }`}
              >
                <FontAwesomeIcon icon={faTruckFast} className="mr-2" />
                Receber em casa
              </button>
              <button
                type="button"
                onClick={() => setTipoEntrega("retirada")}
                className={`flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                  tipoEntrega === "retirada"
                    ? "border-gold bg-gold/10 text-primary"
                    : "border-cardBorder text-primary/70"
                }`}
              >
                <FontAwesomeIcon icon={faStore} className="mr-2" />
                Retirar na loja
              </button>
            </div>

            {tipoEntrega === "retirada" ? (
              <div className="mt-3 flex flex-col gap-2">
                <p className="text-sm text-primary/70">
                  Sem custo de frete. Escolha onde prefere retirar; combinamos o horário pelo
                  WhatsApp depois que o pagamento for confirmado.
                </p>
                {PONTOS_RETIRADA.map((ponto) => (
                  <label key={ponto.id} className="card-surface flex items-start gap-3 p-3 text-sm">
                    <input
                      type="radio"
                      name="ponto-retirada"
                      className="mt-1"
                      checked={pontoId === ponto.id}
                      onChange={() => setPontoId(ponto.id)}
                    />
                    <span>
                      <strong className="block text-primary">{ponto.nome}</strong>
                      <span className="text-primary/70">{ponto.endereco}</span>
                      {ponto.horario && <span className="block text-xs text-primary/70">Horário: {ponto.horario}</span>}
                    </span>
                  </label>
                ))}
              </div>
            ) : !user ? (
              <p className="mt-3 text-sm text-primary/70">
                Digite seu CEP para estimar o frete. Para informar o endereço de entrega,
                crie sua conta ou entre acima.
              </p>
            ) : addresses.length > 0 && !showAddressForm ? (
              <div className="mt-3 flex flex-col gap-2">
                {addresses.map((addr) => (
                  <label key={addr.id} className="card-surface flex items-center gap-3 p-3 text-sm">
                    <input
                      type="radio"
                      checked={selectedAddress?.id === addr.id}
                      onChange={() => setSelectedAddress(addr)}
                    />
                    <span>{addr.street}, {addr.number} &mdash; {addr.neighborhood}, {addr.city}/{addr.state} &mdash; CEP {addr.cep}</span>
                  </label>
                ))}
                <button onClick={() => setShowAddressForm(true)} className="btn-outline mt-1 self-start text-xs">
                  <FontAwesomeIcon icon={faPlusIcon} />
                  Novo endereço
                </button>
              </div>
            ) : user ? (
              <div className="mt-3 card-surface p-4">
                <AddressForm
                  profileId={user.id}
                  onSaved={(novo) => {
                    setAddresses((a) => [...a, novo]);
                    setSelectedAddress(novo);
                    setShowAddressForm(false);
                  }}
                />
              </div>
            ) : null}

            {tipoEntrega === "entrega" && !user && (
              <div className="mt-3 flex max-w-xs gap-2">
                <input
                  value={cep}
                  onChange={(e) => setCep(e.target.value)}
                  onBlur={handleCepBlur}
                  placeholder="Digite seu CEP"
                  className="w-full rounded-lg border border-cardBorder bg-white px-3 py-2 text-sm outline-none focus:border-gold"
                />
              </div>
            )}

            {tipoEntrega === "entrega" && loadingFrete && <p className="mt-2 text-xs text-primary/70">Calculando frete...</p>}

            {tipoEntrega === "entrega" && !loadingFrete && opcoes.length > 0 && !freteGratisPorValor && (
              <div className="mt-5 flex flex-col gap-2" role="radiogroup" aria-label="Modalidade de envio">
                <p className="font-display text-base text-primary">Escolha a modalidade de envio</p>
                {opcoes.map((op) => (
                  <label
                    key={op.servico}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-sm transition ${
                      selecionada?.servico === op.servico ? "border-gold bg-gold/10" : "border-cardBorder bg-white hover:border-gold"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        checked={selecionada?.servico === op.servico}
                        onChange={() => setSelecionada(op)}
                      />
                      {op.servico} &middot; {op.prazoDias} dia{op.prazoDias > 1 ? "s" : ""}
                    </span>
                    <span className="font-semibold text-terracotta">{formatBRL(op.preco)}</span>
                  </label>
                ))}
              </div>
            )}

            {tipoEntrega === "entrega" && !loadingFrete && cepAtivo.replace(/\D/g, "").length === 8 && opcoes.length === 0 && (
              <FreteIndisponivel cep={cepAtivo} produtos={items.map((i) => i.titulo).join(", ")} />
            )}

            {tipoEntrega === "entrega" && aviso && <p className="mt-2 text-xs text-primary/70">{aviso}</p>}
          </div>
        </div>

        <div className="card-surface flex flex-col gap-4 p-6">
          <h2 className="font-display text-lg text-primary">Resumo</h2>

          <div className="flex justify-between text-sm text-primary/70">
            <span>Subtotal</span>
            <span>{formatBRL(subtotal)}</span>
          </div>

          <div className="flex justify-between text-sm text-primary/70">
            <span>Frete {tipoEntrega === "entrega" && selecionada?.servico ? `(${selecionada.servico})` : ""}</span>
            <span>
              {tipoEntrega === "retirada"
                ? "Sem frete"
                : freteGratisPorValor
                ? "Grátis"
                : loadingFrete
                ? "Calculando..."
                : selecionada
                ? formatBRL(freteValor)
                : "Informe o CEP"}
            </span>
          </div>

          {desconto > 0 && (
            <div className="flex justify-between text-sm text-olive">
              <span>Desconto ({coupon.toUpperCase()})</span>
              <span>-{formatBRL(desconto)}</span>
            </div>
          )}

          <div className="flex gap-2">
            <div className="relative flex-1">
              <FontAwesomeIcon icon={faTag} className="absolute left-3 top-1/2 -translate-y-1/2 text-primary/70" />
              <input
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                placeholder="Cupom de desconto"
                className="w-full rounded-lg border border-cardBorder bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-gold"
              />
            </div>
            <button onClick={handleApplyCoupon} disabled={checkingCoupon} className="btn-outline px-4 text-xs">
              {checkingCoupon ? "..." : "Aplicar"}
            </button>
          </div>
          {couponResult && (
            <p className={`text-xs ${couponResult.valid ? "text-olive" : "text-terracotta"}`}>{couponResult.message}</p>
          )}

          <div className="flex justify-between border-t border-cardBorder pt-4 font-display text-xl text-primary">
            <span>Total</span>
            <span className="text-terracotta">{formatBRL(total)}</span>
          </div>

          {erro && <p className="text-sm text-terracotta">{erro}</p>}

          <button onClick={handleFinalizar} disabled={finalizando || authLoading} className="btn-primary justify-center disabled:opacity-60">
            {finalizando ? "Enviando..." : "Finalizar compra"}
          </button>
        </div>
      </div>
    </div>
  );
}
