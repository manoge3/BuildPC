# BuildPC 2.0 · entrega de 26 de dezembro de 2026

[Site](https://buildpc-liard.vercel.app/) · [Código](https://github.com/manoge3/BuildPC/tree/feat/buildpc-2) · [Preview de QA](https://buildpc-3gjz5iql4-gui-s-projects5.vercel.app/) · [Manutenção de preços](monitoramento.md)

## O que muda

- Experimente “hevit h2002d branco e roxo”, “RTX 2060 Super”, “monitor de 144 Hz”, “PC gamer até R$ 4.000” e “placa-mãe B550 com dois slots NVMe”. Termos de jogos cobertos podem abrir o FPS Lab. O mecanismo usa regras e aproximação ortográfica limitada. Confira as alternativas quando não houver resultado exato.
- PCs prontos traz três configurações comerciais. As bases AM4 e AM5 são sugestões parciais. O comparador recebe até quatro produtos da mesma categoria. Meus PCs compara duas listas locais por vez.
- O radar mantém lacunas nos gráficos de 7, 30, 90, 180 e 365 dias. Quedas e aumentos exigem sete datas com preços e uma observação em estoque hoje. A base real não tem densidade suficiente para tendências ou notas completas. O modo de demonstração é separado.
- No montador, “Conferido” vale somente para a linha exibida. Mesmo soquete não garante suporte de BIOS. Limites de GPU, cooler, radiador, memória e conexões exigem medidas, revisão e manual. Não há matriz completa de BIOS, consumo, conectores e pistas por SKU.
- Curso com 14 módulos, destaque de localização, controles por passo, cuidados e progresso. O visualizador usa peças genéricas e representa uma unidade por categoria. Verifique medidas nos manuais.

## Fontes e limites

O catálogo registra 68 fichas e 61 anúncios com uma observação cada. As URLs de origem ficam em [catalog.json](../lib/catalog.json). Há registros de Pichau, TerabyteShop e KaBuM!. Valores de arquivo podem divergir do checkout. A consulta à plataforma não é uma nova consulta às lojas. Não há APIs comerciais, base homologada de usados ou cobertura integral das marcas e categorias. As imagens são ilustrações.

Dados de [NVIDIA](https://www.nvidia.com/pt-br/geforce/graphics-cards/compare/), [AMD](https://www.amd.com/en/support/downloads/drivers.html/processors/ryzen/ryzen-3000-series/amd-ryzen-5-3600.html), [MSI](https://br.msi.com/Motherboard/B550M-A-PRO/Specification) e [Gigabyte](https://www.gigabyte.com/br/Motherboard/B550M-AORUS-ELITE-rev-10-11-12/sp). Códigos de referência são identificadores internos.

Em [benchmarks.json](../lib/benchmarks.json), cada grupo guarda jogo, página, modo RT e tuplas de GPU, tecnologia, média e percentil de 1%. Os resultados vêm das seções explícitas de rasterização ou ray tracing da [ComputerBase](https://www.computerbase.de/artikel/grafikkarten/rtx-5060-rtx-4060-rtx-3060-rx-7600-b580-rx-9060-xt-test.97078/seite-3), páginas 3 a 7, em 1080p com upscaling Quality. Cada cenário liga à página correspondente. Não há previsão por CPU ou RAM. O comparador usa Pix dividido pela média no mesmo jogo, rasterização e DLSS Quality. O custo incremental de upgrade usa medições do próprio usuário.

Curso apoiado em [Intel](https://www.intel.com/content/www/us/en/gaming/resources/how-to-build-a-gaming-pc.html), [MSI](https://br.msi.com/Landing/how-to-build-a-pc) e [Corsair](https://www.corsair.com/ww/en/explorer/diy-builder/power-supply-units/are-psu-cables-universal/).

## Arquitetura

Next.js App Router, React e TypeScript estrito. Início e fichas recebem HTML do servidor. Filtros na URL e comparação na sessão da aba. Sitemap e URLs canônicas de produção. Dados estruturados sem notas ou ofertas simuladas. Centavos inteiros e datas de Brasília. Curso e Three.js sob demanda. A cena limita resolução e redesenha em interação, alteração de estado ou animação. Ao perder WebGL, retorna ao SVG com opção de tentar novamente.

| Área | Implementação |
| --- | --- |
| Busca, preços, séries e alertas | lib/core.ts, app/shop.tsx, app/market.tsx, app/inbox.tsx |
| Lotes e revisão de versão | lib/validation.ts, lib/ingest.ts, lib/prices.ts, lib/catalog-client.ts |
| Montagens e desempenho | app/plans.tsx, lib/compat.ts, app/upgrade.tsx |
| Visualização e curso | app/viewer.tsx, app/rig.ts, app/course.tsx |
| Cópias, links e armazenamento | lib/persistence.ts, lib/backup.ts, app/share.tsx |
| Navegação, SEO e cabeçalhos | app/buildpc.tsx, app/produto, app/sitemap.ts, proxy.ts, next.config.mjs |

Busca com texto normalizado em cache por objeto e paginação de 16 resultados. O lote tem limite de mil produtos. Para escalar, separar índice, paginar API e medir tráfego e latência com séries maiores. Sem ensaio com milhares de produtos.

## Segurança e privacidade

- Sem autenticação ou dependência de Supabase. GET de catálogo somente lê dados versionados. Sem endpoint de gravação, importação remota, proxy externo ou envio de mensagens. Sem rastreadores instalados.
- CSP com nonce em produção. A compilação dinâmica do validador foi desativada após uma violação no Chromium. Estilos em atributos continuam liberados para posicionamento e movimento. Proteção contra incorporação, política de referência restrita e restrições de permissões. CORS sem acesso genérico. Sem limitador por IP próprio. Tráfego de leitura depende também dos controles da hospedagem.
- Catálogo, origens, listas e quantidades validados. Importação limitada a 1 MB. Links incluem apenas IDs e quantidades escolhidos no fragmento. Qualquer pessoa com o link pode ver as peças. Backup importa listas e recalcula cotações. Favoritos e progresso ficam fora do arquivo.
- Dados locais sem criptografia própria podem ser alterados ou apagados. Uma cópia inválida é separada para recuperação quando possível. Sem sincronização entre dispositivos.
- As duas variáveis antigas exclusivas de preview foram renomeadas para RETIRED_BUILDPC_1 e RETIRED_BUILDPC_2 e esvaziadas. A integração disponível não permite apagar a linha. Nenhum outro projeto foi alterado.

## Validação

Verificação de tipos, compilação de produção, importação em modo de conferência, 34 testes unitários e de integração e sete scripts de navegador. Chromium, Firefox e WebKit, 18 fluxos por motor na suíte visual, 15 dimensões de início entre 320 × 568 e 3840 × 2160, zoom CSS de 200%, toque, teclado, falha de rede e reconexão, restauração, comparação, alertas, filtros e retorno. Axe em telas selecionadas. Corrigido o erro de largura de seletores no WebKit e repetidos os testes. Perda intencional do WebGL2 em Chromium via SwiftShader. Sem Safari físico, leitor de tela real ou GPU de celular. Npm audit sem avisos conhecidos na execução. Os testes não certificam ausência de falhas.

| Medianas de três execuções locais | LCP anterior | LCP 2.0 | CLS 2.0 | Maior evento 2.0 |
| --- | ---: | ---: | ---: | ---: |
| 390 × 844 | 88 ms | 120 ms | 0,0179 | 32 ms |
| 1440 × 900 | 96 ms | 104 ms | 0,00062 | 64 ms |

Os tempos locais aumentaram. Recursos transferidos no teste local de aproximadamente 1,21 MB. Sem medições de usuários reais, INP de campo ou garantia de 60 FPS.

## Operação e reversão

1. Revisar origem, código, condições, pagamento e garantia. Conferir links manualmente, inclusive redirecionamentos. Não importar anúncios de outra variante.
2. Executar o comando de conferência em [monitoramento](monitoramento.md) e só depois gravar o lote. Atualizar testes de contagem ao ampliar a base. Manter observações anteriores.
3. Executar as suítes do README na versão de produção local. Gerar preview de buildpc, conferir arquivos, /api/feed, /produto/hv-h2002wp, /sitemap.xml e a navegação.
4. Publicar a versão conferida. Para regressões, restaurar na Vercel o deployment anterior do BuildPC, dpl_EGSbBrdc8GZEsQKgpDxwokvma8Jm. A revisão anterior no GitHub é f28acd20e0b102619d703dbc54be7c525f86e2b9. Exportar os planos antes de voltar para uma versão que não reconheça IDs novos.

## 2.0.1 · Imagens e movimento

As 19 ilustrações adicionais em `public/studio` são modelos autorais de referência. Os ângulos e encaixes são esquemáticos. Na abertura, arraste para os lados ou escolha GPU, CPU e PC. Toque no desenho para alternar camadas ou abrir a lateral. Nas fichas, use o botão de ampliação e Esc para sair. O curso alterna a ilustração da peça com sua localização no gabinete. O movimento respeita a preferência do sistema por animação reduzida.

Para reproduzir as imagens, crie a pasta public/studio se necessário e execute `blender --background --factory-startup -t 6 --python-exit-code 1 -P scripts/studio.py` a partir da raiz. Confira as transparências e os enquadramentos antes de substituir as versões publicadas.

Repetimos os 34 testes, as sete suítes de navegador e adicionamos `npm run test:motion`. A nova suíte cobre os três motores, larguras de 320, 390, 720, 768 e 1440 pixels, alternância por toque, ampliação, fechamento por teclado e movimento reduzido. O teste de desempenho local registrou 1.389.147 bytes. A mediana de LCP foi de 116 ms em 390 × 844 e 108 ms em 1440 × 900, com CLS de 0,0179 e 0,00062. Esses números excluem a latência do acesso ao site público.

Para voltar apenas à versão 2.0, restaure o deployment `dpl_BnX2HRNtFiGg88kTHMsGYgSmKthm` ou use a revisão `ece64621bc71d6942a73d5c17794edf81d51d61e`.
