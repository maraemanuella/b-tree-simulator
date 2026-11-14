const assert = require('node:assert/strict')
const { BTree } = require('../.verify-core/b-tree.js')
const { calculateTreeLayout, getKeyCellWidths } = require('../.verify-core/tree-layout.js')
const { B_TREE_PSEUDOCODE } = require('../.verify-core/b-tree-pseudocode.js')

const sequence = [20,77,93,84,74,86,72,31,7,43,21,85,10,38]
const tree = new BTree(2)
for (const number of sequence) assert.equal(tree.insert(number), true)
const root = tree.getRoot()
const layout = calculateTreeLayout(root)
assert.deepEqual(root.keys, [72])
assert.deepEqual(root.children[0].keys, [20,31])
assert.deepEqual(root.children[1].keys, [77,86])
assert.deepEqual(root.children[0].children.map(n => n.keys), [[7,10],[21],[38,43]])
assert.deepEqual(root.children[1].children.map(n => n.keys), [[74],[84,85],[93]])
assert.equal(layout.nodes.length, 9)
assert.equal(layout.edges.length, 8)

for (const positioned of layout.nodes) {
  const edges = layout.edges.filter(edge => edge.parentId === positioned.node.id)
  assert.equal(edges.length, positioned.node.children.length)
  assert.deepEqual(new Set(edges.map(edge => edge.childId)), new Set(positioned.node.children.map(child => child.id)))
  for (const edge of edges) {
    for (const coord of [edge.fromX,edge.toX,edge.fromY,edge.toY]) assert.ok(Number.isFinite(coord))
    assert.ok(edge.toY > edge.fromY)
  }
}
for (const parent of root.children) {
  const middle = layout.edges.find(edge => edge.childId === parent.children[1].id)
  assert.ok(middle, `Falta aresta para filho intermediário de ${parent.id}`)
  // O caso que desaparecia no SVG anterior: linha com largura zero.
  assert.equal(middle.fromX, middle.toX)
}

const longKey = 123456789012345
const widths = getKeyCellWidths([5, longKey])
assert.ok(widths[1] >= String(longKey).length * 9 + 20)
const wideTree = new BTree(2)
;[-99999999999999, -2, 0, longKey, 5, 200, 100, 789].forEach(n => wideTree.insert(n))
assert.equal(calculateTreeLayout(wideTree.getRoot()).edges.length, calculateTreeLayout(wideTree.getRoot()).nodes.length - 1)

for (const target of [84, 21, 85, 1000, -10]) {
  const before = tree.getSteps().length
  const result = tree.traceSearch(target)
  assert.equal(result.found, sequence.includes(target))
  const newSteps = tree.getSteps().slice(before)
  assert.ok(newSteps.length > 1)
  for (const step of newSteps) {
    const lines = B_TREE_PSEUDOCODE[step.algorithm]?.lines
    assert.ok(lines && lines.some(line => line.number === step.line), `Linha inexistente: ${step.algorithm} ${step.line}`)
    assert.equal(step.variables.key, target)
    assert.ok(step.variables.index >= 1)
    assert.equal(step.algorithm,'B-TREE-SEARCH')
  }
  assert.equal(newSteps.at(-1).type, result.found ? 'found' : 'not-found')
  assert.equal(newSteps.at(-1).line, result.found ? 5 : 7)
}

for (const step of tree.getSteps()) {
  assert.ok(B_TREE_PSEUDOCODE[step.algorithm], `Algoritmo sem pseudocódigo: ${step.algorithm}`)
  if (step.line !== undefined) {
    assert.ok(B_TREE_PSEUDOCODE[step.algorithm].lines.some(line => line.number === step.line),
      `Linha ${step.line} ausente de ${step.algorithm}`)
  }
}

// Testes adicionais de geometria após inserções e remoções para graus diferentes.
let inspectedLayouts = 0
for (const degree of [2, 3, 4, 6]) {
  const trial = new BTree(degree)
  const values = Array.from({length:80}, (_, index) => index * 13 - 450)
  for (const value of values) trial.insert(value)
  for (let index=0; index<values.length; index++) {
    if (index % 3 === 0) trial.delete(values[index])
    if (index % 4 !== 0) continue
    const drawn = calculateTreeLayout(trial.getRoot())
    assert.equal(drawn.edges.length, drawn.nodes.length - 1)
    const byLevel = new Map()
    for (const positioned of drawn.nodes) {
      const row = byLevel.get(positioned.y) ?? []
      row.push(positioned)
      byLevel.set(positioned.y, row)
    }
    for (const row of byLevel.values()) {
      row.sort((a,b) => a.x - b.x)
      for (let i=1; i<row.length; i++) {
        assert.ok(row[i-1].x + row[i-1].width / 2 <= row[i].x - row[i].width / 2,
          `Nós sobrepostos em t=${degree}`)
      }
    }
    inspectedLayouts++
  }
}

console.log('OK: 14 entradas da imagem, 9 nós, 8 arestas incluindo dois filhos centrais verticais.')
console.log(`OK: ${inspectedLayouts} layouts após inserção/remoção com graus 2, 3, 4 e 6.`)
console.log('OK: largura das chaves longas e rastreamento da busca com linhas reais para 5 cenários.')

// Regras de desempate e exemplos dos slides de Estruturas de Dados II.
const classroom = new BTree(3)
;[1,2,3,4,20,19,18,17,16,10,12,11,5,7,8,9].forEach(k => classroom.insert(k))
assert.deepEqual(classroom.getRoot().keys,[3,7,12,18])
assert.deepEqual(classroom.getRoot().children.map(x => x.keys),[[1,2],[4,5],[8,9,10,11],[16,17],[19,20]])
const successorFirst = new BTree(2)
;[10,20,5,6,30].forEach(k => successorFirst.insert(k))
assert.equal(successorFirst.getRoot().children.every(x => x.keys.length >= 2),true)
assert.equal(successorFirst.delete(10),true)
assert.deepEqual(successorFirst.getRoot().keys,[20])
assert.equal(successorFirst.getSteps().findLast(s => s.type === 'replace').line,13)
const mergeRight = new BTree(2)
;[10,20,30,40,50,60].forEach(k => mergeRight.insert(k))
mergeRight.delete(60)
assert.deepEqual(mergeRight.getRoot().children.map(x=>x.keys),[[10],[30],[50]])
mergeRight.delete(30)
assert.deepEqual(mergeRight.getRoot().keys,[20])
assert.deepEqual(mergeRight.getRoot().children.map(x=>x.keys),[[10],[40,50]])
assert.equal(mergeRight.getSteps().findLast(s=>s.type==='merge').line,29)
const missing = new BTree(2)
;[1,2,3,4].forEach(k => missing.insert(k))
missing.delete(4)
assert.equal(missing.delete(999),false)
assert.deepEqual(missing.getRoot().keys,[1,2,3])
assert.equal(missing.getRoot().leaf,true)
assert.equal(missing.getSteps().at(-1).type,'not-found')
const replay = new BTree(2)
for(const s of missing.getSteps()) if(s.operation) {
  const {type,value}=s.operation
  if(type==='insert') replay.insert(value); else replay.delete(value)
}
assert.deepEqual(replay.getRoot(),missing.getRoot())
for (const example of [classroom,successorFirst,mergeRight,missing]) {
  assert.equal(example.validateTree().isValid,true)
  for (const step of example.getSteps()) {
    assert.ok(B_TREE_PSEUDOCODE[step.algorithm].lines.some(l=>l.number===step.line))
    const layout=calculateTreeLayout(step.tree)
    assert.equal(layout.edges.length,layout.nodes.length-1)
  }
}
for (const [name,n] of Object.entries({'B-TREE-CREATE':5,'B-TREE-SEARCH':9,'B-TREE-INSERT':10,'B-TREE-SPLIT-CHILD':20,'B-TREE-INSERT-NONFULL':17})) assert.equal(B_TREE_PSEUDOCODE[name].lines.length,n)
console.log('OK: exemplo t=3 dos slides, prioridade do sucessor, fusão à direita, remoção ausente e replay; numeração e geometria dos passos.')
