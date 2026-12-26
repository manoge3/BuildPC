'use client';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  Heart,
  Bookmark,
  GitCompareArrows,
  Clock3,
  Bell,
  Check,
} from 'lucide-react';
import {
  brl,
  categories,
  title,
  quote,
  history,
  delta,
  updated,
  stamp,
  local,
  ranked,
  latest,
  day,
  score,
  changes,
  snapshot,
  totals,
  search,
  type State,
  type Product,
  type Pay,
} from '../lib/core';
import { tests } from '../lib/compat';
import { Gallery } from './gallery';
import { Assembly } from './assembly';
import { PriceIndex } from './price-index';
import { Market, Coverage, crossShop } from './market';
import { Refresh } from './inbox';
import { usePC, Art, Icon, Head, toCents, Stat } from './context';
function SearchBar({ inline = false }: { inline?: boolean }) {
  const { ps, r, go } = usePC();
  const [q, set] = useState(r.q ?? ''),
    [focus, show] = useState(false),
    [active, select] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (input.current?.value) {
      set(input.current.value);
      show(document.activeElement === input.current);
    }
  }, []);
  const items = q ? ps.filter((p) => (r.p !== 'pcs' || p.cat === 'pc') && search(p, q)).slice(0, 5) : [];
  function submit() {
    show(false);
    if (active >= 0 && items[active]) go('produto', { id: items[active].id });
    else {
      const game = tests.find(
        (t) => q.trim().length > 2 && t.game.toLowerCase().includes(q.trim().toLowerCase()),
      )?.game;
      if (game && !items.length) go('fps', { game });
      else go(inline ? r.p : 'explorar', { ...(inline ? r : {}), pag: '1', q: input.current?.value ?? q });
    }
  }
  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
    >
      <input type="hidden" name="p" value="explorar" />
      <Search size={22} />
      <input
        id="query"
        maxLength={140}
        ref={input}
        name="q"
        aria-label="Buscar hardware"
        autoComplete="off"
        role="combobox"
        aria-controls="suggestions"
        aria-expanded={!!items.length && focus}
        aria-activedescendant={active >= 0 ? 'hit' + active : undefined}
        placeholder="Buscar peça ou modelo"
        defaultValue={r.q ?? ''}
        onFocus={() => show(true)}
        onChange={(e) => {
          set(e.target.value);
          show(true);
          select(-1);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            show(false);
            select(-1);
          }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            show(true);
            select(Math.max(-1, Math.min(items.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1))));
          }
        }}
      />
      {!q && <kbd>Ctrl K</kbd>}
      <button className="btn primary" aria-label="Buscar">
        <span>Buscar</span>
        <ArrowRight size={17} />
      </button>
      {focus && !!items.length && (
        <div id="suggestions" role="listbox">
          {items.map((p, i) => (
            <button
              key={p.id}
              type="button"
              id={'hit' + i}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                show(false);
                go('produto', { id: p.id });
              }}
            >
              <Icon cat={p.cat} />
              <span>{title(p)}</span>
              <b>{brl(quote(p))}</b>
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
function Card({ p, period = 30 }: { p: Product; period?: number }) {
  const { go, save, list, toggle, compare, favorites, star, demo } = usePC(),
    saved = list.items.some((x) => x.id === p.id),
    selected = compare.some((x) => x.id === p.id);
  const v = history(p, period).variation;
  return (
    <article className={'tile ' + (p.cat === 'pc' ? 'computer' : '')}>
      <div className="flex items-center justify-between">
        <small>{categories[p.cat]}</small>
        <button
          className="square ml-auto"
          aria-label={'Favoritar ' + title(p)}
          aria-pressed={favorites.includes(p.id)}
          onClick={() => star(p.id)}
        >
          <Heart size={18} fill={favorites.includes(p.id) ? 'currentColor' : 'none'} />
        </button>
        <button
          onClick={() => save(p)}
          className={'square ' + (saved ? 'mint' : '')}
          aria-label={(saved ? 'Abrir lista com ' : 'Salvar ') + title(p)}
        >
          <Bookmark fill={saved ? 'currentColor' : 'none'} size={19} />
        </button>
      </div>
      <a
        className="tileLink"
        href={demo ? '/?demo=1&p=produto&id=' + p.id : '/produto/' + p.id}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          go('produto', { id: p.id });
        }}
      >
        {p.cat === 'pc' && (
          <img className="pcThumb" src="/studio/tower0.webp" alt="" width={96} height={76} loading="lazy" />
        )}
        {p.cat !== 'pc' && (
          <div className="artBox">
            <Art p={p} />
          </div>
        )}
        <h3>
          {p.brand} {p.model}
        </h3>
        <p>
          {p.cat === 'pc' ? p.offers[0]?.store : p.variant}{' '}
          {p.offers.length > 1 ? ' · ' + new Set(p.offers.map((o) => o.store)).size + ' lojas' : ''}{' '}
          {p.spec.Memória ? '· ' + p.spec.Memória : ''} {p.condition !== 'Novo' ? p.condition : ''}
        </p>
        {p.cat === 'pc' && (
          <dl>
            {Object.entries(p.spec)
              .filter(([k]) => k !== 'Uso')
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
        )}
      </a>
      <div className="flex justify-between items-end gap-2">
        <div>
          <small>
            {p.offers.length
              ? (p.offers.some((o) => latest(o).archive) ? 'Pix · arquivo' : 'Pix') +
                ' · ' +
                local(day(updated([p])))
              : 'Ficha técnica'}
          </small>
          <strong>{brl(quote(p))}</strong>
        </div>
        {v != null && <small className={v < 0 ? 'mint' : 'warn'}>{v.toFixed(1).replace('.', ',')}%</small>}
        <button
          aria-label={'Comparar ' + title(p)}
          aria-pressed={selected}
          className={'square compare ' + (selected ? 'mint' : '')}
          onClick={() => toggle(p)}
        >
          {selected ? <Check size={19} /> : <GitCompareArrows size={19} />}
        </button>
      </div>
    </article>
  );
}
function Grid({ rows, period }: { rows: Product[]; period?: number }) {
  return rows.length ? (
    <div className={rows.every((p) => p.cat === 'pc') ? 'tiles computers' : 'tiles'}>
      {rows.map((p) => (
        <Card key={p.id} p={p} period={period} />
      ))}
    </div>
  ) : (
    <div className="panel">Nenhum produto com esses filtros. Tente outro modelo ou categoria.</div>
  );
}
function drops(ps: Product[], n: number, sign = 1) {
  return ps
    .map((p) => ({ p, h: history(p, n) }))
    .filter(
      (x) =>
        x.h.k >= 7 &&
        x.h.variation! * sign < 0 &&
        x.h.valid.at(-1)?.date === day(new Date().toISOString()) &&
        x.p.offers.some(
          (o) =>
            latest(o).stock === 'in' &&
            day(latest(o).at) === day(new Date().toISOString()) &&
            latest(o).pix === x.h.valid.at(-1)?.n &&
            quote(x.p) === latest(o).pix,
        ),
    )
    .sort((a, b) => sign * (a.h.variation! - b.h.variation!));
}
export function Home({ previous, offline }: { previous: State; offline: boolean }) {
  const { go, ps, demo, list, s } = usePC(),
    [n, set] = useState(30);
  const found = drops(ps, n),
    summary = totals(list, ps),
    diff = changes(previous.prior[list.id] ?? {}, snapshot(list, ps)),
    has = list.items.length > 0;
  const hits = list.items.filter(
    (i) =>
      i.target &&
      (quote(
        ps.find((p) => p.id === i.id),
        i.offer,
        i.pay,
      ) ?? Infinity) <= i.target!,
  ).length;
  return (
    <>
      {has ? (
        <div className="panel return">
          <div className="split">
            <div>
              <small>{list.name}</small>
              <h1>Desde sua última visita</h1>
            </div>
            <button className="btn primary" onClick={() => go('lista')}>
              Retomar lista <ArrowRight size={18} />
            </button>
          </div>
          <div className="stats">
            <Stat label={'Configuração' + (summary.unknown ? ' parcial' : '')} n={summary.total} />
            <Stat label="Variação dos preços" n={delta(diff.market)} green={diff.market < 0} />
            <Stat label="Efeito das edições" n={delta(diff.edits)} />
            <Stat label="Falta poupar" n={summary.save} />
            <Stat label="Metas atingidas" n={String(hits)} green />
          </div>
          <p>
            {list.budget != null
              ? 'Saldo no orçamento de compras ' + delta(list.budget - summary.paid - summary.left) + ' · '
              : ''}
            {s.alerts.length} alertas {diff.missing ? '· Há preços pendentes' : ''}
          </p>
          <div key="search">
            <SearchBar key="main" />
          </div>
        </div>
      ) : (
        <div className="cover">
          <h1>
            Monte seu PC.
            <br />
            <span>Compare preços.</span>
          </h1>
          <p>Pesquise peças, confira encaixes e planeje cada compra.</p>
          <Assembly />
          <div key="search" className="finder">
            <SearchBar key="main" />
            <button className="start" onClick={() => go('montar')}>
              Montar meu PC <ArrowUpRight size={17} />
            </button>
            <button className="start secondaryAction" onClick={() => go('pcs')}>
              Ver PCs prontos <ArrowRight size={17} />
            </button>
          </div>
        </div>
      )}
      <div className="shelf" aria-label="Categorias de peças">
        {['gpu', 'cpu', 'board', 'ram', 'ssd', 'box', 'monitor', 'headset'].map((cat) => (
          <button key={cat} onClick={() => go('explorar', { cat })}>
            <img src={'/' + cat + '-mini.webp'} width={72} height={60} alt="" />
            <span>{categories[cat]}</span>
          </button>
        ))}
      </div>
      <section className="price-index">
        <div className="split sectionTitle">
          <div>
            <h2>{found.length ? 'Quedas de preço' : 'Preços por peça'}</h2>
            <small className="time">
              <Clock3 size={14} />
              {demo ? 'Simulação' : offline ? 'Consulta salva' : 'Última consulta'} ·{' '}
              {updated(ps) && stamp(updated(ps))}
            </small>
          </div>
          {found.length > 0 && (
            <div className="seg">
              {[30, 90, 180].map((x) => (
                <button key={x} aria-pressed={n === x} onClick={() => set(x)}>
                  {x}d
                </button>
              ))}
            </div>
          )}
          <button className="link" onClick={() => go('radar')}>
            Radar de mercado <ArrowRight size={17} />
          </button>
        </div>
        {found.length ? (
          <Grid period={n} rows={found.map((x) => x.p).slice(0, 4)} />
        ) : (
          <PriceIndex rows={ps.filter((p) => p.cat !== 'pc')} />
        )}
      </section>
      <Market compact />
      <div className="paths">
        {[
          ['ranking', 'Rankings', 'Consulte os critérios por categoria.'],
          ['fps', 'FPS Lab', 'Consulte testes para sua resolução.'],
          ['guias', 'Guias de montagem', 'Confira os encaixes antes de comprar.'],
        ].map(([p, t, desc]) => (
          <button key={p} onClick={() => go(p)}>
            <img
              className="toolArt"
              loading="lazy"
              alt=""
              width={88}
              height={68}
              src={'/studio/' + (p === 'ranking' ? 'snow' : p === 'fps' ? 'pad' : 'inside') + '.webp'}
            />
            <div>
              <h3>{t}</h3>
              <p>{desc}</p>
            </div>
            <ArrowUpRight />
          </button>
        ))}
      </div>
    </>
  );
}
export function Explore() {
  const { ps, r, go, demo, favorites } = usePC(),
    foreign = r.p === 'importados',
    ready = r.p === 'pcs',
    cat = ready ? 'pc' : r.cat || '',
    candidates = ps.filter(
      (p) =>
        (!foreign || p.offers.some((o) => o.foreign)) &&
        (!cat || p.cat === cat) &&
        (!r.fav || favorites.includes(p.id)),
    ),
    keys = [...new Set(candidates.flatMap((p) => Object.keys(p.spec)))].filter((k) => k !== 'Revisão' && cat);
  const facets = new URLSearchParams(r.filtros || '');
  const sorted = candidates.filter(
    (p) =>
      (!r.multi || crossShop(p, 'pix').byStore.size > 1) &&
      (!r.max || (quote(p) ?? Infinity) <= Math.round(Number(r.max) * 100)) &&
      (!r.min || (quote(p) ?? -1) >= Math.round(Number(r.min) * 100)) &&
      (!r.brand || p.brand === r.brand) &&
      (!r.condition || p.condition === r.condition) &&
      (!r.loja || p.offers.some((o) => o.store === r.loja)) &&
      keys.every((k) => !facets.get(k) || String(p.spec[k]) === facets.get(k)),
  );
  const rows = sorted.filter((p) => !r.q || search(p, r.q));
  if (r.sort)
    rows.sort((a, b) => {
      const x = quote(a),
        y = quote(b);
      return x == null ? Number(y != null) : y == null ? -1 : r.sort === 'desc' ? y - x : x - y;
    });
  const page = Math.max(1, Math.min(Math.ceil(rows.length / 16), parseInt(r.pag) || 1));
  const suggested = /gabinete/i.test(r.q)
    ? 'box'
    : /pc\b|computador|jogar/i.test(r.q)
      ? 'pc'
      : /rtx|radeon/i.test(r.q)
        ? 'gpu'
        : /havit|headset/i.test(r.q)
          ? 'headset'
          : cat;
  function filter(k: string, v: string) {
    go(r.p, { ...r, pag: '1', ...(k === 'cat' ? { filtros: '', brand: '' } : {}), [k]: v }, true);
  }
  return (
    <>
      <Head
        title={r.fav ? 'Favoritos' : ready ? 'PCs prontos' : foreign ? 'Importados' : 'Peças e periféricos'}
        sub={
          foreign
            ? 'Envio internacional identificado pela fonte. Confira origem, impostos e taxa de conversão na oferta.'
            : undefined
        }
      />
      <SearchBar key={r.q} inline />
      {ready && (
        <p className="insight">
          Configurações de loja. Verifique se a montagem está incluída e quais modelos de fonte, placa-mãe e
          cooler serão enviados. Abra uma ficha para comparar com seu PC.
        </p>
      )}
      <div className="fields filters">
        <label>
          Categoria
          <select disabled={ready} value={cat} onChange={(e) => filter('cat', e.target.value)}>
            <option value="">Todas</option>
            {Object.entries(categories).map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Marca
          <select value={r.brand ?? ''} onChange={(e) => filter('brand', e.target.value)}>
            <option value="">Todas</option>
            {[...new Set(candidates.map((p) => p.brand))].map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label>
          Condição
          <select value={r.condition ?? ''} onChange={(e) => filter('condition', e.target.value)}>
            <option value="">Todas</option>
            {['Novo', 'Usado', 'Recondicionado', 'Referência'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Até (R$)
          <input
            type="number"
            inputMode="decimal"
            min="0"
            placeholder="Sem limite"
            value={r.max ?? ''}
            onChange={(e) => filter('max', e.target.value)}
          />
        </label>
        <label>
          Ordenar
          <select value={r.sort ?? ''} onChange={(e) => filter('sort', e.target.value)}>
            <option value="">Destaques</option>
            <option value="asc">Menor preço</option>
            <option value="desc">Maior preço</option>
          </select>
        </label>
      </div>
      <details className="smart">
        <summary>
          Mais filtros{' '}
          {cat ? '· ' + (categories[cat] || '') : '· selecione uma categoria para filtrar especificações'}{' '}
          {facets.size ? '(' + facets.size + ')' : ''}
        </summary>
        <div className="fields">
          <label>
            A partir de (R$)
            <input
              value={r.min ?? ''}
              type="number"
              min="0"
              onChange={(e) => filter('min', e.target.value)}
            />
          </label>
          <label>
            Loja
            <select value={r.loja || ''} onChange={(e) => filter('loja', e.target.value)}>
              <option value="">Todas</option>
              {[...new Set(candidates.flatMap((p) => p.offers.map((o) => o.store)))].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {keys.map((k) => (
            <label key={k}>
              {k}
              <select
                value={facets.get(k) || ''}
                onChange={(e) => {
                  if (e.target.value) facets.set(k, e.target.value);
                  else facets.delete(k);
                  filter('filtros', facets.toString());
                }}
              >
                <option value="">Todos</option>
                {[...new Set(candidates.flatMap((p) => (p.spec[k] == null ? [] : [String(p.spec[k])])))]
                  .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }))
                  .map((v) => (
                    <option key={v}>{v}</option>
                  ))}
              </select>
            </label>
          ))}
        </div>
      </details>
      <div className="split mb-4">
        <p>
          {rows.length} resultados · {foreign ? 'Consulte o total entregue na oferta' : 'Pix sem frete'}
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={!!r.multi}
            onChange={(e) => filter('multi', e.target.checked ? '1' : '')}
          />
          Preço em mais de uma loja
        </label>
        <button className="link" onClick={() => go(r.p)}>
          Limpar filtros
        </button>
      </div>
      {foreign && !demo && !rows.length ? (
        <div className="panel">
          Sem ofertas internacionais confirmadas.{' '}
          <a className="mint" href="/?demo=1&p=importados">
            Abrir exemplo fictício
          </a>
        </div>
      ) : (
        <>
          <Grid rows={rows.slice(16 * (page - 1), 16 * page)} />
          {rows.length > 16 && (
            <div className="actions mt-6">
              {Array.from({ length: Math.ceil(rows.length / 16) }, (_, j) => (
                <button
                  className={'btn ' + (page === j + 1 ? 'primary' : '')}
                  aria-label={'Página ' + (j + 1)}
                  key={j}
                  onClick={() => go(r.p, { ...r, pag: String(j + 1) })}
                >
                  {j + 1}
                </button>
              ))}
            </div>
          )}
          {!rows.length && suggested && sorted.some((p) => p.cat === suggested) && (
            <section>
              <h2>Alternativas na categoria</h2>
              <p className="note mb-4">
                Essas fichas atendem aos filtros selecionados, mas não confirmam todos os termos da busca.
                Confira as especificações e o preço.
              </p>
              <Grid rows={sorted.filter((p) => p.cat === suggested).slice(0, 4)} />
            </section>
          )}
        </>
      )}
    </>
  );
}
export function Chart({ p, pay, setPay }: { p: Product; pay: Pay; setPay: (s: Pay) => void }) {
  const [days, setDays] = useState(30),
    [store, setStore] = useState(''),
    [pos, move] = useState<number>();
  const h = history(p, days, pay, store),
    current = h.valid[pos ?? h.k - 1] ?? h.valid.at(-1);
  const x = (i: number) => 14 + (672 * i) / (days - 1),
    y = (v: number) => (h.min === h.max ? 105 : 187 - (164 * (v - h.min)) / (h.max - h.min));
  const path = h.valid
    .map((r, i) => (h.valid[i - 1]?.i === r.i - 1 ? 'L' : 'M') + x(r.i) + ' ' + y(r.n))
    .join(' ');
  const pick = (el: SVGSVGElement, n: number) => {
    const rect = el.getBoundingClientRect(),
      at = ((n - rect.left) / rect.width) * 700;
    let m = 0;
    h.valid.forEach((v, i) => {
      if (Math.abs(x(v.i) - at) < Math.abs(x(h.valid[m].i) - at)) m = i;
    });
    move(m);
  };
  return (
    <section className="panel stack">
      <div className="split">
        <h2>Histórico de preço</h2>
        <div className="seg">
          {[7, 30, 90, 180, 365].map((n) => (
            <button
              key={n}
              aria-pressed={days === n}
              onClick={() => {
                setDays(n);
                move(undefined);
              }}
            >
              {n}d
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Loja"
          value={store}
          onChange={(e) => {
            setStore(e.target.value);
            move(undefined);
          }}
        >
          <option value="">Todas as lojas</option>
          {[...new Set(p.offers.map((o) => o.store))].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select
          aria-label="Pagamento"
          value={pay}
          onChange={(e) => {
            setPay(e.target.value as Pay);
            move(undefined);
          }}
        >
          <option value="pix">Pix</option>
          <option value="card">Cartão</option>
        </select>
      </div>
      <div className="split">
        <b aria-live="polite">
          {current ? local(current.date) + ' · ' + brl(current.n) : 'Sem coleta neste período'}
        </b>
        <small>
          {h.k} de {days} dias
        </small>
      </div>
      {current && (
        <div className="chart" key={days}>
          <svg
            viewBox="0 0 700 210"
            role="img"
            aria-label="Menor preço por dia observado"
            onPointerDown={(e) => pick(e.currentTarget, e.clientX)}
            onPointerMove={(e) => pick(e.currentTarget, e.clientX)}
          >
            {[25, 65, 105, 145, 185].map((v) => (
              <path key={v} d={'M0 ' + v + 'H700'} stroke="#303942" strokeDasharray="4 5" />
            ))}
            <path d={path} stroke="currentColor" strokeWidth="3" strokeLinejoin="round" fill="none" />
            {h.valid.map((r) => (
              <circle key={r.date} cx={x(r.i)} cy={y(r.n)} r={h.k < 50 ? 3 : 1.6} fill="currentColor" />
            ))}
            <path d={'M' + x(current.i) + ' 0v210'} stroke="currentColor" opacity=".6" />
            <circle
              cx={x(current.i)}
              cy={y(current.n)}
              r="6"
              stroke="#fff"
              strokeWidth={2}
              fill="currentColor"
            />
          </svg>
          {h.k > 1 && (
            <input
              aria-label="Percorrer coletas"
              type="range"
              min="0"
              max={h.k - 1}
              value={pos ?? h.k - 1}
              onChange={(e) => move(+e.target.value)}
            />
          )}
          <small className="split">
            <span>{local(h.rows[0].date)}</span>
            {local(h.rows.at(-1)!.date)}
          </small>
        </div>
      )}
      <div className="stats">
        <Stat label={'Mínimo ' + (h.minDay ? local(h.minDay) : '')} n={h.min} />
        <Stat label="Máximo" n={h.max} />
        <Stat label="Média" n={h.mean} />
        <Stat label="Mediana" n={h.median} />
        <Stat
          label="Variação"
          n={h.variation == null ? '—' : h.variation.toFixed(1).replace('.', ',') + '%'}
        />
      </div>
      <p>
        {h.k < 7
          ? 'Histórico insuficiente. São necessários sete dias observados.'
          : h.valid.at(-1)!.n < h.median!
            ? 'Última coleta abaixo do habitual em ' +
              brl(h.median! - h.valid.at(-1)!.n) +
              ' frente à mediana.'
            : 'Última coleta igual ou acima da mediana.'}{' '}
        Menor preço diário observado, sem frete e cupons. Sem interpolar lacunas. Variação da primeira à
        última coleta.
      </p>
      <details>
        <summary>Tabela de preços por dia</summary>
        <div className="table">
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Menor valor</th>
              </tr>
            </thead>
            <tbody>
              {h.rows.map((r) => (
                <tr key={r.date}>
                  <td>{local(r.date)}</td>
                  <td>{brl(r.n)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
export function Detail({ p }: { p: Product }) {
  const { ps, list, save, toggle, compare, demo, go, favorites, star } = usePC(),
    [pay, setPay] = useState<Pay>(list.items.find((i) => i.id === p.id)?.pay ?? 'pix'),
    [cep, setCep] = useState(''),
    [coupon, code] = useState('');
  const item = list.items.find((i) => i.id === p.id),
    price = quote(p, undefined, pay),
    savedQuote = quote(p, item?.offer, item?.pay),
    selectedStore = p.offers.find((o) => o.id === item?.offer)?.store,
    active = compare.some((x) => x.id === p.id);
  useEffect(() => {
    if (item?.pay) setPay(item.pay);
  }, [item?.pay]);
  const offers = ranked(p.offers, pay, cep, coupon),
    prices = offers.flatMap((r) => r.price ?? []),
    alt = ps.filter((x) => x.cat === p.cat && x.id !== p.id && x.condition === p.condition);
  return (
    <>
      <div className="product">
        <Gallery p={p} />
        <div className="stack">
          <small>
            {categories[p.cat]} · {p.condition} · {p.sku}
          </small>
          <h1>{title(p)}</h1>
          {p.source && (
            <a className="link" href={p.source} target="_blank" rel="noreferrer">
              Fonte técnica <ArrowUpRight size={15} />
            </a>
          )}
          {p.cat === 'pc' && <PcCheck pc={p} />}
          {p.offers.some((o) => latest(o).archive) && (
            <p className="insight">
              Preço de referência de uma página indexada. A consulta pode refletir uma oferta antiga. Confira
              a loja antes de comprar.
            </p>
          )}
          <div className="spec">
            {Object.entries(p.spec).map(([k, v]) => (
              <span key={k}>
                {k} <b>{v}</b>
              </span>
            ))}
          </div>
          <div>
            <small>Menor preço observado · {pay === 'pix' ? 'Pix' : 'cartão'} · sem frete</small>
            <h2 className="mint">{brl(price)}</h2>
            {item?.target && savedQuote != null ? (
              <p>
                {selectedStore ? selectedStore + ' · ' : ''}
                {item.pay === 'card' ? 'Cartão' : 'Pix'} ·{' '}
                {savedQuote <= item.target
                  ? 'Atingiu sua meta de ' + brl(item.target)
                  : brl(savedQuote - item.target) + ' acima da meta'}
              </p>
            ) : null}
          </div>
          <div className="actions">
            <button className="btn primary" onClick={() => save(p)}>
              <Bookmark size={17} />
              {item ? 'Abrir minha lista' : 'Adicionar à lista'}
            </button>
            <button className="btn" aria-pressed={active} onClick={() => toggle(p)}>
              <GitCompareArrows size={18} />
              {active ? 'Selecionado' : 'Comparar'}
            </button>
            <button className="btn" aria-pressed={favorites.includes(p.id)} onClick={() => star(p.id)}>
              <Heart size={16} />
              {favorites.includes(p.id) ? 'Remover favorito' : 'Favoritar'}
            </button>
          </div>
          {!!offers.length && (
            <>
              <form
                className="actions targetform"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  save(p, {
                    watch: true,
                    paused: false,
                    target: toCents(String(f.get('target'))),
                    pay,
                    offer: String(f.get('offer') ?? '') || undefined,
                  });
                }}
              >
                {p.offers.length > 1 && (
                  <label>
                    Loja acompanhada
                    <select key={item?.offer ?? '*'} name="offer" defaultValue={item?.offer ?? ''}>
                      <option value="">Menor preço entre lojas</option>
                      {p.offers.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.store}
                          {latest(o).stock === 'out' ? ' · Esgotado' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  Pagamento da meta
                  <select
                    aria-label="Pagamento da meta"
                    value={pay}
                    onChange={(e) => setPay(e.target.value as Pay)}
                  >
                    <option value="pix">Pix</option>
                    <option value="card">Cartão</option>
                  </select>
                </label>
                <label>
                  Meta por unidade (R$){' '}
                  <input
                    type="number"
                    min=".01"
                    step=".01"
                    inputMode="decimal"
                    name="target"
                    defaultValue={item?.target ? item.target / 100 : ''}
                    placeholder="Opcional"
                  />
                </label>
                <button className="btn">
                  <Bell size={17} />
                  Acompanhar preço
                </button>
              </form>
              <small>
                Sem meta, acompanhe quedas e reposições. Pagamento em {pay === 'pix' ? 'Pix' : 'cartão'}, sem
                frete nem cupom.
              </small>
              {item?.watch && (
                <button className="link" onClick={() => go('alertas')}>
                  Ver meus alertas <ArrowRight size={16} />
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {!!offers.length && (
        <>
          <Chart p={p} pay={pay} setPay={setPay} />
          <section className="panel stack">
            <div className="split">
              <h2>Ofertas e condições</h2>
              <label>
                CEP para frete
                <input
                  inputMode="numeric"
                  maxLength={8}
                  value={cep}
                  onChange={(e) => setCep(e.target.value.replace(/\D/g, ''))}
                  placeholder="00000000"
                />
              </label>
            </div>
            {prices.length >= 2 && (
              <div className="callout">
                <b>
                  {new Set(p.offers.map((o) => o.store)).size} lojas · {pay === 'pix' ? 'Pix' : 'Cartão'}
                </b>
                <p>
                  {Math.max(...prices) === Math.min(...prices)
                    ? 'Os valores observados são iguais. Compare as condições.'
                    : 'Diferença de ' +
                      brl(Math.max(...prices) - Math.min(...prices)) +
                      ' entre a menor e a maior cotação, antes do frete.'}
                </p>
              </div>
            )}
            <p>Totais conhecidos primeiro. Confirme disponibilidade na loja. O CEP fica neste dispositivo.</p>
            {offers.map(({ o, price: unit, total, off, freight, extra }) => {
              const a = latest(o),
                f = o.foreign,
                c = o.coupon;
              return (
                <div key={o.id} className="offer stack">
                  <div className="split">
                    <h3>{o.store}</h3>
                    <small>
                      {a.archive ? 'Consulta ao arquivo · ' : ''}
                      {stamp(a.at)} ·{' '}
                      {a.stock === 'in'
                        ? 'Disponível na coleta'
                        : a.stock === 'out'
                          ? 'Esgotado'
                          : 'Estoque não confirmado'}
                    </small>
                  </div>
                  <div className="stats">
                    <Stat label="Pix" n={a.pix} />
                    <Stat
                      label={
                        'Cartão ' +
                        (a.months ? '· ' + a.months + 'x' + (a.part ? ' de ' + brl(a.part) : '') : '')
                      }
                      n={a.card}
                    />
                    <Stat label="Frete" n={freight ?? 'Desconhecido'} />
                    <Stat
                      label={'Total entregue · ' + (pay === 'pix' ? 'Pix' : 'cartão')}
                      n={total ?? 'A confirmar'}
                      green
                    />
                  </div>
                  {c && (
                    <label className="check">
                      <input
                        type="checkbox"
                        disabled={Date.parse(c.until) < Date.now()}
                        checked={coupon === c.code}
                        onChange={(e) => code(e.target.checked ? c.code : '')}
                      />
                      {c.code} · {c.rule} · até {stamp(c.until)} · desconto aplicado {brl(off)}
                    </label>
                  )}
                  {f && (
                    <p>
                      Origem {f.country} · envio de {f.from} · {f.currency}{' '}
                      {(f.original / 100).toLocaleString('pt-BR')} · câmbio R${' '}
                      {f.rate.toLocaleString('pt-BR')} em {local(f.day)} · impostos incluídos{' '}
                      {brl(f.included)} · adicionais {extra == null ? 'a confirmar' : brl(extra)} · {f.rule}{' '}
                      {demo ? (
                        f.source
                      ) : (
                        <a href={f.source} target="_blank" rel="noreferrer">
                          Ver regra
                        </a>
                      )}
                    </p>
                  )}
                  <p>
                    Vendedor {o.seller ?? 'não informado'} · reputação {o.reputation ?? 'não verificada'} ·
                    garantia {p.warranty != null ? p.warranty + ' meses' : 'não informada'} · devolução{' '}
                    {o.returns ?? 'a consultar'}
                  </p>
                  <div className="actions">
                    {o.url && (
                      <a className="btn primary" href={o.url} target="_blank" rel="noreferrer">
                        Ver na loja <ArrowUpRight size={17} />
                      </a>
                    )}
                    {unit != null && (
                      <button className="btn" onClick={() => save(p, { offer: o.id, pay })}>
                        {item?.offer === o.id && item.pay === pay ? 'Oferta salva' : 'Usar na lista'} ·{' '}
                        {brl(a[pay])}{' '}
                        {item && quote(p, item.offer, item.pay) != null
                          ? '(' + delta(a[pay]! - quote(p, item.offer, item.pay)!) + ')'
                          : ''}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}
      {!!alt.length && (
        <section>
          <h2 className="mb-5">Alternativas da categoria</h2>
          <Grid rows={alt.slice(0, 4)} />
        </section>
      )}
    </>
  );
}
export function Compare() {
  const { compare, go, save } = usePC(),
    [diff, only] = useState(false);
  if (compare.length < 2)
    return (
      <>
        <Head title="Comparar peças" sub="Marque duas a quatro peças da mesma categoria no catálogo." />
        <button className="btn" onClick={() => go('explorar')}>
          Explorar
        </button>
      </>
    );
  const data = compare.map(
    (p) =>
      ({
        Produto: title(p),
        'Pix sem frete': brl(quote(p)),
        Condição: p.condition,
        Identificação: p.sku,
        Consulta: p.offers.length
          ? stamp(updated([p])) + (p.offers.some((o) => latest(o).archive) ? ' · arquivo' : '')
          : 'Sem preço',
        Lojas: [...new Set(p.offers.map((o) => o.store))].join(', '),
        'Total no cartão': brl(quote(p, undefined, 'card')),
        Garantia: p.warranty != null ? p.warranty + ' meses' : '—',
        ...p.spec,
      }) as Record<string, string | number>,
  );
  const names = [
    ...new Set([
      ...data.flatMap((d) => Object.keys(d)),
      ...(compare[0].cat === 'gpu' ? ['Consumo', 'Comprimento', 'Desempenho no seu PC'] : []),
    ]),
  ];
  return (
    <>
      <Head
        title={compare[0].cat === 'pc' ? 'Comparar computadores' : 'Comparar peças'}
        sub="Confira a revisão e a garantia de cada modelo. Traço indica informação ausente."
      />
      <Advice rows={compare} />
      <label className="check">
        <input type="checkbox" checked={diff} onChange={(e) => only(e.target.checked)} />
        Mostrar apenas diferenças
      </label>
      <div className="panel compareGrid" style={{ '--count': data.length } as React.CSSProperties}>
        <div className="cols">
          {compare.map((p) => (
            <div className="stack" key={p.id}>
              <div className="artBox">
                <Art p={p} />
              </div>
              <button className="link" onClick={() => go('produto', { id: p.id })}>
                {title(p)}
              </button>
              <button className="btn" onClick={() => save(p)}>
                Salvar
              </button>
            </div>
          ))}
        </div>
        {names.slice(1).map((k) => {
          const differs = new Set(data.map((d) => d[k])).size > 1;
          return diff && !differs ? null : (
            <div key={k} className="attr">
              <small className={differs ? 'mint' : ''}>{k}</small>
              <div className="cols">
                {data.map((d, i) => (
                  <div key={i}>
                    <small>{d.Produto}</small>
                    {d[k] ?? '—'}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p className="note">
        {{
          gpu: 'Mais memória permite texturas maiores. Confira o espaço interno e os conectores da fonte. O desempenho depende do jogo e da resolução.',
          cpu: 'O socket define quais placas podem receber o processador. Confira também a BIOS.',
          ram: 'O padrão DDR precisa coincidir com a placa-mãe. Confira quantos slots o kit ocupa.',
          monitor:
            'Mais pixels exigem mais da GPU. A frequência limita quantas atualizações o painel mostra por segundo.',
        }[compare[0].cat] ?? 'Verifique dimensões e interfaces da montagem.'}
      </p>
      <button className="link" onClick={() => go('explorar', { cat: compare[0].cat })}>
        Escolher mais peças <ArrowRight size={16} />
      </button>
    </>
  );
}
export function Radar() {
  const { ps, r, go, demo } = usePC(),
    [cat, choose] = useState('gpu'),
    [days, set] = useState(30);
  const found = drops(ps, days),
    rows = ps.filter((p) => p.cat === cat).sort((a, b) => (score(b).n ?? 0) - (score(a).n ?? 0));
  if (r.p === 'ranking')
    return (
      <>
        <Head
          title="BuildPC Score"
          sub="Índice ponderado de 0 a 10. Publicamos a nota apenas quando todos os critérios têm evidência."
        />
        <select aria-label="Categoria" value={cat} onChange={(e) => choose(e.target.value)}>
          {[...new Set(ps.map((p) => p.cat))].map((k) => (
            <option key={k} value={k}>
              {categories[k]}
            </option>
          ))}
        </select>
        <div className="panel mt-6">
          <p>
            {Object.entries(score(rows[0] ?? ps[0]).w)
              .map(([k, v]) => k + ' ' + v + '%')
              .join(' · ')}
          </p>
          {rows.map((p) => (
            <div key={p.id} className="line">
              <button onClick={() => go('produto', { id: p.id })}>{title(p)}</button>
              <span>
                {score(p).n == null
                  ? 'Evidência insuficiente'
                  : (score(p).n! / 10).toLocaleString('pt-BR') + '/10'}{' '}
                · cobertura {score(p).coverage}%
              </span>
              {demo && (
                <small>
                  {Object.entries(p.evidence!)
                    .map(([k, v]) => k + ' ' + v)
                    .join(' · ')}
                </small>
              )}
            </div>
          ))}
        </div>
        <p className="note">
          Cobertura dos critérios pontuados, não da ficha técnica. Nenhuma comissão participa da fórmula.
        </p>
      </>
    );
  return (
    <>
      <Head
        title="Radar de mercado"
        sub="Veja a diferença entre lojas, a cobertura das consultas e as mudanças de preço."
      />
      <Refresh />
      <Market />
      <Signals days={days} />
      <section>
        <h2>Quedas de preço</h2>
        <p className="note mb-4">
          Comparamos a primeira e a última observação do período. Exigimos ao menos sete dias com dados e
          estoque confirmado hoje.
        </p>
      </section>
      <div className="seg">
        {[7, 30, 90, 180, 365].map((n) => (
          <button key={n} onClick={() => set(n)} aria-pressed={days === n}>
            {n} dias
          </button>
        ))}
      </div>
      <div className="panel mt-5">
        {found.length ? (
          found.map(({ p, h }) => (
            <div className="line" key={p.id}>
              <button onClick={() => go('produto', { id: p.id })}>{title(p)}</button>
              <span>
                {brl(h.valid[0].n)} → {brl(h.valid.at(-1)!.n)}
              </span>
              <b className="mint">{h.variation!.toFixed(1).replace('.', ',')}%</b>
            </div>
          ))
        ) : (
          <p>
            Histórico insuficiente para confirmar quedas.{' '}
            <a className="mint" href="/?demo=1&p=radar">
              Ver simulação
            </a>
          </p>
        )}
      </div>
      <section>
        <h2>Tendência por categoria</h2>
        {[...new Set(ps.map((p) => p.cat))].map((k) => {
          const values = ps
            .filter((p) => p.cat === k)
            .map((p) => history(p, days))
            .filter((h) => h.k >= 7 && h.variation != null);
          return (
            <div className="line" key={k}>
              <button onClick={() => go('explorar', { cat: k })}>{categories[k]}</button>
              <p>
                {values.length
                  ? (values.reduce((a, h) => a + h.variation!, 0) / values.length)
                      .toFixed(1)
                      .replace('.', ',') +
                    '% em média · ' +
                    values.length +
                    ' modelos'
                  : 'Aguardando coletas'}
              </p>
            </div>
          );
        })}
      </section>
      <Coverage />
    </>
  );
}

function PcCheck({ pc }: { pc: Product }) {
  const { ps, list, go } = usePC();
  const picks = list.items.flatMap((i) => {
    const p = ps.find((p) => p.id === i.id);
    return p && ['board', 'cpu', 'gpu', 'ssd', 'hd', 'ram', 'box', 'psu', 'cooler', 'fan'].includes(p.cat)
      ? [{ p, i }]
      : [];
  });
  const total = picks.reduce((s, { p, i }) => s + (quote(p, i.offer, i.pay) ?? 0) * i.qty, 0);
  const missing = ['board', 'cpu', 'ram', 'box', 'psu'].filter((c) => !picks.some((x) => x.p.cat === c));
  return (
    <details className="smart" open>
      <summary>Comparar com {list.name}</summary>
      <p>
        Confirme a fonte, a placa-mãe e a refrigeração com o vendedor. Sem esses modelos, não dá para avaliar
        a margem de upgrade.
      </p>
      {['cpu', 'gpu', 'ram', 'ssd'].map((c, i) => (
        <div key={c} className="line">
          <b>{pc.spec[['Processador', 'GPU', 'RAM', 'Armazenamento'][i]]}</b>
          <span>
            {picks
              .filter((x) => x.p.cat === c)
              .map((x) => x.i.qty + ' × ' + title(x.p))
              .join(', ') || 'Falta escolher'}
          </span>
        </div>
      ))}
      <p>
        Loja · {brl(quote(pc))} no Pix. Peças selecionadas · {brl(total)}{' '}
        {missing.length || picks.some(({ i, p }) => quote(p, i.offer, i.pay) == null) ? '(parcial)' : ''}.
        Periféricos, frete e serviço de montagem ficam de fora.
      </p>
      <button className="link" onClick={() => go('montar')}>
        Ajustar minha montagem <ArrowRight size={16} />
      </button>
    </details>
  );
}
function Advice({ rows }: { rows: Product[] }) {
  const [mode, set] = useState('Menor preço'),
    [game, choose] = useState('Cyberpunk 2077');
  const performance = mode === 'Desempenho' || mode === 'Custo por FPS';
  const results = rows.map((p) => {
    const hit = tests.find(
      (t) => t.gpu === p.model && t.rt === 'Desligado' && t.game === game && t.scale === 'DLSS Quality',
    );
    const n = quote(p);
    const value =
      mode === 'Menor preço'
        ? n
        : mode === 'Consumo'
          ? Number(p.spec.Consumo)
          : mode === 'Desempenho'
            ? hit?.avg
            : mode === 'Custo por FPS' && hit && n
              ? Math.round(n / hit.avg)
              : mode === 'Capacidade de expansão' && p.cat === 'board'
                ? Number(p.spec.Máximo)
                : undefined;
    return { p, value, hit };
  });
  const enough = results.every((r) => r.value != null && Number.isFinite(r.value));
  const asc = !['Desempenho', 'Capacidade de expansão'].includes(mode);
  const order = results.toSorted((a, b) => (a.value! - b.value!) * (asc ? 1 : -1));
  return (
    <div className="insight stack">
      <div className="actions">
        <label>
          Prioridade
          <select value={mode} onChange={(e) => set(e.target.value)}>
            {[
              'Menor preço',
              'Desempenho',
              'Custo por FPS',
              'Consumo',
              'Capacidade de expansão',
              'Longevidade',
              'Construção',
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        {performance && (
          <label>
            Jogo
            <select value={game} onChange={(e) => choose(e.target.value)}>
              {[...new Set(tests.filter((t) => t.rt === 'Desligado').map((t) => t.game))].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      {enough ? (
        <>
          <p>
            {order[0].value === order[1].value
              ? 'Empate no primeiro lugar.'
              : title(order[0].p) + ' lidera neste critério.'}{' '}
            {mode === 'Menor preço'
              ? 'Pix observado, sem frete. Confira data e estoque.'
              : mode === 'Capacidade de expansão'
                ? 'Somente o teto de RAM da placa-mãe.'
                : ''}
          </p>
          {order.map((x) => (
            <div className="split" key={x.p.id}>
              <span>{title(x.p)}</span>
              <b>
                {mode === 'Menor preço'
                  ? brl(x.value)
                  : mode === 'Custo por FPS'
                    ? brl(x.value) + '/FPS'
                    : x.value + (performance ? ' FPS' : mode === 'Consumo' ? ' W' : ' GB')}
              </b>
            </div>
          ))}
          {performance && (
            <a className="link" href={order[0].hit?.source} target="_blank" rel="noreferrer">
              Bancada ComputerBase · 1080p · DLSS Quality · rasterização
            </a>
          )}
        </>
      ) : (
        <p>
          Faltam medições equivalentes para classificar todos os modelos. Use as diferenças documentadas na
          tabela.
        </p>
      )}
    </div>
  );
}
function Signals({ days }: { days: number }) {
  const { ps, go, list } = usePC();
  const rises = drops(ps, days, -1).map(({ p, h }) => [
    p.id,
    '+' + h.variation!.toFixed(1).replace('.', ',') + '%',
  ]);
  const back = ps.flatMap((p) =>
    p.offers
      .filter(
        (o) =>
          latest(o).stock === 'in' &&
          o.points.at(-2)?.stock === 'out' &&
          Date.now() - Date.parse(latest(o).at) < days * 86400000,
      )
      .map((o) => [p.id, o.store + ' · ' + stamp(latest(o).at)]),
  );
  const near = list.items.flatMap((i) => {
    const n = quote(
      ps.find((p) => p.id === i.id),
      i.offer,
      i.pay,
    );
    return i.target && n != null && n <= i.target * 1.1
      ? [[i.id, n <= i.target ? 'Meta atingida na consulta' : brl(n - i.target) + ' acima']]
      : [];
  });
  const low = ps.flatMap((p) => {
    const h = history(p, days);
    return h.k >= 7 && h.min === quote(p) && h.valid.at(-1)?.n === h.min ? [[p.id, brl(h.min)]] : [];
  });
  return (
    <section>
      <h2>Outros sinais do radar</h2>
      <p className="note">
        Últimos {days} dias. Metas da montagem ativa usam a última consulta disponível, sem frete.
      </p>
      {(
        [
          ['Altas confirmadas', rises],
          ['Reposições observadas', back],
          ['No menor Pix do período', low],
          ['Até 10% acima da meta', near],
        ] as const
      ).map(([label, items]) => (
        <details className="smart" key={label}>
          <summary>
            {label} · {items.length}
          </summary>
          {items.length ? (
            items.map(([id, text], i) => (
              <button className="line w-full" onClick={() => go('produto', { id })} key={i}>
                {title(ps.find((p) => p.id === id)!)}
                <b>{text}</b>
              </button>
            ))
          ) : (
            <p>Não há observações suficientes ou produtos que atendam a este critério.</p>
          )}
        </details>
      ))}
    </section>
  );
}
