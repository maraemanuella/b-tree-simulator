"use client"

import { useEffect, useRef, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { TreeVisualization } from "./tree-visualization"
import { PseudocodeDisplay } from "./pseudocode-display"
import { SequenceDisplay } from "./sequence-display"
import { Play, Pause, SkipBack, SkipForward, ChevronLeft, ChevronRight, Maximize2, Minimize2, RotateCcw, X, Plus, Minus } from "lucide-react"
import type { BTreeNode, BTreeStep } from "@/lib/b-tree"

interface PresentationModeProps {
  playbackSpeed: number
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
  playbackSpeed, setPlaybackSpeed, onExit, tree, currentStep, totalSteps, steps, canGoNext, canGoPrevious,
  nextStep, previousStep, goToStep, reset, onInsert, onRemove, onSearch,
}: PresentationModeProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showCode, setShowCode] = useState(true)
  const [inputValue, setInputValue] = useState("")
  const [inputError, setInputError] = useState<string | null>(null)
  const pendingFirstStep = useRef<number | null>(null)

  useEffect(() => {
    if (!isPlaying) return
    const interval = window.setInterval(() => {
      if (canGoNext) nextStep()
      else setIsPlaying(false)
    }, playbackSpeed)
    return () => window.clearInterval(interval)
  }, [isPlaying, canGoNext, nextStep, playbackSpeed])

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
    } catch { /* Navegador pode impedir fullscreen: a apresentação continua acessível. */ }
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
    else { setInputError("A chave solicitada não existe na árvore. A descida pode reorganizar os nós.") }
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

  const stepData = steps[currentStep] ?? null
  return <div className="fixed inset-0 z-50 flex flex-col gap-3 bg-background p-3 md:p-4 overflow-hidden">
    <div className="shrink-0 max-h-[105px] overflow-y-auto">
      <SequenceDisplay steps={steps} currentStep={currentStep} onGoToStep={handleJump}/>
    </div>

    <div className="min-h-0 flex-1 flex gap-4">
      <Card className="min-w-0 min-h-0 flex-1 p-2 md:p-4 overflow-hidden">
        <TreeVisualization tree={tree} affectedNodes={stepData?.affectedNodes ?? []}
          currentStepType={stepData?.type} currentStepData={stepData} currentStep={currentStep}
          animationDuration={Math.min(850, playbackSpeed * .72)} showNavigator={false} compact/>
      </Card>
      {showCode && <div className="hidden md:block w-96 xl:w-[28rem] min-h-0 shrink-0">
        <PseudocodeDisplay algorithm={stepData?.algorithm ?? "B-TREE-CREATE"} step={stepData}/>
      </div>}
    </div>

    <Card className="shrink-0 p-3 md:p-4 shadow-lg space-y-3 overflow-y-auto max-h-[42vh]">
      <div className="flex flex-wrap gap-2">
        <Input placeholder="10, 20, 30..." aria-label="Chaves para inserir, remover ou buscar" value={inputValue}
          onChange={event => setInputValue(event.target.value)} onKeyDown={event => event.key === "Enter" && handleInsert()}
          className="flex-1 min-w-[130px]"/>
        <Button size="sm" onClick={handleInsert} className="action-insert"><Plus className="w-4 h-4 mr-1"/>Inserir</Button>
        <Button size="sm" variant="destructive" onClick={handleRemove}><Minus className="w-4 h-4 mr-1"/>Remover</Button>
        <Button size="sm" variant="outline" className="action-search" onClick={handleSearch}>Buscar</Button>
      </div>
      {inputError && <p role="alert" className="text-xs semantic-text" data-tone="delete">{inputError}</p>}
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Passo {currentStep + 1} de {totalSteps}</span>
          <span>{stepData?.algorithm ?? "B-TREE-CREATE"}{stepData?.line ? ` · linha ${stepData.line}` : ""}</span>
        </div>
        <Slider value={[currentStep]} onValueChange={([index]) => handleJump(index)} min={0} max={Math.max(1,totalSteps-1)} step={1} disabled={totalSteps <= 1} thumbLabel="Passo da apresentação"/>
      </div>
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex gap-1 items-center">
          <Button variant="outline" size="sm" title="Primeiro passo" onClick={() => handleJump(0)} disabled={!canGoPrevious}><SkipBack className="w-4 h-4"/></Button>
          <Button variant="outline" size="sm" title="Passo anterior" onClick={() => handleJump(currentStep-1)} disabled={!canGoPrevious}><ChevronLeft className="w-4 h-4"/></Button>
          <Button variant={isPlaying ? "default" : "outline"} size="sm" title={isPlaying ? "Pausar" : "Reproduzir"}
            onClick={() => setIsPlaying(value => !value)} disabled={!canGoNext && !isPlaying}>{isPlaying ? <Pause className="w-4 h-4"/> : <Play className="w-4 h-4"/>}</Button>
          <Button variant="outline" size="sm" title="Próximo passo" onClick={() => handleJump(currentStep+1)} disabled={!canGoNext}><ChevronRight className="w-4 h-4"/></Button>
          <Button variant="outline" size="sm" title="Último passo" onClick={() => handleJump(totalSteps-1)} disabled={!canGoNext}><SkipForward className="w-4 h-4"/></Button>
        </div>
        <div className="flex items-center gap-2 flex-1 min-w-[170px] max-w-[290px]">
          <span className="text-xs text-muted-foreground" title="Menor intervalo significa reprodução mais rápida">Velocidade</span>
          <Slider value={[playbackSpeed]} onValueChange={([speed]) => setPlaybackSpeed(speed)} min={200} max={3000} step={200} inverted thumbLabel="Intervalo da apresentação em milissegundos"/>
          <span className="text-xs text-muted-foreground tabular-nums w-12">{playbackSpeed}ms</span>
        </div>
        <div className="flex gap-1 items-center">
          <Button variant="outline" size="sm" title="Limpar árvore e histórico" onClick={handleReset}><RotateCcw className="w-4 h-4"/></Button>
          <Button variant="outline" size="sm" onClick={() => setShowCode(value => !value)}>
            {showCode ? "Ocultar código" : "Mostrar código"}
          </Button>
          <Button variant="outline" size="sm" title="Alternar tela cheia" onClick={toggleFullscreen}>
            {isFullscreen ? <Minimize2 className="w-4 h-4"/> : <Maximize2 className="w-4 h-4"/>}
          </Button>
          <Button variant="outline" size="sm" title="Sair da apresentação" onClick={handleExit}><X className="w-4 h-4"/></Button>
        </div>
      </div>
      {showCode && <div className="md:hidden space-y-1">
        <p className="text-xs text-muted-foreground">No celular, o código aparece abaixo dos controles.</p>
        <div className="h-64"><PseudocodeDisplay algorithm={stepData?.algorithm ?? "B-TREE-CREATE"} step={stepData}/></div>
      </div>}
    </Card>
  </div>
}
