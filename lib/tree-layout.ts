/**
 * Geometria independente de React/SVG para desenhar uma Árvore B.
 * Cada aresta liga um pai a um filho, inclusive o filho central.
 */
import type { BTreeNode } from "./b-tree"

export const NODE_HEIGHT = 48
export const LEVEL_HEIGHT = 114
export const SIBLING_GAP = 32
export const CHARACTER_WIDTH = 9

export function getKeyCellWidths(keys: number[]): number[] {
  return keys.map(key => Math.max(46, 22 + String(key).length * CHARACTER_WIDTH))
}

export interface PositionedNode {
  node: BTreeNode
  x: number
  y: number
  width: number
  cellWidths: number[]
}

export interface PositionedEdge {
  id: string
  parentId: string
  childId: string
  fromX: number
  fromY: number
  toX: number
  toY: number
}

export interface TreeLayout {
  nodes: PositionedNode[]
  edges: PositionedEdge[]
  width: number
  height: number
}

export function calculateTreeLayout(root: BTreeNode): TreeLayout {
  const ownWidths = new Map<string, number>()
  const subtreeWidths = new Map<string, number>()
  const cellWidths = new Map<string, number[]>()
  const seen = new Set<string>()

  function measure(node: BTreeNode): number {
    if (seen.has(node.id)) throw new Error(`Nó repetido na visualização: ${node.id}`)
    seen.add(node.id)
    const cells = getKeyCellWidths(node.keys)
    const own = Math.max(50, cells.reduce((sum, value) => sum + value, 0))
    cellWidths.set(node.id, cells)
    ownWidths.set(node.id, own)
    const childrenWidth = node.children.reduce((sum, child) => sum + measure(child), 0)
    const combinedChildren = childrenWidth + Math.max(0, node.children.length - 1) * SIBLING_GAP
    const span = Math.max(own, combinedChildren)
    subtreeWidths.set(node.id, span)
    return span
  }

  const width = measure(root)
  let maxDepth = 0
  const nodes: PositionedNode[] = []
  const edges: PositionedEdge[] = []

  function place(node: BTreeNode, left: number, depth: number): void {
    maxDepth = Math.max(depth, maxDepth)
    const span = subtreeWidths.get(node.id)!
    const own = ownWidths.get(node.id)!
    const cells = cellWidths.get(node.id)!
    const x = left + span / 2
    const y = depth * LEVEL_HEIGHT
    nodes.push({ node, x, y, width: own, cellWidths: cells })
    const totalChildWidth = node.children.reduce((sum, child) => sum + subtreeWidths.get(child.id)!, 0)
      + SIBLING_GAP * Math.max(0, node.children.length - 1)
    let childLeft = left + (span - totalChildWidth) / 2

    node.children.forEach((child, index) => {
      const childSpan = subtreeWidths.get(child.id)!
      // As âncoras correspondem aos intervalos antes, entre e depois das chaves.
      const widths = cells.length ? cells : [own]
      const used = widths.slice(0, index).reduce((sum, value) => sum + value, 0)
      const anchor = index === 0
        ? widths[0] / 4
        : index === node.children.length - 1
          ? own - widths[widths.length - 1] / 4
          : used
      edges.push({
        id: `${node.id}-${child.id}`,
        parentId: node.id,
        childId: child.id,
        fromX: x - own / 2 + anchor,
        fromY: y + NODE_HEIGHT / 2,
        toX: childLeft + childSpan / 2,
        toY: y + LEVEL_HEIGHT - NODE_HEIGHT / 2,
      })
      place(child, childLeft, depth + 1)
      childLeft += childSpan + SIBLING_GAP
    })
  }
  place(root, 0, 0)
  return { nodes, edges, width, height: (maxDepth + 1) * LEVEL_HEIGHT }
}
