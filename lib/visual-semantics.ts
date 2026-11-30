import type { BTreeStep } from "./b-tree"

export type VisualTone = "neutral" | "active" | "insert" | "search" | "restructure" | "delete" | "success"

/** A legenda dos nós usa somente duas cores: normal e temporariamente destacado. */
export const VISUAL_LEGEND: ReadonlyArray<{tone: VisualTone; label: string; description: string}> = [
  {tone:"neutral", label:"Nó", description:"Cor padrão da estrutura da Árvore B"},
  {tone:"active", label:"Nó em destaque", description:"Nó visitado ou movimentado durante a etapa atual"},
]

/** Tons semânticos continuam disponíveis para o histórico e os indicadores de operação. */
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


/** Decide quais nós recebem a única cor de destaque temporário. */
export function getHighlightedNodeIds(
  affectedNodes: readonly string[],
  stepType?: string,
  isFinalStep = false,
): Set<string> {
  const terminalTypes = ["initial", "complete", "not-found"]
  const finishedMutation = isFinalStep && ["insert", "delete", "complete", "root-change"].includes(stepType ?? "")
  if (finishedMutation || !stepType || terminalTypes.includes(stepType)) return new Set()
  return new Set(affectedNodes)
}
