"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TreeVisualization } from "./tree-visualization"
import { RandomGenerator } from "./random-generator"
import { PresentationMode } from "./presentation-mode"
import { OperationHistory } from "./operation-history"
import { SequenceManager } from "./sequence-manager"
import { TreeStatistics } from "./tree-statistics"
import { SequenceDisplay } from "./sequence-display"
import { useBTree } from "@/hooks/use-b-tree"
import { useToast } from "@/hooks/use-toast"
import type { BTreeOperation } from "@/lib/b-tree"
import { DEFAULT_VISUAL_SPEED, getVisualIndex, getVisualSteps } from "@/lib/visual-playback"
import { Plus, Minus, RotateCcw, Presentation, ChevronLeft, ChevronRight, Menu, X, Share2 } from "lucide-react"

function parseValues(text: string): number[] {
  const tokens = text.trim().split(/[,;\s]+/).filter(Boolean)
  if (tokens.length === 0) throw new Error("Digite pelo menos um número inteiro.")
  return tokens.map(token => {
    if (!/^-?\d+$/.test(token)) throw new Error(`Valor inválido: ${token}`)
    const number = Number(token)
    if (!Number.isSafeInteger(number)) throw new Error(`Fora do intervalo seguro: ${token}`)
    return number
  })
}

export function BTreeVisualizer({ className = "" }: { className?: string }) {
  const [inputValue, setInputValue] = useState("")
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(DEFAULT_VISUAL_SPEED)
  const [presentationSpeed, setPresentationSpeed] = useState<number>(DEFAULT_VISUAL_SPEED)
  const [showPresentation, setShowPresentation] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(true)
  const { toast } = useToast()
  const {
    insertMultiple, remove, search, reset, loadOperations, operations,
    nextStep, previousStep, goToStep, steps, currentStep, totalSteps,
    canGoNext, canGoPrevious, currentTree, minDegree,
  } = useBTree(2)

  // The presentation retains the complete, original trace. Normal view uses only
  // visual frames, with its own contiguous indices for smooth SVG interpolation.
  const visualFrames = useMemo(() => getVisualSteps(steps), [steps])
  const visualSteps = useMemo(() => visualFrames.map(frame => frame.step), [visualFrames])
  const visualIndex = getVisualIndex(visualFrames, currentStep)
  const visualStep = visualSteps[visualIndex]
  const visualCanGoNext = visualIndex < visualSteps.length - 1
  const visualCanGoPrevious = visualIndex > 0
  const goToVisualStep = useCallback((index: number) => {
    const frame = visualFrames[index]
    if (frame) goToStep(frame.sourceIndex)
  }, [visualFrames, goToStep])

  const runInsert = useCallback((values: number | number[]) => {
    try {
      const valid = Array.isArray(values) ? values : [values]
      if (!valid.every(Number.isSafeInteger)) throw new Error("Insira apenas números inteiros seguros.")
      // Preserve all snapshots and start just before the new operations.
      // If an insertion is still playing, continue from the currently visible step.
      const start = !showPresentation && isPlaying ? currentStep : totalSteps - 1
      const added = insertMultiple(valid, start)
      if (added > 0 && !showPresentation) setIsPlaying(true)
      if (added !== valid.length) toast({ title: "Chaves repetidas ignoradas", description: `${added} inserida(s) e ${valid.length - added} ignorada(s).` })
      return added
    } catch (error) {
      toast({ title: "Erro ao inserir", description: (error as Error).message, variant: "destructive" })
      return 0
    }
  }, [insertMultiple, toast, showPresentation, isPlaying, currentStep, totalSteps])

  const runDelete = useCallback((value: number): boolean => {
    try {
      if (!Number.isSafeInteger(value)) throw new Error("Digite um inteiro válido.")
      const start = !showPresentation && isPlaying ? currentStep : totalSteps - 1
      const removed = remove(value, start)
      if (!showPresentation) setIsPlaying(true)
      if (!removed) toast({ title: "Valor não encontrado", description: `A chave ${value} não está na Árvore B.` })
      return removed
    } catch (error) {
      toast({ title: "Erro ao remover", description: (error as Error).message, variant: "destructive" })
      return false
    }
  }, [remove, toast, showPresentation, isPlaying, currentStep, totalSteps])

  const handleInsert = () => {
    try { runInsert(parseValues(inputValue)); setInputValue("") }
    catch (error) { toast({ title: "Entrada inválida", description: (error as Error).message, variant: "destructive" }) }
  }
  const handleDelete = () => {
    try {
      const values = parseValues(inputValue)
      if (values.length !== 1) throw new Error("Informe uma chave de cada vez para remover.")
      if (runDelete(values[0])) setInputValue("")
    } catch (error) { toast({ title: "Entrada inválida", description: (error as Error).message, variant: "destructive" }) }
  }
  const runSearch = useCallback((value: number): boolean => {
    const start = !showPresentation && isPlaying ? currentStep : totalSteps - 1
    const found = search(value, start)
    if (!showPresentation) setIsPlaying(true)
    toast({ title: found ? "Chave encontrada" : "Chave não encontrada", description: `Busca por ${value} registrada no histórico de passos.` })
    return found
  }, [search, toast, showPresentation, isPlaying, currentStep, totalSteps])

  const handleSearch = () => {
    try {
      const values = parseValues(inputValue)
      if (values.length !== 1) throw new Error("Informe uma chave de cada vez para buscar.")
      runSearch(values[0])
      setInputValue("")
    } catch (error) { toast({ title: "Entrada inválida", description: (error as Error).message, variant: "destructive" }) }
  }

  const handleShare = async () => {
    if (!operations.length) {
      toast({ title: "Árvore vazia", description: "Realize alguma operação antes de compartilhar.", variant: "destructive" })
      return
    }
    try {
      const query = new URLSearchParams()
      query.set("t", String(minDegree))
      query.set("ops", operations.map(({type, value}) => `${type === "insert" ? "i" : "d"}:${value}`).join(","))
      const url = `${location.origin}${location.pathname}?${query.toString()}`
      await navigator.clipboard.writeText(url)
      toast({ title: "Link copiado!", description: "O link inclui o grau mínimo e as inserções/remoções." })
    } catch {
      toast({ title: "Não foi possível copiar", description: "Verifique a permissão da área de transferência.", variant: "destructive" })
    }
  }

  // Compartilhamento reproduz as operações completas (inclusive exclusões).
  useEffect(() => {
    try {
      const query = new URLSearchParams(window.location.search)
      if (!query.has("ops")) return
      const degree = Number(query.get("t") ?? 2)
      if (!Number.isSafeInteger(degree) || degree < 2 || degree > 10) throw new Error("Grau inválido no link.")
      const raw = query.get("ops") || ""
      if (raw.length > 12000) throw new Error("Sequência compartilhada muito longa.")
      const tokens = raw.split(",").filter(Boolean)
      const sequence: BTreeOperation[] = tokens.map(token => {
        const match = token.match(/^([id]):(-?\d+)$/)
        if (!match || !Number.isSafeInteger(Number(match[2]))) throw new Error("Link contém operações inválidas.")
        return { type: match[1] === "i" ? "insert" : "delete", value: Number(match[2]) }
      })
      loadOperations(degree, sequence)
    } catch (error) { toast({ title: "Link inválido", description: (error as Error).message, variant: "destructive" }) }
    // Apenas na montagem: não descartar operações manuais em mudanças de estado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleLoadSequence = useCallback((degree: number, saved: BTreeOperation[]) => {
    setIsPlaying(false)
    loadOperations(degree, saved)
  }, [loadOperations])

  // Playback in the normal view is controlled here so automatic and manual navigation
  // cannot fight one another. The presentation keeps its own existing controls.
  useEffect(() => {
    if (!isPlaying || showPresentation) return
    if (!visualCanGoNext) { setIsPlaying(false); return }
    const timer = window.setTimeout(() => goToVisualStep(visualIndex + 1), playbackSpeed)
    return () => window.clearTimeout(timer)
  }, [isPlaying, showPresentation, visualCanGoNext, visualIndex, goToVisualStep, playbackSpeed])

  const jump = (step: number) => { setIsPlaying(false); goToVisualStep(step) }
  const resetView = (degree?: number) => { setIsPlaying(false); reset(degree) }
  const openPresentation = () => {
    setIsPlaying(false)
    goToVisualStep(visualIndex)
    // O pedido é disparado diretamente pelo clique para que o navegador autorize
    // a tela cheia; se não for permitido, a apresentação ainda abre em tela cheia visual.
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen().catch(() => {})
    }
    setShowPresentation(true)
  }

  return <div className={`flex min-h-screen flex-col bg-background ${className}`}>
    {/* Mantém os controles e a disposição, com identidade visual própria. */}
    <header className="border-b border-border bg-card">
      <div className="container mx-auto px-6 py-4 lg:px-8 xl:px-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><div className="rounded-lg border border-primary/40 bg-primary/10 p-2 text-primary font-mono text-xs font-semibold" aria-hidden="true">B</div><div><h1 className="text-lg font-semibold tracking-tight">Simulador Árvore B</h1><p className="hidden sm:block text-xs text-muted-foreground">Estruturas de Dados II · Cormen (CLRS)</p></div></div>
          <div className="flex items-center gap-3">
            <label htmlFor="degree" className="text-sm text-muted-foreground whitespace-nowrap">Grau mínimo (t):</label>
            <select id="degree" aria-label="Grau mínimo da Árvore B" value={minDegree}
              onChange={event => {
                const degree = Number(event.target.value)
                if (operations.length && !window.confirm("Alterar o grau mínimo reinicia a árvore e o histórico. Continuar?")) return
                resetView(degree)
              }} className="h-9 w-16 rounded-md border border-input bg-background px-2 text-sm focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">
              {Array.from({length:9}, (_,i) => i+2).map(degree => <option value={degree} key={degree}>{degree}</option>)}
            </select>
            <button onClick={() => setIsMobileMenuOpen(v => !v)} className="lg:hidden" aria-label="Mostrar ou ocultar painéis">
              {isMobileMenuOpen ? <X className="w-8 h-8"/> : <Menu className="w-8 h-8"/>}
            </button>
          </div>
        </div>
      </div>
    </header>
    <div className="container mx-auto w-full flex-1 px-4 py-6 lg:px-8 xl:px-12">
      {showPresentation ? <PresentationMode
        playbackSpeed={presentationSpeed} setPlaybackSpeed={setPresentationSpeed} minDegree={minDegree}
        onExit={() => setShowPresentation(false)} tree={currentTree} currentStep={currentStep}
        totalSteps={totalSteps} steps={steps} canGoNext={canGoNext} canGoPrevious={canGoPrevious}
        nextStep={nextStep} previousStep={previousStep} goToStep={goToStep} reset={() => reset()}
        onInsert={runInsert} onRemove={runDelete} onSearch={runSearch}
      /> : <div className="flex flex-col lg:flex-row gap-6">
        <div className={`flex-1 min-w-0 space-y-6 ${isSidebarCollapsed ? "lg:w-full" : "lg:flex-[3]"}`}>
          <div className="flex gap-4">
            <Card className="p-4 flex-1">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex gap-2 flex-1 flex-wrap sm:flex-nowrap">
                  <Input placeholder="10, 20, 30..." aria-label="Chaves para inserir, remover ou buscar" value={inputValue}
                    onChange={event => setInputValue(event.target.value)} onKeyDown={event => event.key === "Enter" && handleInsert()}/>
                  <Button onClick={handleInsert} className="action-insert cursor-pointer"><Plus className="w-4 h-4 mr-2"/>Inserir</Button>
                  <Button variant="destructive" onClick={handleDelete} className="cursor-pointer"><Minus className="w-4 h-4 mr-2"/>Remover</Button>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Button variant="outline" onClick={handleSearch} className="action-search cursor-pointer">Buscar</Button>
                  <Button variant="outline" onClick={() => resetView()} className="cursor-pointer"><RotateCcw className="w-4 h-4 mr-2"/>Resetar</Button>
                  <Button variant="outline" onClick={handleShare} className="cursor-pointer"><Share2 className="w-4 h-4 mr-2"/>Compartilhar</Button>
                  <Button variant="outline" onClick={openPresentation} className="cursor-pointer"><Presentation className="w-4 h-4 mr-2"/>Apresentação</Button>
                </div>
              </div>
            </Card>
            <Button type="button" variant="outline" className="hidden lg:flex h-auto w-12 cursor-pointer hover:bg-muted/50" aria-label={isSidebarCollapsed ? "Mostrar painéis laterais" : "Ocultar painéis laterais"} aria-expanded={!isSidebarCollapsed} onClick={() => setIsSidebarCollapsed(v => !v)}>
              {isSidebarCollapsed ? <ChevronRight/> : <ChevronLeft/>}
            </Button>
          </div>
          <SequenceDisplay steps={visualSteps} currentStep={visualIndex} onGoToStep={jump}/>
          <Card className="p-3 md:p-4"><TreeVisualization
            tree={visualStep?.tree ?? currentTree} affectedNodes={visualStep?.affectedNodes || []} currentStepType={visualStep?.type}
            currentStep={visualIndex} totalSteps={visualSteps.length} canGoNext={visualCanGoNext} canGoPrevious={visualCanGoPrevious}
            onNextStep={() => jump(visualIndex+1)} onPreviousStep={() => jump(visualIndex-1)} onGoToStep={jump} onReset={() => resetView()}
            currentStepData={visualStep} isPlaying={isPlaying} playbackSpeed={playbackSpeed} detailed={false}
            isFinalStep={visualIndex === visualSteps.length - 1}
            animationDuration={Math.min(850, playbackSpeed * .78)}
            onTogglePlayback={() => setIsPlaying(value => !value)} onPlaybackSpeedChange={setPlaybackSpeed}/></Card>
        </div>
        {!isSidebarCollapsed && <div className={`${isMobileMenuOpen ? "block" : "hidden lg:block"} lg:w-80 lg:shrink-0 space-y-6`}>
          <RandomGenerator onGenerate={values => setInputValue(values.join(", "))}/>
          <SequenceManager currentOperations={operations} degree={minDegree} onLoadSequence={handleLoadSequence}/>
          <OperationHistory steps={visualSteps} currentStep={visualIndex} onGoToStep={jump}/>
          <TreeStatistics tree={visualStep?.tree ?? currentTree} minDegree={minDegree} isFinalStep={visualIndex === visualSteps.length-1}/>
        </div>}
      </div>}
    </div>
    <footer className="border-t border-border py-3 text-center text-xs text-muted-foreground">Desenvolvido por Mara</footer>
  </div>
}
