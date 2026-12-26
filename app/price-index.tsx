'use client';
import { useState } from 'react';
import { ArrowRight, Bookmark, Check } from 'lucide-react';
import { usePC, Art } from './context';
import { type Product, quote, brl, categories, title, latest, stamp } from '../lib/core';

export function PriceIndex({ rows }: { rows: Product[] }) {
  const { save, go, list } = usePC();
  const [category, choose] = useState('');
  const [payment, select] = useState<'pix' | 'card'>('pix');
  const available = ['gpu', 'cpu', 'ram', 'ssd', 'board', 'monitor', 'headset'].filter((cat) =>
    rows.some((p) => p.cat === cat),
  );
  const filter = available.includes(category) ? category : '';
  const filtered = rows.filter((p) => p.offers.length && (!filter || p.cat === filter));
  // Prioritize components with more than one offer.
  const products = filtered
    .slice()
    .sort((a, b) => b.offers.length - a.offers.length)
    .slice(0, 6);
  return (
    <div className="ledger" data-pay={payment}>
      <div className="categories" role="group" aria-label="Filtrar preços por categoria">
        {['', ...available].map((c) => (
          <button key={c} aria-pressed={filter === c} onClick={() => choose(c)}>
            {categories[c] ?? 'Todas'}
          </button>
        ))}
      </div>
      <div className="compact-pay">
        <span>Preço por peça</span>
        <div role="group" aria-label="Forma de pagamento da lista de preços">
          <button aria-pressed={payment === 'pix'} onClick={() => select('pix')}>
            Pix
          </button>
          <button aria-pressed={payment === 'card'} onClick={() => select('card')}>
            Cartão
          </button>
        </div>
      </div>
      <div className="columns" aria-hidden="true">
        <span>Componente</span>
        <span>Loja</span>
        <span>Cartão</span>
        <span>Pix</span>
      </div>
      <div aria-live="polite">
        {products.map((p) => {
          const best = quote(p, undefined, payment);
          const shop =
            p.offers.find((o) => best !== undefined && quote(p, o.id, payment) === best) ??
            p.offers.find((o) => quote(p, o.id, 'card') !== undefined) ??
            p.offers[0];
          const pix = quote(p, shop.id);
          const saved = list.items.some((i) => i.id === p.id);
          const price = quote(p, shop.id, 'card');
          return (
            <article key={p.id} className="price-row">
              <button className="price-detail" onClick={() => go('produto', { id: p.id })}>
                <span className="part">
                  <Art p={p} />
                  <span>
                    <strong>
                      {p.brand} {p.model}
                    </strong>
                    <small>
                      {p.variant} {p.condition !== 'Novo' && '· ' + p.condition}
                    </small>
                  </span>
                </span>
                <span className="store">
                  {shop.store}
                  {latest(shop).archive ? ' · arquivo' : ''}
                  <small>{stamp(latest(shop).at)}</small>
                </span>
                <span className="credit">
                  <span className="sr-only">Cartão </span>
                  {brl(price)}
                </span>
                <span className="cash">
                  <span className="sr-only">Pix </span>
                  {brl(pix)}
                </span>
              </button>
              <button
                className={'square ' + (saved ? 'mint' : '')}
                aria-label={(saved ? 'Abrir lista com ' : 'Salvar ') + title(p)}
                onClick={() => save(p)}
              >
                {saved ? <Check size={19} /> : <Bookmark size={19} />}
              </button>
            </article>
          );
        })}
      </div>
      <div className="split ledger-foot">
        <small>
          Menor valor observado em {payment === 'pix' ? 'Pix' : 'cartão'}. Ambos os preços são da mesma loja.
          Frete à parte.
        </small>
        <button className="link" onClick={() => go('explorar', filter ? { cat: filter } : {})}>
          {filter ? 'Ver categoria' : 'Ver catálogo'} <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
