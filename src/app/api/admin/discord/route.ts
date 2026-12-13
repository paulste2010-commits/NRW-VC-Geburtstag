// API Route: Discord Webhook Config (Admin)
// GET /api/admin/discord - Config abrufen
// PUT /api/admin/discord - Config aktualisieren

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, requirePermission } from '@/lib/auth'
import { discordConfigSchema } from '@/lib/validation'

// --------------------------------------------
// GET - Discord Config abrufen (Admin)
// --------------------------------------------
export async function GET() {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_discord')

    const config = await prisma.discordConfig.findFirst()

    if (!config) {
      return NextResponse.json({ config: null })
    }

    // Webhook URL nicht im Frontend anzeigen (nur maskiert)
    return NextResponse.json({
      config: {
        id: config.id,
        hasWebhook: !!config.webhookUrl,
        webhookUrl: config.webhookUrl ? '••••••••' : '',
        messageId: config.messageId,
        channelId: config.channelId,
        lastSyncAt: config.lastSyncAt,
        lastSyncStatus: config.lastSyncStatus,
        lastSyncError: config.lastSyncError,
      },
    })
  } catch (error) {
    console.error('GET /api/admin/discord error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Laden der Discord-Konfiguration' },
      { status: 500 }
    )
  }
}

// --------------------------------------------
// PUT - Discord Config aktualisieren (Admin)
// --------------------------------------------
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_discord')

    const body = await request.json()
    const parsed = discordConfigSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      )
    }

    const { webhookUrl } = parsed.data

    // Webhook ID und Token extrahieren
    // Format: https://discord.com/api/webhooks/{id}/{token}
    const urlParts = webhookUrl.split('/')
    const webhookId = urlParts[urlParts.length - 2]
    const webhookToken = urlParts[urlParts.length - 1]

    if (!webhookId || !webhookToken || !/^\d+$/.test(webhookId)) {
      return NextResponse.json(
        { error: 'Ungültige Webhook-URL Format' },
        { status: 400 }
      )
    }

    // Config upsert
    const config = await prisma.discordConfig.upsert({
      where: { id: 'default' },
      update: {
        webhookUrl,
        webhookId,
        webhookToken,
      },
      create: {
        id: 'default',
        webhookUrl,
        webhookId,
        webhookToken,
      },
    })

    return NextResponse.json({
      success: true,
      config: {
        id: config.id,
        hasWebhook: true,
        messageId: config.messageId,
        lastSyncAt: config.lastSyncAt,
        lastSyncStatus: config.lastSyncStatus,
      },
    })
  } catch (error) {
    console.error('PUT /api/admin/discord error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Speichern der Discord-Konfiguration' },
      { status: 500 }
    )
  }
}