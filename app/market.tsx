'use client';
import { useState } from 'react';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { brl, latest, stamp, title, type Pay, type Product } from '../lib/core';
import { usePC, Art } from './context';
export function crossShop(p: Product, pay: Pay) {
  const byStore = new Map<string, number>();
  for (const o of p.offers) {
    const point = latest(o),
      n = point[pay];
    if (n == null || point.stock === 'out') continue;
    byStore.set(o.store, Math.min(n, byStore.get(o.store) ?? Infinity));
  }
  const vs = [...byStore.values()];
  return {
    p,
    byStore,
    spread: vs.length > 1 ? Math.max(...vs) - Math.min(...vs) : 0,
    min: vs.length ? Math.min(...vs) : undefined,
  };
}
export function Market({ compact = false }: { compact?: boolean }) {
  const { ps, go } = usePC(),
    [pay, set] = useState<Pay>('pix');
  const rows = ps
    .map((p) => crossShop(p, pay))
    .filter((r) => r.byStore.size > 1)
    .sort((a, b) => b.spread - a.spread);
  if (!rows.length) return null;
  return (
    <section className="market">
      <div className="split">
        <h2>Compare entre lojas</h2>
        <div className="seg">
          {(['pix', 'card'] as Pay[]).map((v) => (
            <button aria-pressed={pay === v} key={v} onClick={() => set(v)}>
              {v === 'pix' ? 'Pix' : 'Cartão'}
            </button>
          ))}
        </div>
      </div>
      <p className="note">Mesmo modelo, condição e garantia. Valores observados sem frete ou cupom.</p>
      <div className="marketgrid">
        {rows.slice(0, compact ? 2 : 8).map(({ p, byStore, spread, min }) => (
          <button className="panel marketItem" key={p.id} onClick={() => go('produto', { id: p.id })}>
            <div className="watchProduct">
              <Art p={p} />
              <div>
                <small>
                  {p.warranty == null ? 'Garantia a confirmar' : p.warranty + ' meses de garantia'}
                </small>
                <h3>{title(p)}</h3>
              </div>
              <ArrowUpRight size={19} />
            </div>
            {[...byStore.entries()]
              .sort((a, b) => a[1] - b[1])
              .slice(0, 3)
              .map(([store, n]) => (
                <div key={store} className="split shopPrice">
                  <span>{store}</span>
                  <strong className={min === n && spread ? 'mint' : ''}>{brl(n)}</strong>
                </div>
              ))}
            <div className="split marketFoot">
              <span>{spread ? 'Diferença de ' + brl(spread) : 'Mesmo preço nas lojas'}</span>
              <ChevronRight size={16} />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
export function Coverage() {
  const { ps } = usePC();
  const stores = [...new Set(ps.flatMap((p) => p.offers.map((o) => o.store)))];
  return (
    <section className="stack">
      <h2>Cobertura das coletas</h2>
      <div className="panel">
        {stores.map((store) => {
          const offers = ps.flatMap((p) => p.offers.filter((o) => o.store === store));
          const counts = (state: string) => offers.filter((o) => latest(o).stock === state).length;
          const last = offers.map((o) => latest(o).at).sort((a, b) => Date.parse(b) - Date.parse(a))[0];
          return (
            <div className="sourceRow" key={store}>
              <div>
                <h3>{store}</h3>
                <small>{stamp(last)}</small>
              </div>
              <div>
                <b>{offers.length}</b> anúncios
              </div>
              <div>
                <b>{counts('in')}</b> com estoque
              </div>
              <div>
                <b>{counts('unknown')}</b> a confirmar
              </div>
              <div>
                <b>{counts('out')}</b> esgotados
              </div>
            </div>
          );
        })}
      </div>
      <p>
        O estoque reflete o momento da consulta. Anúncios esgotados não entram nos totais. Verifique a
        disponibilidade na loja antes de comprar.
      </p>
    </section>
  );
}
