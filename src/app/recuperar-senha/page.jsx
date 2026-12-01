"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../config/supabase";
import Turnstile, { turnstileAtivo } from "../components/Turnstile";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEnvelopeCircleCheck, faPaperPlane } from "@fortawesome/free-solid-svg-icons";

const campo =
  "mt-1 w-full rounded-lg border border-cardBorder bg-cream px-4 py-2.5 text-primary outline-none focus:border-gold";

export default function RecuperarSenha() {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const captchaRef = useRef(null);

  const enviar = async (e) => {
    e.preventDefault();
    setErro("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErro("Informe um e-mail válido.");
    if (turnstileAtivo && !captcha) return setErro("Confirme que você não é um robô.");

    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/nova-senha`,
      captchaToken: captcha || undefined,
    });
    setLoading(false);
    captchaRef.current?.reset();

    if (error) {
      setErro(
        error.status === 429 || /rate limit|seconds/i.test(error.message)
          ? "Muitas tentativas. Aguarde alguns minutos e tente de novo."
          : "Não foi possível enviar agora. Tente novamente em instantes."
      );
      return;
    }
    // Mesma resposta exista a conta ou não, para não revelar quem tem cadastro.
    setEnviado(true);
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-light px-5 py-16">
      <div className="card-surface w-full max-w-sm p-8">
        {enviado ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <FontAwesomeIcon icon={faEnvelopeCircleCheck} className="text-4xl text-terracotta" />
            <h1 className="font-display text-2xl text-primary">Verifique seu e-mail</h1>
            <p className="text-sm text-primary/70">
              Se houver uma conta com <strong>{email}</strong>, enviamos um link para criar uma nova
              senha. Confira também a caixa de spam.
            </p>
            <Link href="/entrar" className="btn-outline mt-2 text-sm">Voltar para o login</Link>
          </div>
        ) : (
          <>
            <h1 className="text-center font-display text-2xl text-primary">Esqueci minha senha</h1>
            <p className="mt-2 text-center text-sm text-primary/70">
              Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha.
            </p>
            <form onSubmit={enviar} className="mt-8 flex flex-col gap-4">
              <div>
                <label htmlFor="r-email" className="text-sm font-medium text-primary">E-mail</label>
                <input id="r-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={campo} />
              </div>
              <Turnstile ref={captchaRef} onToken={setCaptcha} />
              {erro && <p className="text-sm text-terracotta" role="alert">{erro}</p>}
              <button type="submit" disabled={loading} className="btn-primary justify-center disabled:opacity-60">
                {loading ? "Enviando..." : "Enviar link"}
                <FontAwesomeIcon icon={faPaperPlane} />
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-primary/70">
              Lembrou? <Link href="/entrar" className="font-semibold text-terracotta">Entrar</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
