"use client";
import Image from "next/image";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { supabase } from "../../../config/supabase";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAward, faCartPlus, faCheck, faMagnifyingGlass, faXmark } from "@fortawesome/free-solid-svg-icons";
import { CATEGORIAS } from "../../lib/categorias";
import { useCart } from "../context/CartContext";
import { vendidoPorKg } from "../../lib/preco";
import { urlProduto } from "../../lib/site";

const isPremiado = (text = "") => /pr[eê]mio|premiad/i.test(text);

const Card = ({ produto }) => {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const { id, produto: titulo, shortdescription, valor, imagens } = produto;
  const numberFormatted = Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const handleAdd = () => {
    addItem(produto);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="card-surface group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-card">
      <Link href={urlProduto(produto)} className="relative block aspect-square overflow-hidden bg-cream">
        <Image
          src={imagens[0]}
          alt={titulo}
          fill
          sizes="(min-width: 768px) 25vw, 50vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {isPremiado(shortdescription) && (
          <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-primary/90 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-gold">
            <FontAwesomeIcon icon={faAward} />
            Premiado
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <Link href={urlProduto(produto)}>
          <h3 className="font-display text-lg text-primary transition-colors duration-300 hover:text-terracotta">
            {titulo}
          </h3>
        </Link>
        <p className="mt-1 line-clamp-2 flex-1 text-sm text-primary/70">
          {shortdescription}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="font-display text-xl text-terracotta">
            {numberFormatted}
            {vendidoPorKg(produto) && <span className="text-sm text-primary/70">/kg</span>}
          </span>
          <button
            onClick={handleAdd}
            className={`flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold text-cream transition-all duration-300 ${
              added ? "bg-olive" : "bg-primary hover:bg-terracotta"
            }`}
          >
            <FontAwesomeIcon icon={added ? faCheck : faCartPlus} />
            {added ? "Adicionado" : "Adicionar"}
          </button>
        </div>
      </div>
    </div>
  );
};

const CardSkeleton = () => (
  <div className="card-surface flex flex-col overflow-hidden">
    <div className="aspect-square animate-pulse bg-cardBorder" />
    <div className="flex flex-col gap-3 p-5">
      <div className="h-4 w-2/3 animate-pulse rounded bg-cardBorder" />
      <div className="h-3 w-full animate-pulse rounded bg-cardBorder" />
      <div className="h-6 w-1/3 animate-pulse rounded bg-cardBorder" />
    </div>
  </div>
);

function DatabaseRead({ currentPage, itemsPerPage, produto, loading, filtrando, onLimpar }) {
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const pageItems = produto.slice(startIndex, endIndex);

  if (loading) {
    return (
      <div className="grid w-full grid-cols-2 gap-5 md:grid-cols-4">
        {Array.from({ length: itemsPerPage }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (pageItems.length === 0 && filtrando) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="font-display text-xl text-primary">Nenhum produto encontrado</p>
        <p className="max-w-sm text-sm text-primary/70">Tente outra palavra ou veja todos os produtos.</p>
        <button onClick={onLimpar} className="btn-outline mt-2">Limpar filtros</button>
      </div>
    );
  }

  if (pageItems.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-xl text-gold">
          <FontAwesomeIcon icon={faAward} />
        </span>
        <p className="font-display text-xl text-primary">Estamos preparando a vitrine</p>
        <p className="max-w-sm text-sm text-primary/70">
          Nossos queijos artesanais chegam em breve. Enquanto isso, fale com a gente pelo WhatsApp.
        </p>
        <Link
          href="https://wa.me/5535998647172"
          target="_blank"
          className="btn-primary mt-2"
        >
          Falar no WhatsApp
        </Link>
      </div>
    );
  }

  return (
    <div className="grid w-full grid-cols-2 gap-5 md:grid-cols-4">
      {pageItems.map((item) => {
        if (Array.isArray(item.imagens) && item.imagens.length > 0) {
          return <Card key={item.id} produto={item} />;
        }
        return null;
      })}
    </div>
  );
}

const Pagination = ({ currentPage, totalPages, setCurrentPage }) => {
  if (totalPages <= 1) return null;
  const pages = [...Array(totalPages).keys()].map((page) => page + 1);

  return (
    <div className="mt-10 flex gap-2">
      {pages.map((page) => (
        <button
          key={page}
          onClick={() => setCurrentPage(page)}
          className={`h-9 w-9 rounded-full text-sm font-semibold transition-all duration-300 ${
            currentPage === page
              ? "bg-primary text-cream"
              : "bg-cream text-primary hover:bg-gold/30"
          }`}
        >
          {page}
        </button>
      ))}
    </div>
  );
};

const normaliza = (t = "") =>
  t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const ORDENS = [
  { valor: "padrao", rotulo: "Mais recentes primeiro" },
  { valor: "menor", rotulo: "Menor preço" },
  { valor: "maior", rotulo: "Maior preço" },
  { valor: "nome", rotulo: "Nome (A–Z)" },
];

export default function Produtos() {
  const [currentPage, setCurrentPage] = useState(1);
  const [produto, setProduto] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("todas");
  const [ordem, setOrdem] = useState("padrao");
  const itemsPerPage = 8;

  useEffect(() => {
    async function fetchData() {
      const { data, error } = await supabase
        .from("produtos")
        .select("*")
        .eq("ativo", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Erro ao carregar produtos:", error);
      } else {
        setProduto(data);
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  // categorias que realmente têm produto, na ordem definida em lib/categorias
  const categoriasPresentes = CATEGORIAS.map((c) => ({
    ...c,
    total: produto.filter((p) => (p.categoria ?? "queijos") === c.valor).length,
  })).filter((c) => c.total > 0);

  const termo = normaliza(busca.trim());
  const filtrados = produto
    .filter((p) => categoria === "todas" || (p.categoria ?? "queijos") === categoria)
    .filter((p) => !termo || normaliza(`${p.produto} ${p.shortdescription ?? ""}`).includes(termo))
    .sort((a, b) => {
      if (ordem === "menor") return Number(a.valor) - Number(b.valor);
      if (ordem === "maior") return Number(b.valor) - Number(a.valor);
      if (ordem === "nome") return a.produto.localeCompare(b.produto, "pt-BR");
      return 0;
    });

  const totalPages = Math.max(1, Math.ceil(filtrados.length / itemsPerPage));
  const filtrando = termo !== "" || categoria !== "todas";
  const mostrarFiltros = !loading && produto.length > 1;

  const limpar = () => {
    setBusca("");
    setCategoria("todas");
    setCurrentPage(1);
  };

  const chip = (ativo) =>
    `rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-300 ${
      ativo
        ? "border-primary bg-primary text-cream"
        : "border-cardBorder bg-white text-primary hover:border-gold"
    }`;

  return (
    <section id="produtos" className="scroll-mt-24 bg-light py-20">
      <div className="container-page flex flex-col items-center">
        <span className="eyebrow">Nossa produção</span>
        <h2 className="section-title mt-2 text-center">Produtos</h2>
        <span className="ornament" aria-hidden="true">✦</span>
        <p className="mt-3 max-w-xl text-center text-primary/70">
          Queijos maturados, defumados e temperados &mdash; feitos à mão, com
          leite cru e muito cuidado.
        </p>

        {mostrarFiltros && (
          <div className="mt-10 flex w-full flex-col gap-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <label className="relative block md:w-80">
                <span className="sr-only">Buscar produto</span>
                <FontAwesomeIcon icon={faMagnifyingGlass} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-primary/70" />
                <input
                  type="search"
                  value={busca}
                  onChange={(e) => { setBusca(e.target.value); setCurrentPage(1); }}
                  placeholder="Buscar queijo, mel..."
                  className="w-full rounded-full border border-cardBorder bg-white py-2.5 pl-11 pr-10 text-sm outline-none transition-colors focus:border-gold"
                />
                {busca && (
                  <button
                    type="button"
                    onClick={() => setBusca("")}
                    aria-label="Limpar busca"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/70 hover:text-terracotta"
                  >
                    <FontAwesomeIcon icon={faXmark} />
                  </button>
                )}
              </label>

              <label className="flex items-center gap-2 text-sm text-primary/70">
                Ordenar por
                <select
                  value={ordem}
                  onChange={(e) => { setOrdem(e.target.value); setCurrentPage(1); }}
                  className="rounded-full border border-cardBorder bg-white px-4 py-2 text-sm text-primary outline-none focus:border-gold"
                >
                  {ORDENS.map((o) => (
                    <option key={o.valor} value={o.valor}>{o.rotulo}</option>
                  ))}
                </select>
              </label>
            </div>

            {categoriasPresentes.length > 1 && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoria">
                <button onClick={() => { setCategoria("todas"); setCurrentPage(1); }} className={chip(categoria === "todas")} aria-pressed={categoria === "todas"}>
                  Todos <span className="opacity-70">({produto.length})</span>
                </button>
                {categoriasPresentes.map((c) => (
                  <button key={c.valor} onClick={() => { setCategoria(c.valor); setCurrentPage(1); }} className={chip(categoria === c.valor)} aria-pressed={categoria === c.valor}>
                    {c.rotulo} <span className="opacity-70">({c.total})</span>
                  </button>
                ))}
              </div>
            )}

            <p className="text-sm text-primary/70" aria-live="polite">
              {filtrados.length} {filtrados.length === 1 ? "produto" : "produtos"}
              {filtrando && (filtrados.length === 1 ? " encontrado" : " encontrados")}
            </p>
          </div>
        )}

        <div className="mt-8 flex w-full flex-wrap items-center justify-center">
          <DatabaseRead
            currentPage={currentPage}
            itemsPerPage={itemsPerPage}
            produto={filtrados}
            loading={loading}
            filtrando={filtrando}
            onLimpar={limpar}
          />
        </div>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          setCurrentPage={setCurrentPage}
        />
      </div>
    </section>
  );
}
