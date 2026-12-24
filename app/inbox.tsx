'use client';
import { useState } from 'react';
import {
  Bell,
  ArrowRight,
  ArrowDownRight,
  Pause,
  Play,
  RefreshCw,
  Radio,
  Trash2,
  Check,
  Clock3,
} from 'lucide-react';
import { usePC, Art } from './context';
import {
  quote,
  title,
  brl,
  stamp,
  updated,
  latest,
  snapshot,
  type Item,
  type List,
  type Notice,
} from '../lib/core';

export function Refresh() {
  const { catalog, demo, ps } = usePC();
  const last = updated(ps);
  const old = !!catalog.checked && Date.parse(catalog.checked) - Date.parse(last) > 86400000;
  return (
    <div className="checkbar">
      <div>
        <span className="flex items-center gap-2">
          <Clock3 size={15} /> Última coleta {last ? stamp(last) : 'indisponível'}
        </span>
        <small className={catalog.offline || old ? 'warn' : ''}>
          {demo
            ? 'Amostra fictícia de preços, sem consultas externas.'
            : catalog.offline
              ? 'Sem conexão. Exibindo a última cópia disponível.'
              : (old ? 'Dados com mais de 24 horas. ' : '') +
                (catalog.checked
                  ? 'Base consultada às ' + stamp(catalog.checked).split(' ').at(-2) + ' de Brasília. '
                  : '') +
                'A consulta verifica a base do BuildPC. Os preços das lojas podem ter mudado.'}
        </small>
      </div>
      {!demo && (
        <button className="btn" disabled={catalog.refreshing} onClick={catalog.refresh}>
          <RefreshCw className={catalog.refreshing ? 'spin' : ''} size={16} />
          {catalog.refreshing ? 'Consultando…' : 'Verificar agora'}
        </button>
      )}
    </div>
  );
}
function Alert({ a }: { a: Notice }) {
  const { go, s, ps, change } = usePC();
  const list = s.lists.find((l) => l.id === a.list);
  const item = list?.items.find((i) => i.id === a.id);
  const p = ps.find((p) => p.id === a.id);
  const now = quote(p, item?.offer, a.pay);
  return (
    <div className="line event">
      <button className="eventBody" onClick={() => go('produto', { id: a.id })}>
        <span className="eventIcon">
          {a.reason === 'Meta atingida' ? (
            <Check size={21} />
          ) : a.reason === 'Voltou ao estoque' ? (
            <Radio size={21} />
          ) : (
            <ArrowDownRight size={21} />
          )}
        </span>
        <span>
          <small>
            {stamp(a.at)} · {list?.name} {a.store ? '· ' + a.store : ''}
          </small>
          <strong>{a.reason && p ? a.reason + ' · ' + title(p) : a.msg}</strong>
          {a.amount != null && (
            <span>
              {a.was != null && <s>{brl(a.was)}</s>} <b className="mint">{brl(a.amount)}</b> no{' '}
              {a.pay === 'card' ? 'cartão' : 'Pix'}
              {item && now !== a.amount && <small> · Última cotação {brl(now)}</small>}
            </span>
          )}
        </span>
      </button>
      <button
        className="square"
        aria-label="Remover alerta"
        onClick={() => change({ ...s, alerts: s.alerts.filter((x) => x.key !== a.key) })}
      >
        <Trash2 size={17} />
      </button>
    </div>
  );
}
export function Inbox() {
  const { s, ps, go, change } = usePC();
  const [filter, select] = useState('Todas');
  const watching = s.lists.flatMap((list) =>
    list.items
      .filter((i) => i.watch)
      .map((item) => ({ list, item, product: ps.find((p) => p.id === item.id) })),
  );
  const active = watching.filter((x) => !x.item.paused && x.item.status === 'Quero comprar');
  const matches = active.filter(
    ({ product: p, item: i }) => i.target && (quote(p, i.offer, i.pay) ?? Infinity) <= i.target!,
  ).length;
  function update(list: List, i: Item, patch: Partial<Item>) {
    const next = { ...list, items: list.items.map((v) => (v === i ? { ...v, ...patch } : v)) };
    const base = snapshot(next, ps);
    change({
      ...s,
      lists: s.lists.map((l) => (l === list ? next : l)),
      prior: { ...s.prior, [list.id]: { ...s.prior[list.id], [i.id]: base[i.id] } },
    });
  }
  const events = s.alerts.filter((a) => filter === 'Todas' || a.reason === filter);
  return (
    <div className="inbox">
      <div className="split">
        <h1>Alertas de preço</h1>
        <button className="btn" onClick={() => go('lista')}>
          Minha lista <ArrowRight size={16} />
        </button>
      </div>
      <div className="monitorHead">
        <div>
          <span className="mint flex items-center gap-2">
            <Bell size={17} /> Acompanhamento
          </span>
          <h2>
            {active.length === 0
              ? 'Escolha uma peça para acompanhar'
              : active.length === 1
                ? '1 alerta ativo'
                : active.length + ' alertas ativos'}
          </h2>
          <p>
            {active.length
              ? 'Monitoramos a meta, quedas e a volta ao estoque de cada item.'
              : 'Abra a ficha de um produto, defina a meta e escolha a forma de pagamento.'}
          </p>
          {!watching.length && (
            <button className="link" onClick={() => go('explorar')}>
              Explorar peças <ArrowRight size={16} />
            </button>
          )}
        </div>
        <div className="watchSummary">
          <div>
            <strong>{matches}</strong>
            <small>Na meta</small>
          </div>
          <div>
            <strong>{watching.length - active.length}</strong>
            <small>Em pausa</small>
          </div>
          <div>
            <strong>{s.alerts.length}</strong>
            <small>Registros</small>
          </div>
        </div>
      </div>
      <Refresh />
      {watching.length > 0 && (
        <section>
          <h2>Peças acompanhadas</h2>
          <div className="watchgrid">
            {watching.map(({ list, item: i, product: p }) => {
              if (!p) return <p key={i.id}>Peça sem dados · {i.id}</p>;
              const n = quote(p, i.offer, i.pay),
                target = i.target,
                met = n != null && !!target && n <= target;
              const onHold = i.status !== 'Quero comprar';
              const offer = p.offers.find((x) => x.id === i.offer);
              const offers = p.offers.filter((o) => !i.offer || i.offer === o.id);
              const checked = offers
                .map((o) => latest(o).at)
                .sort()
                .at(-1);
              return (
                <article className="panel watch" key={list.id + '-' + i.id}>
                  <button className="watchProduct" onClick={() => go('produto', { id: p.id })}>
                    <Art p={p} />
                    <div>
                      <small>
                        {list.name} · {offer?.store ?? 'Todas as lojas'}
                      </small>
                      <h3>{title(p)}</h3>
                    </div>
                  </button>
                  <div className="split">
                    <div>
                      <small>{i.pay === 'card' ? 'Cartão' : 'Pix'} sem frete</small>
                      <strong>{brl(n)}</strong>
                    </div>
                    <div className="text-right">
                      <small>Meta</small>
                      <strong className={met ? 'mint' : ''}>{target ? brl(target) : 'Sem meta'}</strong>
                    </div>
                  </div>
                  {target && n != null ? (
                    <div>
                      <progress aria-label="Proximidade da meta" value={Math.min(target, n)} max={n} />
                      <p className={met ? 'mint' : ''}>
                        {met ? 'Meta atingida' : brl(n - target) + ' acima da meta'}
                      </p>
                    </div>
                  ) : (
                    <p>
                      {n == null
                        ? 'Aguardando oferta nessa condição.'
                        : 'Queda mínima de ' + (i.drop ?? 5) + '% ou retorno ao estoque.'}
                    </p>
                  )}
                  <small>{checked ? 'Observado em ' + stamp(checked) : 'Cotação pendente'}</small>
                  <div className="split">
                    {onHold ? (
                      <span className="warn">Em pausa · {i.status}</span>
                    ) : (
                      <button className="btn" onClick={() => update(list, i, { paused: !i.paused })}>
                        {i.paused ? <Play size={15} /> : <Pause size={15} />}
                        {i.paused ? 'Retomar' : 'Pausar'}
                      </button>
                    )}
                    <button
                      className="link"
                      onClick={() => {
                        change({ ...s, active: list.id });
                        go('produto', { id: i.id });
                      }}
                    >
                      Editar meta <ArrowRight size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
      <section>
        <div className="split">
          <h2>Histórico de alertas</h2>
          {!!s.alerts.length && (
            <select aria-label="Tipo de alerta" value={filter} onChange={(e) => select(e.target.value)}>
              {['Todas', 'Meta atingida', 'Queda de preço', 'Voltou ao estoque'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          )}
        </div>
        {events.length ? (
          events.map((a) => <Alert key={a.key} a={a} />)
        ) : (
          <p className="note">
            {s.alerts.length ? 'Nenhum registro desse tipo.' : 'Nenhuma nova ocorrência.'}
          </p>
        )}
      </section>
      <p className="note">
        A base é consultada ao abrir o site, ao voltar para a aba e a cada cinco minutos de uso. Ao retornar,
        o BuildPC percorre as observações disponíveis entre as visitas. Os registros ficam aqui, sem envio de
        e-mail ou push.
      </p>
    </div>
  );
}
