// Admin Dashboard
// /admin/dashboard/page.tsx

import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { Calendar, Users, List, Settings, TrendingUp, ArrowUpRight, Cake, Shield, type LucideIcon } from 'lucide-react'
import Card, { CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { formatBirthDate, isBirthdayToday, getDaysUntilBirthday } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Dashboard - SKY VC Admin',
  description: 'Admin Dashboard für das SKY VC Geburtstagssystem',
}

async function getStats() {
  const [totalBirthdays, totalGroups, totalRanks, upcomingBirthdays, todayBirthdays] = await Promise.all([
    prisma.birthday.count(),
    prisma.group.count(),
    prisma.rank.count(),
    prisma.birthday.findMany({
      where: { consent: true },
      include: { group: true, rank: true },
      orderBy: { birthDate: 'asc' },
      take: 50,
    }),
    prisma.birthday.findMany({
      where: { consent: true },
      include: { group: true, rank: true },
    }),
  ])

  // Nächste 7 Tage
  const upcoming = upcomingBirthdays.filter(b => getDaysUntilBirthday(b.birthDate) <= 7)
  const today = todayBirthdays.filter(b => isBirthdayToday(b.birthDate))

  return {
    totalBirthdays,
    totalGroups,
    totalRanks,
    upcomingCount: upcoming.length,
    todayCount: today.length,
    todayBirthdays: today.slice(0, 5),
    upcomingBirthdays: upcoming.slice(0, 5),
  }
}

function StatCard({ title, value, icon: Icon, color, href, trend }: {
  title: string
  value: number | string
  icon: LucideIcon
  color: string
  href?: string
  trend?: string
}) {
  return (
    <Card variant="elevated" className={href ? 'cursor-pointer hover:border-nrw-accent/50 transition-colors' : ''}
          onClick={href ? () => window.location.href = href : undefined}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-nrw-text-secondary text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-nrw-text-primary mt-1">{value}</p>
          {trend && (
            <p className="text-sm text-green-400 flex items-center gap-1 mt-1">
              <ArrowUpRight className="h-3 w-3" />
              {trend}
            </p>
          )}
        </div>
        <div className="p-3 rounded-xl" style={{ backgroundColor: color + '20' }}>
          <Icon className="h-6 w-6" style={{ color }} />
        </div>
      </div>
    </Card>
  )
}

function BirthdayCard({ birthday, variant = 'today' }: {
  birthday: any
  variant?: 'today' | 'upcoming'
}) {
  const daysLeft = getDaysUntilBirthday(birthday.birthDate)

  return (
    <Link href={`/admin/birthdays?id=${birthday.id}`}
          className="flex items-center gap-3 p-3 rounded-lg hover:bg-nrw-bg-secondary/50 transition-colors border border-nrw-border/50">
      <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
           style={{ backgroundColor: birthday.group?.color + '20' }}>
        <Cake className="h-5 w-5" style={{ color: birthday.group?.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-nrw-text-primary truncate">{birthday.discordName}</p>
        <p className="text-xs text-nrw-text-secondary flex items-center gap-1">
          <span style={{ color: birthday.group?.color }}>{birthday.group?.name}</span>
          <span>•</span>
          <span>{birthday.rank?.name}</span>
        </p>
      </div>
      <div className="text-right">
        <p className="font-mono font-medium text-nrw-text-primary">{formatBirthDate(birthday.birthDate)}</p>
        <p className="text-xs text-nrw-text-muted">
          {variant === 'today' ? '🎉 Heute!' : `in ${daysLeft} Tag${daysLeft !== 1 ? 'en' : ''}`}
        </p>
      </div>
    </Link>
  )
}

export default async function DashboardPage() {
  const session = await getServerSession()
  if (!session?.user) {
    redirect('/admin/login')
  }

  const stats = await getStats()

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-nrw-text-primary">Dashboard</h1>
          <p className="text-nrw-text-secondary mt-1">Übersicht über das Geburtstagssystem</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/admin/birthdays"
                className="px-4 py-2 bg-nrw-accent text-white rounded-lg hover:bg-nrw-accent-hover transition-colors font-medium">
            Zu den Geburtstagen
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Gesamt Geburtstage"
          value={stats.totalBirthdays}
          icon={Cake}
          color="#ff0000"
          href="/admin/birthdays"
        />
        <StatCard
          title="Gruppen"
          value={stats.totalGroups}
          icon={Users}
          color="#00d4aa"
          href="/admin/groups"
        />
        <StatCard
          title="Ränge"
          value={stats.totalRanks}
          icon={List}
          color="#7c4dff"
          href="/admin/ranks"
        />
        <StatCard
          title="Heute Geburtstag"
          value={stats.todayCount}
          icon={Shield}
          color="#ffd700"
          trend={stats.todayCount > 0 ? `${stats.todayCount} feiern heute` : undefined}
        />
      </div>

      {/* Today & Upcoming */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Heute */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-yellow-400" />
              Geburtstage heute ({stats.todayCount})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.todayBirthdays.length > 0 ? (
              <div className="space-y-2">
                {stats.todayBirthdays.map((b: any) => (
                  <BirthdayCard key={b.id} birthday={b} variant="today" />
                ))}
              </div>
            ) : (
              <p className="text-nrw-text-muted text-center py-8">Heute hat niemand Geburtstag 🎂</p>
            )}
          </CardContent>
        </Card>

        {/* Nächste 7 Tage */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-400" />
              Nächste 7 Tage ({stats.upcomingCount})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.upcomingBirthdays.length > 0 ? (
              <div className="space-y-2">
                {stats.upcomingBirthdays.map((b: any) => (
                  <BirthdayCard key={b.id} birthday={b} variant="upcoming" />
                ))}
              </div>
            ) : (
              <p className="text-nrw-text-muted text-center py-8">Keine Geburtstage in den nächsten 7 Tagen</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card variant="outlined">
        <CardHeader>
          <CardTitle>Schnellzugriff</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link href="/admin/birthdays"
                  className="p-4 rounded-lg bg-nrw-bg-secondary/50 border border-nrw-border hover:border-nrw-accent/50 transition-colors text-center">
              <Calendar className="h-8 w-8 mx-auto text-nrw-accent mb-2" />
              <p className="font-medium text-nrw-text-primary">Geburtstage verwalten</p>
              <p className="text-sm text-nrw-text-muted mt-1">Erstellen, bearbeiten, löschen</p>
            </Link>
            <Link href="/admin/groups"
                  className="p-4 rounded-lg bg-nrw-bg-secondary/50 border border-nrw-border hover:border-nrw-accent/50 transition-colors text-center">
              <Users className="h-8 w-8 mx-auto text-green-400 mb-2" />
              <p className="font-medium text-nrw-text-primary">Gruppen verwalten</p>
              <p className="text-sm text-nrw-text-muted mt-1">Reihenfolge, Farben, Namen</p>
            </Link>
            <Link href="/admin/ranks"
                  className="p-4 rounded-lg bg-nrw-bg-secondary/50 border border-nrw-border hover:border-nrw-accent/50 transition-colors text-center">
              <List className="h-8 w-8 mx-auto text-purple-400 mb-2" />
              <p className="font-medium text-nrw-text-primary">Ränge verwalten</p>
              <p className="text-sm text-nrw-text-muted mt-1">Zuordnung, Sortierung</p>
            </Link>
            <Link href="/admin/settings"
                  className="p-4 rounded-lg bg-nrw-bg-secondary/50 border border-nrw-border hover:border-nrw-accent/50 transition-colors text-center">
              <Settings className="h-8 w-8 mx-auto text-blue-400 mb-2" />
              <p className="font-medium text-nrw-text-primary">Einstellungen</p>
              <p className="text-sm text-nrw-text-muted mt-1">Discord Webhook, Sync</p>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}