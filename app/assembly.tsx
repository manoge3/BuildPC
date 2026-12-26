'use client';
import { useState, useRef } from 'react';
import { Layers2, Layers3 } from 'lucide-react';
const scenes = [
  {
    id: 'GPU',
    label: 'Placa de vídeo com circuito, dissipador de calor e ventoinhas',
    layers: ['assembly-pcb', 'assembly-sink', 'assembly-fans'],
  },
  {
    id: 'CPU',
    label: 'Soquete, processador e cooler vistos de cima',
    layers: ['studio/socket', 'studio/processor', 'studio/heatsink'],
  },
  {
    id: 'PC',
    label: 'Gabinete com a lateral aberta e vista dos componentes',
    layers: ['studio/tower0', 'studio/inside'],
  },
];
export function Assembly({ initial = 0 }: { initial?: number } = {}) {
  const [open, expand] = useState(true),
    [which, pick] = useState(initial);
  const point = useRef<[number, number] | null>(null);
  const scene = scenes[which];
  function change(n: number) {
    pick((n + scenes.length) % scenes.length);
    expand(true);
  }
  const label =
    which === 2 ? (open ? 'Ver interior' : 'Ver lateral') : open ? 'Juntar camadas' : 'Separar camadas';
  return (
    <figure
      className="assembly"
      data-open={open}
      data-scene={scene.id}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
          const el = e.currentTarget,
            b = el.getBoundingClientRect();
          el.style.setProperty('--turn', ((e.clientX - b.left) / b.width - 0.5) * 13 + 'deg');
          el.style.setProperty('--lean', ((e.clientY - b.top) / b.height - 0.5) * -10 + 'deg');
        }
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty('--turn');
        e.currentTarget.style.removeProperty('--lean');
      }}
    >
      <div
        className="scene"
        key={which}
        onPointerDown={(e) => {
          point.current = [e.clientX, e.clientY];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerCancel={() => (point.current = null)}
        onPointerUp={(e) => {
          if (!point.current) return;
          const dx = e.clientX - point.current[0],
            dy = e.clientY - point.current[1];
          point.current = null;
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) change(which + (dx < 0 ? 1 : -1));
          else if (Math.abs(dx) + Math.abs(dy) < 9) expand(!open);
        }}
      >
        <div className="exploded" role="img" aria-label={'Ilustração · ' + scene.label}>
          {(which === 2 ? [scene.layers[open ? 0 : 1]] : scene.layers).map((part) => (
            <img
              alt=""
              key={part}
              draggable={false}
              src={'/' + part + '.webp'}
              width="1344"
              height="864"
              fetchPriority={which === 0 ? 'high' : 'auto'}
            />
          ))}
        </div>
      </div>
      <div className="artSwitch">
        <div role="group" aria-label="Ilustração interativa">
          {scenes.map((x, n) => (
            <button key={x.id} aria-pressed={n === which} onClick={() => change(n)}>
              {x.id}
            </button>
          ))}
        </div>
        <button
          className="assemble"
          aria-label={
            which === 0 && open
              ? 'Montar a placa de vídeo'
              : which === 0
                ? 'Separar as camadas da placa de vídeo'
                : label
          }
          onClick={() => expand(!open)}
        >
          {open ? <Layers2 size={17} /> : <Layers3 size={17} />}
          {label}
        </button>
      </div>
    </figure>
  );
}
