import { base } from '../lib/core';
export default function sitemap() {
  const root = 'https://buildpc-liard.vercel.app';
  return [{ url: root + '/' }, ...base.map((p) => ({ url: root + '/produto/' + p.id }))];
}
