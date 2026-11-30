# Simulador Interativo de Árvore B

**Versão 4.3.2 · Estruturas de Dados II · Thomas H. Cormen (CLRS)**

Aplicação web educacional para estudar as operações de uma Árvore B por meio de visualização animada, histórico navegável e pseudocódigo sincronizado com a execução. A implementação utiliza o modelo de grau mínimo `t` apresentado em *Introduction to Algorithms*, 3ª edição (2009), e os materiais de aula de inserção e remoção fornecidos na disciplina.

## Executar localmente

Requisitos: Node.js 20 ou superior e npm. Na pasta que contém o `package.json`:

```bash
npm ci
npm run dev
```

Abra `http://localhost:3000`.

Para verificar a compilação de produção:

```bash
npm run build
```

## Funcionalidades

- Inserção de uma chave ou sequência de inteiros, busca e remoção.
- Tela principal com reprodução automática das transformações visuais, sem percorrer cada linha do pseudocódigo; controle de velocidade sempre disponível (200–1.200 ms por etapa, padrão 400 ms), pausa e navegação.
- Modo apresentação com histórico algorítmico completo, pseudocódigo numerado, linha ativa, linhas executadas e reprodução independente (200–3.000 ms por passo).
- Animação de inserção, deslocamento de chaves, divisão de nós, promoção da mediana, remoção, substituição, empréstimo e fusão.
- Grau mínimo configurável (`2` a `10`), zoom e movimentação livre do canvas por arraste (mouse ou toque), inclusive no modo apresentação (arraste com o botão direito, esquerdo ou toque; também há quatro setas para deslocamento).
- Interface clara, com fundo branco e painéis de alto contraste.
- Nós apresentados com apenas duas cores: padrão e destaque temporário. Ao terminar a operação, todos os nós retornam à mesma cor.
- Painel de pseudocódigo enxuto, com numeração de linhas e legenda para linha ativa e linha executada.
- Gerador aleatório, histórico, estatísticas, sequências locais, importação/exportação JSON e compartilhamento por URL.
- Exportação estática para publicação no GitHub Pages.

## Propriedades da Árvore B

Para um grau mínimo inteiro `t ≥ 2`:

- Cada nó tem no máximo `2t − 1` chaves.
- Todo nó não raiz tem pelo menos `t − 1` chaves.
- Um nó interno com `n` chaves tem `n + 1` filhos.
- Todas as folhas têm a mesma profundidade.
- As chaves são ordenadas e cada filho respeita o intervalo delimitado pelas chaves do pai.

A aplicação usa chaves inteiras distintas e rejeita duplicatas. Os índices do pseudocódigo começam em 1; os arrays TypeScript começam em 0. `DISK-READ` e `DISK-WRITE` são operações conceituais, pois a aplicação trabalha em memória.

## Algoritmos de referência

| Algoritmo | Material de aula |
| --- | --- |
| `B-TREE-CREATE` | B-Insert-Handouts, slide 26 |
| `B-TREE-SEARCH` | Slides 29–30 |
| `B-TREE-SPLIT-CHILD` | Slides 40–41 |
| `B-TREE-INSERT` | Slides 53 e 55 |
| `B-TREE-INSERT-NONFULL` | Slide 56 |
| `B-TREE-DELETE` | B-Remove-Handouts, casos 1, 2a–2c e 3a–3b |

O pseudocódigo da remoção é uma elaboração a partir dos casos apresentados, pois os slides não trazem uma função única numerada. Na remoção de uma chave interna, quando ambos os filhos têm pelo menos `t` chaves, o sucessor é escolhido. Quando há dois irmãos disponíveis para fusão no caso 3b, escolhe-se o da direita.

A apresentação mantém os passos algorítmicos detalhados. A tela principal projeta esses passos em transições estruturais mais curtas, para mostrar a formação da árvore sem interromper a animação em cada comparação. Algumas atribuições internas, especialmente na divisão, são agrupadas em uma transformação visual; a aplicação não pretende ser um depurador de cada instrução TypeScript.

## Legenda dos nós

| Aparência | Significado |
| --- | --- |
| Cinza-claro | Nó em estado normal |
| Azul-claro | Nó temporariamente destacado durante a etapa atual |

O destaque é transitório. Ao concluir a operação ou chegar ao estado final da árvore, todos os nós voltam à cor padrão. As cores não representam propriedades estruturais da Árvore B.

No painel de pseudocódigo, verde indica a linha ativa e azul indica uma linha executada anteriormente na trilha apresentada.

## Organização do projeto

```text
app/                          Página principal, layout e tema claro
components/                   Interface, painéis e modo apresentação
  b-tree-visualizer.tsx       Tela principal e controles
  tree-visualization.tsx      Canvas SVG, nós, chaves, arestas e pan/zoom
  presentation-mode.tsx      Layout e controles da apresentação
  pseudocode-display.tsx     Pseudocódigo com linha ativa/executada
  sequence-display.tsx       Sequência de operações
hooks/
  use-b-tree.ts               Estado e histórico
  use-tree-animation.ts       Interpolação dos quadros visuais
lib/
  b-tree.ts                   Algoritmos e snapshots
  b-tree-pseudocode.ts        Pseudocódigos dos materiais de aula
  tree-layout.ts              Geometria de nós e arestas
  tree-animation.ts           Interpolação das cenas
  visual-playback.ts          Projeção dos passos para a tela principal
  visual-semantics.ts         Destaque temporário e legenda de nós
scripts/                      Verificações automatizadas
```

Tecnologias: Next.js 14, React 18, TypeScript, Tailwind CSS, SVG, Radix UI e Jest.

## Testes

```bash
npm run verify:core
npm run verify:sources
npm run build
```

`verify:core` compila e testa o núcleo algorítmico, layout, pseudocódigo, animações, semântica das cores e reprodução visual. `verify:sources` verifica sintaxe e imports internos e executa verificações de contrato dos controles JSX. Esses testes não substituem a compilação completa do Next.js nem a conferência manual no navegador.

Para conferir a divisão da raiz, selecione `t = 2` e insira `10, 20, 5, 6`. A mediana `10` é promovida à nova raiz e a chave `6` entra na folha esquerda. Para testar as conexões entre filhos centrais, use `20,77,93,84,74,86,72,31,7,43,21,85,10,38`.

## Publicação no GitHub Pages

O projeto utiliza exportação estática para `out/`. Com o repositório GitHub configurado como `origin`, execute:

```bash
npm ci
npm run deploy
```

O script identifica o nome do repositório pelo `remote origin`, configura o `basePath`, compila e publica os arquivos na branch `gh-pages`, incluindo `.nojekyll`. No GitHub, abra **Settings → Pages → Build and deployment**, escolha **Deploy from a branch**, selecione `gh-pages` e `/ (root)`.

Se necessário, o caminho pode ser informado manualmente, por exemplo:

```bash
NEXT_PUBLIC_BASE_PATH=/b-tree-simulator npm run deploy
```

Substitua o nome pelo repositório real. Para um repositório de site de usuário (`usuario.github.io`), o prefixo deve ser vazio.

## Referências

CORMEN, Thomas H.; LEISERSON, Charles E.; RIVEST, Ronald L.; STEIN, Clifford. *Introduction to Algorithms*. 3. ed. MIT Press, 2009.

Materiais de Estruturas de Dados II: Árvores B — Inserção e Remoção (Rafael Lima, UFT).

A interface teve como referência um simulador de árvore disponibilizado para estudo. Verifique as permissões de reutilização do código de terceiros antes de redistribuir ou publicar trechos derivados, especialmente quando o repositório de origem não apresenta licença explícita.


## Modo apresentação — acompanhamento de pseudocódigo (v5)

O painel preserva **integralmente as linhas do pseudocódigo dos slides** e oferece recursos didáticos opcionais:

- **Condição avaliada:** mostra `Verdadeiro` ou `Falso` e os operandos, somente quando o histórico registra dados suficientes para calcular o resultado com segurança.
- **Chave e caminho em foco:** destaca a célula de chave examinada e a conexão pai–filho correspondente à descida, sem criar novas cores permanentes para os nós.
- **Caminho de chamadas:** identifica a função corrente e as chamadas aninhadas, incluindo a profundidade da busca e da remoção.
- **Variáveis:** painel recolhível com `t`, `k`, `i`, `x.n`, `x.leaf` e as chaves do nó, quando disponíveis.
- **Transição discreta:** o destaque entre linhas muda suavemente e mantém a rolagem automática.

A árvore, a interface principal, a direção do controle de velocidade, o ajuste de 100 em 100 ms e o arraste com o botão esquerdo foram preservados.

Para executar as verificações disponíveis após a extração:

```bash
npm run verify:core
npm run verify:sources
```

`verify:core` usa o compilador TypeScript e Node.js; para compilar e validar o site completo execute `npm ci && npm run build` em uma máquina com acesso ao registro npm.
