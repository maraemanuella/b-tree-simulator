import { BTree } from "../b-tree"

const assertValid = (tree: BTree, expected: number[]) => {
  const validation = tree.validateTree()
  expect(validation.errors).toEqual([])
  expect(validation.isValid).toBe(true)
  expect(tree.toArray()).toEqual([...expected].sort((a, b) => a - b))
  expect(validation.keyCount).toBe(expected.length)
}

describe("Árvore B — modelo CLRS (Cormen)", () => {
  test("rejeita grau mínimo inválido", () => {
    expect(() => new BTree(1)).toThrow()
    expect(() => new BTree(2.5)).toThrow()
  })
  test.each([2, 3, 4, 5])("inserção, busca e invariantes (t=%i)", t => {
    const tree = new BTree(t)
    const keys = [10, 20, 5, 6, 12, 30, 7, 17, 3, 2, 40, 50, 1, -8]
    const inserted: number[] = []
    for (const key of keys) {
      expect(tree.insert(key)).toBe(true)
      inserted.push(key)
      assertValid(tree, inserted)
      expect(tree.search(key).found).toBe(true)
    }
    expect(tree.insert(10)).toBe(false)
    expect(tree.search(999).found).toBe(false)
    assertValid(tree, inserted)
  })
  test("split da raiz e promoção da mediana como CLRS (t=2)", () => {
    const tree = new BTree(2)
    ;[10, 20, 5, 6].forEach(k => tree.insert(k))
    const root = tree.getRoot()
    expect(root.keys).toEqual([10])
    expect(root.children.map(n => n.keys)).toEqual([[5, 6], [20]])
    expect(tree.getSteps().some(step => step.type === "split")).toBe(true)
  })
  test.each([2, 3, 4])("remoção completa e raiz reduzida (t=%i)", t => {
    const tree = new BTree(t)
    const keys = Array.from({ length: 90 }, (_, i) => i - 45)
    keys.forEach(key => tree.insert(key))
    const remaining = new Set(keys)
    for (const key of [...keys].reverse()) {
      expect(tree.delete(key)).toBe(true)
      remaining.delete(key)
      assertValid(tree, [...remaining])
    }
    expect(tree.delete(1000)).toBe(false)
    expect(tree.getRoot().leaf).toBe(true)
  })
  test("snapshots não mudam após novos comandos", () => {
    const tree = new BTree(2)
    tree.insert(9)
    const previous = tree.getTreeAtStep(tree.getSteps().length - 1)
    tree.insert(7)
    expect(previous.keys).toEqual([9])
    expect(tree.getRoot().keys).toEqual([7, 9])
  })
  test("busca animável grava percurso sem modificar chaves", () => {
    const tree = new BTree(2)
    ;[1, 2, 3, 4, 5].forEach(k => tree.insert(k))
    const before = tree.toArray()
    expect(tree.traceSearch(4).found).toBe(true)
    expect(tree.traceSearch(400).found).toBe(false)
    expect(tree.getSteps().at(-1)?.type).toBe("not-found")
    expect(tree.toArray()).toEqual(before)
  })
})
