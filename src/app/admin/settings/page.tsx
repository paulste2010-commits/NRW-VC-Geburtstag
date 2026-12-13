// Admin Settings Page
// /admin/settings/page.tsx

import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import DiscordConfigForm from '@/components/forms/DiscordConfigForm'
import { Loader2, Database, Download, Upload, Trash2, Shield } from 'lucide-react'
import { useToast } from '@/components/ui/Toast'

export const metadata: Metadata = {
  title: 'Einstellungen - SKY VC Admin',
}

async function getConfig() {
  return prisma.discordConfig.findFirst()
}

export default async function AdminSettingsPage() {
  const session = await getServerSession()
  if (!session?.user) {
    redirect('/admin/login')
  }

  const config = await getConfig()

  // Client Component für Interaktivität
  return (
    <SettingsClient initialConfig={config} />
  )
}

// --------------------------------------------
// Client Component für Settings
// --------------------------------------------
'use client'

import { useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { Loader2, Database, Download, Upload, Trash2, Shield, CheckCircle, AlertCircle } from 'lucide-react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import DiscordConfigForm from '@/components/forms/DiscordConfigForm'

interface SettingsClientProps {
  initialConfig: any
}

export default function SettingsClient({ initialConfig }: SettingsClientProps) {
  const { success, error, info } = useToast()
  const [config, setConfig] = useState(initialConfig)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [testing, setTesting] = useState(false)
  const [exporting, setExporting] = useState(false)

  const handleSaveConfig = async (webhookUrl: string) => {
    setSaving(true)
    try {
      const res = await fetch('/api/admin/discord', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookUrl }),
      })
      if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
      const data = await res.json()
      setConfig(data.config)
      success('Gespeichert', 'Discord Webhook wurde aktualisiert')
    } catch (err) {
      error('Fehler', err instanceof Error ? err.message : 'Speichern fehlgeschlagen')
    } finally {
      setSaving(false)
    }
  }

  const handleTestWebhook = async (webhookUrl: string) => {
    setTesting(true)
    try {
      const res = await fetch('/api/discord/sync?test=true', {
        method: 'POST',
      })
      const data = await res.json()
      if (!data.success) throw new Error(data.error || 'Test fehlgeschlagen')
      success('Erfolg', 'Test-Nachricht wurde an Discord gesendet')
    } catch (err) {
      error('Fehler', err instanceof Error ? err.message : 'Test fehlgeschlagen')
    } finally {
      setTesting(false)
    }
  }

  const handleSync = async () => {
    setSyncing(true)
    try {
      const res = await fetch('/api/discord/sync', {
        method: 'POST',
      })
      const data = await res.json()
      if (!data.success) throw new Error(data.error || 'Sync fehlgeschlagen')
      // Config neu laden
      const configRes = await fetch('/api/admin/discord')
      const configData = await configRes.json()
      setConfig(configData.config)
      success('Synchronisiert', 'Discord Embed wurde aktualisiert')
    } catch (err) {
      error('Fehler', err instanceof Error ? err.message : 'Sync fehlgeschlagen')
    } finally {
      setSyncing(false)
    }
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      const res = await fetch('/api/admin/export')
      if (!res.ok) throw new Error('Export fehlgeschlagen')
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `nrw-vc-birthdays-backup-${new Date().toISOString().split('T')[0]}.json`
      a.click()
      success('Exportiert', 'Backup-Datei wurde heruntergeladen')
    } catch (err) {
      error('Fehler', err instanceof Error ? err.message : 'Export fehlgeschlagen')
    } finally {
      setExporting(false)
    }
  }

  const handleImport = async (file: File) => {
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/admin/import', {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) throw new Error((await res.json()).error || 'Import fehlgeschlagen')
      success('Importiert', 'Daten wurden erfolgreich importiert')
      window.location.reload()
    } catch (err) {
      error('Fehler', err instanceof Error ? err.message : 'Import fehlgeschlagen')
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-display font-bold text-nrw-text-primary">Einstellungen</h1>
        <p className="text-nrw-text-secondary mt-1">System-Konfiguration und Wartung</p>
      </div>

      {/* Discord Webhook */}
      <DiscordConfigForm
        initialUrl={config?.webhookUrl}
        onSave={handleSaveConfig}
        onTest={handleTestWebhook}
        loading={saving || testing}
        lastSyncStatus={config?.lastSyncStatus}
        lastSyncError={config?.lastSyncError}
        lastSyncAt={config?.lastSyncAt ? new Date(config.lastSyncAt) : null}
      />

      {/* Sync Button */}
      <Card variant="outlined">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 text-blue-400" />
            Discord Synchronisation
          </CardTitle>
          <CardDescription>
            Erzwingt eine manuelle Aktualisierung der Discord-Nachricht
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleSync}
            loading={syncing}
            className="w-full sm:w-auto"
            leftIcon={<Loader2 className="h-4 w-4" />}
          >
            Jetzt synchronisieren
          </Button>
        </CardContent>
      </Card>

      {/* Backup & Export */}
      <Card variant="outlined">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-green-400" />
            Backup & Export
          </CardTitle>
          <CardDescription>
            Vollständiges Backup aller Daten erstellen oder wiederherstellen
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Button variant="outline" onClick={handleExport} loading={exporting} leftIcon={<Download className="h-4 w-4" />}>
              Backup herunterladen (JSON)
            </Button>
            <div className="flex-1 flex items-center">
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={e => e.target.files?.[0] && handleImport(e.target.files[0])}
                />
                <Button variant="outline" leftIcon={<Upload className="h-4 w-4" />}>
                  Backup importieren
                </Button>
              </label>
            </div>
          </div>
          <p className="text-sm text-nrw-text-muted">
            Das Backup enthält alle Geburtstage, Gruppen, Ränge und die Discord-Konfiguration.
            Passwörter sind nicht enthalten (nur Hashes in der DB).
          </p>
        </CardContent>
      </Card>

      {/* System Info */}
      <Card variant="outlined">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-purple-400" />
            System-Informationen
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-nrw-text-muted">Next.js Version</dt>
              <dd className="text-nrw-text-primary font-mono">14.2 (App Router)</dd>
            </div>
            <div>
              <dt className="text-nrw-text-muted">Datenbank</dt>
              <dd className="text-nrw-text-primary font-mono">PostgreSQL + Prisma</dd>
            </div>
            <div>
              <dt className="text-nrw-text-muted">Authentifizierung</dt>
              <dd className="text-nrw-text-primary font-mono">NextAuth.js v5 (Credentials)</dd>
            </div>
            <div>
              <dt className="text-nrw-text-muted">Styling</dt>
              <dd className="text-nrw-text-primary font-mono">Tailwind CSS</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}