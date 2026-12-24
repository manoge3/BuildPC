import { db, fail, safe } from '../../../lib/server';
import { state } from '../../../lib/validation';
export async function GET() {
  try {
    const supa = await db(),
      {
        data: { user },
        error,
      } = await supa.auth.getUser();
    if (!user)
      return error && error.name !== 'AuthSessionMissingError' ? fail(401) : Response.json({ user: null });
    const { data, error: e } = await supa
      .from('plans')
      .select('data,version')
      .eq('owner', user.id)
      .maybeSingle();
    if (e) return fail(503);
    return Response.json(
      {
        user: user.email,
        id: user.id,
        plan: data ? state.parse(data.data) : null,
        version: data?.version ?? 0,
      },
      { headers: { 'Cache-Control': 'private,no-store' } },
    );
  } catch {
    return fail(503);
  }
}
export async function PUT(r: Request) {
  if (!safe(r)) return fail(403);
  try {
    const supa = await db(),
      {
        data: { user },
      } = await supa.auth.getUser();
    if (!user) return fail(401);
    const { version, plan, id } = await r.json();
    if (!Number.isSafeInteger(version) || id !== user.id) return fail(400);
    const row = {
      owner: user.id,
      data: state.parse(plan),
      version: version + 1,
      changed_at: new Date().toISOString(),
    };
    const table = supa.from('plans');
    const { data, error } = await (
      version ? table.update(row).eq('owner', user.id).eq('version', version) : table.insert(row)
    )
      .select('version')
      .maybeSingle();
    return data && !error ? Response.json(data) : fail(409);
  } catch {
    return fail();
  }
}
