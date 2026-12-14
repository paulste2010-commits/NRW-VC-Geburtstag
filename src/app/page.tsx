// Öffentliche Geburtstagsseite
// / (Root)

import { Suspense } from 'react'
import { Metadata } from 'next'
import { Calendar, Cake, Users, Shield, Sparkles } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import BirthdayForm from '@/components/forms/BirthdayForm'
import BirthdayList from '@/components/birthday/BirthdayList'
import Card, { CardContent } from '@/components/ui/Card'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'SKY VC Geburtstage',
  description: 'Trage dich in die offizielle Geburtstagsliste des SKY VC Discord Servers ein.',
}

export const dynamic = 'force-dynamic'

// --------------------------------------------
// Server Components: Daten laden
// --------------------------------------------
async function getGroups() {
  return prisma.group.findMany({
    include: {
      ranks: {
        orderBy: { sortOrder: 'asc' },
      },
    },
    orderBy: { sortOrder: 'asc' },
  })
}

async function getBirthdays() {
  return prisma.birthday.findMany({
    where: { consent: true },
    include: {
      group: true,
      rank: true,
    },
    orderBy: [
      { group: { sortOrder: 'asc' } },
      { rank: { sortOrder: 'asc' } },
      { birthDate: 'asc' },
    ],
  })
}

// --------------------------------------------
// Hero Section
// --------------------------------------------
function Hero({ totalBirthdays }: { totalBirthdays: number }) {
  return (
    <section className="relative overflow-hidden py-20 px-4 sm:py-28">
      {/* Hintergrund Effekte */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-nrw-accent/10 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-nrw-accent/10 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }} />
      </div>

      <div className="max-w-4xl mx-auto text-center relative z-10">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-nrw-accent/20 border border-nrw-accent/30 text-nrw-accent text-sm font-medium mb-6 animate-fade-in">
          <Sparkles className="h-4 w-4" />
          Offizielle SKY VC Geburtstagsliste
        </div>

        {/* Titel */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight mb-6 animate-slide-up">
          <span className="text-nrw-text-primary">Geburtstage</span>
          <span className="text-gradient"> & Feiern</span>
        </h1>

        {/* Untertitel */}
        <p className="text-lg sm:text-xl text-nrw-text-secondary max-w-2xl mx-auto mb-10 animate-slide-up animation-delay-200">
          Trage dich ein und verpasse keinen Geburtstag mehr in der Community.
          Deine Daten werden sicher gespeichert und nur mit deinem Einverständnis veröffentlicht.
        </p>

        {/* Stats */}
        <div className="flex flex-wrap items-center justify-center gap-8 animate-slide-up animation-delay-300">
          <div className="flex items-center gap-2 text-nrw-text-primary">
            <Calendar className="h-6 w-6 text-nrw-accent" />
            <span className="text-2xl font-bold">{totalBirthdays}</span>
            <span className="text-nrw-text-secondary">Eingetragene Geburtstage</span>
          </div>
          <div className="flex items-center gap-2 text-nrw-text-primary">
            <Shield className="h-6 w-6 text-green-400" />
            <span className="font-medium">DSGVO-konform</span>
          </div>
          <div className="flex items-center gap-2 text-nrw-text-primary">
            <Users className="h-6 w-6 text-blue-400" />
            <span className="font-medium">17 Gruppen</span>
          </div>
        </div>
      </div>
    </section>
  )
}

// --------------------------------------------
// Features Section
// --------------------------------------------
function Features() {
  const features = [
    {
      icon: Calendar,
      title: 'Chronologische Sortierung',
      description: 'Automatisch sortiert nach Monat/Tag, Gruppen und Rängen.',
    },
    {
      icon: Cake,
      title: 'Kommende Geburtstage',
      description: 'Filter für die nächsten 30 Tage - nie wieder einen Geburtstag verpassen.',
    },
    {
      icon: Users,
      title: '17 Gruppen & Ränge',
            description: 'Vollständige SKY VC Rollenstruktur von Owner bis Supporter.',
    },
    {
      icon: Shield,
      title: 'Sicher & Privat',
      description: 'Nur mit Einverständnis veröffentlicht. Discord-ID bleibt privat.',
    },
  ]

  return (
    <section className="py-20 px-4 bg-nrw-bg-secondary/30 border-y border-nrw-border/50">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-display font-bold text-center mb-12 text-nrw-text-primary">
          Warum diese Liste?
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Card key={feature.title} variant="elevated" className="group hover:border-nrw-accent/50 transition-colors animate-slide-up"
                  style={{ animationDelay: `${index * 100}ms` }}>
              <CardContent className="text-center">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-nrw-accent/20 text-nrw-accent mb-4 group-hover:bg-nrw-accent/30 transition-colors">
                  <feature.icon className="h-7 w-7" />
                </div>
                <h3 className="font-semibold text-nrw-text-primary mb-2">{feature.title}</h3>
                <p className="text-nrw-text-secondary text-sm">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}

// --------------------------------------------
// Form Section
// --------------------------------------------
function FormSection({ groups }: { groups: Awaited<ReturnType<typeof getGroups>> }) {
  return (
    <section className="py-20 px-4" id="eintragen">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-display font-bold text-nrw-text-primary mb-3">
            Deinen Geburtstag eintragen
          </h2>
          <p className="text-nrw-text-secondary">
            Fülle das Formular aus und werde Teil der Geburtstagsliste.
          </p>
        </div>
        <BirthdayForm groups={groups} />
      </div>
    </section>
  )
}

// --------------------------------------------
// List Section
// --------------------------------------------
function ListSection({
  birthdays,
  groups,
}: {
  birthdays: Awaited<ReturnType<typeof getBirthdays>>
  groups: Awaited<ReturnType<typeof getGroups>>
}) {
  return (
    <section className="py-20 px-4 bg-nrw-bg-secondary/30 border-y border-nrw-border/50" id="liste">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-display font-bold text-nrw-text-primary mb-3">
            Alle Geburtstage
          </h2>
          <p className="text-nrw-text-secondary">
            {birthdays.length} eingetragene Geburtstage – chronologisch sortiert nach Gruppen und Rängen.
          </p>
        </div>
        <BirthdayList birthdays={birthdays} groups={groups} />
      </div>
    </section>
  )
}

// --------------------------------------------
// Footer
// --------------------------------------------
function Footer() {
  return (
    <footer className="py-12 px-4 border-t border-nrw-border/50">
      <div className="max-w-6xl mx-auto text-center">
        <div className="flex items-center justify-center gap-2 text-nrw-accent mb-4">
          <Cake className="h-6 w-6" />
          <span className="font-display font-bold text-xl">SKY VC Geburtstage</span>
        </div>
        <p className="text-nrw-text-secondary text-sm mb-2">
          Unabhängiges Geburtstagssystem für die SKY VC Community
        </p>
        <p className="text-nrw-text-muted text-xs">
          Keine Google-Dienste • Eigene Datenbank • Vollständige Kontrolle
        </p>
      </div>
    </footer>
  )
}

// --------------------------------------------
// Main Page Component
// --------------------------------------------
export default async function HomePage() {
  const [groups, birthdays] = await Promise.all([getGroups(), getBirthdays()])

  return (
    <main className="min-h-screen">
      <Hero totalBirthdays={birthdays.length} />
      <Features />
      <FormSection groups={groups} />
      <ListSection birthdays={birthdays} groups={groups} />
      <Footer />
    </main>
  )
}