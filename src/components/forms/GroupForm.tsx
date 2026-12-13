// Gruppen-Verwaltungsformular
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { groupCreateSchema, groupUpdateSchema, GroupCreateInput, GroupUpdateInput } from '@/lib/validation'
import { Group } from '@/types'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

interface GroupFormProps {
  initialData?: Group
  onSubmit: (data: GroupCreateInput | GroupUpdateInput) => Promise<void>
  onCancel: () => void
  loading?: boolean
}

export default function GroupForm({ initialData, onSubmit, onCancel, loading = false }: GroupFormProps) {
  const isEditing = !!initialData

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<GroupCreateInput | GroupUpdateInput>({
    resolver: zodResolver(isEditing ? groupUpdateSchema : groupCreateSchema),
    defaultValues: {
      name: initialData?.name || '',
      color: initialData?.color || '#ff0000',
      sortOrder: initialData?.sortOrder ?? 0,
    },
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <Input
        {...register('name')}
        label="Gruppenname"
        placeholder="z. B. Serverleitung"
        error={errors.name?.message}
      />

      <Input
        {...register('color')}
        label="Gruppenfarbe (Hex)"
        placeholder="#ff0000"
        type="color"
        error={errors.color?.message}
      />

      <Input
        {...register('sortOrder', { valueAsNumber: true })}
        label="Sortierreihenfolge"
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