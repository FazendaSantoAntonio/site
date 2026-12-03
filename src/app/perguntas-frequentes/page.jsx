import Link from "next/link";
import JsonLd from "../components/JsonLd";
import { NEGOCIO, SITE_URL, metaPagina } from "../../lib/site";

export const metadata = metaPagina({
  titulo: "Perguntas frequentes sobre o queijo artesanal de Alagoa",
  descricao:
    "Respostas diretas sobre o queijo da Fazenda Santo Antônio: leite cru, prêmios, como comprar, frete pelos Correios, retirada em Alagoa e São Lourenço, pagamento e como armazenar.",
  caminho: "/perguntas-frequentes",
});

// Respostas curtas e diretas (boas para Google e para assistentes de IA).
// Só traz o que o site já afirma; o cliente revisa os textos.
const perguntas = [
  {
    p: "Onde é produzido o queijo da Fazenda Santo Antônio?",
    r: "Na Fazenda Santo Antônio, em Alagoa, Minas Gerais, nas Terras Altas da Mantiqueira. A fazenda fica na Estrada Alagoa–Itamonte, KM 2, Bairro Prateado, CEP 37458-000.",
  },
  {
    p: "Os queijos são artesanais e feitos com leite cru?",
    r: "Sim. São queijos artesanais produzidos com leite cru, com tradição de família: o produtor Marcos faz queijo há mais de 30 anos, seguindo uma história que começou com o avô dele.",
  },
  {
    p: "Quais prêmios o queijo já ganhou?",
    r: "O queijo da Fazenda Santo Antônio tem medalhas no Prêmio Queijo Brasil (2018 e 2019), no Concours Mondial du Fromage, na França (2020/21 e 2023), e no Super Concurso Mundial do Queijo Brasil (2021). A lista completa está na página Quem Somos.",
    link: { href: "/quem-somos", rotulo: "Ver nossas conquistas" },
  },
  {
    p: "Como comprar queijo artesanal da Fazenda Santo Antônio online?",
    r: "Escolha os produtos na loja, adicione ao carrinho, crie sua conta, informe o endereço e finalize o pedido. Se preferir, é possível combinar a compra direto pelo WhatsApp.",
    link: { href: "/#produtos", rotulo: "Ver produtos" },
  },
  {
    p: "Vocês entregam em todo o Brasil? Como é calculado o frete?",
    r: "Enviamos pelos Correios, com PAC e SEDEX. O valor e o prazo são calculados automaticamente pelo seu CEP, no carrinho. Pedidos a partir de R$ 1.000,00 têm frete grátis. Se a cotação não aparecer para o seu endereço, chame a gente no WhatsApp.",
  },
  {
    p: "Posso retirar o pedido pessoalmente? Onde?",
    r: "Sim, sem frete, em dois lugares: na Fazenda Santo Antônio (Estrada Alagoa–Itamonte, KM 2, Bairro Prateado, Alagoa/MG, todos os dias, das 8h às 18h) ou na loja de São Lourenço/MG (Rua Coronel José Justino, 824, Centro, segunda a sábado, das 9h às 18h). Escolha \"Retirar na loja\" e o local ao finalizar o pedido, e combine o horário pelo WhatsApp.",
  },
  {
    p: "Como funciona a venda por quilo?",
    r: "Os queijos de peça são vendidos por peso: o preço da loja é por kg e você escolhe a quantidade de 500 g em 500 g. O peso real da peça pode variar um pouco, e o valor final é confirmado no atendimento.",
  },
  {
    p: "Quais são as formas de pagamento?",
    r: "O pagamento é feito por Pix, com QR Code ou código copia e cola. Após o pagamento, enviamos a confirmação do pedido; se quiser agilizar, mande o comprovante pelo WhatsApp.",
  },
  {
    p: "Como armazenar o queijo para manter sabor e textura?",
    r: "Envolva em papel manteiga ou papel alumínio (evite plástico filme) e guarde na parte menos fria da geladeira, entre 4 °C e 8 °C, longe da porta.",
    link: { href: "/blog/armazenar", rotulo: "Ler o guia completo" },
  },
  {
    p: "O que é a Rota do Queijo e do Azeite?",
    r: "É um passeio por Alagoa, a mais alta das Terras Altas da Mantiqueira: visita ao plantio de oliveiras da Fazenda Cauré, almoço mineiro, Cachoeira do Facão e visita à produção de queijos da Fazenda Santo Antônio. O valor é de R$ 200,00 por pessoa.",
    link: { href: "/rota", rotulo: "Conhecer a Rota" },
  },
  {
    p: "Como faço troca ou devolução?",
    r: "As regras estão na nossa política de troca e devolução. Em caso de dúvida, fale com a gente pelo WhatsApp.",
    link: { href: "/politica-de-troca-e-devolucao", rotulo: "Ler a política" },
  },
];

export default function PerguntasFrequentes() {
  return (
    <main className="bg-light py-16 md:py-20">
      <JsonLd
        dados={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "@id": `${SITE_URL}/perguntas-frequentes#faq`,
          mainEntity: perguntas.map(({ p, r }) => ({
            "@type": "Question",
            name: p,
            acceptedAnswer: { "@type": "Answer", text: r },
          })),
        }}
      />
      <div className="container-page max-w-3xl">
        <div className="flex flex-col items-center text-center">
          <span className="eyebrow">Tire suas dúvidas</span>
          <h1 className="section-title mt-2">Perguntas frequentes</h1>
          <p className="mt-4 text-primary/70">
            Tudo o que perguntam sobre o queijo artesanal da Fazenda Santo Antônio, em Alagoa (MG).
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-3">
          {perguntas.map(({ p, r, link }) => (
            <details key={p} className="card-surface group p-5">
              <summary className="cursor-pointer list-none font-display text-lg text-primary marker:hidden">
                {p}
              </summary>
              <p className="mt-3 leading-relaxed text-primary/80">{r}</p>
              {link && (
                <Link href={link.href} className="mt-3 inline-block text-sm font-semibold text-terracotta underline">
                  {link.rotulo}
                </Link>
              )}
            </details>
          ))}
        </div>

        <p className="mt-10 text-center text-sm text-primary/70">
          Não achou o que procurava?{" "}
          <Link
            href={`https://wa.me/${NEGOCIO.whatsapp}`}
            target="_blank"
            className="font-semibold text-terracotta underline"
          >
            Fale no WhatsApp
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
