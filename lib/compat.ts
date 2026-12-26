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
  const has = (cat: string) => rows.some((r) => r.p?.cat === cat);
  const warn = (type: string, text: string) => issues.push({ type, text });
  const test = (
    a: unknown,
    b: unknown,
    why: string,
    pass: string,
    op: (x: string, y: string) => boolean = (x, y) => x === y,
    fail = 'Incompatível',
  ) => {
    if (a == null || b == null) warn('Pendente', why);
    else if (!op(String(a), String(b))) warn(fail, why + ' (' + a + ' / ' + b + ')');
    else warn('Conferido', pass + ' · ' + a + (a === b ? '' : ' / ' + b));
  };
  const fits = (a: string, b: string) => Number(a) <= Number(b);
  const includes = (a: string, b: string) =>
    b
      .split(',')
      .map((s) => s.trim())
      .includes(a);
  if (has('cpu') && has('board')) {
    test(cpu.Socket, board.Socket, 'Escolha CPU e placa com o mesmo socket.', 'Socket');
    if (cpu.Chipset)
      test(board.Chipset, cpu.Chipset, 'Confira o chipset na lista do fabricante.', 'Chipset', includes);
    test(
      cpu.BIOS,
      bios,
      'Confira a versão mínima da BIOS e o modelo da CPU na lista de suporte da placa.',
      'Versão numérica de BIOS',
      fits,
      'Atualização necessária',
    );
    if (cpu.RAM) test(cpu.RAM, board.RAM, 'Confira o controlador de memória da CPU.', 'Controlador');
  }
  if (has('board') && board.Revisão) warn('Condicional', String(board.Revisão));
  const memory = rows.filter((r) => r.p?.cat === 'ram');
  if (memory.length && has('board')) {
    for (const m of memory)
      test(m.p?.spec.RAM, board.RAM, 'Troque o kit pelo padrão DDR da placa.', 'Tipo da memória');
    const total = (field: 'GB' | 'Kit') =>
      memory.reduce<number | undefined>((a, m) => {
        const v = field === 'GB' ? Number(m.p?.spec.GB) : parseInt(String(m.p?.spec.Kit));
        return a == null || !v ? undefined : a + v * m.qty;
      }, 0);
    test(
      total('GB'),
      board.Máximo,
      'Reduza a capacidade ou escolha outra placa.',
      'Capacidade de RAM em GB',
      fits,
    );
    test(total('Kit'), board.Slots, 'Confira o número de módulos e slots.', 'Módulos e slots', fits);
    if (memory.length > 1)
      warn(
        'Condicional',
        'Kits diferentes podem exigir configuração de frequência e testes de estabilidade.',
      );
  }
  if (has('board') && has('box'))
    test(
      board.Formato,
      box.Formatos,
      'Escolha um gabinete que aceite o formato da placa.',
      'Formato da placa',
      includes,
    );
  if (has('gpu') && has('box'))
    test(
      gpu.Comprimento,
      box.Limite,
      'Confira o comprimento da GPU e o espaço livre após instalar ventoinhas.',
      'Comprimento da GPU em mm',
      fits,
    );
  if (has('gpu') && has('psu')) {
    test(
      gpu.Fonte,
      psu.Potência,
      'Confira a potência recomendada para o sistema e a carga total.',
      'Recomendação de potência em W',
      fits,
      'Condicional',
    );
    test(
      gpu.Conector,
      psu.Conector,
      'Confira na fonte o tipo e a quantidade de conectores da GPU.',
      'Conector de energia',
      includes,
      'Condicional',
    );
  }
  if (has('cpu') && has('cooler')) {
    test(cpu.Socket, cool.Socket, 'Confira a fixação do cooler.', 'Encaixe do cooler', includes);
    test(
      cpu.Consumo,
      cool.Capacidade,
      'Confira se o cooler dissipa o calor em carga sustentada.',
      'Capacidade térmica',
      fits,
      'Condicional',
    );
  }
  if (has('cooler') && has('box')) {
    if (cool.Radiador) {
      test(
        cool.Radiador,
        box.Radiador,
        'Verifique o tamanho máximo de radiador do gabinete.',
        'Limite do radiador em mm',
        fits,
      );
      warn('Condicional', 'Confirme furação, espessura e espaço para RAM e GPU na posição escolhida.');
    } else
      test(
        cool.Altura,
        box['Altura máxima'],
        'Confira a altura do cooler com o painel fechado.',
        'Altura em mm',
        fits,
      );
  }
  if (has('board')) {
    const m2 = rows.filter((r) => r.p?.cat === 'ssd' && String(r.p.spec.Formato).includes('M.2'));
    if (m2.length) {
      for (const m of m2)
        test(
          m.p?.spec.Protocolo,
          board['M.2'],
          'Confira protocolo e tamanho do slot M.2.',
          'Protocolo M.2',
          (a, b) => b.includes(a) && b.includes(String(m.p!.spec.Formato).split(' ')[1]),
          'Condicional',
        );
      test(
        m2.reduce((n, m) => n + m.qty, 0),
        board.NVMe,
        'Confira a quantidade de slots NVMe.',
        'Unidades e slots NVMe',
        fits,
      );
      warn(
        'Condicional',
        'A CPU e a ocupação dos slots podem desativar portas SATA ou dividir pistas PCIe. Consulte o diagrama da placa.',
      );
    }
    const sata = rows.filter((r) => String(r.p?.spec.Protocolo).includes('SATA'));
    if (sata.length)
      test(
        sata.reduce((n, m) => n + m.qty, 0),
        board.SATA,
        'Verifique portas e cabos SATA livres.',
        'Portas SATA',
        fits,
      );
    if (has('fan'))
      warn('Pendente', 'Confira a corrente máxima dos conectores de ventoinha e a alimentação do hub.');
  }
  if (has('pc'))
    warn(
      'Condicional',
      'O computador pronto entra inteiro no total. Separe-o em outra lista para comparar as compras.',
    );
  for (const cat of ['cpu', 'gpu', 'board', 'psu', 'box', 'cooler']) {
    if (rows.filter((r) => r.p?.cat === cat).reduce((a, r) => a + r.qty, 0) > 1)
      warn('Pendente', 'Há componentes repetidos. Use alternativas para comparar sem somar.');
  }
  return issues;
}
export const labSource =
  'https://www.computerbase.de/artikel/grafikkarten/rtx-5060-rtx-4060-rtx-3060-rx-7600-b580-rx-9060-xt-test.97078/seite-5';
import scenarios from './benchmarks.json';
export const tests = scenarios.flatMap((group) =>
  group.values.map(([model, mode, avg, low]) => ({
    gpu: String(model),
    game: group.game,
    rt: group.rt,
    scale: mode + ' Quality',
    avg: Number(avg),
    low: Number(low),
    source: labSource.replace('seite-5', 'seite-' + group.page),
  })),
);
export function lookup(model: string, game: string, res: string, rt: string, scale: string, fg: string) {
  if (res !== '1080p' || fg !== 'Desligada') return;
  return tests.find((t) => t.game === game && t.gpu === model && t.rt === rt && t.scale === scale);
}
export function perFrame(cost: number, gain?: number) {
  return gain && gain > 0 && cost > 0 ? Math.round(cost / gain) : undefined;
}
