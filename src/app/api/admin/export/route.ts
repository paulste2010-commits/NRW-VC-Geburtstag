// API Route: Daten Export
// GET /api/admin/export

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, requirePermission } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getServerSession()
    requirePermission(session, 'admin')

    const [birthdays, groups, ranks, discordConfig, admins] = await Promise.all([
      prisma.birthday.findMany({
        include: { group: true, rank: true },
      }),
      prisma.group.findMany({ include: { ranks: true } }),
      prisma.rank.findMany({ include: { group: true } }),
      prisma.discordConfig.findFirst(),
      prisma.admin.findMany({
        select: { id: true, username: true, permissions: true, createdAt: true, updatedAt: true },
      }),
    ])

    const exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      exportedBy: session?.user?.name ?? 'unknown',
      data: {
        birthdays: birthdays.map(b => ({
          ...b,
          birthDate: b.birthDate.toISOString(),
          createdAt: b.createdAt.toISOString(),
          updatedAt: b.updatedAt.toISOString(),
        })),
        groups: groups.map(g => ({
          ...g,
          createdAt: g.createdAt.toISOString(),
          updatedAt: g.updatedAt.toISOString(),
        })),
        ranks: ranks.map(r => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
          updatedAt: r.updatedAt.toISOString(),
        })),
        discordConfig: discordConfig ? {
          ...discordConfig,
          // Webhook URL NICHT exportieren (Sicherheit)
          webhookUrl: '[REDACTED]',
          webhookToken: '[REDACTED]',
          createdAt: discordConfig.createdAt.toISOString(),
          updatedAt: discordConfig.updatedAt.toISOString(),
        } : null,
        admins: admins.map(a => ({
          ...a,
          createdAt: a.createdAt.toISOString(),
          updatedAt: a.updatedAt.toISOString(),
          // Passwort-Hash NICHT exportieren
          passwordHash: '[REDACTED]',
        })),
      },
    }

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="nrw-vc-birthday-backup-${new Date().toISOString().split('T')[0]}.json"`,
      },
    })
  } catch (error) {
    console.error('GET /api/admin/export error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Exportieren' },
      { status: 500 }
    )
  }
}