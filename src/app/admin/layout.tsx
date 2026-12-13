// Admin Layout
// /admin/layout.tsx

import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth'
import Link from 'next/link'
import { LayoutDashboard, Users, List, Settings, LogOut, ChevronLeft, ChevronRight, Calendar, Cake } from 'lucide-react'
import { cn } from '@/lib/utils'

const navigation = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Geburtstage', href: '/admin/birthdays', icon: Calendar },
  { name: 'Gruppen', href: '/admin/groups', icon: Users },
  { name: 'Ränge', href: '/admin/ranks', icon: List },
  { name: 'Einstellungen', href: '/admin/settings', icon: Settings },
]

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession()

  if (!session?.user) {
    redirect('/admin/login')
  }

  return (
    <div className="min-h-screen bg-nrw-bg-primary">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-nrw-bg-card border-r border-nrw-border transform transition-transform duration-300 lg:translate-x-0"
           aria-label="Admin Navigation">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 p-6 border-b border-nrw-border">
            <div className="w-10 h-10 rounded-xl bg-nrw-accent/20 flex items-center justify-center">
              <Cake className="h-6 w-6 text-nrw-accent" />
            </div>
            <div>
              <h1 className="font-display font-bold text-nrw-text-primary">SKY VC</h1>
              <p className="text-xs text-nrw-text-muted">Admin Panel</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto" role="navigation" aria-label="Hauptnavigation">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-nrw-text-secondary',
                  'hover:bg-nrw-bg-secondary hover:text-nrw-text-primary transition-colors',
                  'font-medium'
                )}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {item.name}
              </Link>
            ))}
          </nav>

          {/* User & Logout */}
          <div className="p-4 border-t border-nrw-border">
            <div className="flex items-center gap-3 px-3 py-2 text-nrw-text-secondary">
              <div className="w-8 h-8 rounded-full bg-nrw-accent/20 flex items-center justify-center">
                <span className="text-nrw-accent font-medium text-sm">
                  {session.user.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-nrw-text-primary truncate">{session.user.name}</p>
                <p className="text-xs text-nrw-text-muted">Administrator</p>
              </div>
            </div>
            <form action="/api/auth/signout" method="POST" className="mt-3">
              <button type="submit"
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 text-nrw-text-secondary hover:text-red-400 hover:bg-nrw-bg-secondary rounded-lg transition-colors text-sm">
                <LogOut className="h-4 w-4" />
                Abmelden
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      <div className="lg:hidden fixed inset-0 z-40 bg-black/50 hidden" id="sidebar-overlay" aria-hidden="true" />

      {/* Main Content */}
      <main className="lg:ml-64 min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-nrw-bg-card/80 backdrop-blur-lg border-b border-nrw-border lg:hidden">
          <div className="flex items-center justify-between h-16 px-4">
            <button
              type="button"
              className="p-2 rounded-lg text-nrw-text-secondary hover:text-nrw-text-primary hover:bg-nrw-bg-secondary"
              onClick={() => document.getElementById('sidebar-overlay')?.classList.remove('hidden')}
              aria-label="Menü öffnen"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="font-display font-bold text-nrw-text-primary">Admin</h1>
            <div className="w-10" />
          </div>
        </header>

        {/* Page Content */}
        <div className="p-6 lg:p-8">
          {children}
        </div>
      </main>

      {/* Close Sidebar on Overlay Click */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            document.getElementById('sidebar-overlay')?.addEventListener('click', function() {
              this.classList.add('hidden');
            });
          `,
        }}
      />
    </div>
  )
}