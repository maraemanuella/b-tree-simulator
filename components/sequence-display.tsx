"use client"

import React from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ListOrdered } from "lucide-react"
import type { BTreeStep } from "@/lib/b-tree"

interface Props {
  steps: BTreeStep[]
  currentStep: number
  className?: string
  onGoToStep?: (index: number) => void
  minDegree?: number
}

export function SequenceDisplay({steps, currentStep, className, onGoToStep, minDegree}: Props) {
  const sequence = steps.slice(0, currentStep + 1).flatMap((step,index) =>
    step.operation ? [{ ...step.operation, stepIndex: index }] : [])
  return <Card className={`p-4 ${className || ""}`}>
    <div className="flex items-center gap-3">
      <ListOrdered className="w-4 h-4 text-muted-foreground shrink-0"/>
      <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
        <span className="text-sm font-semibold text-muted-foreground shrink-0">Sequência:</span>
        {sequence.length ? sequence.map((op,index) => <React.Fragment key={`${op.stepIndex}-${index}`}>
          <Badge variant="outline"
            data-tone={op.type === "delete" ? "delete" : "insert"}
            className={`semantic-chip font-mono ${onGoToStep ? "cursor-pointer hover:opacity-80 transition-opacity" : ""} ${op.stepIndex === currentStep ? "ring-2 ring-ring ring-offset-1 ring-offset-background" : ""}`}
            onClick={() => onGoToStep?.(op.stepIndex)}
            title={`Ir para ${op.type === "delete" ? "remoção" : "inserção"} da chave ${op.value}`}>
            {op.type === "delete" ? "−" : ""}{op.value}
          </Badge>
          {index < sequence.length - 1 && <span className="text-muted-foreground/50">→</span>}
        </React.Fragment>) : <span className="text-sm text-muted-foreground italic">Nenhum valor inserido</span>}
      </div>
    </div>
    {minDegree !== undefined && <div data-testid="presentation-degree"
      className="mt-2 border-t border-border/50 pt-2 text-xs text-muted-foreground">
      Grau mínimo (t): <span className="font-medium tabular-nums text-foreground">{minDegree}</span>
    </div>}
  </Card>
}
