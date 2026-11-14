"use client"

import { useCallback, useRef, useState } from "react"
import { BTree, type BTreeOperation, type BTreeStep } from "@/lib/b-tree"

export function useBTree(initialDegree = 2) {
  const treeRef = useRef<BTree | null>(null)
  if (treeRef.current === null) treeRef.current = new BTree(initialDegree)
  const [steps, setSteps] = useState<BTreeStep[]>(() => treeRef.current!.getSteps())
  const [currentStep, setCurrentStep] = useState(0)
  const [operations, setOperations] = useState<BTreeOperation[]>([])
  const [minDegree, setMinDegree] = useState(initialDegree)

  const refresh = useCallback((playbackStart?: number) => {
    const history = treeRef.current!.getSteps()
    setSteps(history)
    setCurrentStep(playbackStart === undefined ? history.length - 1 : Math.max(0, Math.min(playbackStart, history.length - 1)))
  }, [])

  const insert = useCallback((value: number): boolean => {
    const changed = treeRef.current!.insert(value)
    if (changed) {
      setOperations(old => [...old, { type: "insert", value }])
      refresh()
    }
    return changed
  }, [refresh])

  const remove = useCallback((value: number, playbackStart?: number): boolean => {
    const changed = treeRef.current!.delete(value)
    // Até uma chave ausente pode provocar fusão/redistribuição na descida.
    setOperations(old => [...old, { type: "delete", value }])
    refresh(playbackStart)
    return changed
  }, [refresh])

  const search = useCallback((value: number, playbackStart?: number): boolean => {
    const result = treeRef.current!.traceSearch(value)
    refresh(playbackStart)
    return result.found
  }, [refresh])

  const reset = useCallback((degree = minDegree) => {
    const tree = new BTree(degree)
    treeRef.current = tree
    setMinDegree(degree)
    setOperations([])
    setSteps(tree.getSteps())
    setCurrentStep(0)
  }, [minDegree])

  const insertMultiple = useCallback((values: number[], playbackStart?: number): number => {
    let count = 0
    const applied: BTreeOperation[] = []
    for (const value of values) {
      if (treeRef.current!.insert(value)) {
        applied.push({ type: "insert", value })
        count++
      }
    }
    if (count > 0) {
      setOperations(old => [...old, ...applied])
      refresh(playbackStart)
    }
    return count
  }, [refresh])

  const loadOperations = useCallback((degree: number, newOperations: BTreeOperation[]) => {
    // A importação é atômica: só troca a árvore ativa depois de validar tudo.
    const tree = new BTree(degree)
    const applied: BTreeOperation[] = []
    for (const operation of newOperations) {
      if (!operation || (operation.type !== "insert" && operation.type !== "delete")) {
        throw new Error("Operação não reconhecida no arquivo.")
      }
      if (!Number.isSafeInteger(operation.value)) {
        throw new Error("O arquivo contém uma chave inválida.")
      }
      const changed = operation.type === "insert"
        ? tree.insert(operation.value) : tree.delete(operation.value)
      if (changed || operation.type === "delete") applied.push({ type: operation.type, value: operation.value })
    }
    const validation = tree.validateTree()
    if (!validation.isValid) throw new Error(validation.errors.join("; "))
    treeRef.current = tree
    setMinDegree(degree)
    setOperations(applied)
    refresh()
  }, [refresh])

  const goToStep = useCallback((index: number) => {
    if (index >= 0 && index < steps.length) setCurrentStep(index)
  }, [steps.length])

  const current = steps[currentStep]
  return {
    insert, remove, search, reset, insertMultiple, loadOperations, goToStep,
    nextStep: () => goToStep(currentStep + 1),
    previousStep: () => goToStep(currentStep - 1),
    steps, currentStep, totalSteps: steps.length, operations, minDegree,
    currentTree: current?.tree ?? treeRef.current!.getRoot(),
    currentStepData: current,
    validation: treeRef.current.validateTree(),
    canGoNext: currentStep < steps.length - 1,
    canGoPrevious: currentStep > 0,
  }
}
