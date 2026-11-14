"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { BTreeNode } from "@/lib/b-tree"

interface Props {
  tree: BTreeNode | null
  minDegree: number
  isFinalStep?: boolean
}

export function TreeStatistics({tree, minDegree, isFinalStep = true}: Props) {
  let nodes = 0, keys = 0, leaves = 0, maxDepth = 0
  let full = 0
  function visit(node: BTreeNode, depth: number) {
    if (node.keys.length === 0 && node.leaf) return
    nodes++
    keys += node.keys.length
    if (node.leaf) leaves++
    if (node.keys.length === 2 * minDegree - 1) full++
    maxDepth = Math.max(depth, maxDepth)
    for (const child of node.children) visit(child, depth+1)
  }
  if (tree) visit(tree, 0)
  // Checagem visual do estado corrente; snapshots transitórios da remoção podem
  // ficar temporariamente incompletos durante o passo a passo.
  const errors: string[] = []
  let leafDepth: number | undefined
  function validate(node: BTreeNode, low: number, high: number, depth: number, root: boolean) {
    if (node.keys.length > 2*minDegree-1 || (!root && node.keys.length < minDegree-1) || (root && !node.leaf && node.keys.length === 0)) {
      errors.push(`Ocupação inválida no nó ${node.id}.`)
    }
    if (node.keys.some((key,i) => key <= low || key >= high || (i>0 && key <= node.keys[i-1]))) errors.push(`Ordem inválida no nó ${node.id}.`)
    if (node.leaf) {
      if (node.children.length) errors.push(`Folha com filhos em ${node.id}.`)
      if (leafDepth === undefined) leafDepth = depth
      else if (leafDepth !== depth) errors.push("Folhas em níveis diferentes.")
    } else {
      if (node.children.length !== node.keys.length + 1) errors.push(`Número incorreto de filhos no nó ${node.id}.`)
      node.children.forEach((child,i) => validate(child, i===0 ? low : node.keys[i-1] ?? low, i===node.keys.length ? high : node.keys[i] ?? high, depth+1, false))
    }
  }
  if (tree) validate(tree, -Infinity, Infinity, 0, true)
  return <Card className="p-4">
    <h3 className="font-semibold mb-3">Estatísticas da Árvore</h3>
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="text-center p-2 bg-muted rounded-lg"><div className="text-lg font-bold text-foreground">{nodes}</div><div className="text-xs text-muted-foreground">Total de Nós</div></div>
        <div className="text-center p-2 bg-muted rounded-lg"><div className="text-lg font-bold text-foreground">{maxDepth}</div><div className="text-xs text-muted-foreground">Altura</div></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="text-center p-2 bg-muted border border-border rounded-lg"><div className="text-lg font-bold text-foreground">{keys}</div><div className="text-xs text-muted-foreground">Total de Chaves</div></div>
        <div className="text-center p-2 bg-muted border border-border rounded-lg"><div className="text-lg font-bold text-foreground">{leaves}</div><div className="text-xs text-muted-foreground">Folhas</div></div>
      </div>
      <div className="text-center p-2 bg-muted rounded-lg"><div className="text-lg font-bold text-foreground">{full}</div><div className="text-xs text-muted-foreground">Nós Cheios (máx. {2*minDegree-1} chaves)</div></div>
      <div className="flex justify-center"><Badge variant="outline" data-tone={isFinalStep ? (errors.length ? "delete" : "success") : "active"} className="semantic-chip">
        {isFinalStep ? (errors.length === 0 ? "✓ Árvore Válida" : "✗ Árvore Inválida") : "◷ Passo intermediário"}
      </Badge></div>
      {isFinalStep && errors.length>0 && <div data-tone="delete" className="semantic-panel mt-3 p-3 bg-muted border rounded-lg">
        <div className="text-sm font-medium semantic-text mb-2">Violações encontradas:</div>
        <ul className="text-xs semantic-text space-y-1">{errors.map((error,i) => <li key={i}>• {error}</li>)}</ul>
      </div>}
    </div>
  </Card>
}
