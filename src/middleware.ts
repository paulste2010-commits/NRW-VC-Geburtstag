// Middleware für Auth-Schutz
// /middleware.ts

import { auth } from '@/lib/auth'
import { NextResponse } from 'next/server'

export default auth((req) => {
  const isLoggedIn = !!req.auth
  const isAdminRoute = req.nextUrl.pathname.startsWith('/admin')
  const isLoginPage = req.nextUrl.pathname === '/admin/login'
  const isApiRoute = req.nextUrl.pathname.startsWith('/api')

  // Admin Routes schützen
  if (isAdminRoute && !isLoginPage && !isLoggedIn) {
    const callbackUrl = req.nextUrl.pathname + req.nextUrl.search
    return NextResponse.redirect(
      new URL(`/admin/login?callbackUrl=${encodeURIComponent(callbackUrl)}`, req.url)
    )
  }

  // Bereits eingeloggt -> Login Seite weiterleiten zu Dashboard
  if (isLoginPage && isLoggedIn) {
    return NextResponse.redirect(new URL('/admin/dashboard', req.url))
  }

  // API Routes: Admin APIs prüfen
  if (isApiRoute && req.nextUrl.pathname.startsWith('/api/admin')) {
    if (!isLoggedIn) {
      return NextResponse.json(
        { error: 'Nicht authentifiziert' },
        { status: 401 }
      )
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/api/discord/:path*',
  ],
}