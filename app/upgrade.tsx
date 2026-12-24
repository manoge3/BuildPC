'use client';
import { useState } from 'react';
import { Money, Stat } from './context';
import { perFrame } from '../lib/compat';
import { brl, delta } from '../lib/core';
/** Input belongs to the local scenario only. No user measurement enters the shared benchmark dataset. */
export function Upgrade({ cost }: { cost?: number }) {
  const [extra, add] = useState<number>(),
    [before, first] = useState(''),
    [after, second] = useState(''),
    [ok, confirm] = useState(false);
  const gain = ok && +before > 0 && +after > 0 ? +after - +before : undefined;
  const net = extra == null || cost == null ? undefined : extra + cost;
  const ratio = net != null ? perFrame(net, gain) : undefined;
  return (
    <details>
      <summary>Calcular com medições próprias</summary>
      <div className="stack mt-4">
        <p>
          Inclua os custos obrigatórios de placa-mãe, memória, fonte e refrigeração que mudam com o upgrade.
          Digite zero se já conferiu e nada mais será trocado.
        </p>
        <div className="fields">
          <Money label="Peças adicionais" n={extra} set={add} />
          <label>
            FPS antes
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={before}
              onChange={(e) => first(e.target.value)}
            />
          </label>
          <label>
            FPS depois
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={after}
              onChange={(e) => second(e.target.value)}
            />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={ok} onChange={(e) => confirm(e.target.checked)} />
          Usei o mesmo jogo, patch, cena, resolução, preset e técnicas de renderização nos dois testes.
        </label>
        <div className="stats">
          <Stat label="Gasto incremental" n={net == null ? 'Pendente' : delta(net)} />
          <Stat
            label="Ganho informado"
            n={gain == null ? 'Pendente' : gain.toLocaleString('pt-BR') + ' FPS'}
          />
          <Stat label="Por FPS adicional" n={ratio == null ? 'Indisponível' : brl(ratio)} />
        </div>
        <small>Simulação local com os valores informados. A razão exige gasto e ganho positivos.</small>
      </div>
    </details>
  );
}
