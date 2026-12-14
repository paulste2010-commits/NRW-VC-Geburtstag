// Discord Webhook Konfiguration
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { discordConfigSchema, DiscordConfigInput } from '@/lib/validation'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Card, { CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/utils'
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react'

interface DiscordConfigFormProps {
  initialUrl?: string
  onSave: (url: string) => Promise<void>
  onTest: (url: string) => Promise<void>
  loading?: boolean
  lastSyncStatus?: string | null
  lastSyncError?: string | null
  lastSyncAt?: Date | null
}

export default function DiscordConfigForm({
  initialUrl,
  onSave,
  onTest,
  loading = false,
  lastSyncStatus,
  lastSyncError,
  lastSyncAt,
}: DiscordConfigFormProps) {
  const { success, error, info } = useToast()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DiscordConfigInput>({
    resolver: zodResolver(discordConfigSchema),
    defaultValues: {
      webhookUrl: initialUrl || '',
    },
  })

  const handleTest = async (e: React.MouseEvent) => {
    e.preventDefault()
    const url = initialUrl || ''
    if (!url) {
      error('Fehler', 'Keine Webhook-URL konfiguriert')
      return
    }

    info('Teste Verbindung...', 'Sende Test-Nachricht an Discord')
    try {
      await onTest(url)
      success('Erfolg', 'Test-Nachricht wurde gesendet')
    } catch (err) {
      error('Fehler', err instanceof Error ? err.message : 'Test fehlgeschlagen')
    }
  }

  const handleSave = async (data: DiscordConfigInput) => {
    try {
      await onSave(data.webhookUrl)
      success('Gespeichert', 'Webhook-URL wurde aktualisiert')
    } catch (err) {
      error('Fehler', err instanceof Error ? err.message : 'Speichern fehlgeschlagen')
    }
  }

  const getStatusColor = () => {
    if (lastSyncStatus === 'success') return 'text-green-400'
    if (lastSyncStatus === 'error') return 'text-red-400'
    if (lastSyncStatus === 'pending') return 'text-yellow-400'
    return 'text-nrw-text-muted'
  }

  const getStatusText = () => {
    if (lastSyncStatus === 'success') return 'Letzte Synchronisierung erfolgreich'
    if (lastSyncStatus === 'error') return `Fehler: ${lastSyncError || 'Unbekannt'}`
    if (lastSyncStatus === 'pending') return 'Synchronisierung läuft...'
    return 'Noch nie synchronisiert'
  }

  return (
    <Card variant="elevated">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <svg className="h-6 w-6 text-nrw-accent" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.442.75-.694 1.124a19.736 19.736 0 0 0-5.315 1.517.077.077 0 0 0-.032.127c.243.356.51.707.805 1.052a16.28 16.28 0 0 1 4.577 3.86.077.077 0 0 0 .12.011c1.449-.779 2.945-1.425 4.487-1.93a.077.077 0 0 0 .025-.13 19.74 19.74 0 0 0-4.706-1.472ZM8.017 16.34c-.72.062-1.44.1-2.16.1a.077.077 0 0 1-.077-.077 20.28 20.28 0 0 1-.261-1.134.077.077 0 0 1 .024-.126 19.9 19.9 0 0 0 3.998-1.45.077.077 0 0 1 .128.006c.97.72 1.977 1.46 3.01 2.22a.077.077 0 0 1-.004.128 15.6 15.6 0 0 1-4.718 1.418.077.077 0 0 1-.075-.056c-.024-.376-.048-.75-.068-1.122a.077.077 0 0 0-.076-.032ZM13.5 1.076a.077.077 0 0 0-.08.077v3.09a.077.077 0 0 0 .155.033c2.543-.92 5.125-.117 7.168 2.122a.077.077 0 0 0 .044-.129v-2.956a.077.077 0 0 0-.155-.033A20.51 20.51 0 0 0 13.5 1.076Zm3.414 3.68a13.977 13.977 0 0 1 1.873 5.066.077.077 0 0 0 .136.045h3.112a.077.077 0 0 0 .077-.077v-2.85a.077.077 0 0 0-.154-.033c-1.733.756-3.45 1.678-5.13 2.765a.077.077 0 0 0-.007.123Zm6.346 11.268a.077.077 0 0 0-.077.077v2.956a.077.077 0 0 0 .155.033c2.043-2.239 4.625-5.82 5.906-9.008a.077.077 0 0 0-.05-.122h-2.963a.077.077 0 0 0-.077.077c.173 1.459.524 2.886 1.042 4.272ZM14.13 20.877a.077.077 0 0 1-.127-.006c-.26-.356-.542-.707-.84-1.052a19.736 19.736 0 0 1-5.315-1.517.077.077 0 0 1-.032-.127c.243-.356.51-.707.805-1.052a16.28 16.28 0 0 0 4.577-3.86.077.077 0 0 1 .12-.011c1.449.779 2.945 1.425 4.487 1.93a.077.077 0 0 1 .025.13 19.74 19.74 0 0 1-4.706 1.472Z" />
          </svg>
          Discord Webhook
        </CardTitle>
        <CardDescription>
          Konfiguriere den Webhook für automatische Geburtstags-Updates in Discord
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <form onSubmit={handleSubmit(handleSave)} className="space-y-5">
        <Input
          {...register('webhookUrl')}
          label="Webhook-URL"
          placeholder="https://discord.com/api/webhooks/..."
          type="url"
          error={errors.webhookUrl?.message}
          helperText="Erstelle einen Webhook in Discord: Server-Einstellungen → Integrationen → Webhooks"
        />

        {/* Status Anzeige */}
        {lastSyncAt && (
          <div className="p-4 rounded-lg bg-nrw-bg-secondary/50 border border-nrw-border">
            <div className="flex items-center gap-2 mb-2">
              <span className={cn('font-medium', getStatusColor())}>
                {lastSyncStatus === 'success' && <CheckCircle className="h-4 w-4 inline" />}
                {lastSyncStatus === 'error' && <AlertCircle className="h-4 w-4 inline" />}
                {lastSyncStatus === 'pending' && <Loader2 className="h-4 w-4 inline animate-spin" />}
                Status
              </span>
            </div>
            <p className="text-sm text-nrw-text-secondary">{getStatusText()}</p>
            <p className="text-xs text-nrw-text-muted mt-1">
              Letzte Synchronisierung: {new Date(lastSyncAt).toLocaleString('de-DE')}
            </p>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3 pt-4 border-t border-nrw-border">
          <Button type="submit" loading={loading} className="flex-1">
            Speichern
          </Button>
          <Button type="button" variant="outline" onClick={handleTest} loading={loading}>
            Testen
          </Button>
        </div>

        <div className="p-3 rounded-lg bg-nrw-accent/10 border border-nrw-accent/20 text-sm text-nrw-text-secondary">
          <strong>Wichtig:</strong> Die Webhook-URL wird nur serverseitig gespeichert und niemals im Frontend angezeigt.
          Nach dem Speichern ist das Feld aus Sicherheitsgründen leer.
        </div>
        </form>
      </CardContent>
    </Card>
  )
}