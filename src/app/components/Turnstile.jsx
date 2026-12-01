"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

function carregarScript() {
  if (window.turnstile) return Promise.resolve();
  if (!window.__turnstileCarregando) {
    window.__turnstileCarregando = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  return window.__turnstileCarregando;
}

// Anti-robô do Cloudflare. Sem NEXT_PUBLIC_TURNSTILE_SITE_KEY não renderiza
// nada (o token fica indefinido), então o site continua funcionando.
// Cada token vale para uma única tentativa: chame ref.current.reset() após
// enviar o formulário.
const Turnstile = forwardRef(function Turnstile({ onToken }, ref) {
  const caixa = useRef(null);
  const widgetId = useRef(null);
  const callback = useRef(onToken);
  callback.current = onToken;

  useImperativeHandle(ref, () => ({
    reset() {
      callback.current?.("");
      if (window.turnstile && widgetId.current !== null) window.turnstile.reset(widgetId.current);
    },
  }));

  useEffect(() => {
    if (!SITE_KEY) return;
    let cancelado = false;
    carregarScript()
      .then(() => {
        if (cancelado || !caixa.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(caixa.current, {
          sitekey: SITE_KEY,
          language: "pt-br",
          callback: (token) => callback.current?.(token),
          "expired-callback": () => callback.current?.(""),
          "error-callback": () => callback.current?.(""),
        });
      })
      .catch(() => {});
    return () => {
      cancelado = true;
      if (window.turnstile && widgetId.current !== null) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, []);

  if (!SITE_KEY) return null;
  return <div ref={caixa} className="min-h-[65px]" />;
});

export default Turnstile;
export const turnstileAtivo = Boolean(SITE_KEY);
