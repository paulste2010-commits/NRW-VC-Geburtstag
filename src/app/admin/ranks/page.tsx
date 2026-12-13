// Admin Ranks Page
// /admin/ranks/page.tsx

import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import RankManager from '@/components/admin/RankManager'

export const metadata: Metadata = {
  title: 'Ränge verwalten - SKY VC Admin',
}

async function getData() {
  const [ranks, groups] = await Promise.all([
    prisma.rank.findMany({
      include: {
        group: true,
        _count: { select: { birthdays: true } },
      },
      orderBy: [
        { group: { sortOrder: 'asc' } },
        { sortOrder: 'asc' },
      ],
    }),
    prisma.group.findMany({
      orderBy: { sortOrder: 'asc' },
    }),
  ])

  return { ranks, groups }
}

export default async function AdminRanksPage() {
  const session = await getServerSession()
  if (!session?.user) {
    redirect('/admin/login')
  }

  const { ranks, groups } = await getData()

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-nrw-text-primary">Ränge verwalten</h1>
          <p className="text-nrw-text-secondary mt-1">
            Ränge erstellen, bearbeiten, löschen und die Reihenfolge innerhalb der Gruppen festlegen
          </p>
        </div>
      </div>

      <RankManager
        ranks={ranks}
        groups={groups}
        onCreate={async (data) => {
          const res = await fetch('/api/admin/ranks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
        }}
        onUpdate={async (id, data) => {
          const res = await fetch(`/api/admin/ranks/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
        }}
        onDelete={async (id) => {
          const res = await fetch(`/api/admin/ranks/${id}`, {
            method: 'DELETE',
          })
          if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
        }}
        onReorder={async (ranks) => {
          const res = await fetch('/api/admin/ranks/reorder', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ranks }),
          })
          if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
        }}
      />
    </div>
  )
}