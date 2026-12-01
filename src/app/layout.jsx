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
  title: 'Queijo Fazenda Santo Antônio | Queijos Artesanais Premiados',
  description:
    'Queijos artesanais premiados na França, produzidos na Fazenda Santo Antônio, em Alagoa (MG). Tradição de família, leite cru e sabor que conquistou o mundo.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="pt-br" style={{ colorScheme: 'light' }}>
      <head>
        <meta name="color-scheme" content="light" />
        <meta name="theme-color" content="#2A1B14" />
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
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
