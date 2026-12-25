# Dados, ingestão e limites

## Proveniência

Cada oferta em lib/catalog.json inclui o endereço consultado e o horário UTC do registro, apresentado em Brasília. É uma consulta de páginas públicas, sujeita a cache do mecanismo de busca. Não houve checkout ou confirmação independente dos valores. Os lotes da Pichau e da TerabyteShop cobrem GPUs, processadores, memória, SSD, monitores, headset, placas-mãe, fonte, gabinete, cooler, teclados, webcam e mouses. São 31 variantes com 34 anúncios. O Kingston NV3 de 1 TB em condições de garantia distintas é exibido separadamente. Módulos avulsos e kits de DDR5 têm códigos distintos. Uma oferta esgotada de GPU foi registrada sem preço. O aviso de disponibilidade da TerabyteShop vem da página. O estoque ambíguo fica como desconhecido. No caso da MSI, a grafia B550M-A PRO foi comparada manualmente com B550M-A-PRO pelo modelo, fabricante, formato, memória, chipset e garantia. O cooler coincide pelo código R-AG200-BKNNMN-G.

| Fonte avaliada | Decisão |
| --- | --- |
| [Pichau](https://afiliados.pichau.com.br/) e [TerabyteShop](https://www.terabyteshop.com.br/site/regras-programa-de-parceiros) | Observações manuais com URLs individuais. A existência de um programa de parceiros não concede acesso automático a feed. |
| [KaBuM!](https://www.kabum.com.br/) | Documentação para lojistas não demonstra permissão de leitura de todo o catálogo de ofertas. Sem feed configurado. |
| [Amazon Creators API](https://affiliate-program.amazon.com/creatorsapi/docs/) | Requer cadastro e elegibilidade do associado. Sem chave de afiliado instalada. |
| [Mercado Livre](https://developers.mercadolivre.com.br/) | Acesso autenticado e cobertura por anúncio ou vendedor precisam de validação. Sem aplicação autorizada nesta prévia. |
| [Shopee](https://affiliate.shopee.com.br/) e [AliExpress](https://portals.aliexpress.com/) | Sem acesso homologado. Tributos, variação, moeda e país de despacho precisam ser demonstrados por oferta. |

Nenhuma loja está marcada como conectada em tempo real. Não há comissão ou publicidade ativa. Não foi feito scraping recorrente.

## Adaptador JSON

A entrada é uma lista de variantes em ordem cronológica dentro de cada oferta. Consulte o esquema estrito em lib/validation.ts e o exemplo real em lib/catalog.json. A chave é um identificador editorial estável. Preserve o código de fabricante em sku, marca, variante, kit, revisão, condição e garantia. Se faltar correspondência inequívoca, separe para revisão. Não reutilize o identificador para outra oferta ou variante. Não há correspondência automática por título.

- Armazene preços, descontos e fretes em centavos inteiros. Para cartões, card é o total publicado. months e part são informados separadamente para evitar propagar arredondamentos.
- Cada observação tem at em ISO com fuso e stock in, out ou unknown. Aos esgotados não se atribui preço elegível. A série diária usa o mínimo não esgotado no dia local, sem frete ou desconto condicionado. Lacuna permanece sem valor.
- shipping usa CEP de oito dígitos ou * para um valor geral expressamente informado. Não existe consulta automática de CEP. Sem frete ou encargos identificados, o total entregue é desconhecido.
- coupon registra code, off, min, until e rule. Deve ser selecionado explicitamente, e o usuário precisa atender ao texto da condição. A mesma regra monetária vale para as formas recebidas. Não importe um cupom cujo escopo o contrato não represente.
- foreign identifica origem, despacho, moeda, valor original em unidades mínimas, taxa, data, impostos incluídos, extras, regra e URL da fonte. O preço em reais deve vir convertido da fonte. Total entregue é preço menos desconto elegível mais frete mais extra. O campo included é somente informativo. Não há cálculo fiscal brasileiro presumido. O exemplo de demonstração é fictício.
- lib/ingest.ts valida e gera um identificador por conteúdo. O banco rejeita conflitos de identidade e de observação sem modificar o lote anterior. Novos lotes apenas acrescentam observações. Uma mudança de metadados da variante exige revisão. A view retorna os últimos 366 dias e a última observação de cada oferta. A API atende até 1.000 variantes no lote da prévia. Antes de escalar, paginar por categoria, agregar séries no servidor e particionar o histórico.
- A função de importação exige SUPABASE_SERVICE_ROLE_KEY no servidor. O endpoint GET /api/cron aceita exclusivamente Authorization Bearer com CRON_SECRET e um FEED_URL HTTPS fixo e FEED_STORE correspondente à loja. FEED_TOKEN é opcional. O provedor deve retornar o JSON validado. Sem redirecionamentos. Até três tentativas para falhas transitórias com espera de 1 e 2 segundos. Erros de cliente, limites e validação não são repetidos. Reserva de cinco minutos por loja no PostgreSQL entre instâncias, logs de aplicação e registro de lotes no banco. Veja o [contrato incremental](monitoramento.md). Nenhum agendamento, segredo privilegiado ou provedor recorrente foi ativado.

## Interpretação

A mediana é o valor central ou a média dos dois centrais. Arredondamento em centavos. A variação percentual compara a primeira e a última coleta disponível. A leitura de habitual exige sete dias observados. O Radar exige também última coleta hoje e indicação de estoque. Uma queda dentro do período não equivale a uma promoção. Eventos não foram inventados. A tabela de eventos está preparada, mas a exibição de campanhas e comparação pré-evento ainda não recebeu uma fonte.

O orçamento de compras subtrai o que foi pago e o que ainda será comprado. A configuração também inclui o valor observado das peças já possuídas. A poupança necessária é o máximo entre zero e o custo pendente menos o saldo disponível. Quantidades em comum entram na diferença de mercado, alterações de composição ou forma de pagamento entram no efeito de edição. Alternativas não somam. Preços incompletos geram aviso.

Os alertas internos comparam coletas ao abrir a plataforma, retomar uma aba e atualizar a base. A última observação analisada é guardada por peça. Mudanças de preço entre visitas são reconstruídas em ordem cronológica com agrupamento de coletas simultâneas. Prioridade de meta, reposição e queda, com uma só mensagem por transição. O usuário pode pausar ou remover. A aba visível consulta a base a cada cinco minutos. Abas ocultas não fazem consultas periódicas. Não há processamento de alertas com a página fechada. Sem e-mail ou push de ofertas.

O Score v1 exige os seis critérios normalizados de 0 a 100. Pesos padrão de preço, desempenho, construção, garantia, suporte e avaliações são 30, 30, 15, 10, 10 e 5. Para monitores são 25, 30, 20, 10, 10 e 5. Para headsets são 30, 20, 25, 10, 10 e 5. A média ponderada é exibida somente na demonstração. Não há um fornecedor validado de evidências comparáveis para os seis e o importador real não recebe notas.

O FPS Lab contém duas referências de GPU da mesma publicação de 18/05/2026, com médias e percentis publicados separadamente. O componente usa um recorte local também registrado em public.benchmarks. Não há treinamento de modelo, faixa prevista, margem de erro medida ou previsão por CPU. Em uma troca, informe medições próprias pareadas. O custo por FPS é o custo incremental com peças adicionais dividido pela diferença positiva entre depois e antes.
