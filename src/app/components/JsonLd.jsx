// Dados estruturados (schema.org) em JSON-LD. O "<" é escapado para o conteúdo
// nunca conseguir fechar a tag <script>.
export default function JsonLd({ dados }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, "\\u003c") }}
    />
  );
}
