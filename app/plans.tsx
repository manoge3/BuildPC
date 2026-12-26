'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
const Course = dynamic(() => import('./course'));
import { Viewer } from './viewer';
import { PlanTools } from './share';
import { Upgrade } from './upgrade';
import { ArrowRight, ArrowUpRight, Trash2, Plus, ChevronRight } from 'lucide-react';
import {
  brl,
  categories,
  delta,
  title,
  quote,
  totals,
  type List,
  type Item,
  type Product,
} from '../lib/core';
import { check, lookup, labSource, tests } from '../lib/compat';
import { usePC, Art, Head, Money, Stat, Pick } from './context';
const parts = ['cpu', 'gpu', 'board', 'ram', 'ssd', 'psu', 'box', 'cooler', 'monitor', 'fan', 'hd'];
function ProductSelect({
  cat,
  id,
  set,
  skip,
  placeholder,
}: {
  cat: string;
  id: string;
  set: (id: string) => void;
  skip?: string;
  placeholder?: string;
}) {
  const { ps } = usePC(),
    options = ps.filter((x) => x.cat === cat && x.id !== skip);
  return (
    <label>
      {categories[cat]}
      <select value={id} onChange={(e) => set(e.target.value)}>
        <option value="">
          {options.length ? (placeholder ?? 'Selecionar peça') : 'Sem modelo verificado'}
        </option>
        {options.map((p) => (
          <option key={p.id} value={p.id}>
            {title(p)} · {brl(quote(p))}
          </option>
        ))}
      </select>
    </label>
  );
}
function Row({ p, i }: { p: Product; i: Item }) {
  const { go, list, edit, save, ps } = usePC(),
    [choice, set] = useState('');
  const price = quote(p, i.offer, i.pay),
    other = ps.find((x) => x.id === choice),
    newPrice = quote(other),
    old = i.status === 'Já tenho' || i.status === 'Comprei';
  const alternatives = i.alternatives ?? [],
    write = (patch: Partial<Item>) => save(p, patch);
  const replacement = {
    ...i,
    id: choice,
    status: 'Quero comprar',
    watch: false,
    offer: undefined,
    pay: undefined,
    paid: undefined,
    target: undefined,
    alternatives: [...alternatives.filter((x) => x !== choice), p.id],
  };
  const scenario = { ...list, items: list.items.map((x) => (x.id === p.id ? replacement : x)) };
  const issues = other
    ? check(scenario, ps).filter((x) => x.type !== 'Pendente' && x.type !== 'Conferido')
    : [];
  return (
    <div className="panel stack entry">
      <div className="split">
        <button className="rowName" onClick={() => go('produto', { id: p.id })}>
          <Art p={p} />
          <div>
            <h3>{title(p)}</h3>
            <small>
              {categories[p.cat]} · {p.offers.find((o) => o.id === i.offer)?.store ?? 'Menor preço'} ·{' '}
              {i.pay === 'card' ? 'Cartão' : 'Pix'} · {brl(price)} por unidade
            </small>
          </div>
        </button>
        <button
          className="square"
          aria-label={'Remover ' + title(p)}
          onClick={() => edit({ items: list.items.filter((x) => x.id !== i.id) })}
        >
          <Trash2 size={18} />
        </button>
      </div>
      <div className="fields">
        <Pick
          label="Situação"
          values={['Quero comprar', 'Já tenho', 'Comprei']}
          v={i.status}
          set={(status) => write({ status })}
        />
        <label>
          Quantidade
          <input
            type="number"
            min={1}
            max={99}
            key={i.qty}
            defaultValue={i.qty}
            onBlur={(e) => write({ qty: Math.max(1, Math.min(99, Math.floor(+e.target.value))) })}
          />
        </label>
        <Pick
          label="Prioridade"
          values={['Normal', 'Alta', 'Baixa']}
          v={i.priority ?? 'Normal'}
          set={(priority) => write({ priority })}
        />
        {i.status === 'Comprei' ? (
          <Money label="Pago por unidade" n={i.paid} set={(paid) => write({ paid })} />
        ) : (
          <Money
            label="Meta por unidade"
            n={i.target}
            set={(target) => write({ target, watch: !!target || i.watch })}
          />
        )}
      </div>
      <div className="actions">
        {i.target && price != null ? (
          <span className={price <= i.target ? 'mint' : ''}>
            {price <= i.target ? 'Meta atingida' : brl(price - i.target) + ' acima da meta'}
          </span>
        ) : null}
        {i.watch ? (
          <>
            <button className="btn" onClick={() => write({ paused: !i.paused })}>
              {i.paused ? 'Retomar' : 'Pausar'} alertas
            </button>
            <button className="link" onClick={() => write({ watch: false, paused: false })}>
              Cancelar alertas
            </button>
          </>
        ) : (
          <button className="btn" onClick={() => write({ watch: true, paused: false })}>
            Ativar alertas
          </button>
        )}
      </div>
      {i.watch && (
        <label>
          Queda mínima para alerta (%)
          <input
            type="number"
            min="1"
            max="99"
            key={i.drop}
            defaultValue={i.drop ?? 5}
            onBlur={(e) => write({ drop: Math.min(99, Math.max(1, +e.target.value)) })}
          />
        </label>
      )}
      {ps.some((x) => x.cat === p.cat && x.id !== p.id) && (
        <details>
          <summary>Alternativas e upgrade ({alternatives.length})</summary>
          <div className="stack mt-4">
            {alternatives.map((id) => (
              <button className="link" key={id} onClick={() => set(id)}>
                {ps.find((p) => p.id === id)?.model} · {brl(quote(ps.find((p) => p.id === id)))}{' '}
                <ChevronRight size={16} />
              </button>
            ))}
            <ProductSelect cat={p.cat} skip={p.id} id={choice} set={set} />
            {other && (
              <>
                <p>
                  {price != null && newPrice != null
                    ? 'Diferença de cotação ' + delta((newPrice - price) * i.qty)
                    : 'Preços incompletos'}{' '}
                  · Custo adicional de compra{' '}
                  {newPrice == null || (!old && price == null)
                    ? 'pendente'
                    : delta((newPrice - (old ? 0 : price!)) * i.qty)}
                  . Garantia da alternativa {other.warranty ?? '—'} meses.
                </p>
                <p>
                  {issues.length
                    ? 'Exige revisão de peças adicionais. ' + issues.map((x) => x.text).join(' ')
                    : 'Confira as verificações pendentes antes da troca.'}{' '}
                  Sem ganho de FPS validado para esta configuração.
                </p>
                <Upgrade
                  key={choice}
                  cost={
                    newPrice == null || (!old && price == null)
                      ? undefined
                      : (newPrice - (old ? 0 : price!)) * i.qty
                  }
                />
                {list.items.some((x) => x.id === choice) ? (
                  <p>Essa peça já está na lista.</p>
                ) : (
                  <div className="actions">
                    {!alternatives.includes(choice) && (
                      <button
                        className="btn"
                        onClick={() => write({ alternatives: [...alternatives, choice] })}
                      >
                        Guardar sem somar
                      </button>
                    )}
                    <button className="btn primary" onClick={() => edit({ items: scenario.items })}>
                      Confirmar troca
                    </button>
                  </div>
                )}
                {old && (
                  <small>
                    Ao confirmar, o item anterior vira alternativa e sai do total. Duplique a lista antes para
                    preservar a montagem original.
                  </small>
                )}
              </>
            )}
          </div>
        </details>
      )}
    </div>
  );
}
function Prebuilt({ list }: { list: List }) {
  const { ps } = usePC(),
    [cost, set] = useState<number>(),
    [assembly, a] = useState<number>(),
    [license, b] = useState<number>(),
    [delivery, c] = useState<number>(),
    [warranty, w] = useState<number>();
  const unknown = parts
    .slice(0, 8)
    .filter((k) => !list.items.some((i) => ps.some((p) => p.cat === k && p.id === i.id)));
  const sum = totals(
    {
      ...list,
      items: list.items
        .filter((i) => ps.some((p) => p.id === i.id && parts.slice(0, 8).includes(p.cat)))
        .map((i) => ({ ...i, status: 'Quero comprar' })),
    },
    ps,
  );
  const inc = [assembly, license, delivery, warranty],
    total = sum.total + inc.reduce<number>((a, n) => a + (n ?? 0), 0),
    ok = !unknown.length && !sum.unknown && inc.every((x) => x != null);
  return (
    <details className="panel">
      <summary>Comparar com um PC pronto</summary>
      <div className="stack mt-5">
        <p>
          Escolha na montagem as mesmas peças do PC anunciado. Esta comparação exclui monitor e periféricos.
          Deixe as desconhecidas em aberto. Informe custos adicionais para montar por conta própria, inclusive
          zero quando confirmado.
        </p>
        <div className="fields">
          <Money label="PC pronto entregue" n={cost} set={set} />
          <Money label="Montagem" n={assembly} set={a} />
          <Money label="Licença" n={license} set={b} />
          <Money label="Entrega" n={delivery} set={c} />
          <Money label="Garantia extra" n={warranty} set={w} />
        </div>
        <p>
          Peças cotadas e adicionais informados {brl(total)}.{' '}
          {unknown.length
            ? 'Sem identificação de ' + unknown.map((k) => categories[k]).join(', ') + '. '
            : ''}
          {ok && cost != null
            ? 'Diferença frente ao PC pronto ' + delta(total - cost)
            : 'Comparação incompleta. Verifique as garantias e os modelos exatos.'}
        </p>
      </div>
    </details>
  );
}
export function Plans({ builder }: { builder: boolean }) {
  const { ps, s, list, go, edit, change, save, demo } = usePC(),
    [name, set] = useState(''),
    [bios, version] = useState<number>();
  const t = totals(list, ps),
    issues = check(list, ps, bios),
    [copy, duplicate] = useState(false);
  const [focus, select] = useState('board'),
    [swap, request] = useState<{ p: Product; id: string }>();
  const installed = parts.filter(
    (c) => c !== 'monitor' && list.items.some((i) => ps.some((p) => p.id === i.id && p.cat === c)),
  );
  function add(p: Product) {
    select(p.cat);
    const before = list.items.find((i) => ps.some((t) => t.cat === p.cat && t.id === i.id));
    if (before && before.id !== p.id && !['ram', 'ssd', 'fan', 'hd', 'monitor'].includes(p.cat)) {
      request({ p, id: before.id });
      return;
    }
    request(undefined);
    if (!list.items.some((i) => i.id === p.id)) save(p);
  }
  const high = ['Alta', 'Normal', 'Baixa'];
  return (
    <>
      <Head
        title={builder ? 'Montar PC' : 'Meus PCs'}
        sub={
          builder
            ? 'Comece pelo que você já tem. Duplique a montagem para testar um upgrade.'
            : 'Planeje a compra em etapas. Os valores são unitários, sem frete nem cupons.'
        }
      />
      <div className="actions mb-5">
        <label>
          Lista ativa
          <select value={list.id} onChange={(e) => change({ ...s, active: e.target.value })}>
            {s.lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <button className="btn" onClick={() => go(builder ? 'lista' : 'montar')}>
          {builder ? 'Ver lista' : 'Verificar montagem'}
          <ArrowRight size={16} />
        </button>
        <button className="link" onClick={() => go('fps')}>
          Abrir FPS Lab
        </button>
      </div>
      <PlanTools key={list.id} />
      <details className="mb-5">
        <summary>Nova lista ou cópia</summary>
        <form
          className="actions mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            const l = { ...(copy ? list : { items: [] }), id: crypto.randomUUID(), name: name.trim() };
            change({ ...s, active: l.id, lists: [...s.lists, l] });
            set('');
          }}
        >
          <input
            aria-label="Nome da nova lista"
            required
            placeholder="Nome da lista"
            maxLength={60}
            value={name}
            onChange={(e) => set(e.target.value)}
          />
          <label className="check">
            <input type="checkbox" checked={copy} onChange={(e) => duplicate(e.target.checked)} />
            Copiar atual
          </label>
          <button className="btn">Criar lista</button>
        </form>
      </details>
      {builder && (
        <div className="workbench">
          <Viewer items={installed} selected={focus} select={select} />
          <div className="slots">
            <div className="split">
              <h2>Componentes</h2>
              <button className="link" onClick={() => go('guias')}>
                Aprender a montar
              </button>
            </div>
            {!list.items.length && !demo && (
              <details className="smart">
                <summary>Começar com uma sugestão</summary>
                {(
                  [
                    ['Base AM4 · DDR4', '100-100000927box', 'b550m-a-pro', 'kvr32n22s8-16'],
                    [
                      'Base AM5 · DDR5',
                      '100-100001015box-br',
                      'b650m-gaming-wifi-rev-1-0',
                      'kf556c40bbk2-16',
                    ],
                  ] as const
                ).map(([name, ...ids]) => (
                  <button
                    key={name}
                    className="line w-full"
                    onClick={() =>
                      edit({ items: ids.map((id) => ({ id, qty: 1, status: 'Quero comprar' })) })
                    }
                  >
                    {name}
                    <span>
                      {brl(ids.reduce((s, id) => s + (quote(ps.find((p) => p.id === id)) ?? 0), 0))} · 3 peças
                    </span>
                  </button>
                ))}
                <small>
                  Sugestão parcial de CPU, placa e RAM. Verifique a BIOS. Confira peças restantes e a
                  necessidade de GPU dedicada.
                </small>
              </details>
            )}
            {parts.map((cat) => {
              const currents = ps.filter((p) => p.cat === cat && list.items.some((i) => i.id === p.id));
              const selected = currents[0];
              return (
                <div className={'slot ' + (focus === cat ? 'chosen' : '')} key={cat}>
                  <button onClick={() => select(cat)} aria-pressed={focus === cat}>
                    <span>{selected ? '✓' : '+'}</span>
                    {categories[cat]}
                  </button>
                  <div className="fitChoice">
                    <select
                      aria-label={'Escolher ' + categories[cat]}
                      value={selected?.id ?? ''}
                      onChange={(e) => {
                        const p = ps.find((p) => p.id === e.target.value);
                        if (p) add(p);
                      }}
                    >
                      <option value="" disabled>
                        Selecionar
                      </option>
                      {ps
                        .filter((p) => p.cat === cat)
                        .map((p) => (
                          <option value={p.id} key={p.id}>
                            {title(p)} · {brl(quote(p))}
                          </option>
                        ))}
                    </select>
                  </div>
                  {currents.length > 1 && <small>{currents.length} modelos na lista</small>}
                  {swap?.p.cat === cat && list.items.some((i) => i.id === swap.id) && (
                    <div className="insight">
                      <p>
                        Substituir por {title(swap.p)}? A peça antiga vira alternativa e sai do total.
                        Duplique o PC antes para manter os valores pagos e as metas.
                      </p>
                      <div className="actions">
                        <button
                          className="btn primary"
                          onClick={() => {
                            edit({
                              items: list.items.map((i) =>
                                i.id === swap.id
                                  ? { id: swap.p.id, status: 'Quero comprar', qty: 1, alternatives: [i.id] }
                                  : i,
                              ),
                            });
                            request(undefined);
                          }}
                        >
                          Trocar peça
                        </button>
                        <button className="link" onClick={() => request(undefined)}>
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <div className="split mt-4">
              <b>{t.unknown ? 'Subtotal conhecido' : 'Total de peças'}</b>
              <b>{brl(t.total)}</b>
            </div>
            <small>Últimas referências sem frete. Confira cada oferta antes de comprar.</small>
          </div>
        </div>
      )}
      <div className="panel stack mb-5">
        <div className="stats">
          <Stat label={'Configuração' + (t.unknown ? ' parcial' : '')} n={t.total} />
          <Stat label="Gasto realizado" n={t.paid} />
          <Stat label="Falta comprar" n={t.left} />
          <Stat label="Falta poupar" n={t.save} green />
        </div>
        <div className="fields">
          <Money label="Orçamento de compras" n={list.budget} set={(budget) => edit({ budget })} />
          <Money label="Poupança disponível" n={list.saved} set={(saved) => edit({ saved })} />
        </div>
        {list.budget != null && (
          <>
            <progress max={list.budget || 1} value={t.left + t.paid} />
            <p>
              Saldo no orçamento {delta(list.budget - t.left - t.paid)} · peças já disponíveis ficam fora do
              gasto.
            </p>
          </>
        )}
        {!!t.unknown && (
          <p className="warn">Totais parciais. Faltam {t.unknown} valores de compra ou cotações.</p>
        )}
      </div>
      {builder && (
        <div className="stack">
          <div className="panel stack">
            <h2>Compatibilidade</h2>
            <label>
              Versão numérica da BIOS, se aplicável
              <input
                type="number"
                min={0}
                placeholder="Desconhecida"
                onChange={(e) => version(e.target.value ? +e.target.value : undefined)}
              />
            </label>
            {issues.map((i, n) => (
              <div key={n} className="issue">
                <b className={i.type === 'Pendente' ? '' : i.type === 'Conferido' ? 'mint' : 'warn'}>
                  {i.type}
                </b>
                <p>{i.text}</p>
              </div>
            ))}
            {!issues.length && (
              <p>
                Adicione componentes relacionados para conferir encaixes. A montagem sempre depende da revisão
                e dos manuais.
              </p>
            )}
          </div>
          <Prebuilt list={list} />
        </div>
      )}
      <section className="stack">
        <div className="split">
          <h2>{list.name}</h2>
          <button className="btn primary" onClick={() => go('explorar')}>
            <Plus size={16} />
            Adicionar peça
          </button>
        </div>
        {!list.items.length && (
          <div className="panel">
            <h3>Escolha sua primeira peça</h3>
            <p className="note">
              Salve um produto pelo ícone de marcador. Adicione uma meta para acompanhar o preço.
            </p>
          </div>
        )}
        {[...list.items]
          .sort((a, b) => high.indexOf(a.priority ?? 'Normal') - high.indexOf(b.priority ?? 'Normal'))
          .map((i) => {
            const p = ps.find((p) => p.id === i.id);
            return p ? <Row key={list.id + i.id} p={p} i={i} /> : <p key={i.id}>Item sem cotação · {i.id}</p>;
          })}
      </section>
    </>
  );
}
export function Lab() {
  const { list, ps, demo, r: route } = usePC();
  const current = (cat: string) => ps.find((p) => p.cat === cat && list.items.some((i) => i.id === p.id));
  const [cpu, c] = useState(current('cpu')?.id ?? ''),
    [gpu, g] = useState(current('gpu')?.id ?? ps.find((p) => p.cat === 'gpu')?.id ?? ''),
    [ram, m] = useState(current('ram')?.id ?? '');
  const [game, j] = useState(tests.find((t) => t.game === route.game)?.game ?? 'Cyberpunk 2077'),
    [res, r] = useState('1080p'),
    [quality, q] = useState('Preset da fonte'),
    [rt, t] = useState('Desligado'),
    [scale, u] = useState('DLSS Quality'),
    [fg, f] = useState('Desligada'),
    [channels, ch] = useState('Desconhecido'),
    [goal, set] = useState(75);
  const model = ps.find((p) => p.id === gpu)?.model ?? '',
    ref = quality === 'Preset da fonte' ? lookup(model, game, res, rt, scale, fg) : undefined;
  const series = tests.filter((t) => t.game === game && t.rt === rt && t.scale === scale);
  const hz = Number(current('monitor')?.spec.Hz);
  return (
    <>
      <Head
        title="FPS Lab"
        sub={'Montagem de referência · ' + list.name + '. Altere o cenário sem mudar sua lista.'}
      />
      <div className="panel fields">
        <ProductSelect cat="cpu" id={cpu} set={c} />
        <ProductSelect cat="gpu" id={gpu} set={g} />
        <ProductSelect cat="ram" id={ram} set={m} />
        <Pick label="Canais de memória" v={channels} set={ch} values={['Desconhecido', 'Um', 'Dois']} />
        <Pick
          label="Jogo"
          v={game}
          set={j}
          values={[
            ...new Set(tests.map((t) => t.game)),
            'CS2',
            'Valorant',
            'Fortnite',
            'Minecraft',
            'Red Dead Redemption 2',
            'Forza Horizon 5',
          ]}
        />
        <Pick label="Resolução" v={res} set={r} values={['1080p', '1440p', '4K']} />
        <Pick
          label="Qualidade"
          v={quality}
          set={q}
          values={['Preset da fonte', 'Baixa', 'Média', 'Alta', 'Ultra']}
        />
        <Pick label="Ray tracing" v={rt} set={t} values={['Desligado', 'Ligado']} />
        <Pick
          label="Upscaling"
          v={scale}
          set={u}
          values={[...new Set(tests.map((t) => t.scale)), 'Nativo']}
        />
        <Pick label="Geração de quadros" v={fg} set={f} values={['Desligada', 'Ligada']} />
        <label>
          Meta de FPS
          <input
            type="number"
            min={1}
            max={1000}
            value={goal || ''}
            onChange={(e) => set(Number(e.target.value))}
          />
        </label>
      </div>
      <section className="stack">
        <h2>Sem benchmark comparável para o PC completo</h2>
        <p>
          Não há amostra validada para essa combinação de CPU, memória, canais, patch e GPU. Faixa provável e
          custo por FPS adicional indisponíveis.
          {hz && goal > hz ? ' Sua meta excede os ' + hz + ' Hz do monitor.' : ''}
        </p>
        {!demo && (
          <div className="panel stack">
            <h3>
              {ref ? 'Referência da GPU' : 'Bancada de referência'} · {game}
            </h3>
            {series.length ? (
              <p>
                Full HD · {scale} · {rt === 'Ligado' ? 'ray tracing' : 'rasterização'} · sem geração de
                quadros. Selecione o preset da fonte e a mesma técnica para localizar sua GPU. O processador e
                a memória do seu PC podem alterar o resultado.
              </p>
            ) : (
              <p>Sem dados para esta técnica. Consulte outro jogo ou altere o ray tracing e o upscaling.</p>
            )}
            {series.length > 0 && (
              <a className="link" href={series[0].source} target="_blank" rel="noreferrer">
                ComputerBase · gráficos e metodologia <ArrowUpRight size={16} />
              </a>
            )}
            {series.map((test) => (
              <div key={test.gpu} className="offer stack">
                <b>
                  {test.gpu} · {test.gpu.endsWith('3060') ? '12' : '8'} GB · {test.scale}
                  {ref === test ? ' · GPU selecionada' : ''}
                </b>
                <div className="stats">
                  <Stat label="FPS médio" n={test.avg.toLocaleString('pt-BR')} />
                  <Stat label="Percentil de 1%" n={test.low.toLocaleString('pt-BR')} />
                  <Stat label="Meta pessoal" n={String(goal)} />
                </div>
                <progress max={Math.max(goal, test.avg)} value={test.avg} />
                <p>
                  {test.low >= goal
                    ? 'Percentil acima ou igual à meta no teste.'
                    : test.avg >= goal
                      ? 'A média alcançou a meta, mas o percentil ficou abaixo.'
                      : 'Média abaixo da meta no teste.'}{' '}
                  Isso não garante estabilidade.
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
export function Guides() {
  const { go } = usePC();
  return (
    <>
      <Head
        title="Aprenda a montar seu próprio PC — do zero"
        sub="Use o manual exato das suas peças. Desconecte a energia antes de instalar ou ajustar componentes."
      />
      <Course />
      <div className="stack">
        {[
          [
            'O que reaproveitar',
            'Cadastre o que você já tem e duplique a lista. Na cópia, teste a nova CPU. Compare socket, chipset e a versão da BIOS com a lista de suporte da placa. Confira a geração da RAM antes de incluir o custo da troca.',
            'montar',
          ],
          [
            'Quando uma queda vale a pena',
            'Compare a mesma variante e condição. Selecione Pix ou cartão e confira a mediana. Uma oferta pode atingir a sua meta e ainda ficar acima da mediana. Some o frete e veja quem vende.',
            'radar',
          ],
          [
            'Como ler um teste de jogos',
            'Compare a mesma cena, resolução e preset. Se a média alcançar sua meta, confira também os quadros mais lentos. O percentil de 1% ajuda a medir a regularidade. Não misture testes com geração de quadros e renderização nativa.',
            'fps',
          ],
        ].map(([t, p, to]) => (
          <article className="panel stack" key={t}>
            <h2>{t}</h2>
            <p>{p}</p>
            <button className="link" onClick={() => go(to)}>
              Abrir ferramenta <ArrowRight size={16} />
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
