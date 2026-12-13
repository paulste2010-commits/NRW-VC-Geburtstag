// Öffentliche Geburtstagsliste
'use client'

import { useState, useMemo } from 'react'
import { Birthday, Group } from '@/types'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { Search, Filter, Calendar, User, ChevronDown } from 'lucide-react'
import { formatBirthDate, getDaysUntilBirthday, isBirthdayToday, groupBirthdaysByGroup } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface BirthdayListProps {
  birthdays: Birthday[]
  groups: Group[]
}

export default function BirthdayList({ birthdays, groups }: BirthdayListProps) {
  const [search, setSearch] = useState('')
  const [groupFilter, setGroupFilter] = useState<string>('')
  const [rankFilter, setRankFilter] = useState<string>('')
  const [showUpcoming, setShowUpcoming] = useState(false)

  // Filtern und Sortieren
  const filteredBirthdays = useMemo(() => {
    let result = birthdays.filter(b => b.consent) // Nur mit Einverständnis

    if (search) {
      const searchLower = search.toLowerCase()
      result = result.filter(b =>
        b.discordName.toLowerCase().includes(searchLower)
      )
    }

    if (groupFilter) {
      result = result.filter(b => b.groupId === groupFilter)
    }

    if (rankFilter) {
      result = result.filter(b => b.rankId === rankFilter)
    }

    if (showUpcoming) {
      result = result.filter(b => getDaysUntilBirthday(b.birthDate) <= 30)
    }

    // Sortierung: Gruppe -> Rang -> Geburtsdatum
    return result.sort((a, b) => {
      const groupA = groups.find(g => g.id === a.groupId)
      const groupB = groups.find(g => g.id === b.groupId)
      const groupOrderA = groupA?.sortOrder ?? 999
      const groupOrderB = groupB?.sortOrder ?? 999

      if (groupOrderA !== groupOrderB) return groupOrderA - groupOrderB

      const rankOrderA = a.rank?.sortOrder ?? 999
      const rankOrderB = b.rank?.sortOrder ?? 999
      if (rankOrderA !== rankOrderB) return rankOrderA - rankOrderB

      // Chronologisch nach Tag/Monat
      const dateA = new Date(a.birthDate)
      const dateB = new Date(b.birthDate)
      if (dateA.getMonth() !== dateB.getMonth()) return dateA.getMonth() - dateB.getMonth()
      return dateA.getDate() - dateB.getDate()
    })
  }, [birthdays, groups, search, groupFilter, rankFilter, showUpcoming])

  // Gruppieren nach Gruppen
  const grouped = groupBirthdaysByGroup(filteredBirthdays)

  const groupOptions = groups.map(g => ({ value: g.id, label: g.name }))
  const rankOptions = groups
    .find(g => g.id === groupFilter)
    ?.ranks?.map(r => ({ value: r.id, label: r.name })) || []

  return (
    <div className="space-y-6">
      {/* Header mit Stats & Filtern */}
      <Card variant="outlined" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-nrw-accent">
              <Calendar className="h-6 w-6" />
              <span className="text-2xl font-bold">{filteredBirthdays.length}</span>
              <span className="text-nrw-text-secondary">Geburtstage</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-nrw-text-muted" />
              <input
                type="text"
                placeholder="Nach Name suchen..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-nrw-bg-secondary border border-nrw-border rounded-lg text-nrw-text-primary focus:outline-none focus:ring-2 focus:ring-nrw-accent"
              />
            </div>

            <Select
              value={groupFilter}
              onChange={e => { setGroupFilter(e.target.value); setRankFilter('') }}
              options={[{ value: '', label: 'Alle Gruppen' }, ...groupOptions]}
              placeholder="Gruppe filtern"
              className="w-full sm:w-48"
            />

            <Select
              value={rankFilter}
              onChange={e => setRankFilter(e.target.value)}
              options={[{ value: '', label: 'Alle Ränge' }, ...rankOptions]}
              placeholder="Rang filtern"
              disabled={rankOptions.length === 0}
              className="w-full sm:w-48"
            />

            <label className="flex items-center gap-2 text-sm text-nrw-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={showUpcoming}
                onChange={e => setShowUpcoming(e.target.checked)}
                className="rounded border-nrw-border text-nrw-accent focus:ring-nrw-accent"
              />
              Nur nächste 30 Tage
            </label>
          </div>
        </div>
      </Card>

      {/* Geburtstagsliste */}
      {grouped.length === 0 ? (
        <Card variant="outlined" padding="lg" className="text-center">
          <Calendar className="h-12 w-12 mx-auto text-nrw-text-muted mb-4" />
          <h3 className="text-lg font-medium text-nrw-text-primary mb-2">Keine Geburtstage gefunden</h3>
          <p className="text-nrw-text-secondary">
            {search || groupFilter || rankFilter
              ? 'Versuche, die Filter zu ändern.'
              : 'Noch niemand hat seinen Geburtstag eingetragen.'}
          </p>
        </Card>
      ) : (
        <>
          {grouped.map(({ group, members }) => (
            <Card key={group.id} variant="elevated" className="overflow-hidden">
              {/* Gruppen-Header */}
              <div
                className="flex items-center gap-3 px-6 py-4 border-b border-nrw-border"
                style={{ backgroundColor: group.color + '20', borderLeft: `4px solid ${group.color}` }}
              >
                <div
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: group.color }}
                />
                <h3 className="font-semibold text-nrw-text-primary">{group.name}</h3>
                <span className="ml-auto text-sm text-nrw-text-muted">
                  {members.length} Mitglied{members.length !== 1 ? 'er' : ''}
                </span>
              </div>

              {/* Mitglieder */}
              <div className="divide-y divide-nrw-border/50">
                {members.map((member, index) => (
                  <div
                    key={`${member.discordId}-${index}`}
                    className="flex items-center gap-4 px-6 py-4 hover:bg-nrw-bg-secondary/30 transition-colors"
                  >
                    {/* Avatar/Icon */}
                    <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-nrw-text-muted"
                         style={{ backgroundColor: group.color + '20' }}>
                      <User className="h-5 w-5" />
                    </div>

                    {/* Infos */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-nrw-text-primary truncate">
                          {member.discordName}
                        </span>
                        <span
                          className="px-2 py-0.5 text-xs font-medium rounded-full"
                          style={{
                            backgroundColor: group.color + '30',
                            color: group.color,
                          }}
                        >
                          {member.rank.name}
                        </span>
                      </div>
                    </div>

                    {/* Geburtsdatum */}
                    <div className="flex items-center gap-2 text-nrw-text-secondary whitespace-nowrap">
                      <Calendar className="h-4 w-4 flex-shrink-0" />
                      <span className="font-mono text-nrw-text-primary">
                        {formatBirthDate(member.birthDate)}
                      </span>
                      {isBirthdayToday(member.birthDate) && (
                        <span className="text-nrw-accent text-sm font-medium">🎉 Heute!</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </>
      )}
    </div>
  )
}