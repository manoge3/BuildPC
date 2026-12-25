import { useRef, useState } from 'react';
import { Download, Upload, ArrowRight } from 'lucide-react';
import { Head, usePC } from './context';
import type { State } from '../lib/core';

export function LocalData({ ready, issue, latest }: { ready: boolean; issue: string; latest: () => State }) {
  const { s, demo, ps, go, change } = usePC();
  const [message, report] = useState('');
  const [reading, setReading] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  async function restore(file: File) {
    setReading(true);
    try {
      if (file.size > 1_000_000) throw Error();
      const [{ importPlans }, raw] = await Promise.all([import('../lib/backup'), file.text()]);
      const before = latest();
      const restored = importPlans(before, JSON.parse(raw), ps);
      const added = restored.lists.length - before.lists.length;
      if (added) change(restored);
      report(
        added
          ? added === 1
            ? 'Uma lista importada.'
            : added + ' listas importadas.'
          : 'Estas listas já estão salvas aqui.',
      );
    } catch {
      report(
        'Arquivo incompatível. Escolha um JSON do BuildPC de até 1 MB com peças do catálogo atual. Suas listas foram mantidas.',
      );
    } finally {
      setReading(false);
    }
  }
  return (
    <>
      <Head
        title="Dados neste navegador"
        sub={
          demo
            ? 'A demonstração usa listas separadas, com dados fictícios.'
            : 'Suas listas e metas ficam salvas apenas neste navegador e neste endereço.'
        }
      />
      <section className="storage">
        <h2>{s.lists.length === 1 ? 'Uma lista' : s.lists.length + ' listas'}</h2>
        <p>
          {demo
            ? 'Volte aos dados reais para importar ou exportar seus planos.'
            : 'Antes de limpar os dados do navegador ou trocar de dispositivo, exporte uma cópia. Guarde o arquivo em um local privado.'}
        </p>
        {!demo && (
          <>
            <div className="actions">
              <button
                disabled={!ready}
                className="btn primary"
                onClick={() => {
                  const blob = new Blob([JSON.stringify(s)], { type: 'application/json' });
                  const link = document.createElement('a');
                  link.href = URL.createObjectURL(blob);
                  link.download = 'minhas-listas.json';
                  link.click();
                  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
                }}
              >
                <Download size={17} />
                Exportar minhas listas
              </button>
              <input
                type="file"
                accept="application/json,.json"
                ref={picker}
                hidden
                aria-label="Arquivo de listas"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void restore(file);
                }}
              />
              <button disabled={!ready || reading} className="btn" onClick={() => picker.current?.click()}>
                <Upload size={17} />
                Importar listas
              </button>
            </div>
            <p>
              A importação acrescenta listas sem apagar as atuais. Os preços vêm do catálogo e o histórico de
              alertas fica no navegador de origem.
            </p>
          </>
        )}
        <p role="status">{issue || (reading ? 'Lendo o arquivo…' : message)}</p>
        <button className="link" onClick={() => go('lista')}>
          Abrir minha lista <ArrowRight size={16} />
        </button>
      </section>
    </>
  );
}
