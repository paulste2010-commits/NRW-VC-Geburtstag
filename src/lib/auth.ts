// NextAuth v5 Konfiguration
// Nur Server-seitig verwenden!

import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { prisma } from './prisma'
import bcrypt from 'bcryptjs'
import { adminLoginSchema } from './validation'

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60 * 8, // 8 Stunden
  },
  pages: {
    signIn: '/admin/login',
    error: '/admin/login',
  },
  providers: [
    Credentials({
      name: 'Admin Login',
      credentials: {
        username: { label: 'Benutzername', type: 'text' },
        password: { label: 'Passwort', type: 'password' },
      },
      async authorize(credentials) {
        // Validierung
        const parsed = adminLoginSchema.safeParse(credentials)
        if (!parsed.success) {
          throw new Error('Ungültige Eingabe')
        }

        const { username, password } = parsed.data

        // Admin in DB suchen
        const admin = await prisma.admin.findUnique({
          where: { username },
        })

        if (!admin) {
          // Generic Error - keine Info ob User existiert
          throw new Error('Ungültige Anmeldedaten')
        }

        // Passwort prüfen
        const isValid = await bcrypt.compare(password, admin.passwordHash)
        if (!isValid) {
          throw new Error('Ungültige Anmeldedaten')
        }

        // Success - User Objekt zurückgeben
        return {
          id: admin.id,
          name: admin.username,
          email: `${admin.username}@nrw-vc.local`, // Dummy für NextAuth
          permissions: admin.permissions,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.permissions = (user as any).permissions || ['admin']
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id
        ;(session.user as any).permissions = token.permissions
      }
      return session
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
})

// --------------------------------------------
// Helper: Server-seitige Session Prüfung
// --------------------------------------------
export async function getServerSession() {
  const session = await auth()
  return session
}

// --------------------------------------------
// Helper: Berechtigungsprüfung
// --------------------------------------------
export function hasPermission(session: any, permission: string): boolean {
  if (!session?.user?.permissions) return false
  return session.user.permissions.includes(permission) || session.user.permissions.includes('admin')
}

export function requireAuth(session: any) {
  if (!session?.user) {
    throw new Error('Nicht authentifiziert')
  }
  return session
}

export function requirePermission(session: any, permission: string) {
  requireAuth(session)
  if (!hasPermission(session, permission)) {
    throw new Error('Keine Berechtigung')
  }
  return session
}