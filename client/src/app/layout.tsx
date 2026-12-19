import 'remixicon/fonts/remixicon.css'
import Providers from '@/lib/Providers'
import './globals.css'
import type { Metadata } from 'next'
// One font for the whole app (public site and dashboard): Inter, self-hosted by Next.
import { shopFont } from '@/utils/fonts'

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
      <body className={shopFont.variable}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
