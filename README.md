# BuildPC

[Abrir prévia](https://buildpc-wpzrhzled-gui-s-projects5.vercel.app/) · [Radar de mercado](https://buildpc-wpzrhzled-gui-s-projects5.vercel.app/?p=radar) · [Alertas](https://buildpc-wpzrhzled-gui-s-projects5.vercel.app/?p=alertas) · [Como atualizar preços](docs/monitoramento.md)

Planejamento de hardware em reais, com histórico por forma de pagamento, comparação de variantes, listas e verificação de compatibilidade. Compra e confirmação de estoque ocorrem na loja. Esta versão é de avaliação.

## Caminho de avaliação

1. Pesquise por B550M ou AG200. Abra o produto, compare Pix, cartão, garantia e a data das duas ofertas. Frete não informado fica pendente.
2. Adicione uma meta, escolha Pix ou cartão e uma loja específica ou o menor valor. Abra o sino para acompanhar a distância até a meta. Consulte Minha Lista. Registre orçamento, poupança, quantidade e o que já possui. Recarregue para retomar.
3. Duplique a lista para simular um upgrade, marque as peças mantidas como Já tenho e compare alternativas. O montador informa os encaixes pendentes. O comparador de PCs prontos usa somente os componentes principais.
4. No FPS Lab escolha Cyberpunk 2077, 1080p, preset da fonte, RT desligado, DLSS Quality e GeForce RTX 5060. Confira o percentil e as ressalvas de comparabilidade.
5. Abra a demonstração pelo rodapé para testar 365 dias de observações sintéticas, frete, importação e cupons. O modo é local, com aviso persistente e armazenamento separado.

## Execução local

Use Node.js 24 e npm. Na raiz desta branch execute os comandos abaixo.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Acesse http://localhost:3000. Sem credenciais, o catálogo usa o arquivo local, com salvamento de visitante neste navegador. Nenhum dado secreto é necessário para testar a interface de visitante. O modo de demonstração fica em /?demo=1.

## Banco e contas

Aplique supabase/migrations/001_buildpc.sql e depois supabase/migrations/002_claim_feed.sql uma única vez em um projeto Supabase vazio. As duas migrações já foram aplicadas no projeto dedicado ao BuildPC. Configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY no ambiente do servidor. O cliente de Auth usa cookies HTTP-only. Revise os endereços de confirmação de e-mail e entrega de mensagens no projeto antes de disponibilizar cadastros. Não desative a confirmação.

O banco expõe o catálogo por uma view com security_invoker. Apenas o dono autenticado pode ler e gravar seu registro em plans. Cada registro é um documento versionado com listas, itens, metas, alternativas, último estado e alertas. A API rejeita uma gravação concorrente desatualizada. Se houver conflito, exporte os dados antes de recarregar. Para incorporar o conteúdo deste navegador, use Conta e a opção de mesclagem após entrar. A cópia do visitante permanece no navegador.

## Alimentação

Consulte [fontes e contrato](docs/dados.md) antes de importar. O arquivo lib/catalog.json serve de lote válido e cópia de leitura. São 31 variantes e 34 anúncios, um deles esgotado, consultados pontualmente em 24/12/2026. Nenhum contrato de coleta automática está ativo.

```sh
npm run import -- lib/catalog.json --check
npm run import -- docs/observacoes.json --check
# Somente com a chave de importação no servidor e um lote de origem autorizada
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

Em outro terminal, na mesma pasta, rode npm run test:e2e, npm run test:watch, npm run test:alerts, npm run test:offer e npm run test:perf. A variável TEST_URL define o endereço do servidor de teste. Use somente uma instância isolada. A suíte de interface interrompe ou substitui requisições para reproduzir falhas e testar o estado local sem enviar mensagens. As provas SQL locais usam PostgreSQL via PGlite. tests/rls.sql simula dois usuários descartáveis numa transação com rollback em ambiente de testes.

## Prévia e operação

No projeto dedicado da Vercel use Next.js, Node 24, raiz do repositório e um deployment de preview da branch dev/buildpc. Configure as duas variáveis do Supabase exclusivamente no ambiente desejado. O build não requer chaves de administração. A distribuição atual foi enviada por arquivos. Não foi configurada publicação automática da main.

Consulte [decisões de produto](docs/pesquisa.md), [métodos](docs/dados.md) e [validação](docs/validacao.md). As 13 ilustrações de categoria são autorais e podem ser renderizadas com Blender pelos scripts scripts/hardware.py e scripts/peripherals.py. Não representam o desenho exato de um SKU.
