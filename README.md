# BuildPC 2.0.1

[Entrega, arquitetura e validação](docs/buildpc-2.md) · [Montador](https://buildpc-liard.vercel.app/?p=montar) · [Curso](https://buildpc-liard.vercel.app/?p=guias)

[Abrir BuildPC](https://buildpc-liard.vercel.app/) · [Radar de mercado](https://buildpc-liard.vercel.app/?p=radar) · [Alertas](https://buildpc-liard.vercel.app/?p=alertas) · [Como atualizar preços](docs/monitoramento.md)

Planejamento de hardware em reais, com histórico por forma de pagamento, comparação de variantes, listas e verificação de compatibilidade. Compra e confirmação de estoque ocorrem na loja. Preços são referências datadas.

## Caminho de avaliação

1. Pesquise por B550M ou AG200. Abra o produto, compare Pix, cartão, garantia e a data das duas ofertas. Frete não informado fica pendente.
2. Adicione uma meta, escolha Pix ou cartão e uma loja específica ou o menor valor. Abra o sino para acompanhar a distância até a meta. Consulte Meus PCs. Registre orçamento, poupança, quantidade e o que já possui. Recarregue para retomar.
3. Duplique a lista para simular um upgrade, marque as peças mantidas como Já tenho e compare alternativas. O montador informa os encaixes pendentes. O comparador de PCs prontos usa somente os componentes principais.
4. No FPS Lab escolha Cyberpunk 2077, 1080p, preset da fonte, RT desligado, DLSS Quality e GeForce RTX 5060. Confira o percentil e as ressalvas de comparabilidade.
5. Abra a demonstração pelo rodapé para testar 365 dias de observações sintéticas, frete, importação e cupons. O modo é local, com aviso persistente e armazenamento separado.

## Execução local

Use Node.js 24 e npm. Na raiz desta branch execute os comandos abaixo.

```sh
npm ci
npm run dev
```

Acesse http://localhost:3000. A aplicação não requer credenciais. O modo de demonstração fica em /?demo=1 e usa armazenamento separado.

## Dados locais

O BuildPC não oferece contas, login ou sincronização na nuvem. Listas e metas ficam no armazenamento deste navegador e endereço. Use Dados locais para exportar uma cópia ou importar listas de outro navegador. O arquivo contém dados privados sem criptografia. O importador mantém as listas atuais, descarta avisos e cotações externas e recalcula os valores pelo catálogo local.

O único endpoint do aplicativo é GET /api/feed. Ele lê um catálogo versionado junto com o código. A atualização dos preços exige uma importação local revisada e uma nova publicação.

## Alimentação

Consulte [fontes e contrato](docs/dados.md) antes de importar. O arquivo lib/catalog.json serve de lote válido e cópia de leitura. São 68 fichas com 61 anúncios, consultados entre 24 e 26 de dezembro de 2026. Nenhum contrato de coleta automática está ativo.

```sh
npm run import -- lib/catalog.json --check
npm run import -- docs/observacoes.json --check
 # Com lote revisado, na cópia de trabalho
npm run import -- lib/catalog.json
```

## Testes

```sh
npm run check
npm test
npm run build
npx playwright install --with-deps chromium firefox webkit
npm start -- -H 127.0.0.1 -p 4100
```

Em outro terminal, na mesma pasta, rode npm run test:security, npm run test:e2e, npm run test:watch, npm run test:alerts, npm run test:offer, npm run test:platform, npm run test:motion e npm run test:perf. A variável TEST_URL define o endereço do servidor de teste. Use somente uma instância isolada. A suíte de interface interrompe ou substitui requisições para reproduzir falhas e testar o estado local sem enviar mensagens.

## Prévia e operação

Use Next.js e Node 24 na Vercel. Confira o preview da branch feat/buildpc-2. O desenho da placa em camadas pode ser reproduzido com Blender pelo script scripts/showcase.py. As ilustrações de categoria são genéricas e não identificam um modelo comercial.

Consulte [fontes](docs/dados.md), [alertas](docs/monitoramento.md) e [validação](docs/validacao.md).
