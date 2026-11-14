"use client"

import { useEffect, useRef, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { BookOpen, Code2 } from "lucide-react"
import type { BTreeStep } from "@/lib/b-tree"
import { statusTone } from "@/lib/visual-semantics"
import { B_TREE_PSEUDOCODE, type AlgorithmName } from "@/lib/b-tree-pseudocode"

/** Excerto da busca iterativa real em lib/b-tree.ts, equivalente ao CLRS. */
const SEARCH_TYPESCRIPT = `search(key: number): BTreeSearchResult {
    ensureInteger(key)
    const visitedIds: string[] = []
    let node = this.root
    while (true) {
      visitedIds.push(node.id)
      const index = this.lowerBound(node.keys, key)
      if (index < node.keys.length && node.keys[index] === key) {
        return { found: true, nodeId: node.id, index, visitedIds }
      }
      if (node.leaf) return { found: false, nodeId: null, index: -1, visitedIds }
      node = node.children[index]
    }
  }`

export function PseudocodeDisplay({ algorithm, step }: { algorithm: AlgorithmName; step?: BTreeStep | null }) {
  const [view, setView] = useState<"pseudo" | "typescript">("pseudo")
  const activeRef = useRef<HTMLDivElement>(null)
  const data = B_TREE_PSEUDOCODE[algorithm] ?? B_TREE_PSEUDOCODE["B-TREE-CREATE"]
  // O algoritmo registra a linha real de cada evento: não deduzir pelo texto.
  const activeLine = step?.algorithm === algorithm ? step.line : undefined
  useEffect(() => setView("pseudo"), [algorithm])

  useEffect(() => {
    if (view === "pseudo") activeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [activeLine, algorithm, view])

  const tone = statusTone(step)
  const vars = step?.algorithm === algorithm ? step.variables : undefined
  const stepLabels: Record<string, string> = {
    initial: "Início", visit: "Visita", found: "Encontrada", "not-found": "Não encontrada",
    insert: "Inserção", split: "Divisão", delete: "Remoção", replace: "Substituição",
    "borrow-left": "Empréstimo à esquerda", "borrow-right": "Empréstimo à direita",
    merge: "Fusão", "root-change": "Nova raiz", complete: "Concluído",
  }
  return <Card className="p-4 h-full min-h-0 flex flex-col gap-3 overflow-hidden">
    <div className="shrink-0 space-y-2">
      <div className="flex items-start gap-2 justify-between">
        <div>
          <h3 className="text-sm font-semibold font-mono break-words">{data.title}</h3>
          <p className="text-xs leading-relaxed text-muted-foreground mt-1">{data.purpose}</p>
        </div>
        <BookOpen className="w-4 h-4 text-primary shrink-0"/>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1">
          <Button size="sm" variant={view === "pseudo" ? "default" : "outline"}
            className="h-7 px-2 text-xs" onClick={() => setView("pseudo")}>Pseudocódigo</Button>
          {algorithm === "B-TREE-SEARCH" && <Button size="sm" variant={view === "typescript" ? "default" : "outline"}
            className="h-7 px-2 text-xs" onClick={() => setView("typescript")}><Code2 className="w-3 h-3 mr-1"/>TypeScript</Button>}
        </div>
        {activeLine !== undefined && <Badge variant="outline" data-tone={tone} className="semantic-chip text-xs shrink-0">Linha {activeLine}</Badge>}
      </div>
    </div>

    <div className="min-h-0 flex-1 overflow-y-auto border rounded-md bg-background">
      {view === "typescript" && algorithm === "B-TREE-SEARCH" ?
        <pre className="text-xs leading-5 font-mono p-3 whitespace-pre overflow-x-auto">{SEARCH_TYPESCRIPT}</pre> :
        <div className="min-w-max p-2">
          {data.lines.map(line => <div ref={line.number === activeLine ? activeRef : null} key={line.number} data-tone={tone}
            className={`grid grid-cols-[2rem_1fr] gap-2 rounded-sm border-l-[3px] py-1.5 pr-3 transition-colors ${line.number === activeLine ? "semantic-line text-foreground font-semibold" : "border-transparent"}`}>
            <span className="font-mono text-[11px] text-right text-muted-foreground tabular-nums">{line.number}</span>
            <pre className="font-mono text-xs whitespace-pre leading-5">{line.code}</pre>
          </div>)}
        </div>}
    </div>

    <section className="shrink-0 border-t pt-3 space-y-2" aria-label="Status detalhado do passo atual">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-semibold text-sm">Status da execução</h4>
        {step && <Badge variant="outline" data-tone={tone} className="semantic-chip text-[10px]">{stepLabels[step.type] ?? step.type}</Badge>}
      </div>
      <p className="text-xs leading-relaxed text-foreground max-h-24 overflow-y-auto">
        {step?.description ?? "Selecione uma operação para acompanhar a execução linha a linha."}
      </p>
      {vars && <div className="rounded-md bg-muted/50 p-2 space-y-1 text-xs font-mono">
        <p><strong>k</strong> = {vars.key} <span className="text-muted-foreground mx-2">·</span> <strong>i</strong> = {vars.index} (base 1)</p>
        <p><strong>x.n</strong> = {vars.nodeKeys.length}</p>
        <p className="break-words"><strong>x.key</strong> = [{vars.nodeKeys.join(", ")}]</p>
        <p><strong>x.leaf</strong> = {vars.leaf ? "TRUE" : "FALSE"}</p>
      </div>}
      <p className="text-[11px] leading-snug text-muted-foreground">
        {data.note ?? "Pseudocódigo conforme os slides da disciplina (Cormen, 2009)."}
      </p>
    </section>
  </Card>
}
