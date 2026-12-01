"use client";
import { useState } from "react";
import Link from "next/link";
import { supabase } from "../../../config/supabase";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser, faBolt, faLock } from "@fortawesome/free-solid-svg-icons";

const mascaraTelefone = (v) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

// Passo "Seus dados" do carrinho para quem ainda não entrou: permite comprar
// como convidado (sessão anônima do Supabase) sem criar senha.
export default function IdentificacaoCompra() {
  const [form, setForm] = useState({ nome: "", telefone: "", email: "" });
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: name === "telefone" ? mascaraTelefone(value) : value });
  };

  const continuar = async (e) => {
    e.preventDefault();
    setErro("");

    if (form.nome.trim().length < 3) return setErro("Informe seu nome completo.");
    if (form.telefone.replace(/\D/g, "").length < 10) return setErro("Informe um WhatsApp com DDD.");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setErro("Informe um e-mail válido.");

    setLoading(true);
    const { data, error } = await supabase.auth.signInAnonymously({
      options: { data: { full_name: form.nome.trim(), phone: form.telefone } },
    });

    if (error || !data?.user) {
      setLoading(false);
      setErro(
        "Compra sem cadastro indisponível no momento. Entre ou crie uma conta para continuar."
      );
      return;
    }

    await supabase
      .from("profiles")
      .update({ full_name: form.nome.trim(), phone: form.telefone, contact_email: form.email.trim() })
      .eq("id", data.user.id);
    setLoading(false);
    // o AuthContext detecta a nova sessão e o carrinho libera o restante do fluxo
  };

  const campo =
    "mt-1 w-full rounded-lg border border-cardBorder bg-white px-4 py-2.5 text-sm outline-none focus:border-gold";

  return (
    <section id="identificacao" className="mt-8 rounded-2xl border border-gold/40 bg-white p-5 shadow-soft">
      <h2 className="flex items-center gap-2 font-display text-lg text-primary">
        <FontAwesomeIcon icon={faUser} className="text-terracotta" />
        Seus dados
      </h2>
      <p className="mt-1 text-sm text-primary/70">
        Compre em menos de um minuto, sem criar senha. Usamos esses dados só para entrega e contato do pedido.
      </p>

      <form onSubmit={continuar} className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <label htmlFor="g-nome" className="text-sm font-medium text-primary">Nome completo</label>
          <input id="g-nome" name="nome" autoComplete="name" value={form.nome} onChange={handleChange} className={campo} />
        </div>
        <div>
          <label htmlFor="g-tel" className="text-sm font-medium text-primary">WhatsApp</label>
          <input id="g-tel" name="telefone" inputMode="tel" autoComplete="tel" value={form.telefone} onChange={handleChange} placeholder="(00) 00000-0000" className={campo} />
        </div>
        <div>
          <label htmlFor="g-email" className="text-sm font-medium text-primary">E-mail</label>
          <input id="g-email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} className={campo} />
        </div>

        {erro && <p className="text-sm text-terracotta md:col-span-2" role="alert">{erro}</p>}

        <button type="submit" disabled={loading} className="btn-primary justify-center disabled:opacity-60 md:col-span-2">
          <FontAwesomeIcon icon={faBolt} />
          {loading ? "Aguarde..." : "Continuar como convidado"}
        </button>
      </form>

      <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-primary/70">
        <FontAwesomeIcon icon={faLock} className="text-olive" />
        Já tem conta?
        <Link href="/entrar" className="font-semibold text-terracotta underline">Entrar</Link>
        ou
        <Link href="/cadastro" className="font-semibold text-terracotta underline">criar conta</Link>
        para acompanhar seus pedidos em qualquer aparelho.
      </p>
    </section>
  );
}
