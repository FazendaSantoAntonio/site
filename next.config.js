/** @type {import('next').NextConfig} */
const nextConfig = {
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
