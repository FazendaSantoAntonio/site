"use client";
import { useEffect, useState } from "react";
import Script from "next/script";
import Link from "next/link";

// Google Tag (Analytics). Só carrega depois do aceite de cookies (LGPD); a
// escolha fica guardada no navegador.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || "GTM-TZSNT95V";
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
      {escolha === "aceito" && GTM_ID && (
        <Script id="gtm" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=document.getElementsByTagName('script')[0],j=document.createElement('script');j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id=${GTM_ID}';f.parentNode.insertBefore(j,f);`}
        </Script>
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
