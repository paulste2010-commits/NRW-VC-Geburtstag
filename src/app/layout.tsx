// Root Layout
import type { Metadata, Viewport } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import './globals.css'
import { ToastProvider } from '@/components/ui/Toast'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'SKY VC Geburtstage',
  description: 'Offizielle Geburtstagsliste für den SKY VC Discord Server',
  keywords: ['Discord', 'Geburtstage', 'SKY VC', 'Community'],
  authors: [{ name: 'SKY VC' }],
  openGraph: {
    title: 'SKY VC Geburtstage',
    description: 'Offizielle Geburtstagsliste für den SKY VC Discord Server',
    type: 'website',
    locale: 'de_DE',
    siteName: 'SKY VC',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport: Viewport = {
  themeColor: '#1a1a2e',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="de" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="font-sans min-h-screen bg-nrw-bg-primary text-nrw-text-primary">
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  )
}