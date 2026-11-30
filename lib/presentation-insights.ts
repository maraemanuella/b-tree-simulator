/** Interpretação didática de snapshots reais: nunca inventa uma comparação
 * nem altera a implementação CLRS. Retorna null quando faltam dados. */
import type { BTreeNode, BTreeStep } from './b-tree'

export type Decision = { expression: string; result: boolean; explanation: string }
export type StepFocus = { nodeId?: string; key?: number; edge?: { parentId: string; childId: string } }
export type StepInsight = { decision: Decision | null; focus: StepFocus; values: { label: string; value: string }[]; calls: string[] }

function findNode(node: BTreeNode, id: string): BTreeNode | undefined {
  if (node.id === id) return node
  for (const child of node.children) {
    const match = findNode(child, id)
    if (match) return match
  }
  return undefined
}
function findParent(node: BTreeNode, childId: string): string | undefined {
  if (node.children.some(child => child.id === childId)) return node.id
  for (const child of node.children) {
    const parent = findParent(child, childId)
    if (parent) return parent
  }
  return undefined
}

export function describePresentationStep(step: BTreeStep | null | undefined, degree: number): StepInsight {
  const empty: StepInsight = { decision: null, focus: {}, values: [], calls: [] }
  if (!step) return empty
  const { algorithm: a, line, variables: v, tree, affectedNodes: affected } = step
  const first = affected[0] ? findNode(tree, affected[0]) : undefined
  const index = v?.index
  const key = v?.key
  const keys = v?.nodeKeys
  const candidate = index !== undefined && keys && index >= 1 ? keys[index - 1] : undefined
  let decision: Decision | null = null
  const decide = (expression: string, result: boolean, explanation: string) => {
    decision = { expression, result, explanation }
  }
  let focusKey: number | undefined

  if (a === 'B-TREE-SEARCH' && v) {
    if (line === 2) {
      const match = index !== undefined && key !== undefined && index <= keys!.length && candidate !== undefined && key > candidate
      decide('i ≤ x.n e k > x.keyᵢ', match,
        `${index} ≤ ${keys!.length}${candidate === undefined ? ' (não há chave nessa posição)' : ` e ${key} > ${candidate}`}`)
      focusKey = candidate
    } else if (line === 4) {
      const match = index !== undefined && key !== undefined && index <= keys!.length && candidate === key
      decide('i ≤ x.n e k == x.keyᵢ', match, candidate === undefined ? 'Índice além da última chave' : `${key} ${match ? '=' : '≠'} ${candidate}`)
      focusKey = candidate
    } else if (line === 5) {
      focusKey = candidate
    } else if (line === 6) {
      decide('x.leaf', v.leaf, v.leaf ? 'O nó é folha' : 'O nó é interno')
    }
  } else if (a === 'B-TREE-INSERT' && line === 2) {
    const n = tree.keys.length, max = 2 * degree - 1
    decide('r.n == 2t − 1', n === max, `${n} ${n === max ? '=' : '≠'} ${max}`)
  } else if (a === 'B-TREE-INSERT-NONFULL' && v) {
    if (line === 2) decide('x.leaf', v.leaf, v.leaf ? 'Inserção em folha' : 'Descer até o filho apropriado')
    if (line === 3 || line === 9) {
      const match = index! >= 1 && candidate !== undefined && key! < candidate
      decide('i ≥ 1 e k < x.keyᵢ', match,
        index! < 1 || candidate === undefined ? `i = ${index}; não existe chave nessa posição` : `${key} ${match ? '<' : '≥'} ${candidate}`)
      focusKey = candidate
    }
    if (line === 13) {
      const child = affected.length > 1 ? findNode(tree, affected[1]) : undefined
      if (child) decide('x.cᵢ.n == 2t − 1', child.keys.length === 2*degree-1,
        `${child.keys.length} ${child.keys.length === 2*degree-1 ? '=' : '≠'} ${2*degree-1}`)
    }
    if (line === 15) {
      const median = candidate
      if (median !== undefined) decide('k > x.keyᵢ', key! > median, `${key} ${key! > median ? '>' : '≤'} ${median}`)
      focusKey = median
    }
  } else if (a === 'B-TREE-DELETE' && v) {
    if (line === 2) {
      const match = index! <= keys!.length && candidate !== undefined && key! > candidate
      decide('i ≤ x.n e k > x.keyᵢ', match,
        candidate === undefined ? 'Fim das chaves do nó' : `${key} ${match ? '>' : '≤'} ${candidate}`)
      focusKey = candidate
    }
    if (line === 4) decide('x.leaf', v.leaf, v.leaf ? 'Remoção em folha' : 'Verificar filhos')
    if (line === 5 || line === 9) {
      const found = index! <= keys!.length && candidate === key
      decide('i ≤ x.n e k == x.keyᵢ', found,
        candidate === undefined ? 'Índice além da última chave' : `${key} ${found ? '=' : '≠'} ${candidate}`)
      focusKey = candidate
    }
    if (line === 10 && affected.length > 1) {
      const right = findNode(tree, affected[1])
      if (right) decide('x.cᵢ₊₁.n ≥ t', right.keys.length >= degree,
        `${right.keys.length} ${right.keys.length >= degree ? '≥' : '<'} ${degree}`)
    }
    if (line === 14 && affected.length > 1) {
      const left = findNode(tree, affected[1])
      if (left) decide('x.cᵢ.n ≥ t', left.keys.length >= degree,
        `${left.keys.length} ${left.keys.length >= degree ? '≥' : '<'} ${degree}`)
    }
    if (line === 23 && affected.length > 1) {
      const child = findNode(tree, affected[1])
      if (child) decide('x.cᵢ.n == t − 1', child.keys.length === degree-1,
        `${child.keys.length} ${child.keys.length === degree-1 ? '=' : '≠'} ${degree-1}`)
    }
  }

  // No split, a mediana é registrada como valor do passo após a promoção.
  if (a === 'B-TREE-SPLIT-CHILD' && step.type === 'split') focusKey = step.value
  if (a === 'B-TREE-INSERT-NONFULL' && step.type === 'insert') focusKey = step.value

  const focus: StepFocus = {}
  if (first) focus.nodeId = first.id
  if (focusKey !== undefined && findNodeContaining(tree, focusKey)) focus.key = focusKey
  // Apenas uma ligação real, existente no snapshot, recebe destaque.
  if (affected.length >= 2 && (line === 8 || line === 9 || line === 12 || line === 13 || line === 17 || line === 23 || line === 33)) {
    const child = affected[affected.length - 1]
    const parent = findParent(tree, child)
    if (parent) focus.edge = { parentId: parent, childId: child }
  }
  if (!focus.edge && (a === 'B-TREE-SEARCH' && line === 9 || a === 'B-TREE-INSERT-NONFULL' && line === 17 || a === 'B-TREE-DELETE' && line === 33)) {
    const child = affected[affected.length - 1]
    const parent = child ? findParent(tree, child) : undefined
    if (parent && child) focus.edge = { parentId: parent, childId: child }
  }
  // Uma comparação que termina no índice inválido não destaca outra chave por engano.
  const values: StepInsight['values'] = [{ label: 't', value: String(degree) }]
  if (key !== undefined) values.push({ label: 'k', value: String(key) })
  else if (step.value !== undefined) values.push({label:'valor', value:String(step.value)})
  if (v) values.push(
    { label:'i', value:String(v.index) },
    { label:'x.n', value:String(v.nodeKeys.length) },
    { label:'x.leaf', value:v.leaf ? 'TRUE' : 'FALSE' },
    { label:'x.keys', value:`[${v.nodeKeys.join(', ')}]` },
  )
  const calls = step.callPath?.length ? step.callPath : [a]
  return { decision, focus, values, calls }
}
function findNodeContaining(node: BTreeNode, key: number): boolean {
  return node.keys.includes(key) || node.children.some(child => findNodeContaining(child, key))
}
