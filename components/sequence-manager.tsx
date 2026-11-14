"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import {
  Save,
  FolderOpen,
  Trash2,
  Copy,
  Edit,
  ChevronDown,
  History,
  Calendar,
  FileText,
  Download,
  Upload
} from "lucide-react"
import { useSequenceStorage } from "@/hooks/use-sequence-storage"
import { useToast } from "@/hooks/use-toast"
import type { BTreeOperation } from "@/lib/b-tree"

interface SequenceManagerProps {
  currentOperations: BTreeOperation[]
  degree: number
  onLoadSequence: (degree: number, operations: BTreeOperation[]) => void
}

export function SequenceManager({ currentOperations, degree, onLoadSequence }: SequenceManagerProps) {
  const {
    savedSequences,
    isLoading,
    saveSequence,
    updateSequence,
    deleteSequence,
    loadSequence,
    duplicateSequence,
    exportSequences,
    importSequences,
    refreshSequences
  } = useSequenceStorage()

  const { toast } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingSequence, setEditingSequence] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({ name: "", description: "", numbers: "" })
  
  const handleSave = () => {
    if (currentOperations.length === 0) return
    try {
      saveSequence(currentOperations, degree)
      toast({title: "Sequência salva!", description: "A sequência foi salva com sucesso."})
    } catch (error) {
      toast({title: "Erro ao salvar", description: (error as Error).message, variant: "destructive"})
    }
  }

  const handleEdit = (sequenceId: string) => {
    const sequence = loadSequence(sequenceId)
    if (sequence) {
      const numbers = sequence.operations
        .map(op => `${op.type === "insert" ? "i" : "d"}:${op.value}`)
        .join(", ")
      
      setEditingSequence(sequenceId)
      setEditForm({ 
        name: sequence.name, 
        description: sequence.description || "",
        numbers: numbers
      })
      setIsEditDialogOpen(true)
    }
  }

  const handleUpdate = () => {
    if (editingSequence && editForm.name.trim()) {
      // Modelo estruturado: i:10 é inserção, d:10 é remoção; i:-10 aceita negativo.
      const tokens = editForm.numbers.split(/[,;\s]+/).filter(Boolean)
      const newOperations: BTreeOperation[] = []
      for (const token of tokens) {
        const match = token.match(/^([id]):(-?\d+)$/)
        if (!match || !Number.isSafeInteger(Number(match[2]))) {
          toast({ title: "Operação inválida", description: `Use i:10, d:10, i:-5. Valor recebido: ${token}`, variant: "destructive" })
          return
        }
        newOperations.push({ type: match[1] === "i" ? "insert" : "delete", value: Number(match[2]) })
      }
      try {
        if (!updateSequence(editingSequence, {
          name: editForm.name.trim(),
          description: editForm.description.trim() || undefined,
          operations: newOperations
        })) throw new Error("A sequência não está mais disponível.")
      } catch (error) {
        toast({title: "Erro ao atualizar", description: (error as Error).message, variant: "destructive"})
        return
      }
      setEditingSequence(null)
      setEditForm({ name: "", description: "", numbers: "" })
      setIsEditDialogOpen(false)
    }
  }

  const handleLoad = (sequenceId: string) => {
    const sequence = loadSequence(sequenceId)
    if (sequence) {
      try {
        onLoadSequence(sequence.degree, sequence.operations)
      } catch (error) {
        toast({ title: "Erro ao carregar", description: (error as Error).message, variant: "destructive" })
        return
      }
      toast({
        title: "Sequência carregada!",
        description: `${sequence.name} foi carregada com sucesso.`,
      })
      setIsOpen(false)
    }
  }

  const handleDuplicate = (sequenceId: string) => {
    const sequence = loadSequence(sequenceId)
    if (sequence) {
      try { duplicateSequence(sequenceId, `${sequence.name} (Cópia)`) }
      catch (error) { toast({title: "Erro ao duplicar", description: (error as Error).message, variant: "destructive"}) }
    }
  }

  const handleDelete = (sequenceId: string) => {
    let success = false
    try { success = deleteSequence(sequenceId) }
    catch (error) { toast({title: "Erro ao excluir", description: (error as Error).message, variant: "destructive"}); return }
    if (success) {
      toast({
        title: "Sequência removida!",
        description: "A sequência foi excluída com sucesso.",
      })
    }
  }

  const handleExport = () => {
    try { exportSequences() }
    catch (error) { toast({title: "Erro ao exportar", description: (error as Error).message, variant: "destructive"}); return }
    toast({
      title: "Arquivo exportado!",
      description: "As sequências foram exportadas com sucesso.",
    })
  }

  const handleImportClick = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        const success = await importSequences(file)
        if (success) {
          refreshSequences()
          toast({
            title: "Sequências importadas!",
            description: "As sequências foram importadas com sucesso.",
          })
        } else {
          toast({
            title: "Erro ao importar",
            description: "Verifique se o arquivo está no formato correto.",
            variant: "destructive",
          })
        }
      }
    }
    input.click()
  }


  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  }

  if (isLoading) {
    return (
      <Card className="p-4">
        <div className="flex items-center justify-center py-8">
          <div className="text-muted-foreground">Carregando sequências...</div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="p-4">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="flex items-center justify-between w-full text-left cursor-pointer">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-primary" />
            <span className="font-semibold">Gerenciar Sequências</span>
            <Badge variant="outline">{savedSequences.length}</Badge>
          </div>
          <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </CollapsibleTrigger>
        
        <CollapsibleContent className="mt-4">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Button
                size="sm"
                onClick={handleSave}
                disabled={currentOperations.length === 0}
                className="flex items-center justify-center gap-1 cursor-pointer"
              >
                <Save className="w-3 h-3" />
                Salvar
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleExport}
                disabled={savedSequences.length === 0}
                className="flex items-center justify-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                Exportar
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleImportClick}
                className="flex items-center justify-center gap-1 cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                Importar
              </Button>
            </div>

            {savedSequences.length > 0 ? (
              <ScrollArea className="h-64 [&>[data-radix-scroll-area-scrollbar]]:hidden">
                <div className="space-y-2">
                  {savedSequences.map((sequence) => (
                    <div
                      key={sequence.id}
                      className="p-3 rounded-md border bg-card hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm truncate">{sequence.name}</h4>
                          {sequence.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {sequence.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 ml-2">
                          <Badge variant="outline" className="text-xs">
                            {sequence.operations.length} operações
                          </Badge>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(sequence.createdAt)}
                        </div>
                        {sequence.updatedAt.getTime() !== sequence.createdAt.getTime() && (
                          <div className="flex items-center gap-1">
                            <Edit className="w-3 h-3" />
                            Editado
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(sequence.id)}
                            className="text-xs h-7 flex-1 flex items-center justify-center cursor-pointer"
                          >
                            <Edit className="w-3 h-3 mr-1" />
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDuplicate(sequence.id)}
                            className="text-xs h-7 flex-1 flex items-center justify-center cursor-pointer"
                          >
                            <Copy className="w-3 h-3 mr-1" />
                            Duplicar
                          </Button>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleLoad(sequence.id)}
                            className="text-xs h-7 flex-1 flex items-center justify-center cursor-pointer"
                          >
                            <FolderOpen className="w-3 h-3 mr-1" />
                            Importar
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="destructive" className="text-xs h-7 flex-1 flex items-center justify-center cursor-pointer">
                                <Trash2 className="w-3 h-3 mr-1" />
                                Excluir
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Tem certeza que deseja excluir a sequência "{sequence.name}"? Esta ação não pode ser desfeita.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel className="cursor-pointer">Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(sequence.id)} className="cursor-pointer">
                                  Excluir
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>Nenhuma sequência salva ainda</p>
                <p className="text-xs">Salve sua primeira sequência para começar</p>
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Sequência</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Edite o nome, sequência de números e descrição da sequência selecionada.
            </p>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nome da sequência</label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ex: Inserção de números pares"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Operações (inserir ou remover)</label>
              <Input
                value={editForm.numbers}
                onChange={(e) => setEditForm(prev => ({ ...prev, numbers: e.target.value }))}
                placeholder="Ex: i:10, i:20, d:10"
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Use i:valor para inserir e d:valor para remover. Separe por vírgula.
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">Descrição (opcional)</label>
              <Textarea
                value={editForm.description}
                onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Descreva o que esta sequência faz..."
                className="mt-1"
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} className="cursor-pointer">
                Cancelar
              </Button>
              <Button onClick={handleUpdate} disabled={!editForm.name.trim()} className="cursor-pointer">
                Salvar Alterações
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
