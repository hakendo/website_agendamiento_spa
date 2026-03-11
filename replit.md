# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Elecdom - Electrical solutions and HVAC company website with admin panel.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5 + express-session
- **Database**: PostgreSQL + Drizzle ORM
- **Frontend**: React + Vite, TanStack React Query, Wouter router, Tailwind CSS
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── elecdom/            # Elecdom public site + admin panel (React + Vite)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Elecdom Features

### Public SPA (/)
- Hero section with company logo
- Services: electrical installations, maintenance, HVAC
- Work gallery with lightbox and zoom
- Client testimonials with star ratings
- Response time stat
- Appointment booking form
- Contact form with honeypot anti-spam

### Admin Panel (/admin)
- Login at /admin/login (credentials: admin / elecdom2024)
- Dashboard overview
- Appointments management (status, visit notes, photos, payment)
- Visits internal system
- Client testimonials management (CRUD)
- Posts/Gallery management (up to 5 images per post)
- Comment moderation per post
- Contact messages inbox
- Site settings (SEO, logo, font, response time, contact info, social media)

## Database Schema (PostgreSQL)

Tables:
- `admins` — admin users (username/password)
- `appointments` — scheduled visits from public form
- `visits` — completed service visits with details
- `clients` — client testimonials
- `posts` — work gallery posts (max 5 images each)
- `comments` — post comments
- `contacts` — contact form submissions
- `site_settings` — SEO, display settings

## Default Admin Credentials
- Username: `admin`
- Password: `elecdom2024`

## API Routes

All routes prefixed with `/api`:
- Auth: `/auth/login`, `/auth/logout`, `/auth/me`
- Appointments: `/appointments` (GET admin, POST public)
- Clients: `/clients`
- Posts: `/posts`, `/posts/:id/comments`
- Comments: `/comments/:id`
- Contact: `/contact` (POST), `/contact/list` (GET admin)
- Settings: `/settings`
- Visits: `/visits`

## Session

Sessions use `express-session` with a hardcoded secret. For production, set `SESSION_SECRET` environment variable.

## TypeScript & Composite Projects

- `lib/*` packages are composite with declaration emit
- `artifacts/*` are leaf packages, typechecked with `tsc --noEmit`
- Root `tsconfig.json` is a solution file for libs only

## Root Scripts

- `pnpm run build` — typecheck + build all packages
- `pnpm run typecheck` — full type check
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes
