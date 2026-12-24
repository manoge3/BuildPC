'use client';
import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  UserRound,
  House,
  Compass,
  Bookmark,
  Gamepad2,
  Box,
  X,
  ArrowLeft,
  ArrowRight,
  GitCompareArrows,
  Check,
} from 'lucide-react';
import {
  base,
  initial,
  merge,
  reconcile,
  snapshot,
  updated,
  stamp,
  type State,
  type Product,
  type Item,
  type List,
} from '../lib/core';
import { C, Head, type Route } from './context';
import { Home, Explore, Detail, Compare, Radar } from './shop';
import { Plans, Lab, Guides } from './plans';
import { readCatalog, type Revision } from '../lib/catalog-client';
import { Inbox } from './inbox';
const nav = [
  ['inicio', 'Início', House],
  ['explorar', 'Explorar', Compass],
  ['lista', 'Minha Lista', Bookmark],
  ['montar', 'Montar PC', Box],
  ['fps', 'FPS Lab', Gamepad2],
] as const;
const secondary = [
  ['radar', 'Radar de mercado'],
  ['ranking', 'Rankings'],
  ['guias', 'Guias'],
  ['importados', 'Importados'],
  ['conta', 'Conta'],
];
const route = () => Object.fromEntries(new URLSearchParams(location.search));
const key = 'buildpc-v1';
function read(k: string): State {
  try {
    const s = JSON.parse(localStorage.getItem(k) ?? 'null');
    return s?.lists?.length ? s : initial();
  } catch {
    return initial();
  }
}
type Session = { user: string; id: string; version: number; plan: State | null };
export default function BuildPC({ initialRoute }: { initialRoute: Route }) {
  const [r, setR] = useState<Route>(initialRoute),
    [ps, setPS] = useState<Product[]>(base),
    [s, set] = useState<State>(initial),
    [previous, prior] = useState<State>(initial),
    [compare, group] = useState<Product[]>([]),
    [toast, tell] = useState(''),
    [session, login] = useState<Session>(),
    [status, sync] = useState('Visitante'),
    [checked, checkedAt] = useState<string>(),
    [refreshing, spin] = useState(false),
    [offline, stale] = useState(false),
    [ready, init] = useState(false);
  const revision = useRef<Revision | undefined>(undefined),
    updating = useRef(false),
    lastCheck = useRef(0);
  const timer = useRef(0),
    busy = useRef(false),
    version = useRef(0),
    pending = useRef<State | null>(null),
    cursor = useRef<State>(s),
    saved = useRef<State>(s);
  const demo = r.demo === '1',
    page = r.p || 'inicio',
    list = s.lists.find((l) => l.id === s.active) ?? s.lists[0];
  function notify(t: string) {
    tell(t);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => tell(''), 3200);
  }
  function go(p: string, args: Route = {}, replace = false) {
    const q: Route = { p, ...args };
    tell('');
    if (demo) q.demo = '1';
    if (!replace) history.replaceState({ ...history.state, y: scrollY }, '');
    history[replace ? 'replaceState' : 'pushState'](
      { ...history.state, bp: true },
      '',
      '?' + new URLSearchParams(q),
    );
    setR(q);
    if (!replace) {
      window.scrollTo({ top: 0 });
      document.querySelector('main')?.focus({ preventScroll: true });
    }
  }
  useEffect(() => {
    let alive = true;
    const params = route(),
      isDemo = params.demo === '1';
    setR(params);
    const guest = read(isDemo ? key + '-demo' : key);
    async function load() {
      let products = base,
        account: Session | undefined,
        failed = false;
      if (isDemo) products = (await import('../lib/demo')).demo();
      else {
        const auth = fetch('/api/sync', { signal: AbortSignal.timeout(10000) })
          .then(async (res) => (res.ok ? res.json() : null))
          .catch(() => null);
        try {
          const result = await readCatalog();
          if (!alive) return;
          revision.current = result;
          products = result.items;
          lastCheck.current = Date.now();
          checkedAt(new Date().toISOString());
        } catch {
          stale(true);
          failed = true;
        }
        account = await auth;
        if (!account) sync('Conta indisponível · modo local');
      }
      if (!alive) return;
      const initialState = account?.user ? (account.plan ?? initial()) : guest;
      if (account?.user) {
        login(account);
        version.current = account.version;
        sync('Sincronizado');
      }
      setPS(products);
      prior(initialState);
      const current = failed ? initialState : reconcile(initialState, products);
      if (!initChanged.current) {
        cursor.current = current;
        set(current);
        saved.current = initialState;
      } else if (account?.user) {
        notify('Alterações salvas como visitante. Mescle na Conta para importá-las.');
        cursor.current = current;
        set(current);
        saved.current = initialState;
      }
      init(true);
    }
    cursor.current = guest;
    set(guest);
    prior(guest);
    load();
    history.scrollRestoration = 'manual';
    function back() {
      setR(route());
      const y = history.state?.y ?? 0;
      requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, y)));
    }
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!document.querySelector('#query')) go('explorar', isDemo ? { demo: '1' } : {});
        setTimeout(() => document.getElementById('query')?.focus(), 40);
      }
    }
    addEventListener('popstate', back);
    addEventListener('keydown', keys);
    return () => {
      alive = false;
      removeEventListener('popstate', back);
      removeEventListener('keydown', keys);
    };
  }, []);
  const initChanged = useRef(false);
  async function refresh(manual = false) {
    if (!ready || demo || updating.current || document.hidden) return;
    if (!manual && Date.now() - lastCheck.current < 60000) return;
    updating.current = true;
    spin(true);
    try {
      const prev = revision.current;
      const next = await readCatalog(prev);
      revision.current = next;
      stale(false);
      lastCheck.current = Date.now();
      checkedAt(new Date().toISOString());
      if (prev !== next) {
        const old = cursor.current;
        const current = reconcile(old, next.items);
        const added = current.alerts.filter((n) => !old.alerts.some((x) => x.key === n.key)).length;
        cursor.current = current;
        set(current);
        setPS(next.items);
        group((selected) => selected.map((p) => next.items.find((x) => x.id === p.id) ?? p));
        if (added) notify(added === 1 ? 'Novo alerta de preço' : added + ' novos alertas de preço');
        else if (manual) notify('Catálogo atualizado');
      } else if (manual) notify('Nenhuma nova coleta na base');
    } catch {
      stale(true);
      if (manual) notify('Falha de conexão. Últimos dados mantidos.');
    } finally {
      updating.current = false;
      spin(false);
    }
  }
  useEffect(() => {
    if (!ready || demo) return;
    const resume = () => void refresh();
    const retry = () => void refresh(true);
    const interval = window.setInterval(resume, 300000);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', resume);
    window.addEventListener('online', retry);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', resume);
      window.removeEventListener('online', retry);
    };
  }, [ready, demo]);
  useEffect(() => {
    if (!ready || demo || session) return;
    function onStorage(e: StorageEvent) {
      if (e.key !== key || !e.newValue) return;
      const next = read(key);
      if (JSON.stringify(next) !== JSON.stringify(cursor.current)) {
        cursor.current = next;
        set(next);
      }
    }
    addEventListener('storage', onStorage);
    return () => removeEventListener('storage', onStorage);
  }, [ready, demo, session]);

  async function flush() {
    if (busy.current || !session) return;
    busy.current = true;
    try {
      while (pending.current) {
        const plan: State = pending.current;
        pending.current = null;
        if (JSON.stringify(plan) === JSON.stringify(saved.current)) continue;
        sync('Salvando…');
        const res = await fetch('/api/sync', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan, id: session.id, version: version.current }),
          keepalive: true,
        });
        if (!res.ok) throw Error();
        version.current = (await res.json()).version;
        saved.current = plan;
        sync('Sincronizado');
      }
    } catch {
      sync('Alterações não sincronizadas. Exporte uma cópia antes de sair.');
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    if (!ready) return;
    if (session) {
      pending.current = s;
      void flush();
    } else
      try {
        localStorage.setItem(demo ? key + '-demo' : key, JSON.stringify(s));
      } catch {
        sync('Armazenamento indisponível');
        notify('Não foi possível salvar neste navegador.');
      }
  }, [ready, s, session, demo]);
  function change(next: State) {
    initChanged.current = true;
    if (!ready && !demo) {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        sync('Falha ao salvar');
      }
    }
    cursor.current = next;
    set(next);
  }
  function edit(patch: Partial<List>) {
    const next = { ...cursor.current.lists.find((x) => x.id === list.id)!, ...patch };
    const baseline = snapshot(next, ps);
    // Editing a budget while offline must not move a saved price cursor backwards.
    if (offline)
      for (const i of next.items) {
        const old = cursor.current.prior[next.id]?.[i.id];
        if (old && old.offer === i.offer && (old.pay ?? 'pix') === (i.pay ?? 'pix'))
          baseline[i.id] = { ...old, qty: i.qty };
      }
    change({
      ...cursor.current,
      lists: cursor.current.lists.map((l) => (l.id === next.id ? next : l)),
      prior: { ...cursor.current.prior, [list.id]: baseline },
    });
  }
  function save(p: Product, patch?: Partial<Item>) {
    const items = cursor.current.lists.find((l) => l.id === list.id)!.items,
      old = items.find((x) => x.id === p.id);
    if (old && !patch) {
      go('lista');
      return;
    }
    edit({
      items: old
        ? items.map((i) => (i === old ? { ...old, ...patch } : i))
        : [...items, { id: p.id, status: 'Quero comprar', qty: 1, ...patch }],
    });
    if (!old || patch?.watch) notify(patch?.watch ? 'Acompanhamento salvo' : 'Salvo em ' + list.name);
  }
  function toggle(p: Product) {
    if (compare.some((x) => x.id === p.id)) group(compare.filter((x) => x.id !== p.id));
    else if (compare[0] && compare[0].cat !== p.cat)
      notify('Escolha a mesma categoria ou limpe a comparação.');
    else if (compare.length === 4) notify('Compare até quatro produtos.');
    else group([...compare, p]);
  }
  const prod = ps.find((x) => x.id === r.id);
  useEffect(() => {
    if (!session) return;
    const guard = (e: BeforeUnloadEvent) => {
      if (busy.current || JSON.stringify(saved.current) !== JSON.stringify(cursor.current)) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    addEventListener('beforeunload', guard);
    return () => removeEventListener('beforeunload', guard);
  }, [session]);
  const account = async (action: string, form?: FormData) => {
    sync('Processando…');
    try {
      const resp = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...(form ? Object.fromEntries(form) : {}) }),
      });
      if (!resp.ok) {
        sync(
          resp.status === 429
            ? 'Limite temporário. Aguarde antes de tentar de novo.'
            : 'Não foi possível acessar. Confira os dados ou a confirmação do e-mail.',
        );
        return;
      }
      if ((await resp.json()).confirm) {
        sync('Confira seu e-mail para confirmar a conta. Depois, entre aqui.');
        return;
      }
      location.reload();
    } catch {
      sync('Falha de conexão. Tente novamente.');
    }
  };
  const activeNav = page === 'produto' ? 'explorar' : page;
  return (
    <C.Provider
      value={{
        s,
        list,
        ps,
        demo,
        r,
        go,
        change,
        edit,
        save,
        toggle,
        compare,
        notify,
        catalog: { checked, refreshing, offline, refresh: () => void refresh(true) },
      }}
    >
      <a className="skip" href="#content">
        Pular para o conteúdo
      </a>
      <header>
        <div className="wrap top">
          <button className="brand" onClick={() => go('inicio')}>
            <img src="/icon.svg" alt="" width="36" height="36" />
            Build<span>PC</span>
          </button>
          <nav aria-label="Principal">
            {nav.map(([p, t, I]) => (
              <button
                key={p}
                className={p === activeNav ? 'on' : ''}
                aria-current={p === activeNav ? 'page' : undefined}
                onClick={() => go(p)}
              >
                <I size={20} />
                {t}
                {p === 'lista' && list.items.length > 0 && <i>{list.items.length}</i>}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <button aria-label="Alertas" className="square" onClick={() => go('alertas')}>
              <Bell size={20} />
              {!!s.alerts.length && <i>{s.alerts.length}</i>}
            </button>
            <button className="btn login" onClick={() => go('conta')}>
              <UserRound size={17} />
              {session ? 'Conta' : 'Entrar'}
            </button>
          </div>
        </div>
      </header>
      {demo && (
        <div className="banner">
          Demonstração · dados fictícios <a href="/">Voltar aos dados reais</a>
        </div>
      )}
      <main className="wrap" id="content" tabIndex={-1} data-ready={ready}>
        {page !== 'inicio' && (!demo || ready) && (
          <div className="crumb">
            <button onClick={() => (history.state?.bp ? history.back() : go('inicio'))}>
              <ArrowLeft size={16} />
              Voltar
            </button>
            <span>
              {demo
                ? 'Catálogo fictício'
                : offline
                  ? 'Consulta salva · sem conexão com o catálogo'
                  : 'Consulta pontual'}{' '}
              · {updated(ps) && stamp(updated(ps))}
            </span>
          </div>
        )}
        {demo && !ready ? (
          <p role="status">Preparando o catálogo de demonstração…</p>
        ) : page === 'inicio' ? (
          <Home previous={previous} offline={offline} />
        ) : page === 'explorar' || page === 'importados' ? (
          <Explore />
        ) : page === 'produto' && prod ? (
          <Detail key={prod.id} p={prod} />
        ) : page === 'comparar' ? (
          <Compare />
        ) : page === 'lista' || page === 'montar' ? (
          <Plans builder={page === 'montar'} />
        ) : page === 'fps' ? (
          <Lab key={list.id + String(ready)} />
        ) : page === 'radar' || page === 'ranking' ? (
          <Radar />
        ) : page === 'guias' ? (
          <Guides />
        ) : page === 'alertas' ? (
          <Inbox />
        ) : page === 'conta' ? (
          <>
            <Head
              title={session ? 'Sua conta' : 'Continuar no BuildPC'}
              sub={
                demo
                  ? 'Sessão de demonstração isolada.'
                  : session?.user ||
                    'Como visitante, suas listas ficam neste navegador. A conta permite sincronizar entre dispositivos.'
              }
            />
            <div className="panel compact stack">
              <p aria-live="polite">{status}</p>
              {!demo && !session && (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    account(
                      ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)?.value || 'login',
                      new FormData(e.currentTarget),
                    );
                  }}
                >
                  <label>
                    E-mail
                    <input required type="email" name="email" autoComplete="email" />
                  </label>
                  <label>
                    Senha · mínimo de 8 caracteres
                    <input
                      required
                      type="password"
                      minLength={8}
                      maxLength={128}
                      autoComplete="current-password"
                      name="password"
                    />
                  </label>
                  <button
                    className="btn primary"
                    disabled={!ready || status === 'Processando…'}
                    value="login"
                  >
                    Entrar
                  </button>
                  <button className="btn" disabled={!ready || status === 'Processando…'} value="signup">
                    Criar conta
                  </button>
                </form>
              )}
              {session && (
                <>
                  <button
                    className="btn"
                    onClick={() => {
                      change(merge(s, read(key)));
                      notify('Listas locais incorporadas. Confira Minha Lista.');
                    }}
                  >
                    Mesclar listas de visitante
                  </button>
                  <button className="btn" disabled={status === 'Salvando…'} onClick={() => account('logout')}>
                    Sair
                  </button>
                </>
              )}
              <a
                className="btn"
                href={'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(s))}
                download="minhas-listas.json"
              >
                Exportar minhas listas
              </a>
            </div>
          </>
        ) : (
          <Head title={ready ? 'Página indisponível' : 'Carregando…'} />
        )}
      </main>
      <footer>
        <div className="wrap">
          <div className="links">
            {secondary.map(([p, t]) => (
              <button key={p} onClick={() => go(p)}>
                {t}
              </button>
            ))}
            <a href={demo ? '/' : '/?demo=1'}>{demo ? 'Dados reais' : 'Experimentar demonstração'}</a>
          </div>
          <p>
            BuildPC · Ilustrações de categorias. Confira preço, estoque e frete na loja.{' '}
            {session
              ? status
              : demo
                ? 'Dados fictícios locais.'
                : 'Listas de visitante salvas no dispositivo.'}
          </p>
        </div>
      </footer>
      {!!compare.length && page !== 'comparar' && (
        <div className="dock">
          <button onClick={() => group([])} className="square" aria-label="Limpar comparação">
            <X size={18} />
          </button>
          <button
            className="btn primary"
            onClick={() => (compare.length > 1 ? go('comparar') : go('explorar', { cat: compare[0].cat }))}
          >
            <GitCompareArrows size={17} />
            {compare.length > 1 ? 'Comparar ' + compare.length : 'Escolher mais uma peça'}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
      {toast && (
        <div role="status" className="toast">
          <Check size={17} />
          {toast}
        </div>
      )}
    </C.Provider>
  );
}
