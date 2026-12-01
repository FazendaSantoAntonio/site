"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "../context/CartContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleCheck, faXmark } from "@fortawesome/free-solid-svg-icons";

// Aviso "adicionado ao carrinho" com atalho para finalizar a compra.
export default function CarrinhoToast() {
  const { ultimoAdicionado, totalItens, subtotal } = useCart();
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if (!ultimoAdicionado) return;
    setVisivel(true);
    const t = setTimeout(() => setVisivel(false), 5000);
    return () => clearTimeout(t);
  }, [ultimoAdicionado]);

  if (!visivel || !ultimoAdicionado) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="hero-rise fixed bottom-24 left-4 right-4 z-50 mx-auto flex max-w-sm items-center gap-3 rounded-2xl border border-gold/40 bg-primary p-3 pr-4 text-cream shadow-card md:left-auto md:right-5 md:mx-0"
    >
      {ultimoAdicionado.foto ? (
        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
          <Image src={ultimoAdicionado.foto} alt="" fill sizes="56px" className="object-cover" />
        </span>
      ) : (
        <FontAwesomeIcon icon={faCircleCheck} className="text-2xl text-gold" />
      )}
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-gold">
          <FontAwesomeIcon icon={faCircleCheck} />
          Adicionado ao carrinho
        </p>
        <p className="truncate font-display text-sm">{ultimoAdicionado.titulo}</p>
        <p className="text-xs text-cream/75">
          {totalItens} {totalItens === 1 ? "item" : "itens"} &middot;{" "}
          {subtotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
        </p>
      </div>
      <Link href="/carrinho" onClick={() => setVisivel(false)} className="btn-gold !px-4 !py-2 text-xs">
        Ver carrinho
      </Link>
      <button onClick={() => setVisivel(false)} aria-label="Fechar aviso" className="text-cream/75 hover:text-gold">
        <FontAwesomeIcon icon={faXmark} />
      </button>
    </div>
  );
}
