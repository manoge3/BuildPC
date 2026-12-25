# Monitoramento de preços

## O que já funciona

O Radar e a central de alertas leem a API do próprio BuildPC. Uma verificação bem-sucedida informa quando a base foi consultada. O horário da última coleta representa o anúncio mais recente incorporado ao catálogo. Cada oferta exibe a própria data. O botão Verificar agora não consulta o site dos varejistas.

Uma pessoa pode escolher o menor preço entre lojas ou fixar um anúncio específico para a mesma variante. Preço à vista e cartão são acompanhados separadamente. A central exibe o valor observado, o objetivo e a diferença. Ao selecionar uma loja específica, essa cotação passa a ser a referência da lista. É possível deixar a meta em branco e acompanhar somente quedas ou reposições. A queda padrão é de 5% e pode ser alterada na lista.

Para testar, abra [MSI B550M-A PRO](https://buildpc-wpzrhzled-gui-s-projects5.vercel.app/?p=produto&id=b550m-a-pro), selecione a forma de pagamento e a loja, salve uma meta e abra o sino. Acompanhar um valor já atingido mostra a situação atual. Uma notificação requer uma mudança a partir do acompanhamento.

## Como a verificação funciona

1. O servidor rejeita respostas da réplica que omitam uma oferta do catálogo validado ou retornem uma observação anterior à cópia publicada. As leituras de catálogo são validadas no servidor.
2. A aba ativa solicita o catálogo ao abrir, a cada cinco minutos, ao recuperar a conexão ou ao retomar o uso depois de pelo menos um minuto. A verificação manual é independente do intervalo. Com ETag igual, a API pode retornar HTTP 304 sem repetir o corpo. A camada de distribuição pode servir um resultado em cache por até 60 segundos.
3. Uma falha durante a sessão mantém a última leitura boa. Uma abertura sem API recorre ao arquivo empacotado, assinalado como cópia salva. A cópia não cria avisos de redução. Não há garantia de abrir o aplicativo sem rede.
4. Para cada alerta, a referência anterior inclui o horário da última observação, preço, oferta, forma de pagamento e disponibilidade. A lógica percorre as observações posteriores e calcula o menor preço elegível após cada instante. Lojas com o mesmo horário são processadas juntas.
5. O alerta registra o valor da época e informa o valor mais recente se ele já mudou. Esgotamento nunca vira preço zero. Se a cobertura é incompleta, o sistema não afirma que uma queda aconteceu fora das observações registradas. A janela de reconstituição é limitada pelo histórico retornado, atualmente 366 dias.
6. Metas, reposições e quedas seguem essa ordem de prioridade por instante. O sistema guarda até 100 registros e ignora coletas repetidas. Pausar, marcar como adquirido ou cancelar o acompanhamento impede novos avisos. As notificações são internas e dependem de abrir o aplicativo.

## Entrada de novas observações

Um fornecedor autorizado pode atualizar anúncios existentes sem repetir as especificações. O [exemplo JSON](observacoes.json) reutiliza uma observação com preço e outra esgotada do catálogo. As datas não devem ser renovadas sem uma consulta nova.

| Campo | Regra |
| --- | --- |
| format | Valor literal buildpc.prices.v1 |
| store | Nome cadastrado, idêntico a FEED_STORE na coleta agendada |
| observations | De uma a dez mil observações por envio |
| offerId, sku, url | Precisam coincidir com a mesma oferta revisada em lib/catalog.json |
| point.at | Horário original ISO com fuso. A série diária usa o dia de Brasília |
| point.pix, point.card | Centavos inteiros positivos. Pelo menos um dos dois quando há cotação |
| point.stock | in, out ou unknown |
| point.months, point.part | Número de parcelas e parcela em centavos, se publicados |

Valide sem gravar com o comando abaixo.

```sh
npm run import -- docs/observacoes.json --check
```

Uma atualização autorizada pode ser importada no servidor removendo a opção --check. A API de agenda aceita apenas o formato incremental. O importador completo via linha de comando continua disponível para incluir novos produtos após revisão. Não atualize importados pelo adaptador incremental. Impostos, frete e câmbio precisam de revisão específica.

## Infraestrutura pendente

A tarefa GET /api/cron não foi agendada. O BuildPC precisa de uma URL de feed HTTPS autorizada, credencial do provedor caso exigida, credencial administrativa do Supabase somente no servidor e segredo próprio de agendamento. Nenhum segredo deve ser incluído no repositório. A tarefa exige o cabeçalho Authorization com Bearer e o valor de CRON_SECRET.

O banco concede uma reserva por fonte a cada cinco minutos, inclusive após falha. Apenas service_role pode fazer a reserva. Esse limite não substitui a frequência autorizada pelo fornecedor. A função baixa até 5 MB sem seguir redirecionamentos, trata os códigos de limite do fornecedor e rejeita duplicatas conflitantes. O identificador de lote é calculado após ordenação e remoção de repetições. Preços originais permanecem em observations. Antes da ativação de qualquer agenda, verificar termos comerciais, credenciais, limites e uma coleta supervisionada. A prova automatizada usa dados isolados e não faz requisições a um fornecedor externo.
