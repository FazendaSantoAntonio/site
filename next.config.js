/** @type {import('next').NextConfig} */
// Cabeçalhos de segurança em todas as páginas
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" }, // ninguém embute o site em iframe (clickjacking)
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

// Content-Security-Policy em modo SÓ-RELATÓRIO: nada é bloqueado; as violações
// vão para /api/csp-report (logs da Vercel). Depois de uns dias sem violações
// legítimas, troque a chave por "Content-Security-Policy" para passar a bloquear.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://www.google-analytics.com https://www.googletagmanager.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.pagar.me https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com",
  "frame-src https://challenges.cloudflare.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "report-uri /api/csp-report",
].join("; ");
securityHeaders.push({ key: "Content-Security-Policy-Report-Only", value: csp });

const nextConfig = {
  // o blog antigo usava /Blog/... (maiúsculo): redireciona para a URL minúscula
  async redirects() {
    return [{ source: "/Blog/:path*", destination: "/blog/:path*", permanent: true }];
  },
  async headers() {
    // páginas privadas ou sem valor para busca: não indexar
    const semIndice = ["/admin/:path*", "/carrinho", "/conta", "/entrar", "/cadastro", "/recuperar-senha", "/nova-senha", "/detalhes"].map(
      (source) => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] })
    );
    return [{ source: "/:path*", headers: securityHeaders }, ...semIndice];
  },
  images: {
    // Desliga a otimização de imagens da Vercel (o plano free limita as
    // "Transformations" e quebra o site ao estourar). As imagens são
    // servidas como estão, então mantenha-as já comprimidas.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

module.exports = nextConfig;
