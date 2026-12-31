# StartupMinds

StartupMinds is a fundraising workspace for founders, investors, and pitch reviewers. It brings startup profiles, structured pitch review, investor discovery, connection requests, and due diligence into a single Next.js application.

[Live application](https://startupminds.vercel.app) · [Recruiter demo](https://startupminds.vercel.app/demo) · [Local setup and deployment](SETUP.md) · [GitHub Actions](https://github.com/Sohanoo7/startupMinds/actions)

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
 <img src="docs/screenshots/investor-registration.png" alt="Investor registration with workspace selection and email fields" width="36%">
 <img src="docs/screenshots/sign-in-dark.png" alt="StartupMinds sign-in page in the dark green theme" width="36%">
 <img src="docs/screenshots/landing-mobile.png" alt="Responsive mobile landing page with signup buttons" width="23%">
</p>

### Recruiter demo

[Open the sample workspace](https://startupminds.vercel.app/demo) without signing in. The demo has three fictional profiles and resets on reload.

| Profile | What to try |
| --- | --- |
| Anika Rao, founder at Gridleaf Energy | Complete a pitch preparation task and review the sample traction and fundraising targets. |
| Dev Mehta, investor at Harbor Seed Partners | Filter the deal flow by stage, open a sample pitch, and add it to the shortlist. |
| Mira Sen, pitch reviewer | Open Gridleaf Energy’s assigned pitch and record a sample recommendation. |

![Recruiter demo with a funding-stage filter, three fictional startups, and Gridleaf Energy’s sample pitch](docs/screenshots/recruiter-demo.png)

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
- **Release** uses Vercel’s GitHub integration for deployments from `main` and GitHub Actions for build, lint, types, browser, and database checks.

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
| Playwright | Desktop and mobile public pages, the interactive recruiter demo, registration validation, auth redirects, and API responses. The Supabase CI job creates temporary accounts for all five roles and tests sign-in, role isolation, founder onboarding, investor document submission, email confirmation, and password recovery. |
| PostgreSQL workflow suite | Profile permissions, pitch assignment and review, publication, investor verification, scoring, accepted connections, and private conversations and files |

The repository contains the migration source and all tests. The database tests use only synthetic records and roll back their fixtures. Live email delivery and optional AI inference depend on the configured providers. Review [production configuration](SETUP.md#production) before collecting user identity documents.

### Deployment audit — 31 December 2026

- All nine repository migrations are recorded in the active Supabase database; all 43 public tables have row-level security enabled.
- The SQL workflow suite passed against the live database before and after the security migration. Its synthetic users, startup and private-storage fixtures were rolled back and verified absent.
- The production build, lint and type checks passed in an isolated Linux environment. The dependency lockfile was updated from five npm advisories to zero, and the Vercel production build was ready.
- Public landing and sample-workspace routes returned HTTP 200; signed-out access to the dashboard redirected. The sign-in interface was also inspected in a browser.
- The isolated sandbox initially lacked Chromium libraries, but the [successful GitHub Actions run](https://github.com/Sohanoo7/startupMinds/actions/runs/52948734368) ran 12 desktop/mobile public browser tests and 6 authenticated desktop browser tests against a fresh local Supabase instance, including five role sign-ins and email confirmation/password recovery through the local mail service. External production email delivery and OAuth providers remain unverified.
- The security migration pinned four function search paths and removed public RPC execution grants from nine trigger-only functions, without removing helpers still needed by RLS policies. Remaining Supabase warnings include authenticated/anonymous definer functions, extensions in the public schema and leaked-password protection. These require separate review before real sensitive identity documents are collected.

This is a portfolio application audit, not a security certification. See [SETUP.md](SETUP.md) for private and production configuration.
