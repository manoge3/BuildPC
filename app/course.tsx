'use client';
import { useEffect, useState } from 'react';
import { Diagram } from './viewer';
import { usePC } from './context';
const lessons = [
  [
    'board',
    'Conhecendo os componentes',
    'A placa-mãe conecta CPU, memória e armazenamento. A fonte fornece energia e o gabinete define o espaço útil.',
    'Separe cada peça pelo nome e código.',
    'Confira socket, memória, potência e dimensões nos manuais.',
    'Identifique se a CPU inclui gráficos e se precisa de GPU dedicada.',
    'Confundir a família da placa com a revisão física.',
    'Registre os códigos antes de abrir embalagens.',
  ],
  [
    'box',
    'Preparando a bancada',
    'Uma bancada limpa permite controlar descargas estáticas e não perder parafusos.',
    'Retire o cabo de energia e organize uma mesa firme, seca e sem carpete.',
    'Separe chave Phillips adequada, bandejas e proteção antiestática conforme o manual.',
    'Segure as placas pelas bordas. Use a caixa de papelão da placa como apoio firme.',
    'Trabalhar sobre o exterior do saco antiestático.',
    'Mantenha líquidos afastados e nunca abra a fonte.',
  ],
  [
    'board',
    'Identificando a placa-mãe',
    'A serigrafia e o diagrama do manual identificam as conexões de cada modelo.',
    'Localize o socket, os bancos DIMM e os slots PCIe.',
    'Confira quais conexões M.2 vêm da CPU ou do chipset.',
    'Marque ATX, EPS, CPU_FAN e os pinos do painel frontal no desenho do manual.',
    'Tentar montar pela cor dos conectores.',
    'Mantenha as proteções do socket até a etapa indicada.',
  ],
  [
    'cpu',
    'Instalando e resfriando a CPU',
    'No AM4 os pinos ficam no processador. Em AM5 e LGA ficam no soquete. A trava e a tampa variam.',
    'Abra a retenção conforme o manual e alinhe triângulo e entalhes.',
    'Deposite a CPU sem pressão. Se não assentar, retire e confira. Feche a trava na sequência indicada.',
    'Remova a película da base do cooler. Use pasta conforme o fabricante se não vier aplicada. Fixe com pressão uniforme e conecte ventoinha e bomba conforme os manuais.',
    'Aplicar mais pasta sobre material pré-aplicado ou deixar a película.',
    'Nunca ligue a CPU sem refrigeração instalada. Guarde a tampa do socket.',
  ],
  [
    'ram',
    'Instalando a memória',
    'O manual informa qual slot usar primeiro e quais pares habilitam os canais da CPU.',
    'Confirme a geração DDR e a posição recomendada para seu kit.',
    'Abra apenas as travas móveis e alinhe a fenda do módulo.',
    'Pressione as extremidades por igual até o encaixe completo. Confira os dois lados.',
    'Forçar um módulo invertido ou presumir que slots vizinhos são o par correto.',
    'Se o cooler obstruir o acesso, siga a ordem indicada no manual.',
  ],
  [
    'ssd',
    'SSDs e armazenamento',
    'M.2 indica formato. Confira se o slot aceita o protocolo SATA ou NVMe do SSD.',
    'Ajuste o suporte ao comprimento do módulo e remova o dissipador se houver.',
    'Insira o M.2 no ângulo indicado. Abaixe, fixe no suporte e recoloque o dissipador após remover a película do pad.',
    'Em discos SATA, fixe a unidade na baia e conecte dados à placa e energia à fonte.',
    'Curvar o SSD ao apertar o parafuso.',
    'Verifique se o slot desabilita outra porta necessária.',
  ],
  [
    'box',
    'Preparando o gabinete',
    'O chassi precisa sustentar a placa apenas nos pontos de fixação.',
    'Retire as tampas e apoie o vidro longe das bordas da mesa.',
    'Compare os espaçadores com os furos da placa. Remova os excedentes.',
    'Instale o espelho traseiro se ele vier separado. Defina entradas e saídas de ar.',
    'Deixar um espaçador sob a placa onde não há furo.',
    'Retire todos os parafusos soltos.',
  ],
  [
    'board',
    'Fixando a placa-mãe',
    'Faça uma passagem de cabos antes da instalação em espaços apertados.',
    'Alinhe as portas traseiras com a abertura.',
    'Apoie a placa sobre os espaçadores sem arrastar as trilhas.',
    'Inicie os parafusos à mão e aperte alternadamente até firmar.',
    'Usar os parafusos do gabinete na rosca errada.',
    'Não deforme a placa e confira as abas do espelho.',
  ],
  [
    'psu',
    'Instalando a fonte',
    'A fonte precisa de ventilação e de cabos compatíveis com o modelo exato.',
    'Mantenha a chave em O e o cabo de tomada desconectado.',
    'Oriente a ventoinha para uma abertura livre conforme o gabinete. Fixe com os parafusos corretos.',
    'Passe ATX, EPS, PCIe e SATA pelos recortes próximos ao destino.',
    'Reaproveitar cabos modulares sem compatibilidade expressa do fabricante.',
    'Nunca abra a fonte, mesmo desligada.',
  ],
  [
    'gpu',
    'Instalando a placa de vídeo',
    'Consulte o manual para identificar o slot PCIe principal.',
    'Retire as tampas necessárias e abra a trava do slot.',
    'Alinhe o espelho e encaixe a placa por igual. Fixe-a no gabinete e instale suporte se necessário.',
    'Conecte a alimentação exigida até o encaixe completo, sem dobrar junto ao plugue.',
    'Confundir o cabo EPS da CPU com o PCIe.',
    'Não feche o painel contra o cabo de energia.',
  ],
  [
    'fan',
    'Conectando os cabos',
    'Organize os fios pelo destino e valide cada ligação no manual.',
    'Confira o ATX principal, a alimentação da CPU e a da GPU.',
    'Conecte painel frontal, USB e áudio. Respeite a polaridade dos LEDs.',
    'Ligue CPU_FAN, ventoinhas e controladoras às portas especificadas. Afaste os cabos das hélices.',
    'Ligar ARGB de 5 V em RGB de 12 V.',
    'Respeite a corrente máxima de cada conector.',
  ],
  [
    'box',
    'Revisão antes de ligar',
    'Uma segunda conferência evita desmontagens desnecessárias.',
    'Com a energia desconectada, procure parafusos soltos ou cabos prensados.',
    'Confira encaixes de memória, GPU e armazenamento. Revise cooler, ventoinhas e bomba.',
    'Conecte teclado e monitor à saída de vídeo apropriada. Se houver GPU dedicada, comece pelas saídas dela.',
    'Esquecer a alimentação da CPU no topo da placa.',
    'Só prossiga se não houver cheiro, umidade ou dano visível.',
  ],
  [
    'board',
    'Primeira inicialização',
    'Algumas placas reiniciam durante o treinamento da memória. Consulte os indicadores de diagnóstico.',
    'Com o interior livre e sem tocar nos componentes, ligue à tomada adequada e coloque a fonte em I.',
    'Pressione o botão do gabinete uma vez e aguarde o ciclo inicial indicado no manual.',
    'Entre na UEFI pela tecla indicada. Verifique CPU, RAM, discos, rotação e temperatura.',
    'Interromper o treinamento de memória repetidamente.',
    'Em caso de fumaça ou cheiro de queimado, interrompa a energia se for seguro e procure assistência.',
  ],
  [
    'ssd',
    'Configurando e verificando',
    'Valide o funcionamento básico com os padrões da placa antes de personalizar.',
    'Confira a ordem de boot e prepare a mídia oficial do sistema.',
    'Faça backup e confirme o disco de destino antes de instalar. Use drivers oficiais.',
    'Verifique temperaturas, armazenamento e estabilidade em uso leve antes de aumentar a carga.',
    'Formatar a unidade errada ou ativar perfis de memória antes do teste inicial.',
    'Não interrompa uma atualização de firmware. Confirme modelo, revisão e necessidade antes de atualizar.',
  ],
];
export default function Course() {
  const { demo } = usePC(),
    key = 'buildpc-curso-v1' + (demo ? '-demo' : '');
  const [n, choose] = useState(0),
    [done, mark] = useState<number[]>([]),
    [step, set] = useState(0),
    [play, start] = useState(false),
    [warning, warn] = useState(false);
  const [part, name, intro, a, b, c, avoid, safe] = lessons[n];
  const [map, toggle] = useState(false);
  const photo = [
    ['board', 'cpu', 'gpu'],
    ['studio/tower0', 'board', 'ram'],
    ['studio/socket', 'board', 'studio/inside'],
    ['studio/socket', 'cpu', 'cooler'],
    ['ram', 'board', 'ram'],
    ['ssd', 'ssd', 'studio/hd'],
    ['studio/tower2', 'studio/inside', 'studio/fan'],
    ['studio/inside', 'board', 'studio/tower0'],
    ['psu', 'studio/tower2', 'studio/inside'],
    ['board', 'studio/twin', 'gpu'],
    ['psu', 'studio/inside', 'studio/fan'],
    ['studio/inside', 'cooler', 'monitor'],
    ['studio/tower0', 'board', 'monitor'],
    ['ssd', 'studio/hd', 'studio/tower1'],
  ][n][step];
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(v))
        mark([...new Set<number>(v.filter((i) => Number.isInteger(i) && i >= 0 && i < lessons.length))]);
    } catch {
      warn(true);
    }
  }, [key]);
  useEffect(() => {
    if (!play) return;
    const t = setTimeout(() => {
      if (step < 2) set(step + 1);
      else start(false);
    }, 5500);
    return () => clearTimeout(t);
  }, [play, step]);
  function go(i: number) {
    choose(i);
    start(false);
    set(0);
  }
  return (
    <div className="lesson">
      <div className="drawing">
        <label>
          Módulo {n + 1} de 14
          <select value={n} onChange={(e) => go(+e.target.value)}>
            {lessons.map((l, i) => (
              <option key={l[1]} value={i}>
                {done.includes(i) ? '✓ ' : ''}
                {i + 1}. {l[1]}
              </option>
            ))}
          </select>
        </label>
        <div className="modes">
          <button aria-pressed={!map} onClick={() => toggle(false)}>
            Peça em foco
          </button>
          <button aria-pressed={map} onClick={() => toggle(true)}>
            Localização
          </button>
        </div>
        {!map ? (
          <div className="lessonArt">
            <img
              width={512}
              height={330}
              src={'/' + photo + '.webp'}
              key={n + '-' + step}
              alt={'Ilustração do passo ' + (step + 1) + ' · ' + name}
            />
          </div>
        ) : (
          <Diagram
            key={n + '-' + step}
            play={play}
            items={[...new Set(lessons.slice(0, n + 1).map((l) => l[0]))]}
            selected={part}
            select={(k) => go(lessons.findIndex((l) => l[0] === k))}
          />
        )}
        <small>
          {map
            ? 'Esquema sem escala. Selecione uma peça para abrir a primeira aula relacionada.'
            : 'Ilustração de referência. Confira a posição no diagrama de localização.'}
        </small>
        <div className="actions">
          <button
            className="btn primary"
            onClick={() => {
              if (!play && step === 2) set(0);
              start(!play);
            }}
          >
            {play ? 'Pausar' : step === 2 ? 'Repetir' : 'Demonstrar'}
          </button>
          <button
            className="btn"
            disabled={!step}
            onClick={() => {
              start(false);
              set(step - 1);
            }}
          >
            Voltar passo
          </button>
          <button
            className="btn"
            disabled={step === 2}
            onClick={() => {
              start(false);
              set(step + 1);
            }}
          >
            Avançar passo
          </button>
        </div>
      </div>
      <div className="stack">
        <h2>{name}</h2>
        <p>{intro}</p>
        <ol aria-live="polite">
          {[a, b, c].map((s, i) => (
            <li key={i}>
              <button
                className={'step ' + (step === i ? 'active' : '')}
                aria-current={step === i ? 'step' : undefined}
                onClick={() => {
                  set(i);
                  start(false);
                }}
              >
                <b>{i + 1}</b>
                {s}
              </button>
            </li>
          ))}
        </ol>
        <p>
          <b>Evite</b> · {avoid}
        </p>
        <p>
          <b>Antes de avançar</b> · {safe}
        </p>
        <label>
          {done.length} de 14 módulos concluídos
          <progress value={done.length} max="14" />
        </label>
        {warning && <p>Progresso disponível só nesta sessão.</p>}
        <div className="actions">
          <button className="btn" disabled={n === 0} onClick={() => go(n - 1)}>
            Anterior
          </button>
          <button
            className="btn primary"
            onClick={() => {
              const next = done.includes(n) ? done.filter((i) => i !== n) : [...done, n];
              mark(next);
              try {
                localStorage.setItem(key, JSON.stringify(next));
              } catch {
                warn(true);
              }
            }}
          >
            {done.includes(n) ? 'Desmarcar conclusão' : 'Concluir módulo'}
          </button>
          {n < 13 && (
            <button className="btn" onClick={() => go(n + 1)}>
              Próximo
            </button>
          )}
        </div>
        <div className="actions">
          <a
            className="link"
            href="https://br.msi.com/Landing/how-to-build-a-pc"
            rel="noreferrer"
            target="_blank"
          >
            Manual ilustrado MSI
          </a>
          <a
            className="link"
            href="https://www.intel.com/content/www/us/en/gaming/resources/how-to-build-a-gaming-pc.html"
            rel="noreferrer"
            target="_blank"
          >
            Guia Intel
          </a>
          <a
            className="link"
            href="https://www.corsair.com/ww/en/explorer/diy-builder/power-supply-units/are-psu-cables-universal/"
            rel="noreferrer"
            target="_blank"
          >
            Cabos Corsair
          </a>
        </div>
      </div>
    </div>
  );
}
