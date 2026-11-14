"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { stepTone } from "@/lib/visual-semantics"
import { History, ChevronDown } from "lucide-react"

interface OperationHistoryProps {
  steps: Array<{id: string; description: string; type: string}>
  currentStep: number
  onGoToStep: (step: number) => void
}

export function OperationHistory({ steps, currentStep, onGoToStep }: OperationHistoryProps) {
  const [isOpen, setIsOpen] = useState(false)

  const getStepTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      initial: "Inicial", visit: "Visita", found: "Encontrada", "not-found": "Ausente",
      insert: "Inserção", delete: "Remoção", split: "Divisão", merge: "Fusão",
      replace: "Substituição", "borrow-left": "Empréstimo ←",
      "borrow-right": "Empréstimo →", "root-change": "Nova raiz",
      complete: "Concluída",
    }
    return labels[type] || type
  }

  return (
    <Card className="p-4">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="flex items-center justify-between w-full text-left cursor-pointer">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-primary" />
            <span className="font-semibold">Histórico</span>
            <Badge variant="outline">{steps.length}</Badge>
          </div>
          <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </CollapsibleTrigger>
        
        <CollapsibleContent className="mt-3">
          <div className="space-y-4">

             <ScrollArea className="h-64 [&>[data-radix-scroll-area-scrollbar]]:hidden">
               <div className="space-y-2 pb-2 grid grid-cols-1">
                 {steps.map((step, index) => (
                   <div
                     key={step.id}
                     className={`w-full p-2 rounded-md cursor-pointer transition-colors border ${
                       index === currentStep
                         ? "bg-primary/10 border-primary text-foreground"
                         : "hover:bg-muted border-border"
                     }`}
                     onClick={() => onGoToStep(index)}
                   >
                     <div className="flex items-center gap-1 mb-1 flex-wrap">
                       <Badge variant="outline" className="w-5 h-5 flex items-center justify-center p-0 text-xs shrink-0">
                         {index + 1}
                       </Badge>
                       <Badge variant="outline" data-tone={stepTone(step.type)} className="semantic-chip shrink-0">
                         {getStepTypeLabel(step.type)}
                       </Badge>
                       {index === currentStep && (
                         <Badge variant="secondary" className="text-xs shrink-0">Atual</Badge>
                       )}
                     </div>
                     <p className="text-xs text-muted-foreground leading-tight">
                       {step.description}
                     </p>
                   </div>
                 ))}
               </div>
             </ScrollArea>

          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}
