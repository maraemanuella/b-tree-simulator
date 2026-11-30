"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { TreeVisualization } from "./tree-visualization"
import { PseudocodeDisplay } from "./pseudocode-display"
import { SequenceDisplay } from "./sequence-display"
import {
  Play, Pause, SkipBack, SkipForward, ChevronLeft, ChevronRight,
  Maximize2, Minimize2, RotateCcw, X, Plus, Minus, Code2,
} from "lucide-react"
import type { BTreeNode, BTreeStep } from "@/lib/b-tree"
import { describePresentationStep } from "@/lib/presentation-insights"

interface PresentationModeProps {
  playbackSpeed: number
  minDegree: number
  setPlaybackSpeed: (speed: number) => void
  onExit: () => void
  tree: BTreeNode | null
  currentStep: number
  totalSteps: number
  steps: BTreeStep[]
  canGoNext: boolean
  canGoPrevious: boolean
  nextStep: () => void
  previousStep: () => void
  goToStep: (step: number) => void
  reset: () => void
  onInsert: (value: number | number[]) => number
  onRemove: (value: number) => boolean
  onSearch: (value: number) => boolean
}

function parsePresentationValues(text: string): number[] {
  const tokens = text.split(/[,;\s]+/).filter(Boolean)
  if (!tokens.length || tokens.some(value => !/^-?\d+$/.test(value) || !Number.isSafeInteger(Number(value)))) return []
  return tokens.map(Number)
}

export function PresentationMode({
  playbackSpeed, setPlaybackSpeed, minDegree, onExit, tree, currentStep, totalSteps, steps, canGoNext, canGoPrevious,
  nextStep, previousStep, goToStep, reset, onInsert, onRemove, onSearch,
}: PresentationModeProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showCode, setShowCode] = useState(true)
  const [inputValue, setInputValue] = useState("")
  const [inputError, setInputError] = useState<string | null>(null)
  const pendingFirstStep = useRef<number | null>(null)
  const nextStepRef = useRef(nextStep)
  const stepData = steps[currentStep] ?? null
  // Um marcador `operation` existe apenas no último snapshot de cada inserção/remoção.
  // Na conclusão da operação, removemos o foco visual sem perder a trilha didática.
  const operationFinished = stepData?.operation?.type === "insert" || stepData?.operation?.type === "delete"
  const algorithm = stepData?.algorithm ?? "B-TREE-CREATE"
  const insight = useMemo(() => describePresentationStep(stepData, minDegree), [stepData, minDegree])

  useEffect(() => { nextStepRef.current = nextStep }, [nextStep])

  // A apresentação continua mostrando a trilha completa; o painel marca em azul
  // as linhas já percorridas e em verde a linha associada ao passo atual.
  const executedLines = useMemo(() => {
    const lines = new Set<number>()
    for (let index = 0; index < currentStep; index++) {
      const previous = steps[index]
      if (previous.algorithm === algorithm && previous.line !== undefined && previous.line !== stepData?.line) {
        lines.add(previous.line)
      }
    }
    return [...lines]
  }, [steps, currentStep, algorithm, stepData?.line])

  // Mesmo ritmo do simulador Rubro-Negro: intervalo fixo entre os passos.
  // A mudança de passo não reinicia o relógio da reprodução.
  useEffect(() => {
    if (!isPlaying) return
    if (!canGoNext) { setIsPlaying(false); return }
    const interval = window.setInterval(() => nextStepRef.current(), playbackSpeed)
    return () => window.clearInterval(interval)
  }, [isPlaying, canGoNext, playbackSpeed])

  useEffect(() => {
    const first = pendingFirstStep.current
    if (first !== null && totalSteps > first) {
      pendingFirstStep.current = null
      goToStep(Math.max(0, first - 1))
      setIsPlaying(true)
    }
  }, [totalSteps, goToStep])

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", onFullscreenChange)
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange)
  }, [])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { /* A apresentação permanece disponível mesmo sem fullscreen. */ }
  }
  const handleExit = () => {
    setIsPlaying(false)
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    onExit()
  }
  const handleReset = () => { pendingFirstStep.current = null; setIsPlaying(false); reset() }
  const handleJump = (step: number) => { setIsPlaying(false); goToStep(step) }
  const handleInsert = () => {
    const values = parsePresentationValues(inputValue)
    if (!values.length) { setInputError("Informe números inteiros válidos separados por vírgula ou espaço."); return }
    setInputError(null)
    setIsPlaying(false)
    pendingFirstStep.current = totalSteps
    const inserted = onInsert(values)
    if (inserted === 0) { pendingFirstStep.current = null; setInputError("Nenhuma chave nova foi inserida.") }
    else setInputValue("")
  }
  const handleRemove = () => {
    const values = parsePresentationValues(inputValue)
    if (values.length !== 1) { setInputError("Informe exatamente uma chave inteira para remover."); return }
    setInputError(null)
    setIsPlaying(false)
    pendingFirstStep.current = totalSteps
    if (onRemove(values[0])) setInputValue("")
    else setInputError("A chave solicitada não existe na árvore. A descida pode reorganizar os nós.")
  }
  const handleSearch = () => {
    const values = parsePresentationValues(inputValue)
    if (values.length !== 1) { setInputError("Informe exatamente uma chave inteira para buscar."); return }
    setInputError(null)
    setIsPlaying(false)
    pendingFirstStep.current = totalSteps
    onSearch(values[0])
    setInputValue("")
  }

  const progressMax = Math.max(1, totalSteps - 1)
  const algorithmLabel = `${stepData?.algorithm ?? "B-TREE-CREATE"}${stepData?.line ? ` · linha ${stepData.line}` : ""}`

  return <div className="fixed inset-0 z-50 flex flex-col gap-3 overflow-hidden bg-background p-3 md:p-4">
    {/* Sequência e comandos ficam juntos no topo para liberar espaço ao canvas. */}
    <div className="shrink-0 flex min-h-0 flex-col gap-3 xl:flex-row">
      <div className="min-w-0 max-h-[132px] overflow-y-auto xl:flex-1">
        <SequenceDisplay steps={steps} currentStep={currentStep} onGoToStep={handleJump}
          className="h-full min-h-[92px] p-3"/>
      </div>

      <Card className="min-w-0 shrink-0 gap-2 p-3 xl:w-[min(58vw,760px)]">
        <div className="flex flex-wrap items-center gap-2">
          <Input placeholder="10, 20, 30..." aria-label="Chaves para inserir, remover ou buscar"
            value={inputValue} onChange={event => setInputValue(event.target.value)}
            onKeyDown={event => event.key === "Enter" && handleInsert()}
            className="h-8 min-w-[130px] flex-1 text-sm"/>
          <Button size="sm" onClick={handleInsert} className="action-insert"><Plus className="h-4 w-4"/>Inserir</Button>
          <Button size="sm" variant="destructive" onClick={handleRemove}><Minus className="h-4 w-4"/>Remover</Button>
          <Button size="sm" variant="outline" className="action-search" onClick={handleSearch}>Buscar</Button>
        </div>
        {inputError && <p role="alert" className="text-[11px] leading-tight text-destructive">{inputError}</p>}

        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">Passo {currentStep + 1}/{totalSteps}</span>
          <Slider value={[currentStep]} onValueChange={([index]) => handleJump(index)} min={0}
            max={progressMax} step={1} disabled={totalSteps <= 1} thumbLabel="Passo da apresentação" className="min-w-[70px] flex-1"/>
          <span className="max-w-[150px] shrink-0 truncate text-[10px] text-muted-foreground" title={algorithmLabel}>{algorithmLabel}</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" title="Primeiro passo" onClick={() => handleJump(0)} disabled={!canGoPrevious}><SkipBack className="h-4 w-4"/></Button>
            <Button variant="outline" size="icon" className="h-8 w-8" title="Passo anterior" onClick={() => handleJump(currentStep - 1)} disabled={!canGoPrevious}><ChevronLeft className="h-4 w-4"/></Button>
            <Button variant={isPlaying ? "default" : "outline"} size="icon" className="h-8 w-8" title={isPlaying ? "Pausar" : "Reproduzir"}
              onClick={() => setIsPlaying(value => !value)} disabled={!canGoNext && !isPlaying}>{isPlaying ? <Pause className="h-4 w-4"/> : <Play className="h-4 w-4"/>}</Button>
            <Button variant="outline" size="icon" className="h-8 w-8" title="Próximo passo" onClick={() => handleJump(currentStep + 1)} disabled={!canGoNext}><ChevronRight className="h-4 w-4"/></Button>
            <Button variant="outline" size="icon" className="h-8 w-8" title="Último passo" onClick={() => handleJump(totalSteps - 1)} disabled={!canGoNext}><SkipForward className="h-4 w-4"/></Button>
          </div>

          <div className="flex min-w-[150px] flex-1 items-center gap-2 sm:max-w-[230px]">
            <span className="shrink-0 text-[11px] text-muted-foreground">Velocidade</span>
            <Slider value={[playbackSpeed]} onValueChange={([speed]) => setPlaybackSpeed(speed)} min={200} max={3000}
              step={100} inverted thumbLabel="Intervalo da apresentação em milissegundos" className="min-w-[55px] flex-1"/>
            <span className="w-12 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">{playbackSpeed}ms</span>
          </div>

          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" title="Limpar árvore e histórico" onClick={handleReset}><RotateCcw className="h-4 w-4"/></Button>
            <Button variant="outline" size="sm" className="h-8 px-2" onClick={() => setShowCode(value => !value)}>
              <Code2 className="mr-1 h-4 w-4"/>{showCode ? "Ocultar código" : "Mostrar código"}
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" title="Alternar tela cheia" onClick={toggleFullscreen}>
              {isFullscreen ? <Minimize2 className="h-4 w-4"/> : <Maximize2 className="h-4 w-4"/>}
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" title="Sair da apresentação" onClick={handleExit}><X className="h-4 w-4"/></Button>
          </div>
        </div>
      </Card>
    </div>

    {/* O canvas e o pseudocódigo ocupam a maior parte da tela. */}
    <div className={`min-h-0 flex-1 flex flex-col gap-3 ${showCode ? "md:flex-row" : ""}`}>
      <Card className="min-h-[220px] min-w-0 flex-1 overflow-hidden p-2 md:p-3">
        <TreeVisualization tree={tree} affectedNodes={operationFinished ? [] : (stepData?.affectedNodes ?? [])}
          currentStepType={stepData?.type} currentStepData={stepData} currentStep={currentStep}
          totalSteps={totalSteps} focus={operationFinished ? undefined : insight.focus} animationDuration={Math.min(850, playbackSpeed * .72)}
          showNavigator={false} compact presentationMousePan detailed={false} isFinalStep={currentStep >= totalSteps - 1}/>
      </Card>
      {showCode && <div className="h-[32vh] min-h-[180px] w-full shrink-0 md:h-full md:w-[360px] lg:w-[400px]">
        <PseudocodeDisplay algorithm={algorithm} step={stepData} executedLines={executedLines} insight={insight}/>
      </div>}
    </div>
  </div>
}
