'use client';
import { useEffect, useState } from 'react';
import { usePC } from './context';
import { parseShare, shareList } from '../lib/persistence';
import { title, totals, brl, delta } from '../lib/core';
export function PlanTools() {
  const { ps, s, change, list, edit, go, notify, demo } = usePC();
  const [share, set] = useState(''),
    [chosen, pick] = useState<string[]>([]),
    [other, compare] = useState('');
  const target = s.lists.find((l) => l.id === other && l.id !== list.id);
  const plans = [list, ...(target ? [target] : [])],
    items = list.items.filter((i) => chosen.includes(i.id));
  useEffect(() => {
    if (!demo) set(location.hash.slice(1));
  }, [demo]);
  const incoming = parseShare(share, ps);
  const link =
    typeof window === 'undefined' || !items.length
      ? ''
      : location.origin + '/?p=lista#' + shareList({ ...list, items });
  return (
    <>
      {share && (
        <div className="insight stack">
          {incoming.length ? (
            <>
              <h3>Montagem compartilhada</h3>
              <p>{incoming.map((i) => i.qty + ' × ' + title(ps.find((p) => p.id === i.id)!)).join(' · ')}</p>
              <button
                className="btn primary"
                onClick={() => {
                  const id = crypto.randomUUID();
                  change({
                    ...s,
                    active: id,
                    lists: [...s.lists, { id, name: 'PC compartilhado', items: incoming }],
                  });
                  set('');
                  history.replaceState(history.state, '', location.pathname + location.search);
                }}
              >
                Salvar uma cópia sem alterar meus PCs
              </button>
            </>
          ) : (
            <p>Link incompleto ou peças fora do catálogo.</p>
          )}
        </div>
      )}
      <details className="smart">
        <summary>Organizar, comparar e compartilhar</summary>
        <div className="fields">
          <label>
            Renomear montagem
            <input
              maxLength={60}
              defaultValue={list.name}
              onBlur={(e) => {
                if (e.target.value.trim()) edit({ name: e.target.value.trim() });
                else e.target.value = list.name;
              }}
            />
          </label>
          <label>
            Comparar com
            <select value={target?.id ?? ''} onChange={(e) => compare(e.target.value)}>
              <option value="">Selecione outro PC</option>
              {s.lists
                .filter((l) => l.id !== list.id)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
            </select>
          </label>
        </div>
        {target && (
          <>
            <div className="split">
              {plans.map((l) => (
                <b key={l.id}>
                  {l.name} · {brl(totals(l, ps).total)} {totals(l, ps).unknown ? '(parcial)' : ''}
                </b>
              ))}
            </div>
            {[...new Set(plans.flatMap((l) => l.items.map((i) => i.id)))].map((id) => (
              <div className="line" key={id}>
                <span>{ps.find((p) => p.id === id)?.model}</span>
                <b>{plans.map((l) => l.items.find((i) => i.id === id)?.qty ?? 0).join(' → ')} unidades</b>
              </div>
            ))}
            {!plans.some((l) => totals(l, ps).unknown) && (
              <p>Diferença entre totais · {delta(totals(target, ps).total - totals(list, ps).total)}</p>
            )}
          </>
        )}
        {!demo && (
          <>
            <button className="link" onClick={() => go('dados')}>
              Exportar ou importar backup
            </button>
            <p>
              Selecione até 40 itens para compartilhar. Só os identificadores e quantidades vão no link. Quem
              o receber poderá ver as peças.
            </p>
            {list.items.map((i) => (
              <label key={i.id} className="check">
                <input
                  type="checkbox"
                  checked={chosen.includes(i.id)}
                  disabled={chosen.length >= 40 && !chosen.includes(i.id)}
                  onChange={(e) =>
                    pick(e.target.checked ? [...chosen, i.id] : chosen.filter((id) => id !== i.id))
                  }
                />
                {i.qty} × {ps.find((p) => p.id === i.id)?.model}
              </label>
            ))}
            {!!link && (
              <div className="actions mt-3">
                <input
                  value={link}
                  readOnly
                  aria-label="Link da montagem"
                  onFocus={(e) => e.target.select()}
                />
                <button
                  className="btn"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(link);
                      notify('Link copiado');
                    } catch {
                      notify('Selecione o link para copiar.');
                    }
                  }}
                >
                  Copiar link
                </button>
              </div>
            )}
          </>
        )}
      </details>
    </>
  );
}
