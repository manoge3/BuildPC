# Histórico de validação da versão 1

Veja a [versão 2](buildpc-2.md).

[Prévia](https://buildpc-80jadx91r-gui-s-projects5.vercel.app/) · [Dados locais](https://buildpc-80jadx91r-gui-s-projects5.vercel.app/?p=dados)

## Testes

- A compilação e a verificação de tipos passaram. Os 28 testes cobrem regras comerciais, importação local, validação de ofertas, cópias de listas e histórico.
- A API pública de consulta entrega 31 variantes e 34 anúncios do catálogo local. A compilação não inclui rotas de autenticação, gravação de listas ou importação remota.
- No servidor de testes, as chamadas antigas de autenticação, sincronização e coleta retornaram HTTP 404. A política de conteúdo emprega um valor aleatório diferente por resposta para scripts. Os testes também verificaram o bloqueio de enquadramento e de recursos de terceiros.
- Chromium, Firefox e WebKit passaram nos 18 fluxos de navegação por navegador, com verificação da abertura em 11 dimensões. Foram testadas a troca de loja, a persistência de metas, a recuperação da rede, a importação de listas e a rejeição de arquivos inválidos.
- Corrigido o contraste do seletor de pagamento e repetidas as verificações automáticas de acessibilidade nas telas testadas. O teste de retorno à oferta aguarda a leitura dos dados locais.
- Nas seis execuções locais em Chromium, a mudança cumulativa de layout foi inferior a 0,01. A auditoria npm de dependências de produção não indicou vulnerabilidades conhecidas.

## Limites

Os testes locais não são medições de campo nem uma auditoria independente de segurança. As capturas de navegação incluem a simulação de falha de rede. Os preços representam observações datadas. O catálogo precisa de nova publicação para incorporar novos lotes. Listas ficam no navegador e não migram automaticamente entre endereços de prévia.
