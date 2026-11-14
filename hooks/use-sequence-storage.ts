"use client"

import { useCallback, useEffect, useState } from "react"
import type { BTreeOperation } from "@/lib/b-tree"

export interface SavedSequence {
  id: string
  name: string
  description?: string
  degree: number
  operations: BTreeOperation[]
  createdAt: Date
  updatedAt: Date
}

const STORAGE_KEY = "b-tree-cormen-sequences"
const validOperation = (op: unknown): op is BTreeOperation => {
  if (!op || typeof op !== "object") return false
  const candidate = op as Partial<BTreeOperation>
  return (candidate.type === "insert" || candidate.type === "delete") && Number.isSafeInteger(candidate.value)
}
function validSequence(candidate: unknown): candidate is SavedSequence {
  if (!candidate || typeof candidate !== "object") return false
  const s = candidate as SavedSequence
  return typeof s.id === "string" && typeof s.name === "string"
    && Number.isSafeInteger(s.degree) && s.degree >= 2 && s.degree <= 10
    && Array.isArray(s.operations) && s.operations.every(validOperation)
    && Number.isFinite(new Date(s.createdAt).getTime())
    && Number.isFinite(new Date(s.updatedAt).getTime())
}

export function useSequenceStorage() {
  const [savedSequences, setSavedSequences] = useState<SavedSequence[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const loadSequences = useCallback(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      const parsed: unknown = raw ? JSON.parse(raw) : []
      if (!Array.isArray(parsed)) throw new Error("Arquivo local inválido.")
      setSavedSequences(parsed.filter(validSequence).map(s => ({ ...s, createdAt: new Date(s.createdAt), updatedAt: new Date(s.updatedAt) })))
    } catch (error) { console.error("Erro ao carregar sequências:", error) }
    finally { setIsLoading(false) }
  }, [])
  const store = useCallback((items: SavedSequence[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    setSavedSequences(items)
  }, [])
  const saveSequence = useCallback((operations: BTreeOperation[], degree: number) => {
    const matches = savedSequences.map(s => Number(s.name.match(/^Sequência (\d+)$/)?.[1] || 0))
    const next = Math.max(0, ...matches) + 1
    const id = `seq-${Date.now()}-${Math.random().toString(36).slice(2,9)}`
    const sequence: SavedSequence = { id, name: `Sequência ${next}`, degree, description: "", operations: [...operations], createdAt: new Date(), updatedAt: new Date() }
    store([...savedSequences, sequence])
    return id
  }, [savedSequences, store])
  const updateSequence = useCallback((id: string, updates: Partial<Pick<SavedSequence,"name"|"description"|"operations">>) => {
    if (!savedSequences.some(s => s.id === id)) return false
    if (updates.operations && !updates.operations.every(validOperation)) return false
    store(savedSequences.map(s => s.id === id ? {...s, ...updates, updatedAt: new Date()} : s))
    return true
  }, [savedSequences, store])
  const deleteSequence = useCallback((id: string) => {
    if (!savedSequences.some(s => s.id === id)) return false
    store(savedSequences.filter(s => s.id !== id))
    return true
  }, [savedSequences, store])
  const loadSequence = useCallback((id: string) => savedSequences.find(s => s.id === id) || null, [savedSequences])
  const duplicateSequence = useCallback((id: string, name?: string) => {
    const original = savedSequences.find(s => s.id === id)
    if (!original) return null
    const newId = `seq-${Date.now()}-${Math.random().toString(36).slice(2,9)}`
    store([...savedSequences, {...original, id: newId, name: name || `${original.name} (Cópia)`, createdAt: new Date(), updatedAt: new Date()}])
    return newId
  }, [savedSequences, store])
  const exportSequences = useCallback(() => {
    const blob = new Blob([JSON.stringify({version: 2, model:"CLRS-B-TREE", sequences:savedSequences},null,2)], {type:"application/json"})
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `arvore-b-sequencias-${new Date().toISOString().slice(0,10)}.json`
    document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url)
  }, [savedSequences])
  const importSequences = useCallback(async (file: File): Promise<boolean> => {
    try {
      const data: unknown = JSON.parse(await file.text())
      if (!data || typeof data !== "object" || Array.isArray(data)) return false
      const payload = data as {version?:unknown,model?:unknown,sequences?:unknown}
      if (payload.model !== "CLRS-B-TREE" || !Array.isArray(payload.sequences) || !payload.sequences.every(validSequence)) return false
      const now = Date.now()
      const imported = payload.sequences.map((s: SavedSequence,i) => ({...s, id:`import-${now}-${i}`, createdAt: new Date(s.createdAt), updatedAt: new Date(s.updatedAt)}))
      if (imported.some((s: SavedSequence) => Number.isNaN(s.createdAt.getTime()) || Number.isNaN(s.updatedAt.getTime()))) return false
      store([...savedSequences, ...imported])
      return true
    } catch { return false }
  }, [savedSequences, store])
  useEffect(() => { loadSequences() }, [loadSequences])
  return {savedSequences, isLoading, saveSequence, updateSequence, deleteSequence, loadSequence, duplicateSequence,
    exportSequences, importSequences, clearAllSequences: () => store([]), refreshSequences:loadSequences}
}
