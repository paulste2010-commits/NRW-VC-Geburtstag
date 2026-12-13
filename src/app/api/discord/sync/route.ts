// API Route: Discord Webhook Synchronisation
// POST /api/discord/sync - Manuelle Synchronisation
// GET /api/discord/config - Config abrufen (Admin)
// PUT /api/discord/config - Config aktualisieren (Admin)

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, requirePermission } from '@/lib/auth'
import { syncDiscordBirthdays, testDiscordWebhook } from '@/lib/discord'
import { discordConfigSchema } from '@/lib/validation'

// --------------------------------------------
// POST - Manuelle Discord Sync
// --------------------------------------------
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_discord')

    const { searchParams } = new URL(request.url)
    const testOnly = searchParams.get('test') === 'true'

    if (testOnly) {
      const config = await prisma.discordConfig.findFirst()
      if (!config || !config.webhookUrl) {
        return NextResponse.json(
          { error: 'Keine Webhook-URL konfiguriert' },
          { status: 400 }
        )
      }

      const result = await testDiscordWebhook(config.webhookUrl)
      return NextResponse.json(result)
    }

    // Vollständige Sync
    const result = await syncDiscordBirthdays()
    return NextResponse.json(result)
  } catch (error) {
    console.error('POST /api/discord/sync error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler bei der Discord-Synchronisation' },
      { status: 500 }
    )
  }
}