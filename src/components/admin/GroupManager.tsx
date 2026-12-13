// Gruppen-Verwaltung mit Drag & Drop
'use client'

import { useState } from 'react'
import { Group } from '@/types'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import GroupForm from '@/components/forms/GroupForm'
import { Plus, Edit, Trash2, GripVertical, ChevronUp, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface GroupManagerProps {
  groups: Group[]
  onCreate: (data: any) => Promise<void>
  onUpdate: (id: string, data: any) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onReorder: (groups: { id: string; sortOrder: number }[]) => Promise<void>
  loading?: boolean
}

export default function GroupManager({
  groups,
  onCreate,
  onUpdate,
  onDelete,
  onReorder,
  loading = false,
}: GroupManagerProps) {
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [localGroups, setLocalGroups] = useState(groups)

  // Lokalen State aktualisieren wenn Props sich ändern
  // Aber nur wenn nicht gerade bearbeitet wird
  // (Einfacher Ansatz: immer Props verwenden für Rendering)

  const sortedGroups = [...groups].sort((a, b) => a.sortOrder - b.sortOrder)

  const handleCreate = async (data: any) => {
    await onCreate(data)
    setShowCreateModal(false)
  }

  const handleUpdate = async (data: any) => {
    if (editingGroup) {
      await onUpdate(editingGroup.id, data)
      setEditingGroup(null)
    }
  }

  const handleDeleteConfirm = async () => {
    if (deletingId) {
      await onDelete(deletingId)
      setDeletingId(null)
    }
  }

  const moveGroup = (id: string, direction: 'up' | 'down') => {
    const index = sortedGroups.findIndex(g => g.id === id)
    if (index === -1) return

    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= sortedGroups.length) return

    const newGroups = [...sortedGroups]
    const [moved] = newGroups.splice(index, 1)
    newGroups.splice(newIndex, 0, moved)

    // Neue sortOrder Werte berechnen
    const updatedGroups = newGroups.map((g, i) => ({
      id: g.id,
      sortOrder: i,
    }))

    onReorder(updatedGroups)
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-nrw-text-primary">Gruppen verwalten</h2>
        <Button onClick={() => setShowCreateModal(true)} disabled={loading}>
          <Plus className="h-4 w-4" />
          Neue Gruppe
        </Button>
      </div>

      {/* Gruppen-Liste */}
      <Card variant="elevated" padding="none" className="overflow-hidden">
        <div className="divide-y divide-nrw-border/50">
          {sortedGroups.map((group, index) => (
            <div
              key={group.id}
              className="flex items-center gap-4 p-4 hover:bg-nrw-bg-secondary/30 transition-colors"
            >
              {/* Drag Handle */}
              <button
                type="button"
                className="text-nrw-text-muted hover:text-nrw-text-primary p-2 rounded-lg hover:bg-nrw-bg-secondary transition-colors"
                aria-label="Verschieben"
              >
                <GripVertical className="h-5 w-5" />
              </button>

              {/* Farb-Indikator */}
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: group.color }}
              />

              {/* Name */}
              <div className="flex-1 min-w-0">
                <span className="font-medium text-nrw-text-primary truncate block">{group.name}</span>
                <span className="text-xs text-nrw-text-muted">Sortierung: {group.sortOrder}</span>
              </div>

              {/* Sortier-Buttons */}
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => moveGroup(group.id, 'up')}
                  disabled={index === 0 || loading}
                  aria-label="Nach oben"
                >
                  <ChevronUp className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => moveGroup(group.id, 'down')}
                  disabled={index === sortedGroups.length - 1 || loading}
                  aria-label="Nach unten"
                >
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </div>

              {/* Aktionen */}
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingGroup(group)}
                  disabled={loading}
                  aria-label="Bearbeiten"
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeletingId(group.id)}
                  disabled={loading}
                  aria-label="Löschen"
                >
                  <Trash2 className="h-4 w-4 text-red-400" />
                </Button>
              </div>
            </div>
          ))}

          {sortedGroups.length === 0 && (
            <div className="p-12 text-center text-nrw-text-muted">
              Keine Gruppen vorhanden. Erstelle die erste Gruppe!
            </div>
          )}
        </div>
      </Card>

      {/* Create Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Neue Gruppe erstellen"
        size="md"
      >
        <GroupForm
          onSubmit={handleCreate}
          onCancel={() => setShowCreateModal(false)}
          loading={loading}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={!!editingGroup}
        onClose={() => setEditingGroup(null)}
        title="Gruppe bearbeiten"
        size="md"
      >
        {editingGroup && (
          <GroupForm
            initialData={editingGroup}
            onSubmit={handleUpdate}
            onCancel={() => setEditingGroup(null)}
            loading={loading}
          />
        )}
      </Modal>

      {/* Delete Confirm */}
      <Modal
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        title="Gruppe löschen"
        size="sm"
      >
        {deletingId && (
          <div className="space-y-4">
            <p className="text-nrw-text-secondary">
              Möchtest du diese Gruppe wirklich löschen? Alle zugehörigen Ränge werden ebenfalls gelöscht.
              Bestehende Geburtstage behalten ihre Gruppen-ID, aber die Gruppe existiert nicht mehr.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setDeletingId(null)} disabled={loading}>
                Abbrechen
              </Button>
              <Button variant="danger" onClick={handleDeleteConfirm} loading={loading}>
                Löschen
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}