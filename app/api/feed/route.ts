import { publicFeed } from '../../../lib/validation';
import { base } from '../../../lib/core';

import { createHash } from 'node:crypto';
const content = JSON.stringify(publicFeed.parse(base));
const etag = '"' + createHash('sha256').update(content).digest('base64url') + '"';
export function GET(request: Request) {
  const headers = {
    'Cache-Control': 'public,max-age=0,s-maxage=60,must-revalidate',
    ETag: etag,
    'Content-Type': 'application/json',
  };
  if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
  return new Response(content, { headers });
}
