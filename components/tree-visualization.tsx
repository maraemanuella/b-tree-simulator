"use client"

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent } from "react"
import { Button } from "@/components/ui/button"
import { StepNavigator } from "./step-navigator"
import type { BTreeNode, BTreeStep } from "@/lib/b-tree"
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react"
import { NODE_HEIGHT } from "@/lib/tree-layout"
import { useTreeAnimation } from "@/hooks/use-tree-animation"
import { VISUAL_LEGEND, getHighlightedNodeIds, statusTone } from "@/lib/visual-semantics"
import type { StepFocus } from "@/lib/presentation-insights"

interface TreeVisualizationProps {
  tree: BTreeNode | null
  affectedNodes?: string[]
  currentStepType?: string
  currentStep?: number
  totalSteps?: number
  canGoNext?: boolean
  canGoPrevious?: boolean
  onNextStep?: () => void
  onPreviousStep?: () => void
  onGoToStep?: (step: number) => void
  onReset?: () => void
  currentStepData?: BTreeStep | null
  showNavigator?: boolean
  compact?: boolean
  presentationMousePan?: boolean
  focus?: StepFocus
  detailed?: boolean
  animationDuration?: number
  isPlaying?: boolean
  playbackSpeed?: number
  isFinalStep?: boolean
  onTogglePlayback?: () => void
  onPlaybackSpeedChange?: (speed: number) => void
}

export function TreeVisualization({
  tree, affectedNodes = [], currentStepType,
  currentStep = 0, totalSteps = 0, canGoNext = false, canGoPrevious = false,
  onNextStep = () => {}, onPreviousStep = () => {}, onGoToStep = () => {},
  onReset = () => {}, currentStepData = null, showNavigator = true, compact = false, presentationMousePan = false, focus, detailed = true,
  animationDuration = 650, isPlaying = false, playbackSpeed = 1000, isFinalStep = false, onTogglePlayback, onPlaybackSpeedChange,
}: TreeVisualizationProps) {
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [panning, setPanning] = useState(false)
  const pointer = useRef({ id: -1, x: 0, y: 0 })
  const presentationDrag = useRef<{ x: number; y: number } | null>(null)
  const viewport = useRef<HTMLDivElement>(null)
  // O listener wheel deve ser não passivo para impedir a rolagem da página durante o zoom.
  useEffect(() => {
    const element = viewport.current
    if (!element) return
    const zoomWithWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault()
      setZoom(previous => Math.min(3, Math.max(0.1, previous * (event.deltaY > 0 ? 0.9 : 1.1))))
    }
    element.addEventListener("wheel", zoomWithWheel, { passive: false })
    return () => element.removeEventListener("wheel", zoomWithWheel)
  }, [])
  // A apresentação utiliza o mesmo gesto da referência: segurar o botão
  // ESQUERDO e mover o mouse. O acompanhamento é feito na janela para que
  // o arraste continue mesmo se o cursor sair da área do desenho.
  // A tela principal conserva seu controle por Pointer Events.
  useEffect(() => {
    if (!presentationMousePan) return

    const stopDrag = () => {
      if (!presentationDrag.current) return
      presentationDrag.current = null
      setPanning(false)
    }
    const moveDrag = (event: globalThis.MouseEvent) => {
      const previous = presentationDrag.current
      if (!previous) return
      if ((event.buttons & 1) === 0) {
        stopDrag()
        return
      }
      const dx = event.clientX - previous.x
      const dy = event.clientY - previous.y
      presentationDrag.current = { x: event.clientX, y: event.clientY }
      if (dx !== 0 || dy !== 0) setPan(p => ({ x: p.x + dx, y: p.y + dy }))
      event.preventDefault()
    }
    const releaseDrag = (event: globalThis.MouseEvent) => {
      if (event.button === 0 || (event.buttons & 1) === 0) stopDrag()
    }
    window.addEventListener("mousemove", moveDrag, { passive: false })
    window.addEventListener("mouseup", releaseDrag)
    window.addEventListener("blur", stopDrag)
    return () => {
      window.removeEventListener("mousemove", moveDrag)
      window.removeEventListener("mouseup", releaseDrag)
      window.removeEventListener("blur", stopDrag)
    }
  }, [presentationMousePan])

  const scene = useTreeAnimation(tree, currentStep, animationDuration)
  const tone = statusTone(currentStepData)
  const highlightedNodes = getHighlightedNodeIds(affectedNodes, currentStepData?.type, isFinalStep)
  const empty = !tree || (tree.leaf && tree.keys.length === 0 && ["initial", "complete", "not-found"].includes(currentStepData?.type ?? "initial") && scene.keys.length === 0)
  const moving = new Set(scene.keys.filter(key=>key.flying).map(key=>key.value))

  const onMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!presentationMousePan || event.button !== 0) return
    if ((event.target as HTMLElement).closest("[data-tree-viewport-control]")) return
    event.preventDefault()
    presentationDrag.current = { x: event.clientX, y: event.clientY }
    setPanning(true)
  }
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Um único fluxo de eventos de mouse na apresentação evita conflito
    // com captura de ponteiro e mantém o arraste idêntico ao da referência.
    if (presentationMousePan && event.pointerType === "mouse") return
    if (event.pointerType === "mouse" && event.button !== 0) return
    if ((event.target as HTMLElement).closest("[data-tree-viewport-control]")) return
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    setPanning(true)
    try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* arraste local ainda funciona */ }
    event.preventDefault()
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!panning || pointer.current.id !== event.pointerId) return
    setPan(previous => ({ x: previous.x + event.clientX - pointer.current.x, y: previous.y + event.clientY - pointer.current.y }))
    pointer.current = { ...pointer.current, x: event.clientX, y: event.clientY }
  }
  const stopPanning = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current.id !== event.pointerId) return
    pointer.current.id = -1
    setPanning(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  return <div className={`flex flex-col ${compact ? "h-full min-h-0" : "h-[72vh] min-h-[420px]"}`}>
    <div
      ref={viewport}
      className={`tree-canvas relative overflow-hidden flex-1 rounded-lg border border-border touch-none select-none ${panning ? "cursor-grabbing" : "cursor-grab"}`}
      onMouseDown={onMouseDown}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={stopPanning} onPointerCancel={stopPanning}
    >
      <div data-tree-viewport-control className="absolute top-2 right-2 z-10 flex flex-col gap-1" onPointerDown={event => event.stopPropagation()}>
        <Button size="sm" variant="outline" title="Aproximar" onClick={() => setZoom(z => Math.min(z * 1.2, 3))} className="cursor-pointer"><ZoomIn className="w-4 h-4"/></Button>
        <Button size="sm" variant="outline" title="Afastar" onClick={() => setZoom(z => Math.max(z / 1.2, 0.1))} className="cursor-pointer"><ZoomOut className="w-4 h-4"/></Button>
        <Button size="sm" variant="outline" title="Centralizar" onClick={() => {setZoom(1); setPan({x:0,y:0})}} className="cursor-pointer"><RotateCcw className="w-4 h-4"/></Button>
      </div>
      {detailed && currentStepData && currentStepData.type !== "initial" && <div className="absolute left-3 top-3 right-16 z-10 pointer-events-none">
        <div className="semantic-panel inline-block max-w-full rounded-md border bg-background/95 px-3 py-2 shadow-sm" data-tone={tone} role="status" aria-live="polite">
          <p className="semantic-text text-xs font-semibold">{currentStepData.algorithm}{currentStepData.line ? ` · linha ${currentStepData.line}` : ""}{currentStepData.value !== undefined ? ` · ${currentStepData.variables ? "k" : "valor"} = ${currentStepData.variables?.key ?? currentStepData.value}` : ""}</p>
          <p className="text-xs text-muted-foreground break-words">{currentStepData.description}</p>
        </div>
      </div>}
      {empty ? <div className="h-full flex items-center justify-center border-2 border-dashed border-border rounded-lg">
        <div className="text-center text-muted-foreground"><p className="text-lg font-medium">Visualização da Árvore</p><p className="text-sm">A árvore aparecerá aqui quando você inserir valores</p></div>
      </div> : <svg width="100%" height="100%" viewBox={`${-scene.width/2} -95 ${scene.width} ${scene.height}`} preserveAspectRatio="xMidYMid meet"
        role="img" aria-label="Visualização animada da Árvore B com chaves ordenadas e múltiplos filhos"
        style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "center center" }}>
        {scene.edges.map(edge => {
          const active = (highlightedNodes.has(edge.parentId) && highlightedNodes.has(edge.childId)) ||
            (focus?.edge?.parentId === edge.parentId && focus.edge.childId === edge.childId)
          return <line key={edge.id} x1={edge.fromX} y1={edge.fromY} x2={edge.toX} y2={edge.toY}
            stroke={active ? "var(--node-active-border)" : "var(--tree-edge)"}
            strokeOpacity={edge.opacity * (active ? 1 : .85)} strokeWidth={active ? 2.8 : 1.8}/>
        })}
        {scene.nodes.map(node => {
          const active = highlightedNodes.has(node.id)
          return <g key={node.id} opacity={node.opacity}>
            <rect x={node.x-node.width/2} y={node.y-NODE_HEIGHT/2} width={node.width} height={NODE_HEIGHT} rx="8"
              fill={active ? "var(--node-active-fill)" : "var(--node-fill)"}
              stroke={active ? "var(--node-active-border)" : "var(--node-border)"}
              strokeWidth={active ? 2.5 : 1.5}/>
            {node.dividers.map((x,i)=><line key={i} x1={x} x2={x} y1={node.y-NODE_HEIGHT/2} y2={node.y+NODE_HEIGHT/2} stroke={active ? "var(--node-active-border)" : "var(--node-divider)"} strokeOpacity={active ? .45 : 1}/>)}
          </g>
        })}
        {scene.keys.slice().sort((a,b)=>Number(moving.has(a.value))-Number(moving.has(b.value))).map(key=>{
          const activeNode = highlightedNodes.has(key.nodeId)
          const focused = focus?.key === key.value
          return <g key={key.value} opacity={key.opacity} data-focused-key={focused ? String(key.value) : undefined}>
            {key.flying && <rect x={key.x-key.width/2+2} y={key.y-NODE_HEIGHT/2+2} width={key.width-4} height={NODE_HEIGHT-4} rx="5"
              fill="var(--node-active-fill)" stroke="var(--node-active-border)" strokeWidth="2"/>}
            {focused && <rect x={key.x-key.width/2+2} y={key.y-NODE_HEIGHT/2+2}
              width={key.width-4} height={NODE_HEIGHT-4} rx="5" fill="var(--node-active-fill)"
              stroke="var(--node-active-border)" strokeWidth="2" aria-hidden="true"/>}
            <text x={key.x} y={key.y+5}
              fill={focused || key.flying || activeNode ? "var(--node-active-text)" : "var(--node-text)"}
              textAnchor="middle" fontSize="15" fontWeight="600" fontFamily="ui-monospace, monospace">{key.value}</text>
          </g>
        })}
      </svg>}

      {currentStepType && affectedNodes.length > 0 && !empty && <span className="sr-only">Nós destacados no passo {currentStep + 1}</span>}
    </div>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-2 pt-2 pb-1 text-[11px] text-muted-foreground" aria-label="Legenda dos nós da Árvore B">
      <span className="font-semibold text-foreground">Legenda:</span>
      {VISUAL_LEGEND.map(item => <span key={item.tone} data-tone={item.tone} className="inline-flex items-center gap-1.5" title={item.description}>
        <span className="tree-legend-dot h-3 w-3 rounded-sm border" aria-hidden="true"/>{item.label}
      </span>)}
      <span className="text-muted-foreground/90">Ao concluir a operação, todos os nós retornam à mesma cor.</span>
    </div>
    {showNavigator && totalSteps > 0 && <div className="p-4 *:bg-card">
      <StepNavigator currentStep={currentStep} totalSteps={totalSteps} canGoNext={canGoNext} canGoPrevious={canGoPrevious}
        onNextStep={onNextStep} onPreviousStep={onPreviousStep} onGoToStep={onGoToStep} onReset={onReset} currentStepData={currentStepData} isAutoPlaying={isPlaying} autoPlaySpeed={playbackSpeed}
        onTogglePlayback={onTogglePlayback} onPlaybackSpeedChange={onPlaybackSpeedChange}/>
    </div>}
  </div>
}
