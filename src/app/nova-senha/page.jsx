"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../../config/supabase";
import RequisitosSenha from "../components/RequisitosSenha";
import { MENSAGEM_SENHA, senhaValida } from "../../lib/senha";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleCheck, faLinkSlash } from "@fortawesome/free-solid-svg-icons";

const campo =
  "mt-1 w-full rounded-lg border border-cardBorder bg-cream px-4 py-2.5 text-primary outline-none focus:border-gold";

// Destino do link do e-mail de recuperação. O Supabase troca o link por uma
// sessão temporária (evento PASSWORD_RECOVERY); com ela dá para definir a senha.
export default function NovaSenha() {
  const router = useRouter();
  const [estado, setEstado] = useState("verificando"); // verificando | pronto | invalido | concluido
  const [senha, setSenha] = useState("");
  const [confirma, setConfirma] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((evento, session) => {
      if (evento === "PASSWORD_RECOVERY" || (evento === "SIGNED_IN" && session)) setEstado("pronto");
    });
    // O evento pode já ter ocorrido antes desta página montar.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setEstado((e) => (e === "verificando" ? "pronto" : e));
    });
    const limite = setTimeout(() => setEstado((e) => (e === "verificando" ? "invalido" : e)), 4000);
    return () => {
      clearTimeout(limite);
      data.subscription.unsubscribe();
    };
  }, []);

  const salvar = async (e) => {
    e.preventDefault();
    setErro("");
    if (!senhaValida(senha)) return setErro(MENSAGEM_SENHA);
    if (senha !== confirma) return setErro("As senhas não são iguais.");

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setLoading(false);
    if (error) {
      setErro(
        /same|different/i.test(error.message)
          ? "Escolha uma senha diferente da atual."
          : "Não foi possível salvar a nova senha. Peça um novo link e tente de novo."
      );
      return;
    }
    setEstado("concluido");
    setTimeout(() => router.push("/conta"), 2500);
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-light px-5 py-16">
      <div className="card-surface w-full max-w-sm p-8">
        {estado === "verificando" && (
          <p className="text-center text-sm text-primary/70" role="status">Verificando o link...</p>
        )}

        {estado === "invalido" && (
          <div className="flex flex-col items-center gap-3 text-center">
            <FontAwesomeIcon icon={faLinkSlash} className="text-4xl text-terracotta" />
            <h1 className="font-display text-2xl text-primary">Link inválido ou expirado</h1>
            <p className="text-sm text-primary/70">
              Por segurança, o link vale por pouco tempo e só pode ser usado uma vez. Peça um novo.
            </p>
            <Link href="/recuperar-senha" className="btn-primary mt-2 text-sm">Pedir novo link</Link>
          </div>
        )}

        {estado === "pronto" && (
          <>
            <h1 className="text-center font-display text-2xl text-primary">Criar nova senha</h1>
            <p className="mt-2 text-center text-sm text-primary/70">Escolha uma senha forte para proteger sua conta.</p>
            <form onSubmit={salvar} className="mt-8 flex flex-col gap-4">
              <div>
                <label htmlFor="n-senha" className="text-sm font-medium text-primary">Nova senha</label>
                <input id="n-senha" type="password" autoComplete="new-password" required value={senha} onChange={(e) => setSenha(e.target.value)} className={campo} />
                <RequisitosSenha senha={senha} />
              </div>
              <div>
                <label htmlFor="n-confirma" className="text-sm font-medium text-primary">Repita a nova senha</label>
                <input id="n-confirma" type="password" autoComplete="new-password" required value={confirma} onChange={(e) => setConfirma(e.target.value)} className={campo} />
              </div>
              {erro && <p className="text-sm text-terracotta" role="alert">{erro}</p>}
              <button type="submit" disabled={loading} className="btn-primary justify-center disabled:opacity-60">
                {loading ? "Salvando..." : "Salvar nova senha"}
              </button>
            </form>
          </>
        )}

        {estado === "concluido" && (
          <div className="flex flex-col items-center gap-3 text-center">
            <FontAwesomeIcon icon={faCircleCheck} className="text-4xl text-olive" />
            <h1 className="font-display text-2xl text-primary">Senha alterada!</h1>
            <p className="text-sm text-primary/70">Você já está logado. Levando você para a sua conta...</p>
          </div>
        )}
      </div>
    </div>
  );
}
