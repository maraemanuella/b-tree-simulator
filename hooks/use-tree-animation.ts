"use client"
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { BTreeNode } from '@/lib/b-tree'
import { makeTreeScene, interpolateTreeScene, type TreeScene } from '@/lib/tree-animation'

export function useTreeAnimation(tree: BTreeNode | null, step: number, duration: number) {
  const target = useMemo(() => makeTreeScene(tree), [tree])
  const [frame, setFrame] = useState<TreeScene>(target)
  const previous = useRef({ tree, step, target })
  const frameRef = useRef(target)
  const durationRef = useRef(duration)
  // A velocidade pode mudar durante uma transição sem reiniciar a trajetória.
  useLayoutEffect(() => { durationRef.current = duration }, [duration])
  useLayoutEffect(() => {
    const old = previous.current
    previous.current = { tree, step, target }
    const adjacent = Math.abs(step - old.step) === 1
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const draw = (scene: TreeScene) => { frameRef.current = scene; setFrame(scene) }
    if (!adjacent || reduced || durationRef.current <= 0 || !old.tree || !tree) { draw(target); return }
    // Se a etapa anterior ainda estava animando, partir do quadro já visível.
    const origin = frameRef.current
    if (JSON.stringify(origin) === JSON.stringify(target)) { draw(target); return }
    let request = 0, lastTime: number | undefined, progress = 0
    const tick = (now: number) => {
      if (lastTime !== undefined) progress = Math.min(1, progress + (now - lastTime) / Math.max(1, durationRef.current))
      lastTime = now
      draw(interpolateTreeScene(origin, target, progress))
      if (progress < 1) request = window.requestAnimationFrame(tick)
    }
    request = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(request)
  }, [tree, step, target])
  return frame
}
