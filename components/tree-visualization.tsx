"use client"

import { useEffect, useRef, useState, type MouseEvent } from "react"
import { Button } from "@/components/ui/button"
import { StepNavigator } from "./step-navigator"
import type { BTreeNode, BTreeStep } from "@/lib/b-tree"
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react"
import { NODE_HEIGHT } from "@/lib/tree-layout"
import { useTreeAnimation } from "@/hooks/use-tree-animation"
import { VISUAL_LEGEND, statusTone, toneColor } from "@/lib/visual-semantics"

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
  detailed?: boolean
  animationDuration?: number
  isPlaying?: boolean
  playbackSpeed?: number
  onTogglePlayback?: () => void
  onPlaybackSpeedChange?: (speed: number) => void
}

export function TreeVisualization({
  tree, affectedNodes = [], currentStepType,
  currentStep = 0, totalSteps = 0, canGoNext = false, canGoPrevious = false,
  onNextStep = () => {}, onPreviousStep = () => {}, onGoToStep = () => {},
  onReset = () => {}, currentStepData = null, showNavigator = true, compact = false, detailed = true,
  animationDuration = 650, isPlaying = false, playbackSpeed = 1000, onTogglePlayback, onPlaybackSpeedChange,
}: TreeVisualizationProps) {
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [panning, setPanning] = useState(false)
  const mouse = useRef({ x: 0, y: 0 })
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
  const scene = useTreeAnimation(tree, currentStep, animationDuration)
  const tone = statusTone(currentStepData)
  const motionColor = toneColor(tone === "neutral" ? "active" : tone)
  const empty = !tree || (tree.leaf && tree.keys.length === 0 && ["initial", "complete", "not-found"].includes(currentStepData?.type ?? "initial") && scene.keys.length === 0)
  const compared = currentStepData?.variables
  // Highlight only a real key comparison, not an index referring to a child.
  const compareLine = currentStepData?.algorithm === "B-TREE-SEARCH" ? [2,4,5] :
    currentStepData?.algorithm === "B-TREE-INSERT-NONFULL" ? [3,9,15] :
    currentStepData?.algorithm === "B-TREE-DELETE" ? [2] : []
  const comparedValue = compared && compareLine.includes(currentStepData?.line ?? -1) ? compared.nodeKeys[compared.index-1] : undefined
  const moving = new Set(scene.keys.filter(key=>key.flying).map(key=>key.value))

  const onMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    setPanning(true)
    mouse.current = { x: event.clientX, y: event.clientY }
    event.preventDefault()
  }
  const onMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!panning) return
    setPan(previous => ({ x: previous.x + event.clientX - mouse.current.x, y: previous.y + event.clientY - mouse.current.y }))
    mouse.current = { x: event.clientX, y: event.clientY }
  }

  return <div className={`flex flex-col ${compact ? "h-full min-h-0" : "h-[72vh] min-h-[420px]"}`}>
    <div
      ref={viewport}
      className={`tree-canvas relative overflow-hidden flex-1 rounded-lg border border-border ${panning ? "cursor-grabbing" : "cursor-grab"}`}
      onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={() => setPanning(false)}
      onMouseLeave={() => setPanning(false)}
    >
      <div className="absolute top-2 right-2 z-10 flex flex-col gap-1" onMouseDown={event => event.stopPropagation()}>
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
          const active=affectedNodes.includes(edge.parentId)&&affectedNodes.includes(edge.childId)
          return <line key={edge.id} x1={edge.fromX} y1={edge.fromY} x2={edge.toX} y2={edge.toY}
            stroke={active?"var(--action-active)":"var(--tree-edge)"} strokeOpacity={edge.opacity*(active?1:.85)} strokeWidth={active?3:2}/>
        })}
        {scene.nodes.map(node=>{
          const active=affectedNodes.includes(node.id)
          return <g key={node.id} opacity={node.opacity}>
            <rect x={node.x-node.width/2} y={node.y-NODE_HEIGHT/2} width={node.width} height={NODE_HEIGHT} rx="8"
              fill={active ? "color-mix(in srgb, var(--action-active) 18%, var(--node-fill))" : "var(--node-fill)"} stroke={active ? "var(--action-active)" : "var(--node-border)"}
              strokeWidth={active ? 3 : 1.5}/>
            {node.dividers.map((x,i)=><line key={i} x1={x} x2={x} y1={node.y-NODE_HEIGHT/2} y2={node.y+NODE_HEIGHT/2} stroke="var(--node-divider)" strokeOpacity={1}/>)}
          </g>
        })}
        {scene.keys.slice().sort((a,b)=>Number(moving.has(a.value))-Number(moving.has(b.value))).map(key=>{
          const comparison=key.value===comparedValue && affectedNodes.includes(key.nodeId) && currentStepData?.type !== "found"
          const inserted= currentStepData?.type === "insert" && key.value === currentStepData.value && affectedNodes.includes(key.nodeId)
          const found= currentStepData?.type === "found" && key.value === currentStepData.value && affectedNodes.includes(key.nodeId)
          const structuralMark = (currentStepData?.type === "split" || currentStepData?.type === "merge") && key.value === currentStepData.value && affectedNodes.includes(key.nodeId)
          const marked= key.flying || comparison || inserted || found || structuralMark
          const keyColor=key.flying ? motionColor : comparison ? "var(--action-search)" : inserted ? "var(--action-insert)" : structuralMark ? "var(--action-restructure)" : "var(--action-success)"
          return <g key={key.value} opacity={key.opacity}>
            {marked&&<rect x={key.x-key.width/2+2} y={key.y-NODE_HEIGHT/2+2} width={key.width-4} height={NODE_HEIGHT-4} rx="5"
              fill={key.flying?keyColor:`color-mix(in srgb, ${keyColor} 20%, var(--node-fill))`} stroke={keyColor} strokeWidth="2" strokeDasharray={comparison && !key.flying ? "4 2" : undefined}/>}
            <text x={key.x} y={key.y+5} fill={key.flying ? "var(--background)" : "var(--node-text)"} textAnchor="middle" fontSize="15" fontWeight="600" fontFamily="ui-monospace, monospace">{key.value}</text>
          </g>
        })}
      </svg>}

      {currentStepType && affectedNodes.length > 0 && !empty && <span className="sr-only">Nós destacados no passo {currentStep + 1}</span>}
    </div>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-2 pt-2 pb-1 text-[11px] text-muted-foreground" aria-label="Legenda dos destaques visuais">
      <span className="font-semibold text-foreground">Legenda:</span>
      {VISUAL_LEGEND.filter(item => detailed || item.tone !== "search").map(item => <span key={item.tone} data-tone={item.tone} className="inline-flex items-center gap-1.5" title={item.description}>
        <span className="tree-legend-dot h-2.5 w-2.5 rounded-sm border border-border" aria-hidden="true"/>{item.label}
      </span>)}
      <span className="text-muted-foreground/90">Cores indicam ações, não propriedades dos nós.</span>
    </div>
    {showNavigator && totalSteps > 0 && <div className="p-4 *:bg-card">
      <StepNavigator currentStep={currentStep} totalSteps={totalSteps} canGoNext={canGoNext} canGoPrevious={canGoPrevious}
        onNextStep={onNextStep} onPreviousStep={onPreviousStep} onGoToStep={onGoToStep} onReset={onReset} currentStepData={currentStepData} isAutoPlaying={isPlaying} autoPlaySpeed={playbackSpeed}
        onTogglePlayback={onTogglePlayback} onPlaybackSpeedChange={onPlaybackSpeedChange}/>
    </div>}
  </div>
}
