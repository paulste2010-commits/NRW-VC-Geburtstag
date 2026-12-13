// Rang-Verwaltungsformular
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { rankCreateSchema, rankUpdateSchema, RankCreateInput, RankUpdateInput } from '@/lib/validation'
import { Group, Rank } from '@/types'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Button from '@/components/ui/Button'

interface RankFormProps {
  groups: Group[]
  initialData?: Rank
  onSubmit: (data: RankCreateInput | RankUpdateInput) => Promise<void>
  onCancel: () => void
  loading?: boolean
}

export default function RankForm({ groups, initialData, onSubmit, onCancel, loading = false }: RankFormProps) {
  const isEditing = !!initialData

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RankCreateInput | RankUpdateInput>({
    resolver: zodResolver(isEditing ? rankUpdateSchema : rankCreateSchema),
    defaultValues: {
      name: initialData?.name || '',
      groupId: initialData?.groupId || '',
      sortOrder: initialData?.sortOrder ?? 0,
    },
  })

  const groupOptions = groups.map(g => ({ value: g.id, label: g.name }))

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <Input
        {...register('name')}
        label="Rangname"
        placeholder="z. B. Serverleitung"
        error={errors.name?.message}
      />

      <Select
        {...register('groupId')}
        label="Zugehörige Gruppe"
        placeholder="Gruppe auswählen"
        options={groupOptions}
        error={errors.groupId?.message}
      />

      <Input
        {...register('sortOrder', { valueAsNumber: true })}
        label="Sortierreihenfolge (innerhalb der Gruppe)"
        placeholder="0"
        type="number"
        min="0"
        error={errors.sortOrder?.message}
      />

      <div className="flex justify-end gap-3 pt-4 border-t border-nrw-border">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={loading}>
          Abbrechen
        </Button>
        <Button type="submit" loading={loading}>
          {isEditing ? 'Speichern' : 'Erstellen'}
        </Button>
      </div>
    </form>
  )
}