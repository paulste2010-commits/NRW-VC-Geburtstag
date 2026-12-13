// API Route: Ränge (öffentlich für Dropdowns)
// GET /api/ranks?groupId=

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const groupId = searchParams.get('groupId')

    if (!groupId) {
      return NextResponse.json(
        { error: 'groupId Parameter erforderlich' },
        { status: 400 }
      )
    }

    const ranks = await prisma.rank.findMany({
      where: { groupId },
      orderBy: { sortOrder: 'asc' },
    })

    return NextResponse.json({ ranks })
  } catch (error) {
    console.error('GET /api/ranks error:', error)
    return NextResponse.json(
      { error: 'Fehler beim Laden der Ränge' },
      { status: 500 }
    )
  }
}