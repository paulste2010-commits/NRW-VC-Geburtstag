# SKY VC Geburtstagssystem

Professionelles Geburtstagssystem für den SKY VC Discord Server mit Next.js 14, PostgreSQL, Prisma und Tailwind CSS.

## 🚀 Features

- **Öffentliche Geburtstagsseite** - Mitglieder tragen sich selbst ein
- **Admin Panel** - Geschützter Bereich für Administratoren
- **17 Gruppen & Ränge** - Vollständige SKY VC Rollenstruktur
- **Discord Webhook Sync** - Automatische Embed-Aktualisierung
- **Modernes Dark Design** - Discord/Gaming Style mit roten Akzenten
- **Sicher & DSGVO-konform** - Einverständnis-Pflicht, keine Google-Dienste

## 🛠 Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth.js v5 (Credentials)
- **Styling**: Tailwind CSS
- **Validation**: Zod
- **Deployment**: Vercel + Neon/PostgreSQL

## 📋 Voraussetzungen

- Node.js 20+
- PostgreSQL 16+ (lokal oder Docker)
- Discord Server mit Webhook-Berechtigung

## 🔧 Installation

### 1. Repository klonen & Dependencies installieren

```bash
cd nrw-vc-birthday
npm install
```

### 2. Umgebungsvariablen konfigurieren

```bash
cp .env.example .env
```

Bearbeite `.env` mit deinen Werten:

```env
# Database (PostgreSQL)
DATABASE_URL="postgresql://postgres:password@localhost:5432/nrw_vc_birthday?schema=public"

# NextAuth
NEXTAUTH_SECRET="dein-super-geheimer-schluessel-min-32-zeichen"
NEXTAUTH_URL="http://localhost:3000"

# Admin (Initial Setup)
ADMIN_USERNAME="Paul"
ADMIN_PASSWORD="dein-sicheres-passwort"

# Discord Webhook (später im Admin Panel konfigurierbar)
DISCORD_WEBHOOK_URL=""
DISCORD_WEBHOOK_ID=""
DISCORD_WEBHOOK_TOKEN=""
```

**Wichtig**: Generiere `NEXTAUTH_SECRET` mit:
```bash
openssl rand -base64 32
```

### 3. Datenbank starten (Docker)

```bash
docker run --name postgres \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=nrw_vc_birthday \
  -p 5432:5432 \
  -d postgres:16
```

### 4. Datenbank initialisieren

```bash
# Prisma Client generieren
npm run db:generate

# Schema pushen & Seed ausführen
npm run db:push
npm run db:seed
```

### 5. Entwicklungsserver starten

```bash
npm run dev
```

Öffne http://localhost:3000

## 🌐 Deployment (Vercel + Neon)

### 1. Neon Datenbank erstellen
- Gehe zu https://neon.tech
- Erstelle ein Projekt
- Kopiere die Connection String

### 2. Vercel Projekt erstellen
- Verbinde GitHub Repository
- Environment Variables hinzufügen:
  - `DATABASE_URL` (Neon Connection String)
  - `NEXTAUTH_SECRET` (generierter Secret)
  - `NEXTAUTH_URL` (deine Vercel URL, z.B. `https://dein-projekt.vercel.app`)
  - `ADMIN_USERNAME` (z.B. `Paul`)
  - `ADMIN_PASSWORD` (sicheres Passwort)

### 3. Deploy
- Vercel deployed automatisch bei Push zu main
- Nach Deploy: `npm run db:push` und `npm run db:seed` in Vercel CLI oder lokal gegen Production DB

## 📁 Projektstruktur

```
src/
├── app/
│   ├── api/                 # API Routes
│   │   ├── auth/            # NextAuth
│   │   ├── birthdays/       # Öffentliche Birthday API
│   │   ├── groups/          # Gruppen API
│   │   ├── ranks/           # Ränge API
│   │   ├── discord/         # Discord Webhook
│   │   └── admin/           # Admin APIs
│   ├── admin/               # Admin Pages (geschützt)
│   │   ├── login/
│   │   ├── dashboard/
│   │   ├── birthdays/
│   │   ├── groups/
│   │   ├── ranks/
│   │   └── settings/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx             # Öffentliche Seite
├── components/
│   ├── ui/                  # Basis UI Komponenten
│   ├── forms/               # Formulare
│   ├── birthday/            # Birthday Komponenten
│   └── admin/               # Admin Komponenten
├── lib/
│   ├── prisma.ts            # Prisma Client
│   ├── auth.ts              # NextAuth Config
│   ├── discord.ts           # Discord Webhook
│   ├── validation.ts        # Zod Schemas
│   └── utils.ts             # Hilfsfunktionen
└── types/
    └── index.ts             # TypeScript Types
```

## 🔐 Sicherheit

- Passwörter: bcrypt (Cost 12)
- Sessions: JWT, HttpOnly Cookies
- Validierung: Serverseitig mit Zod
- SQL Injection: Prisma Parameterized Queries
- XSS: React Auto-Escaping
- CSRF: NextAuth Protection
- Rate Limiting: Middleware (erweiterbar)
- Webhook URL: Nur serverseitig

## 📝 Discord Webhook Setup

1. Discord Server → Einstellungen → Integrationen → Webhooks
2. "Neuer Webhook" → Kanal wählen → Namen setzen
3. Webhook URL kopieren
4. In Admin Panel → Einstellungen → Webhook URL einfügen → Speichern
5. "Testen" klicken → Embed prüfen
6. "Synchronisieren" für ersten Sync

## 🎨 Design System

### Farben
- Primary BG: `#1a1a2e` (Dunkelblau)
- Secondary BG: `#16213e`
- Card BG: `#0f3460`
- Accent: `#ff0000` (Rot)
- Text Primary: `#eaeaea`
- Text Secondary: `#a0a0a0`

### Gruppen-Farben
- Owner: `#ffd700` (Gold)
- Leitung: `#ff6b35` (Orange)
- Management: `#00d4aa` (Teal)
- Team: `#7c4dff` (Violett)
- Admin: `#ff4757` (Rot)
- Mod: `#ffa502` (Orange)
- Support: `#2ed573` (Grün)

## 🔧 Entwicklung

```bash
# Linting
npm run lint

# Type Check
npx tsc --noEmit

# Database Studio
npm run db:studio

# Migration erstellen
npm run db:migrate
```

## 📄 Lizenz

Private Projekt für SKY VC Community.

## 🤝 Support

Bei Fragen: High Team Ticket im Discord eröffnen.