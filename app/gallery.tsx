'use client';
import { useRef, useState } from 'react';
import { ZoomIn, X } from 'lucide-react';
import { Art, artPath } from './context';
import { categories, type Product } from '../lib/core';
import { Assembly } from './assembly';
export function Gallery({ p }: { p: Product }) {
  const [detail, show] = useState(false),
    [layers, setLayers] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const second = p.id === 'hv-h2002wp' ? 'earcup' : ['pc', 'box'].includes(p.cat) ? 'inside' : '';
  const url = detail && second ? '/studio/' + second + '.webp' : artPath(p);
  const extra = ['gpu', 'cpu', 'board', 'pc', 'box'].includes(p.cat);
  const alt = 'Ilustração da categoria · ' + categories[p.cat] + (detail ? ' · outro ângulo' : '');
  return (
    <div className="panel photo gallery">
      {layers ? (
        <Assembly initial={p.cat === 'gpu' ? 0 : p.cat === 'cpu' || p.cat === 'board' ? 1 : 2} />
      ) : (
        <button
          className="zoomArt"
          onClick={() => dialog.current?.showModal()}
          aria-label="Ampliar ilustração"
        >
          <span className="magnify">
            <ZoomIn size={19} />
          </span>
          {detail && second ? (
            <img className="art" src={url} key="detail" alt={alt} />
          ) : (
            <Art key="default" p={p} />
          )}
        </button>
      )}
      {(extra || second) && (
        <div className="modes" role="group" aria-label="Visualização da peça">
          <button
            aria-pressed={!detail && !layers}
            onClick={() => {
              show(false);
              setLayers(false);
            }}
          >
            Visão geral
          </button>
          {second && (
            <button
              aria-pressed={detail && !layers}
              onClick={() => {
                show(true);
                setLayers(false);
              }}
            >
              {p.cat === 'headset' ? 'Outro ângulo' : 'Interior'}
            </button>
          )}
          {extra && (
            <button aria-pressed={layers} onClick={() => setLayers(true)}>
              Montagem
            </button>
          )}
        </div>
      )}
      <small>Ilustração da categoria · sem escala</small>
      <dialog
        ref={dialog}
        aria-label={alt}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <button className="square" aria-label="Fechar ilustração" onClick={() => dialog.current?.close()}>
          <X size={22} />
        </button>
        {url ? <img alt={alt} loading="lazy" src={url} /> : <Art p={p} />}
        <p>{alt} · sem escala</p>
      </dialog>
    </div>
  );
}
