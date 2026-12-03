// Dados públicos do negócio, usados em SEO (metadata, sitemap, schema.org, llms.txt).
// Mantenha aqui: trocar um dado (telefone, endereço...) atualiza o site todo.
export const SITE_URL = "https://www.queijofazendasantoantonio.com.br";

export const NEGOCIO = {
  nome: "Queijo Fazenda Santo Antônio",
  nomeCurto: "Fazenda Santo Antônio",
  descricao:
    "Queijos artesanais de leite cru, premiados no Brasil e na França, produzidos há mais de 30 anos em Alagoa, nas Terras Altas da Mantiqueira (MG). Entrega para todo o Brasil pelos Correios.",
  telefone: "+55 35 99864-7172",
  whatsapp: "5535998647172",
  endereco: {
    rua: "Estrada Alagoa–Itamonte, KM 2, Bairro Prateado",
    cidade: "Alagoa",
    estado: "MG",
    cep: "37458-000",
    pais: "BR",
  },
  redes: [
    "https://www.instagram.com/queijofazendasantoantonio/",
    "https://www.facebook.com/queijofazendasantoantonio",
  ],
};

// Onde o cliente pode retirar o pedido (o carrinho, o servidor e o site usam esta lista)
export const PONTOS_RETIRADA = [
  {
    id: "fazenda",
    nome: "Fazenda Santo Antônio (Alagoa)",
    rotulo: "Fazenda Santo Antônio, em Alagoa/MG",
    endereco: "Estrada Alagoa–Itamonte, KM 2, Bairro Prateado, Alagoa/MG",
  },
  {
    id: "sao-lourenco",
    nome: "Loja de São Lourenço",
    rotulo: "Loja de São Lourenço/MG",
    endereco: "Rua Coronel José Justino, 824, Centro, São Lourenço/MG",
    horario: "segunda a sábado, das 9h às 18h",
  },
];

export const pontoRetirada = (id) => PONTOS_RETIRADA.find((p) => p.id === id) ?? null;

// Premiações (a mesma lista da página Quem Somos)
export const PREMIOS = [
  "Prêmio Queijo Brasil 2018 (São Paulo): 3 medalhas de ouro",
  "Prêmio Queijo Brasil 2019 (Araxá): 2 pratas e 1 bronze",
  "Prêmio Queijo Brasil 2019 (São Paulo): 2 ouros e 1 prata",
  "Concours Mondial du Fromage 2020/21 (França): medalha de bronze",
  "Super Concurso Mundial do Queijo Brasil 2021: 3 medalhas",
  "Concours Mondial du Fromage 2023 (França): 2 pratas e 1 bronze",
];

const semAcento = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");

// "Queijo Artesanal Tradicional de Alagoa" + id -> "queijo-artesanal-tradicional-de-alagoa-1a2b3c4d"
export function slugProduto(produto) {
  const base = semAcento(produto.produto || "produto")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
  return `${base}-${String(produto.id).slice(0, 8)}`;
}

// o final do slug é o começo do id: serve para achar o produto
export const idCurtoDoSlug = (slug) => String(slug).split("-").pop();

export const urlProduto = (produto) => `/produtos/${slugProduto(produto)}`;

// Produtos ativos, lidos no servidor com a chave pública (a política de RLS
// só deixa ver os ativos). Usado pelo sitemap e pelas páginas de produto.
export async function produtosAtivos() {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!base || !key) return [];
  try {
    const res = await fetch(
      `${base}/rest/v1/produtos?select=*&ativo=eq.true&order=produto.asc`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, next: { revalidate: 3600 } }
    );
    if (!res.ok) return [];
    const dados = await res.json();
    return Array.isArray(dados) ? dados : [];
  } catch {
    return [];
  }
}

// Metadata completa de uma página. O Next NÃO mescla o openGraph da raiz com o
// da página (o objeto é substituído), por isso cada página monta o seu inteiro.
export function metaPagina({ titulo, descricao, caminho, imagem = "/og.jpg", tipo = "website", noindex = false }) {
  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: caminho },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: tipo,
      locale: "pt_BR",
      siteName: NEGOCIO.nome,
      url: caminho,
      title: titulo,
      description: descricao,
      images: [{ url: imagem, alt: titulo }],
    },
    twitter: { card: "summary_large_image", title: titulo, description: descricao, images: [imagem] },
  };
}
