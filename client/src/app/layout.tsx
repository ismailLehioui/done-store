import 'bootstrap/dist/css/bootstrap.min.css'
import 'remixicon/fonts/remixicon.css'
import Providers from '@/lib/Providers'
import './globals.css'
import type { Metadata } from 'next'
import { Roboto_Condensed } from 'next/font/google'

// Dashboard font, self-hosted by Next (no render-blocking Google Fonts request). Public pages use Inter (PublicFont).
const robotoCondensed = Roboto_Condensed({
  subsets: ['latin'],
  weight: ['300', '400', '700'],
  display: 'swap',
  variable: '--font-dashboard',
})

export const metadata: Metadata = {
  title: 'DONE TECH',
  description: 'DONE TECH - Vente, échange, accessoires, réparation de smartphones, tablettes, PC et Mac',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr">
      <body className={robotoCondensed.variable}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
