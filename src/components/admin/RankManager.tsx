// Ränge-Verwaltung mit Drag & Drop
'use client'

import { useState, useMemo } from 'react'
import { Group, Rank } from '@/types'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import RankForm from '@/components/forms/RankForm'
import { Plus, Edit, Trash2, ChevronUp, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface RankManagerProps {
  ranks: Rank[]
  groups: Group[]
  onCreate: (data: any) => Promise<void>
  onUpdate: (id: string, data: any) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onReorder: (ranks: { id: string; sortOrder: number }[]) => Promise<void>
  loading?: boolean
}

export default function RankManager({
  ranks,
  groups,
  onCreate,
  onUpdate,
  onDelete,
  onReorder,
  loading = false,
}: RankManagerProps) {
  const [editingRank, setEditingRank] = useState<Rank | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [groupFilter, setGroupFilter] = useState<string>('')

  // Gruppen mit Rängen gruppieren
  const groupsWithRanks = useMemo(() => {
    return groups.map(group => ({
      ...group,
      ranks: ranks
        .filter(r => r.groupId === group.id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    })).filter(g => g.ranks.length > 0 || !groupFilter || g.id === groupFilter)
  }, [groups, ranks, groupFilter])

  const handleCreate = async (data: any) => {
    await onCreate(data)
    setShowCreateModal(false)
  }

  const handleUpdate = async (data: any) => {
    if (editingRank) {
      await onUpdate(editingRank.id, data)
      setEditingRank(null)
    }
  }

  const handleDeleteConfirm = async () => {
    if (deletingId) {
      await onDelete(deletingId)
      setDeletingId(null)
    }
  }

  const moveRank = (groupId: string, rankId: string, direction: 'up' | 'down') => {
    const group = groupsWithRanks.find(g => g.id === groupId)
    if (!group) return

    const groupRanks = ranks.filter(r => r.groupId === groupId).sort((a, b) => a.sortOrder - b.sortOrder)
    const index = groupRanks.findIndex(r => r.id === rankId)
    if (index === -1) return

    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= groupRanks.length) return

    const newRanks = [...groupRanks]
    const [moved] = newRanks.splice(index, 1)
    newRanks.splice(newIndex, 0, moved)

    const updatedRanks = newRanks.map((r, i) => ({
      id: r.id,
      sortOrder: i,
    }))

    onReorder(updatedRanks)
  }

  const groupOptions = groups.map(g => ({ value: g.id, label: g.name }))

  return (
    <div className="space-y-4">
      {/* Header mit Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-xl font-semibold text-nrw-text-primary">Ränge verwalten</h2>
        <div className="flex items-center gap-3">
          <select
            value={groupFilter}
            onChange={e => setGroupFilter(e.target.value)}
            className="px-4 py-2 bg-nrw-bg-secondary border border-nrw-border rounded-lg text-nrw-text-primary focus:outline-none focus:ring-2 focus:ring-nrw-accent"
          >
            <option value="">Alle Gruppen</option>
            {groupOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <Button onClick={() => setShowCreateModal(true)} disabled={loading}>
            <Plus className="h-4 w-4" />
            Neuer Rang
          </Button>
        </div>
      </div>

      {/* Ränge nach Gruppen gruppiert */}
      <Card variant="elevated" padding="none" className="overflow-hidden">
        {groupsWithRanks.map(group => (
          <div key={group.id}>
            {/* Gruppen-Header */}
            <div className="px-4 py-3 bg-nrw-bg-secondary/50 border-b border-nrw-border flex items-center gap-3">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: group.color }}
              />
              <span className="font-medium text-nrw-text-primary">{group.name}</span>
              <span className="text-xs text-nrw-text-muted ml-auto">
                {group.ranks.length} Rang{group.ranks.length !== 1 ? 'e' : ''}
              </span>
            </div>

            {/* Ränge Liste */}
            <div className="divide-y divide-nrw-border/50">
              {group.ranks.length === 0 ? (
                <div className="p-8 text-center text-nrw-text-muted">
                  Keine Ränge in dieser Gruppe. Erstelle einen Rang!
                </div>
              ) : (
                group.ranks.map((rank, index) => (
                  <div
                    key={rank.id}
                    className="flex items-center gap-4 p-4 hover:bg-nrw-bg-secondary/30 transition-colors"
                  >
                    {/* Name */}
                    <div className="flex-1 min-w-0">
                      <span className="font-medium text-nrw-text-primary truncate block">{rank.name}</span>
                      <span className="text-xs text-nrw-text-muted">Sortierung: {rank.sortOrder}</span>
                    </div>

                    {/* Sortier-Buttons */}
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => moveRank(group.id, rank.id, 'up')}
                        disabled={index === 0 || loading}
                        aria-label="Nach oben"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => moveRank(group.id, rank.id, 'down')}
                        disabled={index === group.ranks.length - 1 || loading}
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
                        onClick={() => setEditingRank(rank)}
                        disabled={loading}
                        aria-label="Bearbeiten"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingId(rank.id)}
                        disabled={loading}
                        aria-label="Löschen"
                      >
                        <Trash2 className="h-4 w-4 text-red-400" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}

        {groupsWithRanks.length === 0 && (
          <div className="p-12 text-center text-nrw-text-muted">
            {groupFilter ? 'Keine Ränge in dieser Gruppe.' : 'Keine Ränge vorhanden.'}
          </div>
        )}
      </Card>

      {/* Create Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Neuen Rang erstellen"
        size="md"
      >
        <RankForm
          groups={groups}
          onSubmit={handleCreate}
          onCancel={() => setShowCreateModal(false)}
          loading={loading}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={!!editingRank}
        onClose={() => setEditingRank(null)}
        title="Rang bearbeiten"
        size="md"
      >
        {editingRank && (
          <RankForm
            groups={groups}
            initialData={editingRank}
            onSubmit={handleUpdate}
            onCancel={() => setEditingRank(null)}
            loading={loading}
          />
        )}
      </Modal>

      {/* Delete Confirm */}
      <Modal
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        title="Rang löschen"
        size="sm"
      >
        {deletingId && (
          <div className="space-y-4">
            <p className="text-nrw-text-secondary">
              Möchtest du diesen Rang wirklich löschen? Bestehende Geburtstage behalten ihre Rang-ID,
              aber der Rang existiert nicht mehr.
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