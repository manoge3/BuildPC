import { type Product, type List } from './core';
export function check(list: List, ps: Product[], bios?: number) {
  const rows = list.items.map((i) => ({ p: ps.find((p) => p.id === i.id), qty: i.qty }));
  const get = (cat: string) => rows.find((r) => r.p?.cat === cat)?.p?.spec ?? {};
  const cpu = get('cpu'),
    board = get('board'),
    gpu = get('gpu'),
    psu = get('psu'),
    box = get('box'),
    cool = get('cooler'),
    ssd = get('ssd');
  const issues: { type: string; text: string }[] = [];
  const test = (
    a: unknown,
    b: unknown,
    msg: string,
    ok = (a: unknown, b: unknown) => a === b,
    kind = 'Incompatível',
  ) => {
    if (a == null || b == null) issues.push({ type: 'Pendente', text: msg });
    else if (!ok(a, b)) issues.push({ type: kind, text: msg + ' (' + a + ' / ' + b + ')' });
  };
  const fits = (a: unknown, b: unknown) => Number(a) <= Number(b);
  test(cpu.Socket, board.Socket, 'Confira o socket da CPU e da placa-mãe.');
  test(cpu.Chipset, board.Chipset, 'Consulte a lista de CPUs do chipset.');
  test(
    cpu.BIOS,
    bios,
    'Verifique a versão mínima da BIOS antes de instalar a CPU.',
    fits,
    'Atualização necessária',
  );
  const ram = rows.filter((x) => x.p?.cat === 'ram');
  for (const r of ram.length ? ram : [undefined])
    test(r?.p?.spec.RAM, board.RAM, 'Use memória do mesmo padrão da placa-mãe.');
  if (cpu.RAM) test(cpu.RAM, board.RAM, 'Confira o controlador de memória do processador.');
  test(
    ram.length && ram.every((r) => r.p?.spec.GB)
      ? ram.reduce((a, x) => a + Number(x.p!.spec.GB) * x.qty, 0)
      : undefined,
    board.Máximo,
    'Confira o limite de memória em GB e os slots disponíveis.',
    fits,
  );
  test(board.Formato, box.Formatos, 'Confira o formato aceito pelo gabinete.', (a, b) =>
    String(b).split(',').includes(String(a)),
  );
  test(gpu.Comprimento, box.Limite, 'Confira o comprimento da GPU e o espaço em mm.', fits);
  test(gpu.Fonte, psu.Potência, 'Compare os watts recomendados para a GPU com a potência da fonte.', fits);
  test(gpu.Conector, psu.Conector, 'Verifique os cabos de alimentação da GPU.');
  test(cpu.Socket, cool.Socket, 'Confira a fixação do cooler.', (a, b) =>
    String(b).split(',').includes(String(a)),
  );
  test(cpu.Consumo, cool.Capacidade, 'Confira a capacidade térmica da refrigeração.', fits);
  if (String(ssd.Formato).includes('M.2'))
    test(
      ssd.Protocolo,
      board['M.2'],
      'Verifique o protocolo e o tamanho do slot M.2.',
      (a, b) => String(b).includes(String(a)) && String(b).includes(String(ssd.Formato).split(' ')[1]),
    );
  for (const cat of ['cpu', 'board', 'gpu', 'box', 'psu'])
    if (rows.filter((r) => r.p?.cat === cat).reduce((a, r) => a + r.qty, 0) > 1)
      issues.push({ type: 'Pendente', text: 'Há peças repetidas. Mova as opções extras para alternativas.' });
  return issues;
}
export const labSource =
  'https://www.computerbase.de/artikel/grafikkarten/rtx-5060-rtx-4060-rtx-3060-rx-7600-b580-rx-9060-xt-test.97078/seite-5';
import scenarios from './benchmarks.json'
export const tests=scenarios.flatMap(group=>group.values.map(([model,mode,avg,low])=>({
 gpu:String(model),game:group.game,rt:group.rt,scale:mode+' Quality',avg:Number(avg),low:Number(low),source:labSource.replace('seite-5','seite-'+group.page)
})))
export function lookup(model: string,game:string,res:string,rt:string,scale:string,fg:string){
 if(res!=='1080p'||fg!=='Desligada')return
 return tests.find(t=>t.game===game&&t.gpu===model&&t.rt===rt&&t.scale===scale)
}
export function perFrame(cost: number, gain?: number) {
  return gain && gain > 0 && cost > 0 ? Math.round(cost / gain) : undefined;
}
