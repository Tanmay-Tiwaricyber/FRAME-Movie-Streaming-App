import type { Metadata, Viewport } from 'next';
import './globals.css';
import './remote.css';
import './letterboxd.css';
import './jiohotstar.css';
import { Shell } from '@/components/Shell';
export const metadata: Metadata = {
  title: 'FRAME — Stream Films, Series & Anime',
  description: 'A premium streaming catalog for films, series and anime.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/frame-logo.jpg', apple: '/frame-logo.jpg' },
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'FRAME' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0b0e14' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body><Shell>{children}</Shell></body></html>; }
