// API Route: Gruppen (öffentlich für Dropdowns)
// GET /api/groups

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const groups = await prisma.group.findMany({
      include: {
        ranks: {
          orderBy: { sortOrder: 'asc' },
        },
      },
      orderBy: { sortOrder: 'asc' },
    })

    return NextResponse.json({ groups })
  } catch (error) {
    console.error('GET /api/groups error:', error)
    return NextResponse.json(
      { error: 'Fehler beim Laden der Gruppen' },
      { status: 500 }
    )
  }
}