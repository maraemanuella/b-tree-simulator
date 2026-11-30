# Correção 4.3.1 — arraste com botão direito no modo apresentação

## Problema reproduzido
O componente `tree-visualization.tsx` só iniciava o arraste para eventos de mouse com `event.button === 0` (botão esquerdo). Portanto, o botão direito (`event.button === 2`) era ignorado na apresentação.

## Alterações
- `components/tree-visualization.tsx`: prop opcional `allowRightButtonPan`, aceitação do botão direito quando habilitada e bloqueio do menu de contexto apenas nesse canvas.
- `components/presentation-mode.tsx`: ativa `allowRightButtonPan` exclusivamente no modo apresentação.
- `scripts/verify-presentation-pan.cjs`: teste de regressão que simula arrastar com ambos os botões, verifica movimento do SVG, captura/liberação do ponteiro e preservação da tela principal.
- `package.json`: execução do novo teste junto a `npm run verify:sources`.

Nenhum algoritmo, pseudocódigo, cor, animação ou configuração de deploy foi alterado.

## Verificação local
`npm run verify:sources` e `npm run verify:core` passaram. A compilação Next.js e interação num navegador real ainda precisam ser confirmadas após `npm ci`.

## Teste manual recomendado
1. Execute `npm ci && npm run dev`.
2. Insira `10, 20, 5, 6` e clique em **Apresentação**.
3. Segure o **botão direito do mouse** na área vazia da árvore e arraste; a árvore deve acompanhar o cursor sem abrir o menu do navegador.
4. Solte e tente arrastar novamente com o botão esquerdo; confirme que zoom, navegação e controles continuam funcionando.
