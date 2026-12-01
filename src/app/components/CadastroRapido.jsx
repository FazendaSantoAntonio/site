"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../config/supabase";
import Turnstile, { turnstileAtivo } from "./Turnstile";
import RequisitosSenha from "./RequisitosSenha";
import { MENSAGEM_SENHA, senhaValida } from "../../lib/senha";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUserPlus, faRightToBracket, faEnvelopeCircleCheck } from "@fortawesome/free-solid-svg-icons";

const mascaraTelefone = (v) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

const campo =
  "mt-1 w-full rounded-lg border border-cardBorder bg-white px-4 py-2.5 text-sm outline-none focus:border-gold";

// Passo "Seus dados" do carrinho para quem ainda não entrou. O cadastro é
// obrigatório (mantém o histórico de pedidos), mas começa enxuto: nome,
// e-mail, telefone e senha. Endereço e CPF só são pedidos na hora da compra.
export default function CadastroRapido() {
  const [modo, setModo] = useState("cadastro"); // cadastro | entrar
  const [form, setForm] = useState({ nome: "", telefone: "", email: "", senha: "" });
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmacao, setConfirmacao] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const captchaRef = useRef(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: name === "telefone" ? mascaraTelefone(value) : value });
  };

  const trocarModo = (novo) => {
    setModo(novo);
    setCaptcha("");
    setErro("");
  };

  const cadastrar = async (e) => {
    e.preventDefault();
    setErro("");

    if (form.nome.trim().length < 3) return setErro("Informe seu nome completo.");
    if (form.telefone.replace(/\D/g, "").length < 10) return setErro("Informe um WhatsApp com DDD.");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setErro("Informe um e-mail válido.");
    if (!senhaValida(form.senha)) return setErro(MENSAGEM_SENHA);

    if (turnstileAtivo && !captcha) return setErro("Confirme que você não é um robô.");

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.senha,
      options: { data: { full_name: form.nome.trim(), phone: form.telefone }, captchaToken: captcha || undefined },
    });
    setLoading(false);
    captchaRef.current?.reset();

    if (error) {
      setErro(
        /already registered/i.test(error.message)
          ? "Já existe uma conta com esse e-mail. Use \"Já tenho conta\"."
          : error.message
      );
      return;
    }

    // Com a confirmação de e-mail ligada, não há sessão até o cliente confirmar.
    if (!data.session) setConfirmacao(true);
    // Com sessão, o AuthContext detecta o login e o carrinho libera o restante.
  };

  const entrar = async (e) => {
    e.preventDefault();
    setErro("");
    if (turnstileAtivo && !captcha) return setErro("Confirme que você não é um robô.");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: form.email.trim(),
      password: form.senha,
      options: { captchaToken: captcha || undefined },
    });
    setLoading(false);
    captchaRef.current?.reset();
    if (error) {
      setErro(
        /not confirmed/i.test(error.message)
          ? "Confirme seu e-mail pelo link que enviamos antes de entrar."
          : "E-mail ou senha incorretos."
      );
    }
  };

  if (confirmacao) {
    return (
      <section id="identificacao" className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-gold/40 bg-white p-6 text-center shadow-soft">
        <FontAwesomeIcon icon={faEnvelopeCircleCheck} className="text-4xl text-terracotta" />
        <h2 className="font-display text-xl text-primary">Confirme seu e-mail</h2>
        <p className="max-w-sm text-sm text-primary/70">
          Enviamos um link para <strong>{form.email}</strong>. Depois de confirmar, volte a esta
          página e entre &mdash; seu carrinho continua guardado.
        </p>
        <button onClick={() => { setConfirmacao(false); setModo("entrar"); }} className="btn-outline text-sm">
          Já confirmei, quero entrar
        </button>
      </section>
    );
  }

  return (
    <section id="identificacao" className="mt-8 rounded-2xl border border-gold/40 bg-white p-5 shadow-soft">
      <div className="flex gap-2 rounded-full bg-light p-1 text-sm font-semibold" role="tablist">
        <button
          role="tab"
          aria-selected={modo === "cadastro"}
          onClick={() => trocarModo("cadastro")}
          className={`flex-1 rounded-full px-4 py-2 transition ${modo === "cadastro" ? "bg-primary text-cream" : "text-primary/70"}`}
        >
          Criar conta
        </button>
        <button
          role="tab"
          aria-selected={modo === "entrar"}
          onClick={() => trocarModo("entrar")}
          className={`flex-1 rounded-full px-4 py-2 transition ${modo === "entrar" ? "bg-primary text-cream" : "text-primary/70"}`}
        >
          Já tenho conta
        </button>
      </div>

      {modo === "cadastro" ? (
        <>
          <p className="mt-4 text-sm text-primary/70">
            Leva menos de um minuto e guarda o histórico dos seus pedidos. O endereço você informa
            na hora da entrega.
          </p>
          <form onSubmit={cadastrar} className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label htmlFor="c-nome" className="text-sm font-medium text-primary">Nome completo</label>
              <input id="c-nome" name="nome" autoComplete="name" value={form.nome} onChange={handleChange} className={campo} />
            </div>
            <div>
              <label htmlFor="c-tel" className="text-sm font-medium text-primary">WhatsApp</label>
              <input id="c-tel" name="telefone" inputMode="tel" autoComplete="tel" value={form.telefone} onChange={handleChange} placeholder="(00) 00000-0000" className={campo} />
            </div>
            <div>
              <label htmlFor="c-email" className="text-sm font-medium text-primary">E-mail</label>
              <input id="c-email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} className={campo} />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="c-senha" className="text-sm font-medium text-primary">Crie uma senha</label>
              <input id="c-senha" name="senha" type="password" autoComplete="new-password" value={form.senha} onChange={handleChange} aria-describedby="c-senha-req" className={campo} />
              <div id="c-senha-req"><RequisitosSenha senha={form.senha} /></div>
            </div>

            <div className="md:col-span-2"><Turnstile ref={captchaRef} onToken={setCaptcha} /></div>

            {erro && <p className="text-sm text-terracotta md:col-span-2" role="alert">{erro}</p>}

            <button type="submit" disabled={loading} className="btn-primary justify-center disabled:opacity-60 md:col-span-2">
              <FontAwesomeIcon icon={faUserPlus} />
              {loading ? "Criando conta..." : "Criar conta e continuar"}
            </button>
          </form>
        </>
      ) : (
        <form onSubmit={entrar} className="mt-4 grid gap-3">
          <div>
            <label htmlFor="e-email" className="text-sm font-medium text-primary">E-mail</label>
            <input id="e-email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} className={campo} />
          </div>
          <div>
            <label htmlFor="e-senha" className="text-sm font-medium text-primary">Senha</label>
            <input id="e-senha" name="senha" type="password" autoComplete="current-password" value={form.senha} onChange={handleChange} className={campo} />
          </div>

          <Turnstile ref={captchaRef} onToken={setCaptcha} />

          {erro && <p className="text-sm text-terracotta" role="alert">{erro}</p>}

          <button type="submit" disabled={loading} className="btn-primary justify-center disabled:opacity-60">
            <FontAwesomeIcon icon={faRightToBracket} />
            {loading ? "Entrando..." : "Entrar e continuar"}
          </button>
          <Link href="/recuperar-senha" className="text-center text-xs font-semibold text-terracotta underline">
            Esqueci minha senha
          </Link>
        </form>
      )}
    </section>
  );
}
