import '@fontsource-variable/inter';
import '@fontsource-variable/archivo/standard.css';
import './globals.css';
import './workshop.css';
import './studio.css';
export const metadata = {
  title: 'BuildPC • Planeje seu próximo PC',
  description: 'Pesquise hardware, acompanhe preços em reais e planeje sua montagem.',
  metadataBase: new URL('https://buildpc-liard.vercel.app'),
  robots: { index: process.env.VERCEL_ENV === 'production', follow: true },
};
export const viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
