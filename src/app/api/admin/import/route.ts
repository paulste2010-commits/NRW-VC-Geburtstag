// API Route: Daten Import
// POST /api/admin/import

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, requirePermission } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'admin')

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'Keine Datei hochgeladen' },
        { status: 400 }
      )
    }

    if (file.type !== 'application/json') {
      return NextResponse.json(
        { error: 'Datei muss JSON sein' },
        { status: 400 }
      )
    }

    const text = await file.text()
    let importData: any

    try {
      importData = JSON.parse(text)
    } catch {
      return NextResponse.json(
        { error: 'Ungültiges JSON Format' },
        { status: 400 }
      )
    }

    // Validierung
    if (!importData.data || !importData.version) {
      return NextResponse.json(
        { error: 'Ungültiges Backup-Format' },
        { status: 400 }
      )
    }

    const { birthdays, groups, ranks, discordConfig, admins } = importData.data

    // Transaktion für alle Imports
    await prisma.$transaction(async (tx) => {
      // 1. Gruppen importieren
      if (groups?.length) {
        for (const group of groups) {
          await tx.group.upsert({
            where: { id: group.id },
            update: {
              name: group.name,
              color: group.color,
              sortOrder: group.sortOrder,
            },
            create: {
              id: group.id,
              name: group.name,
              color: group.color,
              sortOrder: group.sortOrder,
            },
          })
        }
      }

      // 2. Ränge importieren
      if (ranks?.length) {
        for (const rank of ranks) {
          await tx.rank.upsert({
            where: {
              name_groupId: {
                name: rank.name,
                groupId: rank.groupId,
              },
            },
            update: {
              sortOrder: rank.sortOrder,
            },
            create: {
              id: rank.id,
              name: rank.name,
              groupId: rank.groupId,
              sortOrder: rank.sortOrder,
            },
          })
        }
      }

      // 3. Geburtstage importieren
      if (birthdays?.length) {
        for (const birthday of birthdays) {
          // Prüfen ob Gruppe und Rang existieren
          const groupExists = await tx.group.findUnique({ where: { id: birthday.groupId } })
          const rankExists = await tx.rank.findUnique({ where: { id: birthday.rankId } })

          if (!groupExists || !rankExists) {
            console.warn(`Überspringe Birthday ${birthday.id}: Gruppe oder Rang nicht gefunden`)
            continue
          }

          await tx.birthday.upsert({
            where: { discordId: birthday.discordId },
            update: {
              discordName: birthday.discordName,
              birthDate: new Date(birthday.birthDate),
              groupId: birthday.groupId,
              rankId: birthday.rankId,
              consent: birthday.consent,
            },
            create: {
              id: birthday.id,
              discordId: birthday.discordId,
              discordName: birthday.discordName,
              birthDate: new Date(birthday.birthDate),
              groupId: birthday.groupId,
              rankId: birthday.rankId,
              consent: birthday.consent,
            },
          })
        }
      }

      // 4. Discord Config (nur Message ID, nicht Webhook URL)
      if (discordConfig && discordConfig.messageId) {
        await tx.discordConfig.upsert({
          where: { id: 'default' },
          update: { messageId: discordConfig.messageId },
          create: {
            id: 'default',
            webhookUrl: '', // Wird separat konfiguriert
            messageId: discordConfig.messageId,
          },
        })
      }

      // 5. Admins NICHT importieren (Sicherheit - nur manuell)
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('POST /api/admin/import error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Fehler beim Importieren' },
      { status: 500 }
    )
  }
}