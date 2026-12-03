import { SITE_URL } from "../lib/site";

// Áreas privadas ou sem valor para busca ficam fora do índice.
export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/carrinho", "/conta", "/entrar", "/cadastro", "/recuperar-senha", "/nova-senha", "/detalhes"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
