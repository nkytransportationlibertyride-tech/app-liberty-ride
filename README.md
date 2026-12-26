# Liberty Ride — B2B Mobility Platform

Application repository: `liberty-ride-app`  
Production target: `https://app.nkylibertyride.com`  
Public website (separate project, do not modify): `https://www.nkylibertyride.com`  
Company: Northern KY Transportation LLC DBA Liberty Ride

---

## Architecture Overview

This platform is built as a modular React + TypeScript + Tailwind CSS application with a separated repository & domain-rules layer, designed for immediate preview in **Demo Mode** and clean upgrade to **Supabase PostgreSQL + Next.js App Router** on Vercel.

```
src/
  types/domain.ts                  # Shared entities aligned to Supabase schema
  lib/
    validation/rules.ts            # Pure logic: conflict checks, pricing, state machine, KPIs
    validation/rules.test.ts       # Fast node:test unit suite
    permissions/rbac.ts            # Separate platform vs organization role guards
    demo/seed.ts                   # Northern KY / Greater Cincinnati fictional demo dataset
    pwa/usePWAInstall.ts           # Install prompt + online/offline state hooks
    i18n/messages.ts               # Centralized en-US dictionary (ready for fr/ar RTL)
    repositories/demoRepository.ts # localStorage-backed Demo Mode persistence
    repositories/supabaseRepository.ts # Production adapter boundary
    supabase/client.ts             # Environment detection (demo vs production)
  components/
    ui/Primitives.tsx              # Brand mark, status badges, bottom-sheet modal, confirm dialog, skeletons
    ui/PWAInstallButton.tsx        # Native install button + iOS Safari Home Screen guide
    ui/OfflineIndicator.tsx        # Subtle offline connectivity banner
    ui/ToastAndBoundary.tsx        # Toast notifications + React ErrorBoundary
    ui/MapPreviewCard.tsx          # Modular route preview + Google Maps Start Navigation link
    layout/AppShell.tsx            # Expandable desktop sidebar + role-specific mobile bottom nav
    auth/AuthScreens.tsx           # Sign in, forgot, reset, invite acceptance, unauthorized
    bookings/                      # 5-step Booking Wizard (draft save), mobile cards + desktop table
    dispatch/DispatchBoard.tsx     # Mobile segmented tabs + manual dispatch workbench
    calendar/TransportationCalendar.tsx # Day / Week / Month ET calendar
    drivers/DriversModule.tsx      # Mobile cards + desktop table, compliance approval workflow
    vehicles/VehiclesModule.tsx    # Mobile cards + desktop table, hybrid fleet inventory
    dashboard/OpsOverview.tsx      # Urgent unassigned banner, live KPIs, mobile/desktop lists
    dashboard/OpsAdminModules.tsx  # Clients, Partners, Applications, Pricing, Inquiries, Reports, Team, Settings
    portals/BusinessPortal.tsx     # Hotel / Corporate / Senior Living / Agency portal
    portals/DriverPortal.tsx       # Trip stepper, Arrived at Pickup, MapPreviewCard, Earnings (Coming Soon)
    portals/FleetPartnerPortal.tsx # Third-party fleet partner portal
supabase/
  migrations/
    0001_initial_schema.sql        # 12 core tables (non-destructive)
    0002_operations_extensions.sql # Pricing, notifications, invitations, strict RLS
    0003_arrived_status_and_rpc.sql # arrived_at_pickup check, indexes, transactional dispatch RPC
  seed.sql                         # Idempotent initial org & USD rate cards
```

---

## Implemented Features (Phase 1 Demo Prototype)

- **Authentication Experience**: Split-screen Sign In with honest Supabase connection check, clearly separated **Demo Mode Access** across all 8 roles / 4 portals, Forgot Password, Reset Password, Accept Invitation, and Unauthorized Access pages.
- **Operations Console**:
  - Live-calculated Overview KPIs (today's, upcoming, unassigned, active, completed trips, available drivers/vehicles, pending applications), quick actions, schedule, dispatch queue, recent bookings.
  - Full Booking Management (search, status/org/date filters, sorting, pagination, 5-section creation form, quoting, cancellation with reason, full UTC/America/New_York audit timeline).
  - Manual Dispatch Board enforcing vehicle capacity, accessibility, driver/vehicle verification approval, and configurable duration + buffer conflict checks.
  - Transportation Calendar (Day / Week / Month in Eastern Time) with unassigned and conflict highlights.
  - Drivers & Vehicles modules (CRUD, verification statuses, approval/suspension).
  - Business Clients & Fleet Partners management, Partner Application review workflow (approval creates partner organization & pending driver record).
  - Modular USD Pricing rate cards (integer cents), B2B Inquiries log, live Recharts Reports & Analytics, Team invitations, and Settings (with Demo Data Reset).
- **Business Client Portal**: Isolated to the user's organization; guest transfer requests without guest accounts; Business Viewer read-only enforcement.
- **Driver Portal**: Mobile-first trip execution (Accept, Decline with reason, Mark En Route, Mark Passenger Onboard, Mark Trip Completed, Report Issue, Google Maps navigation link, Availability toggle).
- **Fleet Partner Portal**: Scoped to partner organization; newly submitted drivers and vehicles remain `Pending` until approved by Liberty Ride.
- **In-App Notifications**: Portal-scoped notification center with read/unread state.

## Not Yet Connected / Roadmap (Phases 2–5)

- **Phase 2**: Live Supabase Auth, PostgreSQL persistence, transactional server-side dispatch RPCs, and real email invitations.
- **Phase 3**: Public self-service partner application form & multi-org switcher for business users belonging to multiple hotels.
- **Phase 4**: Corporate Net-30 invoicing, Stripe payment processing, automated partner payouts, email/SMS notifications.
- **Phase 5**: Intelligent automated dispatch, live GPS/Google Maps routing, and Vapi voice AI booking intake.

---

## Local Setup & Unit Tests

```bash
npm install
npx --yes tsx --test src/lib/validation/rules.test.ts
npm run dev
```

## Connecting Supabase (Production Mode)

1. Run SQL files in Supabase SQL Editor in order:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_operations_extensions.sql`
   3. `supabase/migrations/0003_arrived_status_and_rpc.sql`
   4. `supabase/seed.sql`
2. Set environment variables in Vercel (never prefix `SUPABASE_SERVICE_ROLE_KEY` with `VITE_` or `NEXT_PUBLIC_`):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_DATA_MODE=production`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
3. Configure Auth Redirect URLs in Supabase:
   - `https://app.nkylibertyride.com/login`
   - `https://app.nkylibertyride.com/reset-password`
   - `https://app.nkylibertyride.com/accept-invitation`

## Deploying to Vercel & Custom Domain

1. Push source code to GitHub repository `liberty-ride-app`.
2. Import into Vercel project `liberty-ride-app`.
3. Add domain `app.nkylibertyride.com` under Vercel Project Settings → Domains and add the CNAME DNS record pointing to `cname.vercel-dns.com` (leaving `www.nkylibertyride.com` untouched).
4. Note on Next.js App Router migration: UI components under `src/components/` and pure modules under `src/lib/` are decoupled from Vite and can be dropped into a Next.js `app/` router shell with `'use client'` directives on interactive pages.
