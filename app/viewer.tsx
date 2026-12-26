'use client';
import { useState, useRef, useEffect } from 'react';
import { categories } from '../lib/core';
import type { mount } from './rig';
const sockets: Record<string, string> = {
  cpu: 'Soquete da CPU',
  ram: 'DIMM',
  gpu: 'PCIe x16 e energia da GPU',
  ssd: 'M.2 para unidades compatíveis',
  board: 'ATX de 24 pinos e EPS da CPU',
  cooler: 'CPU_FAN ou conector indicado no manual',
  psu: 'Saídas ATX, EPS, PCIe e SATA conforme o modelo',
  hd: 'Dados e energia SATA',
  box: 'Painel frontal, áudio e USB',
  fan: 'SYS_FAN ou hub compatível',
};
const shapes: Record<string, number[]> = {
  box: [10, 10, 300, 280],
  board: [27, 25, 218, 185],
  cpu: [69, 52, 64, 63],
  ram: [159, 42, 36, 88],
  ssd: [45, 134, 84, 16],
  gpu: [22, 158, 227, 35],
  psu: [20, 225, 126, 52],
  hd: [165, 235, 76, 33],
  cooler: [40, 34, 108, 91],
  fan: [249, 60, 51, 51],
};
export function Diagram({
  items,
  selected,
  select,
  play = true,
}: {
  items: string[];
  selected: string;
  select: (v: string) => void;
  play?: boolean;
}) {
  return (
    <svg
      className="diagram"
      viewBox="0 0 320 302"
      role="img"
      aria-label="Disposição esquemática dos componentes"
    >
      {Object.entries(shapes).map(([k, [x, y, w, h]]) => {
        const has = items.includes(k),
          on = selected === k;
        return (
          <g
            key={k}
            onClick={() => select(k)}
            className={on ? 'moving' : ''}
            style={{
              pointerEvents: k === 'cooler' && !on ? 'none' : undefined,
              animationPlayState: play ? 'running' : 'paused',
              animationDelay: play ? '0s' : '-2.8s',
              cursor: 'pointer',
            }}
            opacity={k === 'cooler' && !on ? 0 : 1}
          >
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx="3"
              stroke={on ? '#075de3' : '#647e9f'}
              strokeWidth={on ? 2 : 1}
              strokeDasharray={has ? '' : '4 3'}
              fill={on ? '#145bce' : has ? '#cadcf5' : '#f7faff'}
              fillOpacity={has || on ? 1 : 0.45}
            />
            {['fan', 'cooler'].includes(k) && (
              <circle
                cx={x + w / 2}
                cy={y + h / 2}
                r={h * 0.4}
                fill="none"
                stroke={on ? 'white' : '#8296ad'}
              />
            )}
            <text
              x={x + w / 2}
              y={k === 'box' ? 21 : k === 'board' ? 38 : y + h / 2 + 4}
              textAnchor="middle"
              fill={on ? 'white' : '#15375f'}
              fontSize="10"
              fontWeight="650"
            >
              {({ board: 'Placa-mãe', box: 'Gabinete', psu: 'Fonte' } as Record<string, string>)[k] ||
                k.toUpperCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
export function Viewer({
  items,
  selected,
  select,
}: {
  items: string[];
  selected: string;
  select: (s: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    rig = useRef<ReturnType<typeof mount> | null>(null);
  const [mode, set] = useState(false),
    [failed, error] = useState(false),
    [open, toggle] = useState(true),
    [spread, expand] = useState(false),
    [ready, built] = useState(false);
  const state = { items, selected, open, spread };
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
    rig.current?.update(state);
  });
  useEffect(() => {
    const el = ref.current;
    if (!mode || !el) return;
    let live = true;
    const lost = (e?: Event) => {
      e?.preventDefault();
      if (live) {
        error(true);
        set(false);
      }
    };
    el.addEventListener('webglcontextlost', lost);
    import('./rig')
      .then(({ mount }) => {
        if (live) {
          rig.current = mount(el, select);
          rig.current.update(latest.current);
          built(true);
        }
      })
      .catch(() => lost());
    return () => {
      live = false;
      el.removeEventListener('webglcontextlost', lost);
      rig.current?.dispose();
      rig.current = null;
      built(false);
    };
  }, [mode, select]);
  return (
    <div className="bench">
      <div className="split">
        <b>{items.length} tipos selecionados</b>
        <button
          className="btn"
          onClick={() => {
            set(!mode);
            error(false);
          }}
        >
          {mode ? 'Ver em 2D' : failed ? 'Tentar 3D novamente' : 'Explorar em 3D'}
        </button>
      </div>
      {failed && <p role="status">O 3D ficou indisponível. O diagrama continua interativo.</p>}
      {mode ? (
        <>
          <canvas ref={ref} aria-label="PC esquemático em 3D. Arraste para girar ou use os controles." />
          {!ready && <p role="status">Preparando a cena…</p>}
          <div className="actions">
            {(
              [
                ['Girar à esquerda', -0.42, 1, '↶'],
                ['Girar à direita', 0.42, 1, '↷'],
                ['Aproximar', 0, 0.86, '+'],
                ['Afastar', 0, 1.16, '−'],
              ] as const
            ).map(([label, a, z, t]) => (
              <button key={label} className="btn" aria-label={label} onClick={() => rig.current?.move(a, z)}>
                {t}
              </button>
            ))}
            <button className="link" onClick={() => rig.current?.reset()}>
              Centralizar
            </button>
          </div>
          <div className="actions">
            <button className="btn" aria-pressed={spread} onClick={() => expand(!spread)}>
              {spread ? 'Reunir peças' : 'Vista explodida'}
            </button>
            <button className="btn" aria-pressed={open} onClick={() => toggle(!open)}>
              {open ? 'Fechar painel' : 'Ver interior'}
            </button>
          </div>
        </>
      ) : (
        <Diagram items={items} selected={selected} select={select} />
      )}
      <div className="partFocus" key={selected}>
        <img
          loading="lazy"
          width={86}
          height={60}
          src={
            '/' +
            (selected === 'box'
              ? 'studio/tower0'
              : ['hd', 'fan'].includes(selected)
                ? 'studio/' + selected
                : selected) +
            '.webp'
          }
          alt=""
        />
        <div>
          <b>{categories[selected]}</b>
          <p>{sockets[selected] || 'Conexão conforme as saídas da placa de vídeo.'}</p>
        </div>
      </div>
      <small>
        Esquema sem escala. A estrutura representa o espaço de montagem. Confirme as medidas e conexões nos
        manuais.
      </small>
    </div>
  );
}
