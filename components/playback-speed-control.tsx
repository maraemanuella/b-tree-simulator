"use client"

import { Slider } from "@/components/ui/slider"
import { PLAYBACK_RATE_OPTIONS } from "@/lib/visual-playback"

interface PlaybackSpeedControlProps {
  value: number
  onChange: (intervalMs: number) => void
  label?: string
}

/** Controle deslizante de velocidade compartilhado pela visualização e apresentação. */
export function PlaybackSpeedControl({ value, onChange, label = "Velocidade" }: PlaybackSpeedControlProps) {
  const selected = PLAYBACK_RATE_OPTIONS.reduce((closest, option) =>
    Math.abs(option.intervalMs - value) < Math.abs(closest.intervalMs - value) ? option : closest,
  PLAYBACK_RATE_OPTIONS[0])

  return <div className="flex min-w-0 items-center gap-2" role="group" aria-label="Velocidade de reprodução">
    <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
    <div className="min-w-[110px] flex-1 rounded-md border border-primary/60 bg-muted/30 px-2.5 py-2">
      <Slider
        value={[selected.rate]}
        min={PLAYBACK_RATE_OPTIONS[0].rate}
        max={PLAYBACK_RATE_OPTIONS[PLAYBACK_RATE_OPTIONS.length - 1].rate}
        step={1}
        onValueChange={([rate]) => {
          const option = PLAYBACK_RATE_OPTIONS.find(item => item.rate === rate)
          if (option) onChange(option.intervalMs)
        }}
        thumbLabel="Velocidade de reprodução"
        aria-label="Velocidade de reprodução"
        className="w-full cursor-pointer"
      />
    </div>
    <span className="w-7 shrink-0 text-right text-xs font-semibold tabular-nums text-foreground" aria-live="polite">
      {selected.label}
    </span>
  </div>
}
