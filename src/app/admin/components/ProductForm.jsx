"use client";
import { useState } from "react";
import Image from "next/image";
import { supabase } from "../../../../config/supabase";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { CATEGORIAS } from "../../../lib/categorias";
import { comprimirImagem, formatarTamanho } from "../../../lib/comprimirImagem";
import { faUpload, faTrash, faSpinner } from "@fortawesome/free-solid-svg-icons";

export default function ProductForm({ initialData, onSubmit, submitLabel }) {
  const [form, setForm] = useState({
    produto: initialData?.produto ?? "",
    shortdescription: initialData?.shortdescription ?? "",
    valor: initialData?.valor ?? "",
    imagens: initialData?.imagens ?? [],
    categoria: initialData?.categoria ?? "queijos",
    ativo: initialData?.ativo ?? true,
    venda_por_kg: initialData?.venda_por_kg ?? false,
    passo_kg: initialData?.passo_kg ?? 0.5,
    peso_kg: initialData?.peso_kg ?? 0.5,
    altura_cm: initialData?.altura_cm ?? 10,
    largura_cm: initialData?.largura_cm ?? 15,
    comprimento_cm: initialData?.comprimento_cm ?? 15,
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const handleUpload = async (e) => {
    const arquivos = Array.from(e.target.files ?? []);
    e.target.value = ""; // permite escolher a mesma foto de novo
    if (arquivos.length === 0) return;
    setUploading(true);
    setError("");
    setInfo("");

    let antes = 0;
    let depois = 0;
    const urls = [];
    for (const original of arquivos) {
      try {
        const { arquivo, original: tamOriginal, final } = await comprimirImagem(original);
        const nome = arquivo.name.replace(/[^a-zA-Z0-9.\-_]/g, "") || "foto";
        const path = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${nome}`;
        const { error: uploadError } = await supabase.storage
          .from("produtos")
          .upload(path, arquivo, { cacheControl: "31536000" });
        if (uploadError) throw new Error(uploadError.message);
        urls.push(supabase.storage.from("produtos").getPublicUrl(path).data.publicUrl);
        antes += tamOriginal;
        depois += final;
      } catch (err) {
        setError(`Erro ao enviar "${original.name}": ${err.message}`);
      }
    }

    if (urls.length) {
      setForm((f) => ({ ...f, imagens: [...f.imagens, ...urls] }));
      setInfo(`Foto otimizada automaticamente: ${formatarTamanho(antes)} → ${formatarTamanho(depois)}.`);
    }
    setUploading(false);
  };

  const removeImage = (url) => {
    setForm((f) => ({ ...f, imagens: f.imagens.filter((img) => img !== url) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.imagens.length === 0) {
      setError("Adicione pelo menos uma foto do produto.");
      return;
    }

    setSaving(true);
    await onSubmit({
      ...form,
      valor: Number(form.valor),
      passo_kg: Number(form.passo_kg),
      // por kg, cada unidade do carrinho pesa o passo; o frete multiplica pela quantidade
      peso_kg: form.venda_por_kg ? Number(form.passo_kg) : Number(form.peso_kg),
      altura_cm: Number(form.altura_cm),
      largura_cm: Number(form.largura_cm),
      comprimento_cm: Number(form.comprimento_cm),
    });
    setSaving(false);
  };

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-5">
      <div>
        <label className="text-sm font-medium text-primary">Nome do produto</label>
        <input
          required
          name="produto"
          value={form.produto}
          onChange={handleChange}
          className="mt-1 w-full rounded-lg border border-cardBorder bg-white px-4 py-2.5 outline-none focus:border-gold"
        />
      </div>

      <div>
        <label className="text-sm font-medium text-primary">Descrição curta</label>
        <input
          name="shortdescription"
          value={form.shortdescription}
          onChange={handleChange}
          placeholder='Ex: "Queijo premiado na França em 2023"'
          className="mt-1 w-full rounded-lg border border-cardBorder bg-white px-4 py-2.5 outline-none focus:border-gold"
        />
      </div>

      <div>
        <label className="text-sm font-medium text-primary">Categoria</label>
        <select
          name="categoria"
          value={form.categoria}
          onChange={handleChange}
          className="mt-1 w-48 rounded-lg border border-cardBorder bg-white px-4 py-2.5 outline-none focus:border-gold"
        >
          {CATEGORIAS.map((c) => (
            <option key={c.valor} value={c.valor}>{c.rotulo}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-sm font-medium text-primary">{form.venda_por_kg ? "Preço por kg (R$)" : "Preço (R$)"}</label>
        <input
          required
          type="number"
          step="0.01"
          min="0"
          name="valor"
          value={form.valor}
          onChange={handleChange}
          className="mt-1 w-40 rounded-lg border border-cardBorder bg-white px-4 py-2.5 outline-none focus:border-gold"
        />
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm text-primary">
          <input type="checkbox" name="venda_por_kg" checked={form.venda_por_kg} onChange={handleChange} />
          Vendido por quilo (queijo de peça)
        </label>
        {form.venda_por_kg && (
          <div className="mt-2 flex items-center gap-2 text-sm text-primary">
            O cliente compra de
            <select
              name="passo_kg"
              value={form.passo_kg}
              onChange={handleChange}
              className="rounded-lg border border-cardBorder bg-white px-3 py-1.5 outline-none focus:border-gold"
            >
              <option value="0.25">250 g</option>
              <option value="0.5">500 g</option>
              <option value="1">1 kg</option>
            </select>
            em {Number(form.passo_kg) < 1 ? `${Number(form.passo_kg) * 1000} g` : "1 kg"}. O preço acima é o do kg.
          </div>
        )}
      </div>

      <div>
        <label className="text-sm font-medium text-primary">Peso e dimensões (para o frete)</label>
        <p className="mb-2 text-xs text-primary/70">
          Da embalagem já pronta para envio. Afeta direto o valor do frete calculado.
        </p>
        <div className="grid grid-cols-4 gap-3">
          <div>
            <label className="text-xs text-primary/70">Peso (kg)</label>
            <input
              required type="number" step="0.01" min="0.01" disabled={form.venda_por_kg}
              name="peso_kg" value={form.venda_por_kg ? form.passo_kg : form.peso_kg} onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-cardBorder bg-white px-3 py-2 outline-none focus:border-gold"
            />
          </div>
          <div>
            <label className="text-xs text-primary/70">Altura (cm)</label>
            <input
              required type="number" step="1" min="2"
              name="altura_cm" value={form.altura_cm} onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-cardBorder bg-white px-3 py-2 outline-none focus:border-gold"
            />
          </div>
          <div>
            <label className="text-xs text-primary/70">Largura (cm)</label>
            <input
              required type="number" step="1" min="2"
              name="largura_cm" value={form.largura_cm} onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-cardBorder bg-white px-3 py-2 outline-none focus:border-gold"
            />
          </div>
          <div>
            <label className="text-xs text-primary/70">Comprimento (cm)</label>
            <input
              required type="number" step="1" min="2"
              name="comprimento_cm" value={form.comprimento_cm} onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-cardBorder bg-white px-3 py-2 outline-none focus:border-gold"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="text-sm font-medium text-primary">Fotos</label>
        <div className="mt-2 flex flex-wrap gap-3">
          {form.imagens.map((img) => (
            <div key={img} className="relative h-20 w-20 overflow-hidden rounded-lg border border-cardBorder">
              <Image src={img} alt="Foto do produto" fill sizes="80px" className="object-cover" />
              <button
                type="button"
                onClick={() => removeImage(img)}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary/90 text-xs text-cream"
              >
                <FontAwesomeIcon icon={faTrash} />
              </button>
            </div>
          ))}
          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-cardBorder text-primary/70 hover:border-gold hover:text-terracotta">
            {uploading ? <FontAwesomeIcon icon={faSpinner} className="animate-spin" /> : <FontAwesomeIcon icon={faUpload} />}
            <span className="text-xs">{uploading ? "Otimizando..." : "Adicionar"}</span>
            <input type="file" accept="image/*" multiple onChange={handleUpload} disabled={uploading} className="hidden" />
          </label>
        </div>
        <p className="mt-2 text-xs text-primary/70">
          Pode enviar a foto direto da câmera: o site reduz o tamanho sozinho. A primeira foto é a capa.
        </p>
        {info && <p className="mt-1 text-xs text-olive" role="status">{info}</p>}
      </div>

      <label className="flex items-center gap-2 text-sm text-primary">
        <input type="checkbox" name="ativo" checked={form.ativo} onChange={handleChange} />
        Produto ativo (visível na loja)
      </label>

      {error && <p className="text-sm text-terracotta">{error}</p>}

      <button type="submit" disabled={saving || uploading} className="btn-primary self-start disabled:opacity-60">
        {saving ? "Salvando..." : submitLabel}
      </button>
    </form>
  );
}
