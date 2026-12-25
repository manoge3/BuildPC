# Validação da prévia · 24/12/2026

[Aplicação](https://buildpc-wpzrhzled-gui-s-projects5.vercel.app/) · [Comparar lojas](https://buildpc-wpzrhzled-gui-s-projects5.vercel.app/?p=produto&id=b550m-a-pro) · [Demonstração sintética](https://buildpc-wpzrhzled-gui-s-projects5.vercel.app/?demo=1&p=produto&id=demo-0) · [Branch no GitHub](https://github.com/manoge3/BuildPC/tree/dev/buildpc)

## Resultado

| Verificação | Resultado observado |
| --- | --- |
| TypeScript estrito e compilação Next.js | Passaram |
| Testes automatizados do domínio e integração | 27 de 27 passaram. Incluem arredondamento, cupons, frete, impostos, lacunas, variação, colisão de SKU, memória, BIOS e ausência de benchmark |
| PostgreSQL em PGlite | Migração, dois lotes reprocessados, alerta único, remoção e limite entre contas passaram |
| Supabase do BuildPC | RLS testada com duas identidades em transação revertida. A segunda enxergou zero registros da primeira e não conseguiu atualizá-los. O catálogo anônimo retornou 31 variantes e 34 anúncios, incluindo um esgotado |
| Navegadores | Chromium, Firefox e WebKit em Linux. 18 cenários concluídos em cada motor, com 11 dimensões avaliadas na home. Nenhum erro registrado na rodada final |
| Acessibilidade automatizada | axe-core em Chromium, página inicial, produto, central de alertas, Radar e catálogo de mouses, regras WCAG 2 A, AA e 2.1 AA selecionadas. Nenhuma violação detectada nessas telas. Não é certificação |
| Alerta no navegador | Preço sintético caiu até a meta. Duas visitas produziram uma mensagem, e a remoção persistiu |
| Duas lojas no navegador | A oferta da TerabyteShop foi restaurada após recarregar. A troca para a Pichau mostrou diferença de R$ 70 e total atualizado, antes do frete |
| Vercel | Destino staging, estado READY. Página e /api/feed responderam HTTP 200 via integração. A resposta incluiu os 34 anúncios. O link /?p=explorar&cat=mouse devolveu cinco produtos no HTML inicial e o Radar devolveu a comparação entre lojas. A rota /api/cron retornou HTTP 401 sem autorização |

O primeiro envio sem destino explícito foi classificado como production pela API e cancelado. O estado CANCELED foi confirmado. A Vercel rejeitou o literal preview e aceitou staging. Use a URL de avaliação acima. Não houve promoção da prévia. O repositório encontrado estava público e vazio. Somente um README inicial foi gravado na main. O código da aplicação está em dev/buildpc. A integração da Vercel foi por arquivos, sem alterar outros projetos.

## Segunda etapa · monitoramento

- A rota filtrada podia exibir os quatro destaques por um instante durante a inicialização. O servidor agora entrega diretamente a vista pública solicitada. Os dados pessoais continuam carregados somente após a inicialização e a verificação da sessão.
- A suíte tests/watch.mjs percorreu dez larguras em cada uma das três telas novas nos três navegadores. Ela validou filtro de preço em várias lojas, alerta no cartão em loja específica, pausa, retomada, falha de rede, recuperação e remoção. Os preços transitórios dos testes existem apenas na interceptação local de rede.
- Chromium e Firefox foram testados com resposta condicional HTTP 304. A interceptação do Playwright no WebKit não aceita esse código. Nesse motor, a suíte confirmou que uma resposta HTTP 200 repetida também não gera novo alerta. O disparo periódico após cinco minutos foi testado no Chromium com relógio controlado.
- As novas verificações de autorização da função claim_feed no Supabase confirmaram bloqueio de anon e authenticated e acesso exclusivo do serviço para a aplicação. Duas reservas consecutivas da mesma loja na janela produziram uma autorização e uma recusa. A prova ocorreu em transação revertida.
- Os filtros tratam o SSD de 1 TB com 12 meses e o de 60 meses como condições distintas. A RAM DDR5 avulsa e o kit com dois módulos, assim como os teclados com switches diferentes, têm códigos e históricos separados.

## Reprodutibilidade visual

Foram usados 320×568, 360×800, 390×844, 430×932, 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080, 2560×1440 e 844×390 em paisagem. A suíte exercitou busca com Ctrl+K, setas e Enter, toque, filtros depois de voltar, preços, metas, controles de alertas, lista, montador, FPS Lab, comparação, gráfico, tabela, frete e cupom de demonstração. O ensaio de ampliação usa zoom CSS de 200%. Rede lenta foi simulada por atraso de 1,2 s seguido de HTTP 503.

Na primeira rodada foram detectados recorte inadequado da GPU no celular e quebra de texto nos atalhos. Na segunda, largura excessiva nos controles do WebKit e na comparação ampliada. Em outra repetição, o retorno da montagem podia apagar uma pesquisa já iniciada. O campo passou a preservar a entrada durante a restauração. Uma resposta da prévia continha só 16 ofertas. O acesso ao banco agora evita cache intermediário do Next e recusa uma versão anterior à cópia validada. As correções foram retestadas. O servidor também passou a comparar individualmente as datas de todas as ofertas empacotadas.

As capturas no ZIP são de execução local, inclusive o estado de falha de rede com catálogo salvo. A imagem de histórico com faixa amarela é sintética. Arquivos de medição e resultados estão em evidence dentro do ZIP. Para repetir a troca de oferta execute node tests/offer.mjs com o servidor local ativo.

## Desempenho de laboratório

Três navegações novas por largura, Chromium headless, build otimizado local via loopback, sem limitação de CPU, sem simulação de rede celular e sem usuários reais. A soma de transferSize dos recursos antes da busca variou de 719.815 a 723.711 bytes por sessão. A suíte foi executada na versão com renderização inicial por rota. A medição de CLS acumulou mudanças sem interação recente durante a navegação curta.

| Métrica | 390 × 844 | 1440 × 900 |
| --- | ---: | ---: |
| LCP, três execuções em ms | 116 / 132 / 100 | 124 / 108 / 112 |
| LCP mediano | 116 ms | 112 ms |
| CLS máximo observado | 0,0146 | 0,0006 |
| Maior duração de evento registrada na busca | 24 ms | 24 ms |

A maior duração de evento não constitui INP de campo. Essas medições não refletem acesso pelo celular, tráfego remoto, percentis de usuários reais ou capacidade sob carga.

## Limitações antes de um lançamento aberto

- Dados pontuais de dois varejistas. A extensão automática depende de fonte autorizada e tarefas operacionais. Não há histórico real longo, oferta internacional validada, reputação, calendário de campanhas ou cálculo universal de frete.
- Apenas dois resultados de GPU em um cenário publicado. Não há previsão estatística por PC. Cobertura de compatibilidade é parcial e o usuário deve conferir os manuais quando houver pendências.
- Autenticação, isolamento e rota de sincronização implementados. Não foram enviados e-mails nem verificado o ciclo completo de cadastro, confirmação e login em dois dispositivos. A recuperação de senha, entrega transacional, limite de abuso e política de retenção exigem revisão de lançamento.
- A suíte de interface usa visitante local e respostas controladas. WebKit em Linux não é uma sessão de Safari em iPhone. Não houve auditoria humana com leitor de tela, teste de carga ou métricas de campo.
- Antes de uso comercial, revisar os termos dos planos de hospedagem, licenças de dados, consentimento e privacidade. O custo mensal mostrado pelo Supabase na criação foi US$ 0 e não representa garantia de custo futuro.
