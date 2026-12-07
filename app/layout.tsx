import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Providers from '@/components/Providers';
import BottomNav from '@/components/BottomNav';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Multi Trading | Web3 & Multi-Asset Investment',
  description: 'Platform investasi & trading Web3 Crypto, Koin Dev Four.meme, dan Saham Global',
  manifest: '/manifest.json'
};

export const viewport: Viewport = {
  themeColor: '#0B0E11',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="dark">
      <body className={`${inter.className} bg-[#050709] text-white antialiased`}>
        <Providers>
          <div className="mx-auto min-h-screen max-w-md bg-[#0B0E11] shadow-2xl border-x border-gray-800/60 pb-24 relative">
            {children}
            <BottomNav />
          </div>
        </Providers>
      </body>
    </html>
  );
}

