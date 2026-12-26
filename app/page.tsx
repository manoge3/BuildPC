import BuildPC from './buildpc';

type Query = Record<string, string | string[] | undefined>;
// Render the requested public view on first paint, before reading private plans in the browser.
export async function generateMetadata({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const index = process.env.VERCEL_ENV === 'production' && !Object.keys(q).length;
  return {
    robots: { index, follow: !q.demo },
    alternates: { canonical: '/' },
    openGraph: {
      title: 'BuildPC · Compare peças e monte seu PC',
      description: 'Compare preços em reais, confira soquetes e planeje seus upgrades.',
      url: '/',
      images: ['/assembly-fans.webp'],
    },
  };
}
export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const params = await searchParams;
  const route: Record<string, string> = {};
  for (const name of [
    'p',
    'q',
    'id',
    'cat',
    'brand',
    'condition',
    'max',
    'multi',
    'sort',
    'demo',
    'fav',
    'filtros',
    'pag',
    'uso',
    'pay',
    'min',
    'loja',
    'game',
  ]) {
    const val = params[name];
    if (typeof val === 'string') route[name] = val.slice(0, name === 'filtros' ? 1800 : 200);
  }
  return <BuildPC initialRoute={route} />;
}
