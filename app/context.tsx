'use client';
import type { SyncInfo } from '../lib/catalog-client';
import { createContext, useContext } from 'react';
import {
  Cpu,
  MemoryStick,
  Monitor,
  Headphones,
  HardDrive,
  Layers,
  Microchip,
  CircuitBoard,
  Box,
  Power,
  Fan,
  Mouse,
  Keyboard,
  type LucideIcon,
} from 'lucide-react';
import { type State, type List, type Item, type Product, brl } from '../lib/core';
export type Route = Record<string, string>;
export type Context = {
  favorites: string[];
  star: (id: string) => void;
  s: State;
  list: List;
  ps: Product[];
  catalog: SyncInfo;
  demo: boolean;
  r: Route;
  go: (p: string, args?: Route, replace?: boolean) => void;
  change: (s: State) => void;
  edit: (patch: Partial<List>) => void;
  save: (p: Product, patch?: Partial<Item>) => void;
  toggle: (p: Product) => void;
  compare: Product[];
  notify: (t: string) => void;
};
export const C = createContext<Context>(null!);
export const usePC = () => useContext(C);
const icons: Record<string, LucideIcon> = {
  cpu: Cpu,
  ram: MemoryStick,
  gpu: Microchip,
  ssd: HardDrive,
  monitor: Monitor,
  headset: Headphones,
  board: CircuitBoard,
  psu: Power,
  box: Box,
  cooler: Fan,
  keyboard: Keyboard,
  mouse: Mouse,
};
export function Icon({ cat, size = 21 }: { cat: string; size?: number }) {
  const I = icons[cat] ?? Layers;
  return <I size={size} strokeWidth={1.65} />;
}
const specialized: Record<string, string> = {
  'hv-h2002wp': 'lilac',
  '683l9aa': 'carbon',
  'rz04-03240100-r3u1': 'carbon',
  '90-ga4uzz-00uanf': 'snow',
  '90-ga41zz-00uanf': 'twin',
  'doe360-bk': 'liquid',
  'ca-601w': 'tower1',
  'mcr-cv400-bk': 'tower0',
  'ca-603b': 'tower2',
};
export function artPath(p: Product) {
  const key =
    specialized[p.id] || (['mic', 'audio', 'hd', 'fan', 'pad', 'mousepad'].includes(p.cat) ? p.cat : '');
  if (key) return '/studio/' + key + '.webp';
  if (p.cat === 'pc') return '/studio/tower0.webp';
  if (p.cat === 'gpu' && p.brand === 'NVIDIA') return '/studio/twin.webp';
  return [
    'gpu',
    'cpu',
    'ram',
    'ssd',
    'monitor',
    'cooler',
    'board',
    'mouse',
    'keyboard',
    'headset',
    'box',
    'cam',
    'psu',
  ].includes(p.cat)
    ? '/' + p.cat + '.webp'
    : '';
}
export function Art({ p }: { p: Product }) {
  const src = artPath(p);
  return src ? (
    <img alt="" src={src} decoding="async" loading="lazy" className="art" />
  ) : (
    <Icon cat={p.cat} size={72} />
  );
}
export const toCents = (t: string) =>
  t.trim()
    ? Math.max(0, Math.min(999999999, Math.round((Number(t.replace(',', '.')) || 0) * 100)))
    : undefined;
export function Money({ label, n, set }: { label: string; n?: number; set: (n?: number) => void }) {
  return (
    <label>
      {label} (R$)
      <input
        key={n}
        type="number"
        min="0"
        step="0.01"
        inputMode="decimal"
        placeholder="0,00"
        defaultValue={n == null ? '' : (n / 100).toFixed(2)}
        onBlur={(e) => set(toCents(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
      />
    </label>
  );
}
export function Pick({
  label,
  values,
  v,
  set,
}: {
  label: string;
  values: string[];
  v: string;
  set: (s: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={v} onChange={(e) => set(e.target.value)}>
        {values.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
export function Stat({ label, n, green = false }: { label: string; n?: number | string; green?: boolean }) {
  return (
    <div className="stat">
      <small>{label}</small>
      <strong key={n} className={green ? 'mint' : ''}>
        {typeof n === 'string' ? n : brl(n)}
      </strong>
    </div>
  );
}
export function Head({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="head">
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
  );
}
