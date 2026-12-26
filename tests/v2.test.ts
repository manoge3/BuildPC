import { test } from 'node:test';
import assert from 'node:assert/strict';
import { base, search, initial, totals, type List } from '../lib/core';
import { check, lookup, tests } from '../lib/compat';
import { parseShare, shareList, restore } from '../lib/persistence';
import { publicFeed } from '../lib/validation';
const matches = (q: string) => base.filter((p) => search(p, q)).map((p) => p.id);
function list(...ids: string[]): List {
  return { id: 'test', name: 'test', items: ids.map((id) => ({ id, qty: 1, status: 'Quero comprar' })) };
}
test('Variações ortográficas não misturam cores e sufixos de GPU', () => {
  assert.deepEqual(matches('hevit h2002d branco e roxo'), ['hv-h2002wp']);
  assert.deepEqual(matches('Havti H2002D branco'), ['hv-h2002wp']);
  assert.deepEqual(matches('rtx 2060'), ['rtx-2060-6gb']);
  assert.deepEqual(matches('RTX 2060 Super'), ['rtx-2060-super-8gb']);
  assert.deepEqual(matches('placa-mãe B550 com dois slots NVMe'), ['b550m-aorus-elite']);
  assert.deepEqual(matches('monitor de 144 Hz'), ['gs24f14']);
  assert.equal(matches('PC gamer até R$ 4.000').length, 3);
});
test('Compartilhamento isola compras e rejeita quantidades ou identificadores inválidos', () => {
  const p = base[0],
    l = list(p.id);
  l.budget = 6791;
  l.items[0].paid = 100;
  l.items[0].status = 'Comprei';
  assert.equal(shareList(l), p.id + ':1');
  assert.deepEqual(parseShare(shareList(l), base), list(p.id).items);
  for (const s of ['__proto__:1', p.id + ':100', p.id + ':0', p.id + ':1,' + p.id + ':1', 'foo:1'])
    assert.equal(parseShare(s, base).length, 0);
});
test('Lista incompleta ou com ids repetidos não entra no estado local', () => {
  assert.throws(() => restore('{"lists":[]}'));
  const s = initial();
  s.lists.push(s.lists[0]);
  assert.throws(() => restore(JSON.stringify(s)));
});
test('Compatibilidade separa encaixe, BIOS e limites de memória e gabinete', () => {
  const l = list('b550m-a-pro', 'kf556c40bbk2-16', '100-100001015box-br', 'doe360-bk', 'mcr-cv400-bk');
  l.items[1].qty = 2;
  const errs = check(l, base);
  assert.equal(errs.filter((i) => i.type === 'Incompatível').length, 4);
  assert(errs.some((e) => e.type === 'Pendente' && e.text.includes('BIOS')));
  assert(check(list('b550m-a-pro', '100-100000927box'), base).some((i) => i.type === 'Conferido'));
  assert.equal(check(list(), base).length, 0);
});
test('Amostras têm contexto exato, cenário sem cobertura não devolve previsão', () => {
  assert.equal(tests.length, 140);
  assert.equal(new Set(tests.map((t) => [t.game, t.gpu, t.rt, t.scale].join('/'))).size, tests.length);
  assert(tests.every((t) => t.avg >= t.low && t.low > 0));
  assert.equal(
    lookup('GeForce RTX 4060', 'Cyberpunk 2077', '1080p', 'Desligado', 'DLSS Quality', 'Desligada')?.avg,
    78.7,
  );
  assert.equal(
    lookup('GeForce RTX 4060', 'Cyberpunk 2077', '1080p', 'Desligado', 'DLSS Quality', 'Ligada'),
    undefined,
  );
});
test('Ficha sem cotação não vira peça grátis nem aceita fonte de outro domínio', () => {
  assert.equal(totals(list('rtx-2060-super-8gb'), base).unknown, 1);
  assert(!publicFeed.safeParse([{ ...base.at(-1), source: 'https://example.com/' }]).success);
});
