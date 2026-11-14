import { BTree } from '../b-tree'
import { calculateTreeLayout, getKeyCellWidths } from '../tree-layout'
import { B_TREE_PSEUDOCODE } from '../b-tree-pseudocode'

describe('Regressão da visualização da Árvore B', () => {
  test('desenha inclusive as duas arestas verticais dos filhos do meio', () => {
    const tree = new BTree(2)
    ;[20,77,93,84,74,86,72,31,7,43,21,85,10,38].forEach(k => tree.insert(k))
    const layout = calculateTreeLayout(tree.getRoot())
    expect(layout.nodes).toHaveLength(9)
    expect(layout.edges).toHaveLength(8)
    expect(layout.edges.filter(edge => edge.fromX === edge.toX)).toHaveLength(2)
    for (const positioned of layout.nodes) {
      expect(layout.edges.filter(edge => edge.parentId === positioned.node.id)).toHaveLength(positioned.node.children.length)
    }
  })
  test('aloca espaço para chaves inteiras grandes', () => {
    const widths = getKeyCellWidths([7, 123456789012345])
    expect(widths[1]).toBeGreaterThan(widths[0])
    expect(widths[1]).toBeGreaterThan(15 * 9)
  })
  test('busca didática apresenta linhas reais e valores do nó visitado', () => {
    const tree = new BTree(2)
    ;[20,77,93,84,74,86,72,31,7,43,21,85,10,38].forEach(k => tree.insert(k))
    for (const key of [21,84,85,999]) {
      const previous = tree.getSteps().length
      const result = tree.traceSearch(key)
      const trace = tree.getSteps().slice(previous)
      expect(trace.length).toBeGreaterThan(3)
      for (const step of trace) {
        expect(B_TREE_PSEUDOCODE[step.algorithm].lines.some(line => line.number === step.line)).toBe(true)
        expect(step.variables?.key).toBe(key)
        expect(step.variables?.index).toBeGreaterThanOrEqual(1)
      }
      expect(trace.at(-1)?.line).toBe(result.found ? 5 : 7)
    }
  })
})
