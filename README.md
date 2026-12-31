<h1 align="center">StartupMinds</h1>
<p align="center"><b>From the first pitch to investor-ready fundraising.</b><br/>A role-based fundraising, pitch review and investor collaboration platform.</p>
<p align="center">
  <a href="https://startupminds.vercel.app/"><img alt="Live application" src="https://img.shields.io/badge/Live_application-087F5B?style=flat-square&logo=vercel&logoColor=white"/></a>
  <a href="https://startupminds.vercel.app/demo"><img alt="Interactive demo" src="https://img.shields.io/badge/Explore_demo-2563EB?style=flat-square"/></a>
  <a href="https://github.com/Sohanoo7/startupMinds/actions/workflows/ci.yml"><img alt="Quality checks" src="https://github.com/Sohanoo7/startupMinds/actions/workflows/ci.yml/badge.svg"/></a>
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs"/>
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white"/>
</p>

[Live application](https://startupminds.vercel.app/) · [No-sign-in product demo](https://startupminds.vercel.app/demo) · [Setup and deployment guide](SETUP.md) · [Test runs](https://github.com/Sohanoo7/startupMinds/actions)

![StartupMinds landing page with founder and investor onboarding and a sample investor pipeline](docs/screenshots/landing-desktop.png)

## Overview

Early-stage fundraising involves disconnected spreadsheets, pitch decks, email introductions, manual reviews, and sensitive due-diligence documents. StartupMinds brings those steps into a single role-based workspace with structured pitch submission and review, controlled investor access, private collaboration, and activity tracking.

The application was built as an end-to-end software engineering portfolio project: a responsive Next.js interface backed by a relational PostgreSQL schema, Supabase authentication and storage, and optional AI-assisted pitch feedback. It is **not a marketplace for executing investment transactions**; it supports discovery, preparation, review and collaboration.

| Product objective | Implementation |
|---|---|
| Make pitches easier to prepare | Founder onboarding, startup profiles, pitch workspace, versions, optional AI feedback and health scores |
| Establish a review process | Assignment to reviewers, dimension-based scoring, feedback and administrative publication |
| Improve investor discovery | Approved-investor access, searchable startup discovery, preference-based matches, CRM and portfolio tracking |
| Protect sensitive collaboration | Authenticated role routing, RLS, mutually accepted connections, deal rooms and private file access |
| Support platform operations | Admin review, investor verification, announcements, events, reports, permission and audit management |

## Product walkthrough

### Try the live demo

Open [startupminds.vercel.app/demo](https://startupminds.vercel.app/demo). This is an interactive walkthrough using **fictional sample data**, with no account or production database writes. Its state resets on reload.

| Persona | Guided experience |
|---|---|
| **Anika Rao · Founder** | Complete a pitch-preparation checklist and review a fictional startup's traction, funding target and next milestone. |
| **Dev Mehta · Investor** | Filter the deal flow by stage or search, inspect a sample pitch and shortlist it. |
| **Mira Sen · Reviewer** | Review the example pitch and record a sample recommendation. |

<table>
<tr><td width="50%"><img src="docs/screenshots/demo-founder.png" alt="Founder pitch workspace with checklist, funding targets and milestone"/><br/><b>Founder preview</b><br/><sub>Prepare an investor-ready story.</sub></td><td width="50%"><img src="docs/screenshots/demo-investor.png" alt="Investor discovery with stage filters and fictional deal flow"/><br/><b>Investor preview</b><br/><sub>Filter, inspect and shortlist opportunities.</sub></td></tr>
<tr><td colspan="2"><img src="docs/screenshots/demo-reviewer.png" alt="Reviewer workspace with assigned pitch, scores and recommendation"/><br/><b>Reviewer preview</b><br/><sub>Review the sample submission and record a recommendation.</sub></td></tr>
</table>

Screenshots are reproducible via the [documentation screenshot workflow](https://github.com/Sohanoo7/startupMinds/actions/workflows/docs-screenshots.yml), which captures the real application with Playwright and fictional role data.

### Authentication and responsive interface

<table>
<tr><td width="39%"><img src="docs/screenshots/investor-registration.png" alt="Investor onboarding form with account details and role selection"/><br/><b>Role-based registration</b><br/><sub>Founder or investor registration with validated form inputs.</sub></td><td width="39%"><img src="docs/screenshots/sign-in-dark.png" alt="StartupMinds sign-in interface with dark theme"/><br/><b>Secure sign-in</b><br/><sub>Theme-aware authentication interface.</sub></td><td width="22%"><img src="docs/screenshots/landing-mobile.png" alt="Mobile landing page"/><br/><b>Mobile layout</b><br/><sub>Responsive onboarding entry points.</sub></td></tr>
</table>

The screenshots above are actual application captures, not design mock-ups. The role preview uses sample companies rather than real fundraising data.

## Feature matrix

| Capability | Founder | Investor | Reviewer | Admin | Super admin |
|---|:---:|:---:|:---:|:---:|:---:|
| Startup profile and pitch drafting | ✓ | — | — | oversight | oversight |
| Investor discovery and CRM | — | ✓ | — | oversight | oversight |
| Verification documents | — | submit | — | review | oversight |
| Pitch scoring and recommendation | feedback | — | ✓ | oversight | oversight |
| Pitch decision and publication | — | view published* | recommend | ✓ | ✓ |
| Connections, conversations and deal rooms | ✓ | ✓ | — | — | — |
| Role/account governance and audit logs | — | — | — | limited | ✓ |

\* Investor discovery access requires approval. The matrix summarizes product workflows; database policies remain the authority for individual operations.

### Fundraising lifecycle

```mermaid
flowchart TD
  A[Founder creates startup profile] --> B[Draft pitch and review feedback]
  B --> C[Submit pitch for review]
  C --> D[Assigned reviewer scores and recommends]
  D --> E[Administrator decides]
  E -->|Needs changes| B
  E -->|Approved and published| F[Approved investor discovery]
  F --> G[Connection request]
  G -->|Accepted| H[Private conversation]
  H --> I[Deal-room milestones and diligence]
```

## System architecture

```mermaid
flowchart LR
  U[Founder / investor / staff] --> N[Next.js App Router]
  N --> UI[React components and forms]
  N --> RH[Server actions and route handlers]
  RH --> A[Supabase Auth]
  RH --> P[(PostgreSQL: migrations, RLS, RPCs)]
  RH --> S[Private Supabase Storage]
  P --> R[Supabase Realtime]
  R --> UI
  RH -. Optional .-> G[Groq pitch analysis]
  RH -. Optional .-> E[Resend notifications]
```

| Layer | Technology | Responsibilities |
|---|---|---|
| Web | Next.js App Router, React, TypeScript | Server and client rendering, route segments, server-side session handling |
| UI | Tailwind CSS, Base UI, React Hook Form, Zod | Components, form validation, responsive layouts and theming |
| Backend | Next.js route handlers and server actions | Workflow orchestration, validation, server-side integrations |
| Data | Supabase PostgreSQL, SQL migrations, RPCs | Relational persistence, atomic workflows, access policies |
| Identity | Supabase Auth | Email-based registration, verification, sessions, recovery and approved role assignments |
| Storage / realtime | Supabase Storage and Realtime | Private diligence/KYC files, notifications and messaging |
| AI / email | Optional Groq and Resend | Pitch-content analysis and outbound notification integrations |
| Deployment / tests | Vercel, GitHub Actions, Playwright, ESLint | Release builds, verification of browser and database workflows |

### Data domains and authorization

```mermaid
flowchart TD
  User[Users and roles] --> F[Founder / startup profile]
  User --> Investor[Investor profile / verification]
  F --> Pitch[Pitches and versions]
  Pitch --> Review[Review assignments / scores]
  Review --> Publication[Administrative publication]
  Investor --> Match[Matching and shortlist]
  Publication --> Match
  F --> Conn[Connections]
  Investor --> Conn
  Conn --> Msg[Conversations and messages]
  Conn --> Deal[Deal rooms]
  Deal --> Milestone[Milestones and notes]
  F --> Files[Private data room files]
  User --> Audit[Notifications and audit history]
```

The diagram shows conceptual domains, not a literal ERD. See [migration source](supabase/migrations) for the authoritative tables, constraints, functions and policies.

**Security design:**

- Authentication and role-based routing protect staff and customer workspaces; privileged roles are not exposed as public signup options.
- PostgreSQL row-level security protects records even when a client accesses the database directly.
- Multi-step transitions use database-backed functions and review policies; a frontend role check alone is not the authorization boundary.
- Investor visibility depends on verification and pitch publication. Connections must be accepted before participants converse.
- File ownership and signed-link creation constrain private storage access. Never use a public bucket for actual identity or diligence documents.
- Service credentials, cron secrets and provider keys remain server-side. The public Supabase client key is not an administrative credential.

### Selected API surface

| Route | Purpose |
|---|---|
| `/api/health` | Service status |
| `/api/auth/callback` | Auth confirmation and recovery callback |
| `/api/pitch/analyze`, `/api/pitch/restore` | Optional analysis and pitch-version operations |
| `/api/admin/pitch/[id]` | Administrative pitch decisions |
| `/api/matchmaking`, `/api/health-score` | Matching and startup scoring |
| `/api/connections`, `/api/conversations` | Participant collaboration |
| `/api/kyc/signed-url` | Authorized access to private verification files |
| `/api/notifications`, `/api/analytics/track` | Notification and analytics operations |

See [route handlers](app/api) for HTTP methods, request validation and authorization details.

## Getting started

**Requirements:** Node.js 22+, npm, Docker and Supabase CLI.

```sh
git clone https://github.com/Sohanoo7/startupMinds.git
cd startupMinds
npm ci
supabase start
supabase db reset
cp .env.example .env.local
# Set local URL and public key from supabase status.
npm run dev
```

Open [localhost:3000](http://localhost:3000). On PowerShell use `Copy-Item .env.example .env.local` instead of `cp` if needed. Run `supabase db reset` only against a disposable local database.

| Configuration | Required for |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Application URL and auth callbacks |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase client connection |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side privileged operations when needed; never expose to browser |
| `GROQ_API_KEY`, `GROQ_MODEL` | Optional pitch analysis |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Optional outbound email |
| `CRON_SECRET` | Scheduled-event route protection |
| `NEXT_PUBLIC_GOOGLE_OAUTH`, `NEXT_PUBLIC_LINKEDIN_OAUTH` | Optional providers; configure in Supabase first |

See [SETUP.md](SETUP.md) for local mail, seed data, production domains, callback URLs and deployment notes. [Environment template](.env.example).

## Repository structure

```text
app/
  (auth)/                 Registration, login and recovery
  (public)/               Public directory, profiles and demo
  (dashboard)/            Five role-specific workspaces
  api/                     Server-side route handlers
components/                Shared UI and role features
lib/                       Supabase clients, AI, email and actions
supabase/
  migrations/              Versioned database schema and policies
  seed.sql                 Local seed data
tests/browser/             Public and authenticated Playwright tests
tests/database/            Transactional database workflow tests
docs/screenshots/          Actual application captures
.github/workflows/         CI and screenshot reproduction
```

## Quality assurance

| Verification | Coverage |
|---|---|
| Build, lint, types | Production build, ESLint, strict TypeScript checking |
| Browser tests | Desktop/mobile public pages, demo interactions, registration validation, dashboard redirects and API responses |
| Authenticated browser suite | Five roles, founder onboarding, investor verification upload and local confirmation/recovery |
| SQL workflow tests | Role access, review assignment, scoring, publication, verification, connections, private conversations and files |
| Database migration | Fresh local schema reset; versioned migrations validated against hosted database |

```sh
npm run lint
npm run type-check
npm run build
npx playwright install --with-deps chromium
npm test
# See SETUP.md for tests requiring local Supabase.
```

### Deployment audit — 31 December 2026

- All nine repository migrations are recorded in the active Supabase database; all 43 public tables have row-level security enabled.
- The SQL workflow suite passed against the live database before and after the security migration. Its synthetic users, startup and private-storage fixtures were rolled back and verified absent.
- The production build, lint and type checks passed in an isolated Linux environment. The dependency lockfile was updated from five npm advisories to zero, and the Vercel production build was ready.
- Public landing and sample-workspace routes returned HTTP 200; signed-out access to the dashboard redirected. The sign-in interface was also inspected in a browser.
- The isolated sandbox initially lacked Chromium libraries, but the [successful GitHub Actions run](https://github.com/Sohanoo7/startupMinds/actions/runs/52948734368) ran 12 desktop/mobile public browser tests and 6 authenticated desktop browser tests against a fresh local Supabase instance, including five role sign-ins and email confirmation/password recovery through the local mail service. External production email delivery and OAuth providers remain unverified.
- The security migration pinned four function search paths and removed public RPC execution grants from nine trigger-only functions, without removing helpers still needed by RLS policies. Remaining Supabase warnings include authenticated/anonymous definer functions, extensions in the public schema and leaked-password protection. These require separate review before real sensitive identity documents are collected.

This is a portfolio application audit, not a security certification. See [SETUP.md](SETUP.md) for private and production configuration.


**Verification update:** An intermediate [CI run](https://github.com/Sohanoo7/startupMinds/actions/runs/52949709373) passed the build/public browser checks, database workflows and five role sign-ins but timed out waiting for local password recovery. The subsequent [full quality run](https://github.com/Sohanoo7/startupMinds/actions/runs/52951281886) passed both jobs, including all six authenticated tests and the local confirmation/password-reset flow without a retry. This records a successful rerun, not a guarantee against intermittent auth timing issues. See the live workflow badge and [Actions history](https://github.com/Sohanoo7/startupMinds/actions) for ongoing status.

## Deployment and production boundaries

The public Vercel frontend connects to a hosted Supabase project. Version-controlled migrations are the deployment source of truth. For private or real-world use, configure backups, review all Supabase security/performance advisories, verify email delivery and configured OAuth providers, add appropriate monitoring/rate limiting, and validate identity-document retention and access policies before accepting sensitive data.

**Built by [Sohan Chakraborty](https://github.com/Sohanoo7)** · [Live product](https://startupminds.vercel.app/) · [Interactive demo](https://startupminds.vercel.app/demo)
