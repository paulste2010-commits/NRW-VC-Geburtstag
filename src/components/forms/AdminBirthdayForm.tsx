// Admin Birthday Form (Create/Edit)
'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { adminBirthdayCreateSchema, adminBirthdayUpdateSchema, AdminBirthdayCreateInput, AdminBirthdayUpdateInput } from '@/lib/validation'
import { Group, Rank, Birthday } from '@/types'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Button from '@/components/ui/Button'
import { Calendar, User, Hash, Shield, Loader2 } from 'lucide-react'

interface AdminBirthdayFormProps {
  groups: Group[]
  ranks: Rank[]
  initialData?: Birthday
  onSubmit: (data: AdminBirthdayCreateInput | AdminBirthdayUpdateInput) => Promise<void>
  onCancel: () => void
  loading?: boolean
}

export default function AdminBirthdayForm({
  groups,
  ranks,
  initialData,
  onSubmit,
  onCancel,
  loading = false,
}: AdminBirthdayFormProps) {
  const isEditing = !!initialData

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<AdminBirthdayCreateInput | AdminBirthdayUpdateInput>({
    resolver: zodResolver(isEditing ? adminBirthdayUpdateSchema : adminBirthdayCreateSchema),
    defaultValues: {
      discordName: initialData?.discordName || '',
      discordId: initialData?.discordId || '',
      birthDate: initialData?.birthDate ? new Date(initialData.birthDate).toISOString().split('T')[0] : '',
      groupId: initialData?.groupId || '',
      rankId: initialData?.rankId || '',
      consent: initialData?.consent ?? false,
    },
  })

  // Ränge filtern basierend auf ausgewählter Gruppe
  const selectedGroupId = watch('groupId')
  const filteredRanks = ranks.filter(r => r.groupId === selectedGroupId)

  // Beim Laden: Gruppe und Rang setzen
  useEffect(() => {
    if (initialData) {
      setValue('groupId', initialData.groupId)
      setValue('rankId', initialData.rankId)
    }
  }, [initialData, setValue])

  // Gruppe ändern -> Rang zurücksetzen
  const handleGroupChange = (groupId: string) => {
    setValue('groupId', groupId)
    setValue('rankId', '')
  }

  const groupOptions = groups.map(g => ({ value: g.id, label: g.name }))
  const rankOptions = filteredRanks.map(r => ({ value: r.id, label: r.name }))

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="grid gap-5 md:grid-cols-2">
        {/* Discord Name */}
        <Input
          {...register('discordName')}
          label="Discord-Name"
          placeholder="Discord Name"
          error={errors.discordName?.message}
        />

        {/* Discord ID */}
        <Input
          {...register('discordId')}
          label="Discord-ID"
          placeholder="123456789012345678"
          type="text"
          inputMode="numeric"
          error={errors.discordId?.message}
        />

        {/* Geburtsdatum */}
        <div className="relative">
          <label htmlFor="birthDate" className="block text-sm font-medium text-nrw-text-primary mb-1.5">
            Geburtsdatum
          </label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-nrw-text-muted" />
            <input
              {...register('birthDate')}
              id="birthDate"
              type="date"
              className="w-full pl-10 pr-4 py-2.5 bg-nrw-bg-secondary border border-nrw-border rounded-lg text-nrw-text-primary focus:outline-none focus:ring-2 focus:ring-nrw-accent focus:border-transparent"
              aria-invalid={errors.birthDate ? 'true' : 'false'}
            />
          </div>
          {errors.birthDate && (
            <p className="mt-1.5 text-sm text-red-400" role="alert">{errors.birthDate.message}</p>
          )}
        </div>

        {/* Einverständnis */}
        <div className="flex items-start gap-3">
          <input
            {...register('consent')}
            type="checkbox"
            id="consent"
            className="mt-1 h-4 w-4 rounded border-nrw-border text-nrw-accent focus:ring-nrw-accent bg-nrw-bg-secondary"
          />
          <label htmlFor="consent" className="text-sm text-nrw-text-secondary leading-relaxed">
            <span className="font-medium text-nrw-text-primary">Veröffentlichung zugestimmt</span>
          </label>
        </div>
      </div>

      {/* Gruppe & Rang (vollbreit) */}
      <div className="grid gap-5 md:grid-cols-2">
        <Select
          {...register('groupId')}
          label="Gruppe"
          placeholder="Gruppe auswählen"
          options={groupOptions}
          value={selectedGroupId}
          onChange={(e) => handleGroupChange(e.target.value)}
          error={errors.groupId?.message}
        />

        <Select
          {...register('rankId')}
          label="Rang"
          placeholder="Rang auswählen"
          options={rankOptions}
          disabled={filteredRanks.length === 0}
          error={errors.rankId?.message}
        />
      </div>

      {/* Actions */}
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