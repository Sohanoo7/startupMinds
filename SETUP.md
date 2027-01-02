# Setup and operations

## Local development

1. Install Node.js 22 or 24, Docker, and the [Supabase CLI v3](https://supabase.com/docs/guides/local-development/cli/getting-started).
2. Run `npm ci` and `supabase start`.
3. Run `supabase db reset` on the local Supabase stack to apply the migrations and seed platform settings. Use the local command only with a disposable development database.
4. Copy `.env.example` to `.env.local` and enter the values printed by `supabase status`. Use `Copy-Item .env.example .env.local` in PowerShell.
5. Run `npm run dev` and open [http://localhost:3000](http://localhost:3000). Local confirmation and recovery emails are available in [the local mail inbox](http://localhost:54324).

### Configuration

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | App origin for canonical metadata and email links. Use the development origin locally. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project API URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable key or legacy anon key. This key is browser-visible. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for maintenance and privileged integration operations. |
| `CRON_SECRET` | Vercel Cron bearer secret. The reminder endpoint rejects requests without it. |
| `GROQ_API_KEY`, `GROQ_MODEL` | Optional pitch analysis provider key and model. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Optional platform notification email and verified sender address. This is separate from Supabase Auth SMTP. |
| `NEXT_PUBLIC_GOOGLE_OAUTH`, `NEXT_PUBLIC_LINKEDIN_OAUTH` | Turn on the corresponding sign-in options after configuring that identity provider in Supabase. |

Store private keys in `.env.local` or the hosting provider’s protected environment settings. Redeploy after changing build-time `NEXT_PUBLIC_*` values.

### Accounts and sample data

A member can register as a founder or investor. Create reviewers and administrators through a controlled promotion after the person creates and confirms an account. The database owner can run this statement in Supabase SQL Editor after substituting the intended address.

```sql
update public.users
set role = 'super_admin'
where email = 'operator@example.com' and email_verified;
```

Use the super admin workspace to manage additional role assignments. For disposable local QA, run `npm run seed` with the local Supabase service key and a strong local-only `SEED_PASSWORD`. The seed script accepts loopback Supabase endpoints and prints the account list. Sign in with the password you set.

| Local sample account | Role |
| --- | --- |
| `arjun.sharma@startupminds.dev` | Founder |
| `anand.mehta@startupminds.dev` | Investor |
| `reviewer1@startupminds.dev` | Reviewer |

Recruiters can also use the [hosted sample workspace](https://startupminds.vercel.app/demo) with fictional data and no credentials.

## Verify a release

```sh
npm run lint
npm run type-check
npm run build
npx playwright install chromium
npm test
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f tests/database/workflows.sql
```

Run the SQL suite against the local PostgreSQL instance after applying all migrations. Set `DATABASE_URL` to the local database connection string from `supabase status`. The browser tests use the production build on port 3100 by default. Set `PLAYWRIGHT_BASE_URL` to exercise a separately running instance or deployment. A local Chrome installation can be used by setting `PLAYWRIGHT_CHROME_CHANNEL=chrome`.

To include the authenticated browser cases, build against your local Supabase instance and expose its local service key as `PLAYWRIGHT_SUPABASE_SERVICE_KEY` to the test runner. The suite accepts a loopback Supabase URL, creates temporary synthetic accounts, and follows the signup and recovery messages captured by local Mailpit on port 54324.

The happy-path walkthrough starts with a founder submitting a pitch, a reviewer completing it, and an administrator publishing it. Verify that an unapproved investor cannot see the details. Then approve a test investor's synthetic identity document, check Discovery, accept a connection, send a message, and verify that an unrelated account cannot access the conversation or either participant’s private files.

## Production

1. Link the GitHub repository to Vercel and configure the production environment. Add the Supabase API URL and publishable key, then add server-only secrets to Vercel's sensitive environment settings.
2. Apply the tracked migrations to the production Supabase project. With the CLI v3, use `supabase db push --remote=linked` after linking the intended project. Back up an existing project's database and review its migration history before updating it.
3. In Supabase Auth, set the production site URL and add the exact `/api/auth/callback` and `/api/auth/callback?type=recovery` URLs. Configure a custom SMTP sender before enabling registration for the public. Supabase's default sender is intended for testing.
4. Enable the OAuth providers you plan to offer and maintain the same callback allowlist. The app also accepts a Supabase token-hash callback at `/api/auth/callback?token_hash=…&type=email` or `type=recovery`.
5. Verify email confirmation and password recovery from a real inbox. Review the site's privacy and terms text, consent, support contact, data retention, and identity document handling for your operation.
6. Check `/api/health`, sign in as each assigned role, and inspect function logs after making the production deployment. Configure alerts in your hosting and database dashboards.

The database migrations create private buckets for KYC and due-diligence files. Apply them before testing uploads. Use test documents without personal identifiers for QA. Schedule event reminders through `vercel.json` and set `CRON_SECRET` on the deployment. Groq and Resend can be configured independently of account creation and review.

### Release verification and recovery

| Area | How to verify |
| --- | --- |
| Authentication and authorization | Supabase Auth manages real accounts. Check role redirects, RLS, and private storage with signed-in fixtures. The browser demo creates no account or privileged session. |
| Input validation and errors | Check malformed pitch, score, and connection inputs return 400. Verify ownership errors and generic provider failures in CI. |
| Transactions and migrations | Apply written migrations before the release. Pitch restoration and its audit entry commit in one transaction. The SQL suite covers that transaction, collaboration, and role isolation. |
| API rate limits | Supabase Auth handles login and email budgets. Pitch analysis, restore, health scores, and matching have database-backed per-account, per-operation budgets. Verify 429 and Retry-After on a disposable account. |
| Automated testing and dependency scanning | GitHub Actions runs type checks, lint, build, npm audit, browser tests, and migration/SQL checks. Review the actual results for the release commit. |
| Secret management | Use Vercel sensitive settings and Supabase service configuration. The public publishable key is browser-visible and protected by RLS. Keep service, SMTP, cron, and AI credentials server-side. |
| Deployment, monitoring, and logging | Match Vercel's production commit to GitHub. Probe `/api/health` for configuration and `/api/health/ready` for database readiness. Inspect Vercel request logs and Supabase Auth logs when investigating failures. Sensitive requests record a generated request ID, route, status, and duration. |
| Performance, accessibility, and mobile | Time five uncached browser sessions at handset and desktop sizes. Check that guest access loads quickly, has keyboard entry and exit, and never waits on a private API. |
| Backup and recovery | CI exercises a table backup and transactional restore with synthetic settings. For production, keep encrypted PostgreSQL dumps off-site and test a restore in a separate project. Copy Storage objects separately. |
| Code review, security testing, and rollback | Review changed migrations, permission grants, request validation, dependency changes, and role-boundary tests. If a release fails, restore the prior good Vercel deploy and verify both health endpoints. Additive migration objects can stay in place while the app is rolled back. |

Production backups can contain identity records. Keep exports in restricted, encrypted storage and restore to an isolated environment. Supabase Free requires an operator-managed backup schedule. [Supabase database backups](https://supabase.com/docs/guides/platform/backups) · [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback)

### Troubleshooting

| Symptom | Check |
| --- | --- |
| Account service unavailable | Confirm the Supabase URL and publishable key are present at build and runtime. Redeploy after editing them. |
| “Check your email” appears but no email arrives | Check the local mail inbox or production SMTP logs and the redirect allowlist. Resend’s `onboarding@resend.dev` sender delivers only to the Resend account owner. Verify a sending domain in Resend for public signup and recovery. |
| A user is sent back to their own dashboard | Role-specific routes follow the active role stored by the platform. |
| No startups appear in Discovery | Verify the investor's approval and check that at least one pitch is published. |
| A private download fails | Confirm migrations are applied, the file exists in the expected bucket, and your account can access it. Signed links expire after two minutes. |
| Pitch analysis returns unavailable | Set the Groq key and server-only Supabase key. Review the function logs for provider and model errors. |

[Supabase Auth email setup](https://supabase.com/docs/guides/auth/auth-smtp) · [Vercel Git integration](https://vercel.com/docs/git) · [Next.js App Router](https://nextjs.org/docs/app)
