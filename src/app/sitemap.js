import { SITE_URL, produtosAtivos, urlProduto } from "../lib/site";

export const revalidate = 3600;

const paginas = [
  { caminho: "/", prioridade: 1, freq: "weekly" },
  { caminho: "/quem-somos", prioridade: 0.8, freq: "monthly" },
  { caminho: "/rota", prioridade: 0.8, freq: "monthly" },
  { caminho: "/perguntas-frequentes", prioridade: 0.8, freq: "monthly" },
  { caminho: "/fale-conosco", prioridade: 0.6, freq: "yearly" },
  { caminho: "/blog/armazenar", prioridade: 0.5, freq: "yearly" },
  { caminho: "/blog/combinacoes", prioridade: 0.5, freq: "yearly" },
  { caminho: "/blog/harmonizacao", prioridade: 0.5, freq: "yearly" },
  { caminho: "/politica-de-privacidade", prioridade: 0.2, freq: "yearly" },
  { caminho: "/politica-de-troca-e-devolucao", prioridade: 0.2, freq: "yearly" },
];

export default async function sitemap() {
  const produtos = await produtosAtivos();
  return [
    ...paginas.map((p) => ({
      url: `${SITE_URL}${p.caminho}`,
      changeFrequency: p.freq,
      priority: p.prioridade,
    })),
    ...produtos.map((p) => ({
      url: `${SITE_URL}${urlProduto(p)}`,
      lastModified: p.created_at ? new Date(p.created_at) : undefined,
      changeFrequency: "weekly",
      priority: 0.9,
    })),
  ];
}
