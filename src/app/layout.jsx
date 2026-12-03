import Footer from './components/Footer'
import WhatsAppFlutuante from './components/WhatsAppFlutuante'
import CarrinhoToast from './components/CarrinhoToast'
import NavBar from './components/NavBar'
import '../app/styles/globals.css'
import '@fortawesome/fontawesome-svg-core/styles.css'
import { config } from '@fortawesome/fontawesome-svg-core'
import localFont from 'next/font/local'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import JsonLd from './components/JsonLd'
import Analytics from './components/Analytics'
import { NEGOCIO, PREMIOS, SITE_URL } from '../lib/site'

config.autoAddCss = false

// Fontes hospedadas no próprio projeto (src/app/fonts): o build não depende do
// Google Fonts, que às vezes dá timeout na Vercel e derruba o deploy.
const display = localFont({
  src: [
    { path: './fonts/fraunces-latin-wght-normal.woff2', style: 'normal' },
    { path: './fonts/fraunces-latin-wght-italic.woff2', style: 'italic' },
  ],
  weight: '100 900',
  display: 'swap',
  variable: '--font-display',
})
const sans = localFont({
  src: './fonts/inter-latin-wght-normal.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-sans',
})

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Queijo Artesanal de Minas | Fazenda Santo Antônio, Alagoa MG',
    template: '%s | Queijo Fazenda Santo Antônio',
  },
  description:
    'Queijos artesanais de leite cru premiados na França e no Brasil, direto do produtor em Alagoa (MG), nas Terras Altas da Mantiqueira. Compre online e receba em todo o Brasil.',
  applicationName: NEGOCIO.nome,
  // canonical e og:url são definidos por página (herdar da raiz apontaria tudo para a home)
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: NEGOCIO.nome,
    title: 'Queijo Artesanal de Minas | Fazenda Santo Antônio',
    description:
      'Queijos artesanais de leite cru premiados na França e no Brasil, direto do produtor em Alagoa (MG).',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'Queijos artesanais da Fazenda Santo Antônio' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Queijo Artesanal de Minas | Fazenda Santo Antônio',
    description: 'Queijos artesanais de leite cru premiados na França e no Brasil, direto do produtor.',
    images: ['/og.jpg'],
  },
  robots: { index: true, follow: true },
}

// Quem é o negócio, para o Google e para as IAs (schema.org)
const fazenda = {
  '@type': ['Store', 'LocalBusiness'],
  '@id': `${SITE_URL}/#negocio`,
  name: NEGOCIO.nome,
  alternateName: NEGOCIO.nomeCurto,
  description: NEGOCIO.descricao,
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  image: `${SITE_URL}/og.jpg`,
  telephone: NEGOCIO.telefone,
  priceRange: '$$',
  address: {
    '@type': 'PostalAddress',
    streetAddress: NEGOCIO.endereco.rua,
    addressLocality: NEGOCIO.endereco.cidade,
    addressRegion: NEGOCIO.endereco.estado,
    postalCode: NEGOCIO.endereco.cep,
    addressCountry: NEGOCIO.endereco.pais,
  },
  areaServed: { '@type': 'Country', name: 'Brasil' },
  sameAs: NEGOCIO.redes,
  award: PREMIOS,
  knowsAbout: ['queijo artesanal', 'queijo de leite cru', 'queijos de Minas Gerais', 'Terras Altas da Mantiqueira'],
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    opens: '08:00',
    closes: '18:00',
  },
  location: { '@id': `${SITE_URL}/#loja-sao-lourenco` },
}

// Loja física em São Lourenço (compras e retirada de pedidos)
const lojaSaoLourenco = {
  '@type': 'Store',
  '@id': `${SITE_URL}/#loja-sao-lourenco`,
  name: `${NEGOCIO.nome} — Loja São Lourenço`,
  url: SITE_URL,
  image: `${SITE_URL}/og.jpg`,
  telephone: NEGOCIO.telefone,
  parentOrganization: { '@id': `${SITE_URL}/#negocio` },
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Rua Coronel José Justino, 824, Centro',
    addressLocality: 'São Lourenço',
    addressRegion: 'MG',
    postalCode: '37470-000',
    addressCountry: 'BR',
  },
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    opens: '09:00',
    closes: '18:00',
  },
}

const dadosDoNegocio = { '@context': 'https://schema.org', '@graph': [fazenda, lojaSaoLourenco] }

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" style={{ colorScheme: 'light' }}>
      <head>
        <meta name="color-scheme" content="light" />
        <meta name="theme-color" content="#2A1B14" />
        <JsonLd dados={dadosDoNegocio} />
      </head>
      <body
        className={`${display.variable} ${sans.variable} min-h-screen bg-light font-sans text-primary`}
      >
        <AuthProvider>
          <CartProvider>
            <NavBar />
            {children}
            <Footer />
            <WhatsAppFlutuante />
            <CarrinhoToast />
            <Analytics />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
