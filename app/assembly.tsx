'use client';
import { useState } from 'react';
import { Layers2, Layers3 } from 'lucide-react';

// Separate renders use the same orthographic camera, so the parts fit at any width.
export function Assembly() {
  const [open, expand] = useState(true);
  return (
    <figure className="assembly" data-open={open}>
      <div
        className="exploded"
        role="img"
        aria-label="Ilustração de uma placa de vídeo com circuito, dissipador de calor e três ventoinhas"
      >
        {['pcb', 'sink', 'fans'].map((part) => (
          <img
            key={part}
            alt=""
            src={'/assembly-' + part + '.webp'}
            width="1344"
            height="864"
            fetchPriority="high"
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => expand(!open)}
        className="assemble"
        aria-label={open ? 'Montar a placa de vídeo' : 'Separar as camadas da placa de vídeo'}
      >
        {open ? <Layers2 size={17} /> : <Layers3 size={17} />}
        {open ? 'Montar placa' : 'Ver camadas'}
      </button>
    </figure>
  );
}
