"use client"

import { DEFAULT_VISUAL_SPEED, VISUAL_MIN_SPEED, VISUAL_MAX_SPEED } from "@/lib/visual-playback"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { ChevronLeft, ChevronRight, SkipBack, SkipForward, Play, Pause, RotateCcw } from "lucide-react"

interface StepNavigatorProps {
  currentStep: number
  totalSteps: number
  canGoNext: boolean
  canGoPrevious: boolean
  onNextStep: () => void
  onPreviousStep: () => void
  onGoToStep: (step: number) => void
  onReset: () => void
  currentStepData: { type: string; description: string } | null
  isAutoPlaying?: boolean
  autoPlaySpeed?: number
  onTogglePlayback?: () => void
  onPlaybackSpeedChange?: (speed: number) => void
}

export function StepNavigator({
  currentStep,
  totalSteps,
  canGoNext,
  canGoPrevious,
  onNextStep,
  onPreviousStep,
  onGoToStep,
  onReset,
  currentStepData,
  isAutoPlaying = false,
  autoPlaySpeed = DEFAULT_VISUAL_SPEED,
  onTogglePlayback = () => {},
  onPlaybackSpeedChange = () => {},
}: StepNavigatorProps) {
  const handleSliderChange = (value: number[]) => onGoToStep(value[0])
  const handleAutoPlay = onTogglePlayback

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Passo {currentStep + 1}</span>
          <span>de {totalSteps}</span>
        </div>
        <Slider
          value={[currentStep]}
          onValueChange={handleSliderChange}
          max={Math.max(1, totalSteps - 1)}
          disabled={totalSteps <= 1}
          thumbLabel="Passo da simulação"
          min={0}
          step={1}
          className="w-full cursor-pointer"
        />
      </div>

      <div className="flex items-center justify-center gap-2">
        <Button variant="outline" size="sm" onClick={onReset} disabled={totalSteps <= 1} title="Limpar árvore e histórico" className="cursor-pointer">
          <RotateCcw className="w-4 h-4" />
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => onGoToStep(0)}
          disabled={currentStep === 0}
          title="Ir para o primeiro passo"
          className="cursor-pointer"
        >
          <SkipBack className="w-4 h-4" />
        </Button>

        <Button variant="outline" size="sm" onClick={onPreviousStep} disabled={!canGoPrevious} title="Passo anterior" className="cursor-pointer">
          <ChevronLeft className="w-4 h-4" />
        </Button>

        <Button
          variant={isAutoPlaying ? "default" : "outline"}
          size="sm"
          onClick={handleAutoPlay}
          disabled={!canGoNext && !isAutoPlaying}
          title={isAutoPlaying ? "Pausar reprodução automática" : "Reprodução automática"}
          className="cursor-pointer"
        >
          {isAutoPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </Button>

        <Button variant="outline" size="sm" onClick={onNextStep} disabled={!canGoNext} title="Próximo passo" className="cursor-pointer">
          <ChevronRight className="w-4 h-4" />
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => onGoToStep(totalSteps - 1)}
          disabled={currentStep === totalSteps - 1}
          title="Ir para o último passo"
          className="cursor-pointer"
        >
          <SkipForward className="w-4 h-4" />
        </Button>
      </div>

      <div className="space-y-2 pt-2 border-t">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Velocidade da animação</span>
            <span className="tabular-nums text-muted-foreground">{autoPlaySpeed} ms por etapa</span>
          </div>
          <Slider
            value={[autoPlaySpeed]}
            onValueChange={(value) => onPlaybackSpeedChange(value[0])}
            max={VISUAL_MAX_SPEED}
            min={VISUAL_MIN_SPEED}
            step={100}
            inverted
            thumbLabel="Intervalo da animação visual em milissegundos"
            className="w-full cursor-pointer"
          />
          <div className="flex justify-between text-xs text-muted-foreground"><span>Mais lenta</span><span>Mais rápida</span></div>
      </div>
    </div>
  )
}
