import type { BTreeStep } from "./b-tree"

export type VisualTone = "neutral" | "active" | "insert" | "search" | "restructure" | "delete" | "success"

export const VISUAL_LEGEND: ReadonlyArray<{tone: VisualTone; label: string; description: string}> = [
  {tone:"neutral", label:"Nó comum", description:"Sem destaque na etapa atual"},
  {tone:"active", label:"Nó ativo", description:"Nó visitado ou afetado"},
  {tone:"insert", label:"Inserção", description:"Nova chave"},
  {tone:"search", label:"Comparação", description:"Chave comparada"},
  {tone:"restructure", label:"Reorganização", description:"Divisão, promoção, fusão ou empréstimo"},
  {tone:"delete", label:"Remoção", description:"Chave sendo removida"},
  {tone:"success", label:"Concluído", description:"Busca encontrada ou operação concluída"},
]

export function stepTone(type?: string): VisualTone {
  switch(type) {
    case "visit": return "active"
    case "insert": return "insert"
    case "delete": case "not-found": return "delete"
    case "split": case "root-change": case "merge": case "replace": case "borrow-left": case "borrow-right": return "restructure"
    case "found": case "complete": return "success"
    default: return "neutral"
  }
}
export function statusTone(step?: BTreeStep | null): VisualTone {
  if (!step) return "neutral"
  if (step.type === "visit") {
    const comparisons = step.algorithm === "B-TREE-SEARCH" ? [2,4] :
      step.algorithm === "B-TREE-INSERT-NONFULL" ? [3,9,15] :
      step.algorithm === "B-TREE-DELETE" ? [2] : []
    if (comparisons.includes(step.line ?? -1)) return "search"
  }
  return stepTone(step.type)
}
export function toneColor(tone: VisualTone): string {
  return tone === "neutral" ? "var(--node-border)" : `var(--action-${tone})`
}
