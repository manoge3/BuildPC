import BuildPC from '../../buildpc';
import { base, title, categories } from '../../../lib/core';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
type Props = { params: Promise<{ id: string }> };
async function product({ params }: Props) {
  const { id } = await params;
  return base.find((p) => p.id === id) ?? notFound();
}
export async function generateMetadata(input: Props) {
  const p = await product(input),
    name = title(p) + ' | BuildPC',
    url = '/produto/' + p.id;
  const description = [categories[p.cat], ...Object.entries(p.spec).map(([k, v]) => k + ' ' + v)]
    .join(' · ')
    .slice(0, 156);
  return {
    title: name,
    description,
    alternates: { canonical: url },
    openGraph: { title: name, description, url },
  };
}
export default async function Page(input: Props) {
  const p = await product(input);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: title(p),
    category: categories[p.cat],
    brand: { '@type': 'Brand', name: p.brand },
    additionalProperty: Object.entries(p.spec).map(([name, value]) => ({
      '@type': 'PropertyValue',
      name,
      value,
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        nonce={(await headers()).get('x-nonce') ?? undefined}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      <BuildPC initialRoute={{ p: 'produto', id: p.id }} />
    </>
  );
}
