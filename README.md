# ReBook 2.0 — Digital Public Library & Physical Book Exchange

ReBook is a responsive, software-only platform prototype with two equally important modules:

1. **Digital Public Library** — discover and read openly licensed books through their authors' and publishers' official websites. Selected publisher-hosted PDFs can use the in-app page-flip reader when the publisher permits browser access.
2. **Physical Book Exchange** — list individual physical copies for donation, lending or exchange; manage requests, handover and returns.

This package is a production-oriented prototype and deployment foundation. It is **not a guarantee of unlimited capacity or a claim that a cloud deployment is already configured**. Follow the deployment gates below before inviting public users.

## Start locally

Requirements: Node.js 18+ and a modern browser.

```bash
npm run dev
```

Open `http://localhost:4173`. To run syntax checks and the included automated tests:

```bash
npm run check
```

Local mode stores exchange records in IndexedDB in that browser/device. It is for evaluation only. It is not a shared service, secure identity system, or a backup. Do not use local mode for a public launch.

## Project structure

- `index.html`, `styles.css`, `src/` — main responsive ReBook application.
- `admin.html` — separate Supabase-backed administrator settings companion.
- `supabase/schema.sql` — core data model, RLS and transaction-safe circulation functions.
- `supabase/migrations/002_admin_controls.sql` — admin roles and Public/Restricted settings foundation.
- `config.js` — browser-safe Supabase project URL and publishable/anon key.
- `tests/` — automated unit tests.
- `docs/` — architecture, deployment, security and operations checklists.

## Supabase setup (shared multi-user service)

1. Create a Supabase project and choose a region close to the initial user base. Review current plan quotas and regional availability.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
3. Then run `supabase/migrations/002_admin_controls.sql`.
4. In Authentication settings, configure email/password, email confirmation, site URL and allowed redirect URLs. Keep sign-up enabled initially while creating the first admin.
5. Register the account that will own ReBook administration.
6. In SQL Editor, grant that account admin status by replacing the email below with the exact registered email:

```sql
insert into public.rebook_admins(user_id)
select id from auth.users where email = 'YOUR-ADMIN-EMAIL'
on conflict (user_id) do nothing;
```

7. Open `admin.html` on the deployed domain (or locally) and sign in with the admin account. The admin companion reads and updates settings through database RPC functions. Non-admin accounts cannot update settings through those functions.
8. Set `config.js` with the Supabase Project URL and publishable/anon key. Never use a service-role key or database password in browser code.
9. Create two non-admin test accounts and verify permissions before deployment.

Example `config.js`:

```js
window.REBOOK_CONFIG = {
  supabaseUrl: "https://YOUR-PROJECT.supabase.co",
  supabaseAnonKey: "YOUR-PUBLISHABLE-OR-ANON-KEY"
};
```

**Important integration boundary:** `admin.html` is a separate administrator companion in this prototype. The settings are persisted centrally, and the supplied SQL migration gates new listings and book-request creation. The existing main application has not yet been fully wired to read every setting and dynamically hide/disable all corresponding screens. Before a real public launch, complete and test that UI integration and enforce every visibility rule server-side. The registration switch also requires disabling sign-ups in Supabase Auth when turned off; a frontend toggle alone cannot close Supabase Auth registration.

## Public / Restricted policy

The admin companion exposes:

- Public / Restricted site mode.
- Public physical-listing browse permission.
- Public digital-reading permission.
- Registration switch.
- Physical book submission switch.
- Borrowing and exchange request switch.

The policy is stored in Supabase. Restricted mode in this application means restricting ReBook functions; it does **not** make the hosting URL itself private. For a site that must be inaccessible to all visitors, configure hosting-level access protection separately. Digital book access is also governed by each source's own licence and hosting rules.

## Global hosting

The app is a static frontend. A straightforward Vercel setup is:

- Framework preset: Other
- Build command: leave blank
- Output directory: `.`
- Install command: none required for the current frontend

Import the GitHub repository, deploy, then configure the Supabase Auth Site URL and redirect allow-list with the final HTTPS domain. Netlify configuration is also included (`netlify.toml`). Set a custom domain and verify HTTPS before public launch.

Do not assume a deployment is production-ready just because the homepage loads. Complete `docs/PRODUCTION_LAUNCH_CHECKLIST.md` and `docs/OPERATIONS.md` first.

## Digital content and copyright

The digital catalogue links to real author/publisher-hosted books and records source/licence information. ReBook does not own those books. A bibliographic record is not a licence to redistribute a file. Open Library search results are metadata for discovery, not proof that a title is free to read or that a physical copy exists. Do not upload or host copyrighted PDFs without permission. Check title-specific licence conditions, including non-commercial restrictions, before reuse.

A publisher may block in-app PDF rendering through CORS. ReBook cannot bypass that control. In that case, open the official publisher reader or download an authorised file and import it locally into the Reading Room if permitted.

## Capacity and cost

There is no universal RAM, user-count or storage value that makes a site globally safe. Capacity depends on traffic patterns, query design, file sizes, region, caching, provider quotas and plan limits. Begin with a small controlled pilot, measure real traffic and error rates, and scale based on evidence. Do not promise 10,000 users or unlimited PDFs without a measured load test and provider capacity confirmation.

See:
- `docs/ARCHITECTURE.md`
- `docs/SECURITY_AND_PRIVACY.md`
- `docs/PRODUCTION_LAUNCH_CHECKLIST.md`
- `docs/OPERATIONS.md`

## Commands

```bash
npm run dev
npm run check
```

## Verified authentication setup (required before shared launch)

The shared Supabase authentication flow includes email/password registration and sign-in, email confirmation, resend-confirmation, password-reset email, password update after recovery, Google OAuth initiation, and college-domain verification against an administrator-managed allowlist. The app cannot complete provider-side setup automatically; configure the following in your own Supabase project:

1. In **Authentication → Providers → Email**, enable email confirmations and configure the SMTP sender. For production, use a reliable transactional email provider rather than relying on Supabase's limited test email service.
2. In **Authentication → URL Configuration**, set the production Site URL and add both your production URL and local development URL to the allowed redirect URLs. Password recovery and confirmation return to the app root.
3. In **Authentication → Providers → Google**, enable Google, enter the OAuth Client ID and Secret from Google Cloud Console, and add the Supabase callback URL shown in the provider settings to the Google OAuth client's authorised redirect URIs. Add your production domain to authorised JavaScript origins. Google sign-in will not work until this is configured.
4. Run `supabase/schema.sql`, then `supabase/migrations/002_admin_controls.sql`, then `supabase/migrations/003_verified_auth_and_college_domains.sql` in that order.
5. Create your own account, confirm its email, then run the admin assignment SQL below in Supabase SQL Editor, replacing the email with your own verified admin email:

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id
  and lower(u.email) = lower('your-admin-email@example.com');
```

6. Add each institution's official email domain to the allowlist from Supabase SQL Editor. Only add domains after verifying that the institution controls them:

```sql
insert into public.approved_college_domains(domain, institution_name)
values ('yourcollege.edu', 'Your College')
on conflict (domain) do update
set institution_name = excluded.institution_name, is_active = true;
```

Users must first confirm the email address they registered with. They can then use **Profile & settings → Verify college email domain**. A domain is marked college-verified only when the email domain exactly matches an active allowlisted domain. This is domain-based verification, not proof of current student enrolment. For stronger student verification, add a manual document/college-admin approval workflow.

**Admin safety:** ordinary clients cannot set `profiles.role` or `profiles.college_verified`. Admin role assignment is a trusted SQL-operator task. Never expose the Supabase service-role key in `config.js` or browser code.

**Production limitation:** Google OAuth, outbound email, SMTP deliverability, redirect URLs, and institution-domain approval require configuration in your Supabase/Google accounts. These cannot be live-verified without your credentials and deployed domain. Test signup, confirmation, resend, reset, Google callback, college verification and admin/non-admin access in the deployed staging environment before opening registration publicly.
