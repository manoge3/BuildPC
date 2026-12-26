import { z } from 'zod';
z.config({ jitless: true });
import { categories } from './core';
const label = z.string().trim().min(1).max(180);
const id = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]{0,95}$/i)
  .refine((s) => !['constructor', 'prototype', 'toString'].includes(s));
const cents = z.int().min(0).max(999999999);
const date = z.iso.datetime({ offset: true });
const url = z.url({ protocol: /^https$/ }).refine((s) => !new URL(s).username && !new URL(s).password);
export const point = z
  .strictObject({
    at: date.refine((d) => Date.parse(d) <= Date.now() + 60000),
    archive: z.boolean().optional(),
    pix: cents.positive().optional(),
    card: cents.positive().optional(),
    part: cents.positive().optional(),
    months: z.int().min(1).max(120).optional(),
    stock: z.enum(['in', 'unknown', 'out']),
  })
  .refine((p) => p.stock === 'out' || p.pix || p.card);
const offer = z.strictObject({
  id,
  store: label,
  url,
  seller: label.optional(),
  reputation: label.optional(),
  returns: label.optional(),
  shipping: z.record(z.string().regex(/^(\d{8}|\*)$/), cents).optional(),
  coupon: z.strictObject({ code: label, off: cents, min: cents, until: date, rule: label }).optional(),
  foreign: z
    .strictObject({
      country: label,
      from: label,
      currency: z.string().length(3),
      original: cents,
      rate: z.number().positive(),
      day: z.iso.date(),
      included: cents,
      extra: cents.optional(),
      rule: label,
      source: url,
    })
    .optional(),
  points: z
    .array(point)
    .min(1)
    .max(25000)
    .refine((a) => a.every((v, i) => !i || Date.parse(a[i - 1].at) < Date.parse(v.at))),
});
const product = z.strictObject({
  id: id.refine((s) => !s.startsWith('demo-')),
  cat: z.string().refine((s) => Object.hasOwn(categories, s)),
  brand: label,
  model: label,
  variant: label,
  sku: label,
  condition: z.enum(['Novo', 'Usado', 'Recondicionado', 'Referência']),
  warranty: z.int().min(0).max(600).optional(),
  spec: z.record(
    label.refine((s) => !['__proto__', 'prototype', 'constructor'].includes(s)),
    z.union([label, z.number().nonnegative()]),
  ),
  source: url
    .refine((s) =>
      [
        'www.nvidia.com',
        'www.amd.com',
        'www.gigabyte.com',
        'br.msi.com',
        'www.deepcool.com',
        'www.pichau.com.br',
      ].includes(new URL(s).host),
    )
    .optional(),
  offers: z.array(offer).max(100),
});
export const feed = z
  .array(product)
  .min(1)
  .max(1000)
  .superRefine((rows, ctx) => {
    const ids = new Set<string>(),
      offers = new Set<string>(),
      skus = new Set<string>();
    for (const p of rows) {
      const identity = JSON.stringify([p.brand.toLowerCase(), p.sku.toUpperCase(), p.condition, p.warranty]);
      for (const o of p.offers)
        for (const t of o.points) {
          if (
            (t.part != null && (!t.months || !t.card || Math.abs(t.card - t.months * t.part) > t.months)) ||
            (t.archive && t.stock === 'in')
          )
            ctx.addIssue({ code: 'custom', message: 'Revisar prazo, estoque ou total em ' + o.id });
        }
      if (
        (!p.offers.length && !p.source) ||
        ids.has(p.id) ||
        skus.has(identity) ||
        p.offers.some((o) => offers.has(o.id) || !offers.add(o.id))
      )
        ctx.addIssue({ code: 'custom', message: 'Identidade ambígua. Revisar ' + p.id });
      for (const k of ['GB', 'Potência', 'Comprimento', 'Máximo', 'Consumo', 'Hz', 'Limite', 'Fonte'])
        if (k in p.spec && typeof p.spec[k] !== 'number')
          ctx.addIssue({ code: 'custom', message: 'Esperado número em ' + k });
      ids.add(p.id);
      skus.add(identity);
    }
  });
const entry = z.strictObject({
  id,
  status: z.enum(['Quero comprar', 'Comprei', 'Já tenho']),
  qty: z.int().min(1).max(99),
  paid: cents.optional(),
  priority: label.optional(),
  target: cents.optional(),
  watch: z.boolean().optional(),
  paused: z.boolean().optional(),
  drop: z.number().min(1).max(99).optional(),
  offer: id.optional(),
  pay: z.enum(['pix', 'card']).optional(),
  alternatives: z.array(id).max(100).optional(),
});
const snap = z.record(
  id,
  z.object({
    qty: z.int(),
    price: cents.optional(),
    observed: date.optional(),
    stock: z.boolean().optional(),
    offer: id.optional(),
    pay: z.enum(['pix', 'card']).optional(),
  }),
);
export const localState = z
  .object({
    active: id,
    lists: z
      .array(
        z.object({
          id,
          name: label,
          budget: cents.optional(),
          saved: cents.optional(),
          items: z.array(entry).max(200),
        }),
      )
      .min(1)
      .max(100),
    prior: z.record(id, snap),
    alerts: z
      .array(
        z.object({
          key: z.string(),
          msg: z.string(),
          at: date,
          id,
          list: id,
          reason: label.optional(),
          amount: cents.optional(),
          was: cents.optional(),
          store: label.optional(),
          pay: z.enum(['pix', 'card']).optional(),
        }),
      )
      .max(300),
  })
  .refine((s) => s.lists.some((l) => l.id === s.active));

export const state = localState.refine((s) =>
  s.lists.every((l) => l.items.every((i) => !i.id.startsWith('demo-'))),
);
// Only display retail links for a reviewed store and its exact public origin.
const shops = new Map([
  ['KaBuM!', 'https://www.kabum.com.br'],
  ['Pichau', 'https://www.pichau.com.br'],
  ['TerabyteShop', 'https://www.terabyteshop.com.br'],
]);
export const publicFeed = feed.refine((products) =>
  products.every((p) =>
    p.offers.every((o) => {
      if (!URL.canParse(o.url)) return false;
      const origin = shops.get(o.store);
      return (
        !!origin &&
        new URL(o.url).origin === origin &&
        (!o.foreign || (URL.canParse(o.foreign.source) && new URL(o.foreign.source).origin === origin))
      );
    }),
  ),
);
