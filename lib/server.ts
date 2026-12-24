import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
export async function db() {
  const jar = await cookies();
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (rows) =>
        rows.forEach(({ name, value, options }) =>
          jar.set(name, value, {
            ...options,
            secure: process.env.VERCEL === '1',
            httpOnly: true,
            sameSite: 'lax',
          }),
        ),
    },
    global: { fetch: (url, opts) => fetch(url, { ...opts, signal: AbortSignal.timeout(6500) }) },
  });
}
export function safe(r: Request) {
  return (
    r.headers.get('content-type')?.startsWith('application/json') &&
    r.headers.get('origin') === new URL(r.url).origin &&
    Number(r.headers.get('content-length') ?? 0) < 500000
  );
}
export const fail = (status = 400) => Response.json({ error: true }, { status });
