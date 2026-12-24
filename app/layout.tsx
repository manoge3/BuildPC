import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import './globals.css';
export const metadata = {
  title: 'BuildPC • Planeje seu próximo PC',
  description: 'Pesquise hardware, acompanhe preços em reais e planeje sua montagem.',
  robots: { index: false, follow: false },
};
export const viewport = {
  themeColor: '#0a0d11',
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
