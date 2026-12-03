"use client";
import { useEffect, useState } from "react";
import Script from "next/script";
import Link from "next/link";

// Google Tag (Analytics). Só carrega depois do aceite de cookies (LGPD); a
// escolha fica guardada no navegador.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "G-P58Y8XHGDH";
const CHAVE = "cookies-analiticos";

export default function Analytics() {
  const [escolha, setEscolha] = useState(null); // null = ainda não respondeu
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    try {
      setEscolha(localStorage.getItem(CHAVE));
    } catch {}
    setPronto(true);
  }, []);

  function responder(valor) {
    try {
      localStorage.setItem(CHAVE, valor);
    } catch {}
    setEscolha(valor);
  }

  if (!pronto) return null;

  return (
    <>
      {escolha === "aceito" && GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}
      {escolha === null && (
        <div
          role="dialog"
          aria-label="Aviso de cookies"
          className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-xl rounded-2xl border border-primary/10 bg-light p-4 shadow-xl md:left-6 md:right-auto"
        >
          <p className="text-sm leading-relaxed text-primary/80">
            Usamos cookies de estatística para entender como o site é usado e melhorá-lo. Veja a{" "}
            <Link href="/politica-de-privacidade" className="font-semibold text-terracotta underline">
              política de privacidade
            </Link>
            .
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => responder("aceito")}
              className="rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-white"
            >
              Aceitar
            </button>
            <button
              type="button"
              onClick={() => responder("recusado")}
              className="rounded-full border border-primary/20 px-4 py-2 text-sm font-semibold text-primary"
            >
              Recusar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
