import BuildPC from './buildpc';

type Query = Record<string, string | string[] | undefined>;
// Render the requested public view on first paint, before reading private plans in the browser.
export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const params = await searchParams;
  const route: Record<string, string> = {};
  for (const name of ['p', 'q', 'id', 'cat', 'brand', 'condition', 'max', 'multi', 'sort', 'demo']) {
    const val = params[name];
    if (typeof val === 'string') route[name] = val.slice(0, 200);
  }
  return <BuildPC initialRoute={route} />;
}
