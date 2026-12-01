"use client";
import { useEffect, useRef, useState } from "react";

// Faz o conteúdo surgir suavemente ao entrar na tela. Se o elemento já
// está visível na carga, não esconde nada (evita "piscar").
export default function Reveal({ children, className = "", delay = 0, as: Tag = "div" }) {
  const ref = useRef(null);
  const [state, setState] = useState("idle"); // idle | hidden | visible

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.9) {
      setState("visible");
      return;
    }
    setState("hidden");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("visible");
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const cls = state === "idle" || state === "visible" ? (state === "visible" ? "reveal is-visible" : "") : "reveal";
  return (
    <Tag ref={ref} className={`${cls} ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </Tag>
  );
}
