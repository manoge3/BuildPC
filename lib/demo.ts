import { type Product, type Point } from './core';
export function demo(): Product[] {
  const rows: [string, string, number, Product['spec']][] = [
    [
      'gpu',
      'Vetor G8',
      154000,
      { Memória: '8 GB', Comprimento: 285, Fonte: 550, Conector: '8 pinos', Consumo: 180 },
    ],
    ['cpu', 'Órbita 6', 79000, { Socket: 'S5', Chipset: 'B6', BIOS: 4, RAM: 'DDR5', Consumo: 65 }],
    ['ram', 'Pulso 16', 25900, { RAM: 'DDR5', GB: 16, Kit: '1 × 16 GB' }],
    ['ssd', 'Atlas 1 TB', 35900, { Formato: 'M.2 2280', Protocolo: 'NVMe' }],
    ['monitor', 'Prisma 24', 95000, { Hz: 144, Painel: 'IPS', Resolução: 'Full HD' }],
    [
      'gpu',
      'Vetor G12',
      211000,
      { Memória: '12 GB', Comprimento: 325, Fonte: 650, Conector: '16 pinos', Consumo: 240 },
    ],
    [
      'board',
      'Núcleo B6',
      59000,
      { Socket: 'S5', Chipset: 'B6', RAM: 'DDR5', Máximo: 64, Formato: 'ATX', 'M.2': '2280 NVMe' },
    ],
    ['board', 'Núcleo A4', 39000, { Socket: 'S4', Chipset: 'A4', RAM: 'DDR4', Máximo: 32, Formato: 'mATX' }],
    ['psu', 'Energia 600', 32000, { Potência: 600, Conector: '8 pinos' }],
    ['box', 'Espaço M', 24000, { Limite: 300, Formatos: 'ATX,mATX' }],
    ['cooler', 'Brisa 120', 13500, { Socket: 'S5', Capacidade: 90 }],
    ['headset', 'Eco', 14000, { Conexão: 'USB' }],
  ];
  return rows.map(([cat, model, n, spec], i) => {
    const offers = [0, 1].map((j) => {
      const points: Point[] = [];
      let level = 1,
        seed = 6924 + i * 119 + j * 911;
      const random = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      for (let d = 364; d >= 0; d--) {
        if (d % 59 === 20) continue;
        if (random() < 0.27) level = 0.7 * level + 0.3 + (random() - 0.5) * 0.115;
        const pix = Math.round(n * (level + 0.06 * j + (d > 0 ? 0.12 : 0) + d * 0.0004));
        points.push({
          at: new Date(Date.now() - d * 86400000).toISOString().slice(0, 13) + ':00:00Z',
          pix,
          card: Math.round(pix * 1.1),
          months: 10,
          stock: d === 5 ? 'out' : 'in',
        });
      }
      return {
        id: 'demo-' + i + '-' + j,
        store: j ? 'Loja Sul' : 'Loja Norte',
        shipping: { '*': j ? 0 : 3900, '01001000': 0 },
        coupon: j
          ? undefined
          : {
              code: 'TESTE',
              off: 2000,
              min: 10000,
              until: '2099-01-01T00:00:00Z',
              rule: 'Para primeira compra de R$ 100 ou mais',
            },
        foreign: j
          ? {
              from: 'China',
              country: 'China',
              original: n / 5,
              currency: 'USD',
              rate: 5,
              day: points.at(-1)!.at.slice(0, 10),
              included: 1000,
              extra: 0,
              rule: 'Simulação de preço com tributos inclusos',
              source: 'Exemplo fictício',
            }
          : undefined,
        points,
      };
    });
    return {
      id: 'demo-' + i,
      brand: 'Demo',
      cat,
      model,
      sku: 'TESTE-' + i,
      variant: '',
      spec,
      condition: 'Novo',
      warranty: 12,
      offers,
      evidence: {
        preço: 95 - i,
        desempenho: 75 + i,
        construção: 70,
        garantia: 60,
        suporte: 85,
        avaliações: 90,
      },
    };
  });
}
