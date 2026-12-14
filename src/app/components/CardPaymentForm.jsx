"use client";
import { useState } from "react";
import { tokenizarCartao } from "../../lib/pagarmeClient";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCreditCard, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";

// máximo de parcelas aceito pela loja (o servidor também limita)
export const MAX_PARCELAS = 3;

const formatarNumero = (v) => v.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
const formatarValidade = (v) => v.replace(/\D/g, "").slice(0, 4).replace(/(\d{2})(?=\d)/, "$1/");
const formatBRL = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function CardPaymentForm({ onToken, processando, valorTotal, debito = false }) {
  const [numero, setNumero] = useState("");
  const [nome, setNome] = useState("");
  const [validade, setValidade] = useState("");
  const [cvv, setCvv] = useState("");
  const [parcelas, setParcelas] = useState(1);
  const [tokenizando, setTokenizando] = useState(false);
  const [erro, setErro] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro("");

    const [mes, ano] = validade.split("/");
    if (!mes || !ano || mes.length !== 2 || ano.length !== 2) {
      setErro("Validade inválida. Use o formato MM/AA.");
      return;
    }
    const hoje = new Date();
    const mesNum = Number(mes);
    const anoNum = 2000 + Number(ano);
    if (mesNum < 1 || mesNum > 12) {
      setErro("Mês de validade inválido (use 01 a 12).");
      return;
    }
    if (anoNum < hoje.getFullYear() || (anoNum === hoje.getFullYear() && mesNum < hoje.getMonth() + 1)) {
      setErro("Cartão vencido. Confira a validade (MM/AA).");
      return;
    }
    if (numero.replace(/\s/g, "").length < 13) {
      setErro("Número do cartão inválido.");
      return;
    }
    if (cvv.length < 3) {
      setErro("CVV inválido.");
      return;
    }

    setTokenizando(true);
    try {
      const token = await tokenizarCartao({ numero, nome, mes, ano, cvv });
      onToken(token, debito ? 1 : parcelas);
    } catch (e) {
      setErro(e.message);
    } finally {
      setTokenizando(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-3">
      <input
        required
        value={numero}
        onChange={(e) => setNumero(formatarNumero(e.target.value))}
        placeholder="Número do cartão"
        inputMode="numeric"
        className="rounded-lg border border-cardBorder bg-white px-4 py-2.5 outline-none focus:border-gold"
      />
      <input
        required
        value={nome}
        onChange={(e) => setNome(e.target.value.toUpperCase())}
        placeholder="Nome impresso no cartão"
        className="rounded-lg border border-cardBorder bg-white px-4 py-2.5 outline-none focus:border-gold"
      />
      <div className="flex gap-3">
        <input
          required
          value={validade}
          onChange={(e) => setValidade(formatarValidade(e.target.value))}
          placeholder="MM/AA"
          inputMode="numeric"
          className="w-1/2 rounded-lg border border-cardBorder bg-white px-4 py-2.5 outline-none focus:border-gold"
        />
        <input
          required
          value={cvv}
          onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
          placeholder="CVV"
          inputMode="numeric"
          className="w-1/2 rounded-lg border border-cardBorder bg-white px-4 py-2.5 outline-none focus:border-gold"
        />
      </div>

      {!debito && (
      <div>
        <label className="mb-1 block text-left text-xs font-medium text-primary/70">Parcelas</label>
        <select
          value={parcelas}
          onChange={(e) => setParcelas(Number(e.target.value))}
          className="w-full rounded-lg border border-cardBorder bg-white px-4 py-2.5 outline-none focus:border-gold"
        >
          {Array.from({ length: MAX_PARCELAS }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n === 1
                ? `À vista &mdash; ${formatBRL(valorTotal)}`.replace("&mdash;", "—")
                : `${n}x de ${formatBRL(valorTotal / n)}`}
            </option>
          ))}
        </select>
      </div>
      )}

      {erro && (
        <p className="flex items-center gap-2 text-sm text-terracotta">
          <FontAwesomeIcon icon={faTriangleExclamation} />
          {erro}
        </p>
      )}

      <button type="submit" disabled={tokenizando || processando} className="btn-primary justify-center disabled:opacity-60">
        <FontAwesomeIcon icon={faCreditCard} />
        {tokenizando ? "Validando cartão..." : processando ? "Processando pagamento..." : debito ? "Pagar com débito" : "Pagar com cartão"}
      </button>
      {!debito && (
        <p className="text-center text-xs text-primary/70">
          Valores das parcelas são estimados sem juros; o valor final pode variar conforme as taxas do cartão.
        </p>
      )}
    </form>
  );
}
