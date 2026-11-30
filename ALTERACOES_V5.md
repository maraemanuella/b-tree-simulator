# Simulador de Árvore B — Atualização didática v5.0

Atualização restrita ao acompanhamento do pseudocódigo **no modo apresentação**.
A representação dos algoritmos segue os slides utilizados anteriormente em sala; nenhuma linha foi substituída nesta atualização.

## Recursos adicionados

1. **Resultado de condições**: mostra "Verdadeiro"/"Falso" e a comparação concreta apenas quando os dados registrados no snapshot permitem calculá-la (sem inferir a partir de texto descritivo).
2. **Referência cruzada com o canvas**: a chave comparada ou promovida pode receber um destaque temporário. Durante a descida, a conexão pai–filho envolvida também é realçada. A legenda dos nós continua com apenas duas cores.
3. **Caminho das chamadas**: mostra a entrada em `B-TREE-SPLIT-CHILD`/`B-TREE-INSERT-NONFULL`, as chamadas recursivas de remoção e os níveis conceituais da busca do pseudocódigo. Para isso, `BTreeStep.callPath` é preenchido durante o registro dos passos; as operações da árvore não mudaram.
4. **Variáveis recolhíveis**: `t`, `k`, `i`, `x.n`, `x.leaf`, `x.keys` são exibidas somente quando disponíveis no passo.
5. **Transição discreta entre linhas**: suavização da troca da linha ativa e manutenção da rolagem automática.

## Preservado

- Interação da tela principal, inserção, remoção, busca, animações e layout branco.
- Pseudocódigo e numeração apresentados na disciplina.
- Arraste com botão esquerdo no modo apresentação.
- Controle de velocidade no modo apresentação com **direção previamente aprovada** e incremento de **100 ms**.
- Exportação, histórico, estatísticas e deploy GitHub Pages.

## Verificação

```bash
npm ci
npm run verify:core
npm run verify:sources
npm run build
npm run dev
```

O teste `verify-presentation-insights.cjs` verifica decisões verdadeiras e falsas, foco em chaves realmente existentes, arestas reais, caminho das chamadas, preservação de arraste e velocidade.

**Observação:** foi possível executar os testes de Node.js/TypeScript. Não foi possível instalar o Next.js neste ambiente por falha de DNS no registro npm; por isso, o build completo e a renderização no navegador precisam ser conferidos na máquina de destino antes de publicar.
