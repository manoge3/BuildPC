import { db, fail, safe } from '../../../lib/server';
import { z } from 'zod';
export async function POST(r: Request) {
  if (!safe(r)) return fail(403);
  try {
    const supa = await db(),
      body = await r.json();
    if (body.action === 'logout') {
      const { error } = await supa.auth.signOut({ scope: 'local' });
      return error ? fail(503) : Response.json({ ok: true });
    }
    const { action, ...credentials } = z
      .object({ action: z.enum(['login', 'signup']), email: z.email(), password: z.string().min(8).max(128) })
      .parse(body);
    const { data, error } = await (action === 'signup'
      ? supa.auth.signUp(credentials)
      : supa.auth.signInWithPassword(credentials));
    return error ? fail(error.status === 429 ? 429 : 400) : Response.json({ confirm: !data.session });
  } catch {
    return fail(503);
  }
}
