import { notFound } from "next/navigation";
import DetalheProduto from "../../components/DetalheProduto";
import JsonLd from "../../components/JsonLd";
import { rotuloCategoria } from "../../../lib/categorias";
import { NEGOCIO, SITE_URL, idCurtoDoSlug, metaPagina, produtosAtivos, slugProduto, urlProduto } from "../../../lib/site";

export const revalidate = 3600;

async function acharProduto(slug) {
  const curto = idCurtoDoSlug(slug);
  const produtos = await produtosAtivos();
  return produtos.find((p) => String(p.id).startsWith(curto)) ?? null;
}

export async function generateStaticParams() {
  const produtos = await produtosAtivos();
  return produtos.map((p) => ({ slug: slugProduto(p) }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await acharProduto(slug);
  if (!p) return { title: "Produto não encontrado", robots: { index: false } };

  const descricao =
    (p.shortdescription || "").trim() ||
    `${p.produto}, produto artesanal da Fazenda Santo Antônio, em Alagoa (MG).`;
  return metaPagina({
    titulo: `${p.produto} | Comprar online`,
    descricao: descricao.length > 160 ? `${descricao.slice(0, 157)}...` : descricao,
    caminho: urlProduto(p),
    imagem: p.imagens?.[0] || "/og.jpg",
    tipo: "website",
  });
}

export default async function PaginaProduto({ params }) {
  const { slug } = await params;
  const produto = await acharProduto(slug);
  if (!produto) notFound();

  // slug desatualizado (nome mudou): o canonical já aponta para o certo
  const url = `${SITE_URL}${urlProduto(produto)}`;
  const preco = Number(produto.valor);

  const oferta = {
    "@type": "Offer",
    url,
    priceCurrency: "BRL",
    price: preco.toFixed(2),
    availability: "https://schema.org/InStock",
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@id": `${SITE_URL}/#negocio` },
    ...(produto.venda_por_kg
      ? {
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: preco.toFixed(2),
            priceCurrency: "BRL",
            referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "KGM" },
          },
        }
      : {}),
  };

  const dadosProduto = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: produto.produto,
    description: produto.shortdescription || undefined,
    image: (produto.imagens || []).slice(0, 5),
    sku: String(produto.id),
    category: rotuloCategoria(produto.categoria),
    brand: { "@type": "Brand", name: NEGOCIO.nome },
    offers: oferta,
  };

  const migalhas = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Produtos", item: `${SITE_URL}/#produtos` },
      { "@type": "ListItem", position: 3, name: produto.produto, item: url },
    ],
  };

  return (
    <>
      <JsonLd dados={dadosProduto} />
      <JsonLd dados={migalhas} />
      <DetalheProduto produto={produto} />
    </>
  );
}
