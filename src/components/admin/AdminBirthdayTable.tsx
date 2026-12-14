// Admin Birthday Table
'use client'

import { useState } from 'react'
import { Birthday, Group, Rank } from '@/types'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Modal, { ConfirmDialog } from '@/components/ui/Modal'
import Card from '@/components/ui/Card'
import AdminBirthdayForm from '@/components/forms/AdminBirthdayForm'
import { formatBirthDate, groupBirthdaysByGroup } from '@/lib/utils'
import { Search, Filter, Plus, Edit, Trash2, ChevronDown, ChevronUp, Calendar, User, Hash, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AdminBirthdayTableProps {
  birthdays: Birthday[]
  groups: Group[]
  ranks: Rank[]
  onCreate: (data: any) => Promise<void>
  onUpdate: (id: string, data: any) => Promise<void>
  onDelete: (id: string) => Promise<void>
  loading?: boolean
}

export default function AdminBirthdayTable({
  birthdays,
  groups,
  ranks,
  onCreate,
  onUpdate,
  onDelete,
  loading = false,
}: AdminBirthdayTableProps) {
  const [search, setSearch] = useState('')
  const [groupFilter, setGroupFilter] = useState('')
  const [rankFilter, setRankFilter] = useState('')
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({ key: 'createdAt', direction: 'desc' })

  const [editingBirthday, setEditingBirthday] = useState<Birthday | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Filtern
  const filteredBirthdays = birthdays.filter(b => {
    if (search) {
      const s = search.toLowerCase()
      if (!b.discordName.toLowerCase().includes(s) && !b.discordId.includes(s)) return false
    }
    if (groupFilter && b.groupId !== groupFilter) return false
    if (rankFilter && b.rankId !== rankFilter) return false
    return true
  })

  // Sortieren
  const sortedBirthdays = [...filteredBirthdays].sort((a, b) => {
    let aVal: any, bVal: any
    switch (sortConfig.key) {
      case 'discordName':
        aVal = a.discordName.toLowerCase()
        bVal = b.discordName.toLowerCase()
        break
      case 'birthDate':
        aVal = new Date(a.birthDate).getTime()
        bVal = new Date(b.birthDate).getTime()
        break
      case 'group':
        aVal = groups.find(g => g.id === a.groupId)?.sortOrder ?? 999
        bVal = groups.find(g => g.id === b.groupId)?.sortOrder ?? 999
        break
      case 'rank':
        aVal = a.rank?.sortOrder ?? 999
        bVal = b.rank?.sortOrder ?? 999
        break
      default:
        aVal = new Date(a.createdAt).getTime()
        bVal = new Date(b.createdAt).getTime()
    }
    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1
    return 0
  })

  const handleSort = (key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }))
  }

  const groupOptions = groups.map(g => ({ value: g.id, label: g.name }))
  const rankOptions = ranks.map(r => ({ value: r.id, label: r.name }))

  const handleCreate = async (data: any) => {
    await onCreate(data)
    setShowCreateModal(false)
  }

  const handleUpdate = async (data: any) => {
    if (editingBirthday) {
      await onUpdate(editingBirthday.id, data)
      setEditingBirthday(null)
    }
  }

  const handleDeleteConfirm = async () => {
    if (deletingId) {
      await onDelete(deletingId)
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <Card variant="outlined" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <h3 className="font-semibold text-nrw-text-primary">
              Geburtstage verwalten ({birthdays.length})
            </h3>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-nrw-text-muted" />
              <input
                type="text"
                placeholder="Suchen (Name, ID)..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-nrw-bg-secondary border border-nrw-border rounded-lg text-nrw-text-primary focus:outline-none focus:ring-2 focus:ring-nrw-accent"
              />
            </div>

            <Select
              value={groupFilter}
              onChange={e => { setGroupFilter(e.target.value); setRankFilter('') }}
              options={[{ value: '', label: 'Alle Gruppen' }, ...groupOptions]}
              className="w-full sm:w-48"
            />

            <Select
              value={rankFilter}
              onChange={e => setRankFilter(e.target.value)}
              options={[{ value: '', label: 'Alle Ränge' }, ...rankOptions]}
              className="w-full sm:w-48"
            />

            <Button onClick={() => setShowCreateModal(true)} size="md">
              <Plus className="h-4 w-4" />
              Neu
            </Button>
          </div>
        </div>
      </Card>

      {/* Tabelle */}
      <Card variant="elevated" padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full" role="grid">
            <thead>
              <tr className="bg-nrw-bg-secondary/50 border-b border-nrw-border">
                {[
                  { key: 'discordName', label: 'Discord-Name' },
                  { key: 'discordId', label: 'Discord-ID' },
                  { key: 'birthDate', label: 'Geburtstag' },
                  { key: 'group', label: 'Gruppe' },
                  { key: 'rank', label: 'Rang' },
                  { key: 'consent', label: 'Einverst.' },
                  { key: 'createdAt', label: 'Erstellt' },
                ].map(col => (
                  <th
                    key={col.key}
                    scope="col"
                    className="px-4 py-3 text-left text-sm font-medium text-nrw-text-secondary cursor-pointer hover:text-nrw-text-primary select-none"
                    onClick={() => handleSort(col.key)}
                    style={{ userSelect: 'none' }}
                  >
                    <div className="flex items-center gap-1">
                      {col.label}
                      {sortConfig.key === col.key && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </th>
                ))}
                <th className="px-4 py-3 text-right text-sm font-medium text-nrw-text-secondary">
                  Aktionen
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-nrw-border/50">
              {sortedBirthdays.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-nrw-text-muted">
                    Keine Geburtstage gefunden
                  </td>
                </tr>
              ) : (
                sortedBirthdays.map((birthday, index) => (
                  <tr key={birthday.id} className="hover:bg-nrw-bg-secondary/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-nrw-text-primary">{birthday.discordName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <code className="text-nrw-text-secondary text-sm font-mono">{birthday.discordId}</code>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 text-nrw-text-primary">
                        <Calendar className="h-4 w-4 text-nrw-text-muted" />
                        {formatBirthDate(birthday.birthDate)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="px-2 py-0.5 text-xs font-medium rounded-full"
                        style={{
                          backgroundColor: birthday.group?.color + '30',
                          color: birthday.group?.color,
                        }}
                      >
                        {birthday.group?.name}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-nrw-text-secondary">{birthday.rank?.name}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {birthday.consent ? (
                        <span title="Einverständnis erteilt" className="inline-block">
                          <Shield className="h-5 w-5 text-green-400 mx-auto" aria-label="Einverständnis erteilt" />
                        </span>
                      ) : (
                        <span title="Kein Einverständnis" className="inline-block">
                          <Shield className="h-5 w-5 text-nrw-text-muted mx-auto" aria-label="Kein Einverständnis" />
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-nrw-text-muted text-sm">
                      {new Date(birthday.createdAt).toLocaleDateString('de-DE')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingBirthday(birthday)}
                          disabled={loading}
                          aria-label="Bearbeiten"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingId(birthday.id)}
                          disabled={loading}
                          aria-label="Löschen"
                        >
                          <Trash2 className="h-4 w-4 text-red-400" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Neuen Geburtstag eintragen"
        size="lg"
      >
        <AdminBirthdayForm
          groups={groups}
          ranks={ranks}
          onSubmit={handleCreate}
          onCancel={() => setShowCreateModal(false)}
          loading={loading}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={!!editingBirthday}
        onClose={() => setEditingBirthday(null)}
        title="Geburtstag bearbeiten"
        size="lg"
      >
        {editingBirthday && (
          <AdminBirthdayForm
            groups={groups}
            ranks={ranks}
            initialData={editingBirthday}
            onSubmit={handleUpdate}
            onCancel={() => setEditingBirthday(null)}
            loading={loading}
          />
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDeleteConfirm}
        title="Geburtstag löschen"
        message="Möchtest du diesen Geburtstag wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        confirmText="Löschen"
        variant="danger"
        loading={loading}
      />
    </div>
  )
}