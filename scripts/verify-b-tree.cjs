/* Executar com: npm run verify:core (compila lib/b-tree.ts para .verify-core). */
const assert = require('node:assert/strict')
const { BTree } = require('../.verify-core/b-tree.js')
let seed = 123456789
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 0x100000000
}
let sequences = 0
let operations = 0
for (const t of [2, 3, 4, 5, 8]) {
  for (let sequence = 0; sequence < 140; sequence++) {
    const tree = new BTree(t)
    const expected = new Set()
    for (let step = 0; step < 180; step++) {
      const key = Math.floor(random() * 160) - 80
      const insert = random() > 0.43
      if (insert) {
        const isNew = !expected.has(key)
        expected.add(key)
        assert.equal(tree.insert(key), isNew)
      } else {
        const existed = expected.delete(key)
        assert.equal(tree.delete(key), existed)
      }
      const report = tree.validateTree()
      assert.equal(report.isValid, true, `Falha t=${t} seq=${sequence} step=${step}: ${report.errors}`)
      assert.deepEqual(tree.toArray(), [...expected].sort((a, b) => a - b))
      operations++
    }
    sequences++
  }
}
const example = new BTree(2)
for (const k of [10, 20, 5, 6]) example.insert(k)
assert.deepEqual(example.getRoot().keys, [10])
assert.deepEqual(example.getRoot().children.map(x => x.keys), [[5, 6], [20]])
console.log(`OK: ${sequences} sequências, ${operations} operações aleatórias e exemplo CLRS de divisão de raiz.`)
// O histórico para a UI deve marcar apenas operações concluídas (e não
// trocas de antecessor/sucessor nem a remoção transitória de uma chave auxiliar).
const timeline = new BTree(2)
timeline.insert(10)
timeline.insert(-5)
timeline.insert(30)
timeline.insert(20)
timeline.delete(10)
timeline.traceSearch(30)
assert.deepEqual(
  timeline.getSteps().filter(step => step.operation).map(step => step.operation),
  [
    {type:'insert',value:10}, {type:'insert',value:-5},
    {type:'insert',value:30}, {type:'insert',value:20},
    {type:'delete',value:10},
  ],
)
assert.deepEqual(timeline.toArray(),[-5,20,30])
assert.equal(timeline.validateTree().isValid,true)
console.log('OK: histórico estruturado de inserções/remoções, busca e valores negativos.')
