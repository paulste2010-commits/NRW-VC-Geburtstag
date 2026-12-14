// Geburtstags-Formular für öffentliche Registrierung
'use client'

import { useState, FormEvent, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { publicBirthdaySchema, PublicBirthdayInput } from '@/lib/validation'
import { Group, Rank } from '@/types'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Button from '@/components/ui/Button'
import Card, { CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { Calendar, User, Hash, Shield, Loader2 } from 'lucide-react'

interface BirthdayFormProps {
  groups: Group[]
  initialGroupId?: string
}

export default function BirthdayForm({ groups, initialGroupId }: BirthdayFormProps) {
  const router = useRouter()
  const { success, error } = useToast()
  const [selectedGroupId, setSelectedGroupId] = useState(initialGroupId || '')
  const [ranks, setRanks] = useState<Rank[]>([])
  const [loadingRanks, setLoadingRanks] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<PublicBirthdayInput>({
    resolver: zodResolver(publicBirthdaySchema),
    defaultValues: {
      consent: false,
    },
  })

  // Ränge laden wenn Gruppe ausgewählt
  useEffect(() => {
    if (!selectedGroupId) {
      setRanks([])
      setValue('rankId', '')
      return
    }

    const fetchRanks = async () => {
      setLoadingRanks(true)
      try {
        const res = await fetch(`/api/ranks?groupId=${selectedGroupId}`)
        if (res.ok) {
          const data = await res.json()
          setRanks(data.ranks || [])
        }
      } catch {
        setRanks([])
      } finally {
        setLoadingRanks(false)
      }
    }

    fetchRanks()
  }, [selectedGroupId, setValue])

  // Gruppe ändern -> Rang zurücksetzen
  const handleGroupChange = (groupId: string) => {
    setSelectedGroupId(groupId)
    setValue('groupId', groupId)
    setValue('rankId', '')
  }

  const onSubmit = async (data: PublicBirthdayInput) => {
    setSubmitting(true)
    try {
      const res = await fetch('/api/birthdays', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await res.json()

      if (!res.ok) {
        throw new Error(result.error || 'Fehler beim Speichern')
      }

      success('Erfolgreich eingetragen!', 'Dein Geburtstag wurde gespeichert.')
      reset()
      setSelectedGroupId('')
      setRanks([])
    } catch (err) {
      error('Fehler', err instanceof Error ? err.message : 'Unbekannter Fehler')
    } finally {
      setSubmitting(false)
    }
  }

  const groupOptions = groups.map(g => ({ value: g.id, label: g.name }))

  return (
    <Card variant="elevated" className="w-full max-w-2xl mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center gap-2 text-nrw-accent">
          <Calendar className="h-6 w-6" />
          Geburtstag eintragen
        </CardTitle>
        <CardDescription>
          Trage dich in die SKY VC Geburtstagsliste ein
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          {/* Discord Name */}
          <Input
            {...register('discordName')}
            label="Discord-Name"
            placeholder="Dein Discord Name"
            error={errors.discordName?.message}
            icon={<User className="h-5 w-5" />}
          />

          {/* Discord ID */}
          <Input
            {...register('discordId')}
            label="Discord-ID"
            placeholder="123456789012345678"
            type="text"
            inputMode="numeric"
            error={errors.discordId?.message}
            helperText="Rechtsklick auf deinen Namen in Discord → 'ID kopieren' (Entwicklermodus nötig)"
            icon={<Hash className="h-5 w-5" />}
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

          {/* Gruppe */}
          <Select
            {...register('groupId')}
            label="Discord-Gruppe"
            placeholder="Gruppe auswählen"
            options={groupOptions}
            value={selectedGroupId}
            onChange={(e) => handleGroupChange(e.target.value)}
            error={errors.groupId?.message}
          />

          {/* Rang */}
          <Select
            {...register('rankId')}
            label="Discord-Rang"
            placeholder={loadingRanks ? 'Lade Ränge...' : 'Rang auswählen'}
            options={ranks.map(r => ({ value: r.id, label: r.name }))}
            disabled={ranks.length === 0 || loadingRanks}
            error={errors.rankId?.message}
          />

          {/* Einverständnis */}
          <div className="flex items-start gap-3 p-4 bg-nrw-bg-secondary/50 rounded-lg border border-nrw-border">
            <input
              {...register('consent')}
              type="checkbox"
              id="consent"
              className="mt-1 h-4 w-4 rounded border-nrw-border text-nrw-accent focus:ring-nrw-accent bg-nrw-bg-secondary"
              required
            />
            <label htmlFor="consent" className="text-sm text-nrw-text-secondary leading-relaxed">
              <span className="font-medium text-nrw-text-primary">Einverständnis zur Veröffentlichung:</span>{' '}
              Ich stimme zu, dass mein Discord-Name, Geburtsdatum (nur Tag/Monat), Gruppe und Rang
              öffentlich in der Geburtstagsliste und im Discord-Embed angezeigt werden.
              Meine Discord-ID wird nicht öffentlich angezeigt.
            </label>
          </div>
          {errors.consent && (
            <p className="text-sm text-red-400" role="alert">{errors.consent.message}</p>
          )}

          {/* Submit Button */}
          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            <Shield className="h-5 w-5" />
            Geburtstag eintragen
          </Button>

          <p className="text-center text-xs text-nrw-text-muted">
            Deine Daten werden sicher gespeichert und nur für die Geburtstagsliste verwendet.
          </p>
        </form>
      </CardContent>
    </Card>
  )
}