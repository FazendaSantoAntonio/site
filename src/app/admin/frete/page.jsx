"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "../../../../config/supabase";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTrash, faFloppyDisk, faCopy, faTriangleExclamation, faArrowUpRightFromSquare, faLink, faCheck } from "@fortawesome/free-solid-svg-icons";

const SERVICOS = ["Correios PAC", "Correios SEDEX"];
const emptyRule = { servico: SERVICOS[0], regiao: "", estados: "", peso_ate_kg: "", preco: "", prazo_dias: "" };

const campo = "rounded-lg border border-cardBorder bg-white px-3 py-2 text-sm outline-none focus:border-gold";
const GRADE = "grid grid-cols-2 items-end gap-3 p-4 md:grid-cols-[130px_1fr_150px_90px_100px_80px_auto]";

function ConexaoMelhorEnvio() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState(null);

  const authHeader = async () => {
    const { data } = await supabase.auth.getSession();
    return { Authorization: `Bearer ${data.session?.access_token}` };
  };

  useEffect(() => {
    authHeader()
      .then((headers) => fetch("/api/melhorenvio/status", { headers }))
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus({ conectado: false }));
  }, []);

  const conectar = async () => {
    const res = await fetch("/api/melhorenvio/conectar", { method: "POST", headers: await authHeader() });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
    else setStatus({ conectado: false, error: data.error });
  };

  const resultado = searchParams.get("melhorenvio");

  return (
    <div className="card-surface mt-5 flex max-w-2xl flex-wrap items-center justify-between gap-3 p-4">
      <div>
        <p className="font-display text-lg text-primary">Cotação automática (Melhor Envio)</p>
        <p className="text-xs text-primary/70">Consulta só os serviços dos Correios, sem contrato próprio.</p>
        {status === null ? (
          <p className="mt-1 text-sm text-primary/70">Verificando conexão...</p>
        ) : status.conectado ? (
          <p className="mt-1 flex items-center gap-2 text-sm text-olive">
            <FontAwesomeIcon icon={faCheck} />
            Conectado {status.conectadoEm ? `desde ${new Date(status.conectadoEm).toLocaleDateString("pt-BR")}` : ""}
          </p>
        ) : (
          <p className="mt-1 text-sm text-primary/70">
            Não conectado — o site usa a tabela abaixo.
            {status.error && ` (${status.error})`}
          </p>
        )}
        {resultado === "erro" && (
          <p className="mt-1 flex items-center gap-2 text-sm text-terracotta">
            <FontAwesomeIcon icon={faTriangleExclamation} />
            Não foi possível conectar ({searchParams.get("motivo")}).
          </p>
        )}
      </div>
      <button onClick={conectar} className="btn-outline text-sm">
        <FontAwesomeIcon icon={faLink} />
        {status?.conectado ? "Reconectar" : "Conectar Melhor Envio"}
      </button>
    </div>
  );
}

export default function AdminFrete() {
  const [rules, setRules] = useState([]);
  const [novo, setNovo] = useState(emptyRule);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  const loadRules = async () => {
    const { data } = await supabase
      .from("freight_rules")
      .select("*")
      .order("servico", { ascending: true })
      .order("regiao", { ascending: true })
      .order("peso_ate_kg", { ascending: true });
    setRules(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadRules();
  }, []);

  const updateRule = (id, field, value) => {
    setRules((rs) => rs.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const parseEstados = (texto) =>
    (Array.isArray(texto) ? texto.join(",") : texto)
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);

  const saveRule = async (rule) => {
    setErro("");
    const { error } = await supabase
      .from("freight_rules")
      .update({
        servico: rule.servico,
        regiao: rule.regiao,
        estados: parseEstados(rule.estados),
        peso_ate_kg: Number(rule.peso_ate_kg),
        preco: Number(rule.preco),
        prazo_dias: Number(rule.prazo_dias),
        ativo: rule.ativo,
      })
      .eq("id", rule.id);
    if (error) setErro("Não foi possível salvar: " + error.message);
    loadRules();
  };

  const deleteRule = async (id) => {
    if (!confirm("Remover essa regra de frete?")) return;
    await supabase.from("freight_rules").delete().eq("id", id);
    loadRules();
  };

  const duplicate = async (rule) => {
    await supabase.from("freight_rules").insert({
      servico: rule.servico,
      regiao: rule.regiao,
      estados: rule.estados,
      peso_ate_kg: rule.peso_ate_kg,
      preco: rule.preco,
      prazo_dias: rule.prazo_dias,
      ativo: rule.ativo,
    });
    loadRules();
  };

  const addRule = async (e) => {
    e.preventDefault();
    setErro("");
    const { error } = await supabase.from("freight_rules").insert({
      servico: novo.servico,
      regiao: novo.regiao,
      estados: parseEstados(novo.estados),
      peso_ate_kg: Number(novo.peso_ate_kg),
      preco: Number(novo.preco),
      prazo_dias: Number(novo.prazo_dias) || 7,
    });
    if (error) {
      setErro("Não foi possível adicionar: " + error.message);
      return;
    }
    setNovo({ ...emptyRule, servico: novo.servico });
    loadRules();
  };

  const semRegrasAtivas = !loading && !rules.some((r) => r.ativo);

  return (
    <div>
      <h1 className="section-title">Frete</h1>
      <p className="mt-2 max-w-2xl text-primary/70">
        O site cota o frete dos Correios pelo Melhor Envio. Se ele estiver desconectado ou fora do ar,
        usa a tabela abaixo. O cliente paga o valor calculado e a postagem é feita por vocês. Cada
        linha da tabela vale para pedidos <strong>até</strong> o peso informado, no serviço e estados indicados.
      </p>

      <ConexaoMelhorEnvio />

      <div className="card-surface mt-5 max-w-2xl p-4 text-sm text-primary/80">
        <p className="font-semibold text-primary">Tabela de reserva &mdash; como preencher</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>
            Abra o{" "}
            <a
              href="https://www2.correios.com.br/sistemas/precosprazos/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-terracotta underline"
            >
              simulador de preços e prazos dos Correios <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="text-xs" />
            </a>
            .
          </li>
          <li>Use o CEP da fazenda como origem e um CEP de destino de cada estado (ou região).</li>
          <li>Simule o peso de uma, duas, três caixas&hellip; e cadastre uma linha por faixa de peso.</li>
          <li>
            Em <em>Estados</em>, liste as UF atendidas pela linha (ex.: <code>SP, RJ, ES</code>).
            Deixe em branco para valer como padrão nos demais estados.
          </li>
        </ol>
        <p className="mt-2 text-xs text-primary/70">
          Quando houver linha do estado e padrão, vale a do estado. Atualize a tabela quando os
          Correios reajustarem os preços.
        </p>
      </div>

      {semRegrasAtivas && (
        <p className="mt-5 flex max-w-2xl items-start gap-2 rounded-xl border border-terracotta/40 bg-white p-4 text-sm text-terracotta" role="alert">
          <FontAwesomeIcon icon={faTriangleExclamation} className="mt-0.5" />
          Nenhuma regra ativa na tabela: se o Melhor Envio falhar, o cliente não consegue calcular entrega (só retirada). Cadastre as faixas abaixo.
        </p>
      )}

      {erro && <p className="mt-4 text-sm text-terracotta" role="alert">{erro}</p>}

      {loading ? (
        <p className="mt-8 text-primary/70">Carregando...</p>
      ) : (
        <div className="mt-8 flex flex-col gap-3">
          {rules.map((rule) => (
            <div key={rule.id} className={`card-surface ${GRADE}`}>
              <label className="text-xs text-primary/70">
                Serviço
                <select value={rule.servico} onChange={(e) => updateRule(rule.id, "servico", e.target.value)} className={`${campo} mt-1 w-full`}>
                  {SERVICOS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className="text-xs text-primary/70">
                Região (rótulo)
                <input value={rule.regiao} onChange={(e) => updateRule(rule.id, "regiao", e.target.value)} className={`${campo} mt-1 w-full`} />
              </label>
              <label className="text-xs text-primary/70">
                Estados (vazio = padrão)
                <input
                  value={Array.isArray(rule.estados) ? rule.estados.join(", ") : rule.estados}
                  onChange={(e) => updateRule(rule.id, "estados", e.target.value)}
                  placeholder="MG, SP"
                  className={`${campo} mt-1 w-full`}
                />
              </label>
              <label className="text-xs text-primary/70">
                Até (kg)
                <input type="number" step="0.1" min="0.1" value={rule.peso_ate_kg} onChange={(e) => updateRule(rule.id, "peso_ate_kg", e.target.value)} className={`${campo} mt-1 w-full`} />
              </label>
              <label className="text-xs text-primary/70">
                Preço (R$)
                <input type="number" step="0.01" min="0" value={rule.preco} onChange={(e) => updateRule(rule.id, "preco", e.target.value)} className={`${campo} mt-1 w-full`} />
              </label>
              <label className="text-xs text-primary/70">
                Prazo (dias)
                <input type="number" min="1" value={rule.prazo_dias} onChange={(e) => updateRule(rule.id, "prazo_dias", e.target.value)} className={`${campo} mt-1 w-full`} />
              </label>
              <div className="col-span-2 flex items-center gap-3 md:col-span-1">
                <label className="flex items-center gap-1.5 text-xs text-primary/70">
                  <input type="checkbox" checked={rule.ativo} onChange={(e) => updateRule(rule.id, "ativo", e.target.checked)} />
                  Ativo
                </label>
                <button onClick={() => saveRule(rule)} aria-label="Salvar regra" title="Salvar" className="text-olive hover:text-terracotta">
                  <FontAwesomeIcon icon={faFloppyDisk} />
                </button>
                <button onClick={() => duplicate(rule)} aria-label="Duplicar regra" title="Duplicar" className="text-primary/70 hover:text-terracotta">
                  <FontAwesomeIcon icon={faCopy} />
                </button>
                <button onClick={() => deleteRule(rule.id)} aria-label="Remover regra" title="Remover" className="text-primary/70 hover:text-terracotta">
                  <FontAwesomeIcon icon={faTrash} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={addRule} className={`card-surface mt-6 ${GRADE}`}>
        <label className="text-xs text-primary/70">
          Serviço
          <select value={novo.servico} onChange={(e) => setNovo({ ...novo, servico: e.target.value })} className={`${campo} mt-1 w-full`}>
            {SERVICOS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="text-xs text-primary/70">
          Região (rótulo)
          <input required value={novo.regiao} onChange={(e) => setNovo({ ...novo, regiao: e.target.value })} placeholder="Ex: Sudeste" className={`${campo} mt-1 w-full`} />
        </label>
        <label className="text-xs text-primary/70">
          Estados (vazio = padrão)
          <input value={novo.estados} onChange={(e) => setNovo({ ...novo, estados: e.target.value })} placeholder="MG, SP" className={`${campo} mt-1 w-full`} />
        </label>
        <label className="text-xs text-primary/70">
          Até (kg)
          <input required type="number" step="0.1" min="0.1" value={novo.peso_ate_kg} onChange={(e) => setNovo({ ...novo, peso_ate_kg: e.target.value })} className={`${campo} mt-1 w-full`} />
        </label>
        <label className="text-xs text-primary/70">
          Preço (R$)
          <input required type="number" step="0.01" min="0" value={novo.preco} onChange={(e) => setNovo({ ...novo, preco: e.target.value })} className={`${campo} mt-1 w-full`} />
        </label>
        <label className="text-xs text-primary/70">
          Prazo (dias)
          <input type="number" min="1" value={novo.prazo_dias} onChange={(e) => setNovo({ ...novo, prazo_dias: e.target.value })} className={`${campo} mt-1 w-full`} />
        </label>
        <button type="submit" className="btn-outline col-span-2 text-sm md:col-span-1">
          <FontAwesomeIcon icon={faPlus} />
          Adicionar
        </button>
      </form>
    </div>
  );
}
