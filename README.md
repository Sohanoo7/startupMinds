# StartupMinds

StartupMinds is a fundraising workspace for founders, investors, and pitch reviewers. It brings startup profiles, structured pitch review, investor discovery, connection requests, and due diligence into a single Next.js application.

[Live application](https://startupminds.vercel.app) · [Source repository](https://github.com/Sohanoo7/startupMinds) · [Local setup and deployment](SETUP.md)

## Product tour

![StartupMinds landing page with founder and investor signup and a sample investor pipeline](docs/screenshots/landing-desktop.png)

| Workspace | What it supports |
| --- | --- |
| Founder | Build a startup profile, compose a pitch, submit for review, view feedback and versions, manage introductions, and upload diligence documents to private storage. |
| Investor | Create an investment profile, submit verification documents, discover published pitches after approval, save opportunities, and manage CRM stages. |
| Reviewer | Work through assigned pitches, score team, market, product, traction and financials, and submit a recommendation with written feedback. |
| Administrator | Review investor documents, decide pitch outcomes, publish approved pitches, view reports, and manage events. |
| Super administrator | Manage platform roles, account status, settings, and audit history. |

<p>
 <img src="docs/screenshots/investor-registration.png" alt="Investor registration with workspace selection and email fields" width="57%">
 <img src="docs/screenshots/landing-mobile.png" alt="Responsive mobile landing page with signup buttons" width="34%">
</p>

The public product preview uses fictional companies including Gridleaf Energy, LedgerLane, and Caremesh. Sample records describe how deal stages work and carry no fundraising or usage claims.

### How a pitch reaches an investor

1. A founder drafts the pitch against a startup profile and submits it for review.
2. The database assigns an active reviewer when one is available. The reviewer scores the pitch and records a recommendation and feedback.
3. An administrator publishes an approved pitch. Approved investors can then open its details from Discovery.
4. Founders and investors can send connection requests. After the request is accepted, the participants can open a conversation.
5. Deal room participants can record milestones and notes. Founders can store diligence files in the separate private Data Room workspace.

## Architecture

```mermaid
flowchart LR
    Visitor[Founder or investor] --> App[Next.js App Router]
    Staff[Reviewer or administrator] --> App
    App --> Auth[Supabase Auth]
    App --> DB[(PostgreSQL with RLS)]
    App --> Storage[Private Supabase Storage]
    DB --> Realtime[Supabase Realtime]
    Realtime --> App
    App -. Optional pitch analysis .-> Groq
    App -. Optional email .-> Resend
```

- **Frontend** uses Next.js, React, TypeScript, Tailwind CSS, Base UI, React Hook Form, and self-hosted Inter.
- **Backend** uses Next.js Route Handlers, Supabase Auth, PostgreSQL migrations, Storage, and Realtime.
- **Authorization** uses authenticated sessions, application role routing, RLS, ownership checks, and PostgreSQL functions for multi-step writes. Private files use short-lived signed links.
- **Pitch analysis** can use Groq to score pitch content and suggest improvements. The platform also has a database-backed health score and preference-based investor matching.
- **Release** uses Vercel for hosting and GitHub Actions for build, type, lint, browser, and database checks. The production deployment was uploaded from the GitHub release source.

## Run locally

Use Node.js 22 or newer, npm, Docker, and the Supabase CLI.

```sh
npm ci
supabase start
supabase db reset
cp .env.example .env.local
npm run dev
```

Use the local API URL and client key from Supabase CLI status in `.env.local`. For a complete walkthrough with mail testing, test commands, optional integrations, and production setup, see [SETUP.md](SETUP.md).

## Verification

| Check | Coverage |
| --- | --- |
| TypeScript and production build | App Router routes, server and client modules, and metadata routes |
| ESLint | Next.js and React correctness checks |
| Playwright | Desktop and mobile public pages, registration validation, auth redirects, and API responses. The Supabase CI job also exercises sign-in, role isolation, founder onboarding, and investor document submission with a local backend. |
| PostgreSQL workflow suite | Profile permissions, pitch assignment and review, publication, investor verification, scoring, accepted connections, and private conversations and files |

The repository contains the migration source and all tests. The database tests use only synthetic records and roll back their fixtures. Live email delivery and optional AI inference depend on the configured providers. Review [production configuration](SETUP.md#production) before collecting user identity documents.
