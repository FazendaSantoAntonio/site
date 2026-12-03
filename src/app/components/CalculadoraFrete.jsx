"use client";
import { useEffect, useState } from "react";
import FreteIndisponivel from "./FreteIndisponivel";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTruckFast, faStore, faSpinner } from "@fortawesome/free-solid-svg-icons";

const formatBRL = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const mascara = (v) => v.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");
const CEP_KEY = "fazenda-cep";

// Simulador de frete para a página do produto: o cliente descobre o custo
// antes de colocar no carrinho.
export default function CalculadoraFrete({ produtoId, quantidade, subtotal, nomeProduto = "" }) {
  const [cep, setCep] = useState("");
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState("");
  const [semCotacao, setSemCotacao] = useState(false);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CEP_KEY);
      if (salvo) setCep(mascara(salvo));
    } catch {}
  }, []);

  // refaz a conta se a quantidade mudar depois de calculado
  useEffect(() => {
    if (resultado) calcular();
  }, [quantidade]); // eslint-disable-line react-hooks/exhaustive-deps

  const calcular = async (e) => {
    e?.preventDefault();
    const limpo = cep.replace(/\D/g, "");
    if (limpo.length !== 8) {
      setErro("Digite um CEP com 8 números.");
      return;
    }
    setErro("");
    setSemCotacao(false);
    setLoading(true);
    try {
      localStorage.setItem(CEP_KEY, limpo);
    } catch {}

    try {
      const res = await fetch("/api/frete/calcular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cep: limpo, itens: [{ id: produtoId, quantidade }] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (!data.opcoes?.length) {
        setResultado(null);
        setSemCotacao(true);
      } else {
        setResultado(data);
      }
    } catch {
      setResultado(null);
      setSemCotacao(true);
    }
    setLoading(false);
  };

  return (
    <div className="mt-8 rounded-2xl border border-cardBorder bg-white p-5">
      <p className="flex items-center gap-2 font-display text-lg text-primary">
        <FontAwesomeIcon icon={faTruckFast} className="text-terracotta" />
        Calcule o frete
      </p>

      <form onSubmit={calcular} className="mt-3 flex gap-2">
        <label className="sr-only" htmlFor="cep-produto">CEP de entrega</label>
        <input
          id="cep-produto"
          inputMode="numeric"
          autoComplete="postal-code"
          value={cep}
          onChange={(e) => setCep(mascara(e.target.value))}
          placeholder="00000-000"
          className="w-full rounded-full border border-cardBorder bg-light px-4 py-2.5 text-sm outline-none focus:border-gold"
        />
        <button type="submit" disabled={loading} className="btn-primary !px-5 !py-2.5 disabled:opacity-60">
          {loading ? <FontAwesomeIcon icon={faSpinner} className="animate-spin" /> : "Calcular"}
        </button>
      </form>
      <a
        href="https://buscacepinter.correios.com.br/app/endereco/index.php"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-block text-xs text-primary/70 underline hover:text-terracotta"
      >
        Não sei meu CEP
      </a>

      {erro && <p className="mt-3 text-sm text-terracotta" role="alert">{erro}</p>}
      {semCotacao && <FreteIndisponivel cep={cep} produtos={nomeProduto} />}

      {resultado && (
        <ul className="mt-4 flex flex-col gap-2" aria-live="polite">
          {resultado.opcoes.map((o) => (
            <li key={o.servico} className="flex items-center justify-between rounded-xl bg-light px-4 py-3 text-sm">
              <span>
                <span className="font-semibold text-primary">{o.servico}</span>
                {o.prazoDias && <span className="block text-xs text-primary/70">até {o.prazoDias} dias úteis</span>}
              </span>
              <span className="font-display text-base text-terracotta">
                {subtotal >= 1000 ? "Grátis" : formatBRL(o.preco)}
              </span>
            </li>
          ))}
          {resultado.aviso && <li className="text-xs text-primary/70">{resultado.aviso}</li>}
        </ul>
      )}

      <p className="mt-4 flex items-start gap-2 text-xs text-primary/70">
        <FontAwesomeIcon icon={faStore} className="mt-0.5 text-olive" />
        Prefere buscar? A retirada na fazenda (Alagoa) ou na loja de São Lourenço não tem custo de frete.
      </p>
    </div>
  );
}
