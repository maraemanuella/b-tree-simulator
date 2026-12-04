"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChevronDown, ChevronUp, Plus, Minus } from "lucide-react"
import type { BTreeStep } from "@/lib/b-tree"
import { B_TREE_PSEUDOCODE, type AlgorithmName } from "@/lib/b-tree-pseudocode"
import type { StepInsight } from "@/lib/presentation-insights"

interface PseudocodeDisplayProps {
  algorithm: AlgorithmName
  step?: BTreeStep | null
  executedLines?: number[]
  insight: StepInsight
}

const shortName = (value: string) => value.replace(/^B-TREE-/, "")

/** Pseudocódigo inalterado dos slides, com dados exclusivamente do snapshot atual. */
export function PseudocodeDisplay({ algorithm, step, executedLines = [], insight }: PseudocodeDisplayProps) {
  const activeRef = useRef<HTMLDivElement>(null)
  const [showVariables, setShowVariables] = useState(false)
  const [fontSize, setFontSize] = useState(12)
  const data = B_TREE_PSEUDOCODE[algorithm] ?? B_TREE_PSEUDOCODE["B-TREE-CREATE"]
  const activeLine = step?.algorithm === algorithm ? step.line : undefined
  const executed = useMemo(
    () => new Set(executedLines.filter(line => line !== activeLine)),
    [executedLines, activeLine],
  )

  useEffect(() => {
    activeRef.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" })
  }, [activeLine, algorithm])

  const calls = insight.calls
  const visibleCalls = calls.slice(-4)
  const hiddenCalls = calls.length - visibleCalls.length

  return <Card className="h-full min-h-0 p-3 md:p-4 flex flex-col gap-2 overflow-hidden" data-testid="presentation-pseudocode">
    <header className="shrink-0 border-b border-border pb-2 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="font-mono text-sm font-semibold tracking-tight text-foreground truncate" title={data.title}>{data.title}</h3>
          {activeLine !== undefined && <span className="text-[11px] text-muted-foreground whitespace-nowrap">Linha {activeLine}</span>}
        </div>
        <div className="flex shrink-0 items-center gap-1" role="group" aria-label="Tamanho da fonte do pseudocódigo">
          <Button type="button" size="icon" variant="outline" className="h-7 w-7"
            title="Diminuir fonte do pseudocódigo" aria-label="Diminuir fonte do pseudocódigo"
            disabled={fontSize <= 10} onClick={() => setFontSize(size => Math.max(10, size - 1))}>
            <Minus className="h-3.5 w-3.5"/>
          </Button>
          <span className="w-9 text-center text-[10px] tabular-nums text-muted-foreground">{fontSize}px</span>
          <Button type="button" size="icon" variant="outline" className="h-7 w-7"
            title="Aumentar fonte do pseudocódigo" aria-label="Aumentar fonte do pseudocódigo"
            disabled={fontSize >= 24} onClick={() => setFontSize(size => Math.min(24, size + 1))}>
            <Plus className="h-3.5 w-3.5"/>
          </Button>
        </div>
      </div>
      {calls.length > 1 && <nav aria-label="Caminho das chamadas do algoritmo" className="flex flex-wrap items-center gap-1 text-[10px] leading-tight">
        {hiddenCalls > 0 && <span className="text-muted-foreground" title={`${hiddenCalls} chamada(s) anterior(es)`}>…</span>}
        {visibleCalls.map((call, index) => <span className="inline-flex items-center gap-1" key={`${index}-${call}`}>
          {index > 0 && <span className="text-slate-400" aria-hidden="true">›</span>}
          <span className={`rounded border px-1.5 py-0.5 font-mono ${index === visibleCalls.length-1 ? "border-sky-300 bg-sky-50 text-sky-800 font-semibold" : "border-slate-200 bg-slate-50 text-slate-600"}`}
            title={call}>{shortName(call)}</span>
        </span>)}
        {calls.length > 1 && <span className="sr-only">Profundidade de chamadas: {calls.length}</span>}
      </nav>}
    </header>

    <div className="min-h-0 flex-1 overflow-auto rounded-md border border-border bg-white px-2 py-2" data-testid="pseudocode-lines">
      <div className="min-w-max">
        {data.lines.map(line => {
          const active = line.number === activeLine
          const wasExecuted = executed.has(line.number)
          return <div
            ref={active ? activeRef : null} key={line.number} data-line={line.number}
            aria-current={active ? "step" : undefined}
            className={`grid grid-cols-[2rem_1fr] gap-2 rounded-sm border-l-[3px] py-1 pr-3 transition-[background-color,border-color,color] duration-300 ease-out ${
              active ? "pseudocode-line-active font-semibold" :
              wasExecuted ? "pseudocode-line-executed" :
              "border-transparent text-slate-800"
            }`}
          >
            <span className="select-none text-right font-mono text-[11px] tabular-nums text-slate-400">{line.number}</span>
            <pre className="font-mono whitespace-pre text-inherit" style={{ fontSize: `${fontSize}px`, lineHeight: `${Math.round(fontSize * 1.6)}px` }}>{line.code}</pre>
          </div>
        })}
      </div>
    </div>

    <div className="shrink-0 space-y-2" aria-live="polite" aria-atomic="true">
      {insight.decision && <div className="rounded-md border border-slate-200 bg-slate-50 p-2 text-xs" data-testid="decision-result">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-slate-700 break-all">{insight.decision.expression}</span>
          <span className={`shrink-0 rounded px-2 py-0.5 font-semibold ${insight.decision.result ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>
            {insight.decision.result ? "Verdadeiro" : "Falso"}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-slate-600">{insight.decision.explanation}</p>
      </div>}
      <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground" aria-label="Legenda do pseudocódigo">
          <span className="inline-flex items-center gap-1"><span className="pseudocode-legend-active h-2 w-2 rounded-full"/>Ativa</span>
          <span className="inline-flex items-center gap-1"><span className="pseudocode-legend-executed h-2 w-2 rounded-full"/>Executada</span>
        </div>
        <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" disabled={!insight.values.length}
          aria-expanded={showVariables} aria-controls="presentation-variables"
          onClick={() => setShowVariables(open => !open)}>
          Variáveis {showVariables ? <ChevronUp className="ml-1 h-3 w-3"/> : <ChevronDown className="ml-1 h-3 w-3"/>}
        </Button>
      </div>
      {showVariables && <div id="presentation-variables" className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto" data-testid="live-variables">
        {insight.values.map(item => <span key={item.label} className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-mono text-slate-700">
          <strong>{item.label}</strong> = {item.value}
        </span>)}
      </div>}
    </div>
  </Card>
}
