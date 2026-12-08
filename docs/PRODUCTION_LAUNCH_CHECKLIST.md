# Production launch checklist

Do not open registration to the public until all mandatory items are checked.

## Architecture and performance
- [ ] Shared cloud database configured; local IndexedDB mode is not used as production storage.
- [ ] Pagination and bounded queries used for all growing lists.
- [ ] Database indexes reviewed against actual queries.
- [ ] Static assets cached; runtime configuration not cached incorrectly.
- [ ] Image optimisation and lazy loading verified.
- [ ] PDF size/page limits and on-demand rendering tested on low-memory mobile devices.
- [ ] Provider quotas, storage, bandwidth/egress and upgrade costs documented.
- [ ] Staged concurrency tests completed with recorded p50/p95 latency and error rates.

## Security and privacy
- [ ] RLS enabled and reviewed for every exposed table.
- [ ] Non-admin cannot read/write admin records or update settings.
- [ ] Ownership and circulation transitions enforced by database policies/RPCs.
- [ ] Registration closure tested in Supabase Auth as well as the application.
- [ ] Secrets scanned; no service-role key or database password in GitHub or browser files.
- [ ] HTTPS and secure auth redirect allow-list configured.
- [ ] Admin MFA enabled where supported.
- [ ] Upload validation, size/type limits, moderation and copyright workflow completed before enabling uploads.
- [ ] Privacy policy, terms, retention and account deletion process published.

## ReBook functionality
- [ ] Digital source and licence links checked; no unlicensed files hosted.
- [ ] Publisher CORS fallback works and is clearly explained.
- [ ] Physical copy lifecycle tested with multiple accounts.
- [ ] Simultaneous request race test confirms one copy cannot be reserved twice.
- [ ] Public/Restricted controls tested against actual database permissions.
- [ ] Main application UI is wired to every setting in `rebook_settings` (not only `admin.html`).
- [ ] Public browse/read permissions tested for signed-out visitors and signed-in members.
- [ ] English/Kannada text, keyboard access and mobile layouts reviewed.

## Reliability and launch
- [ ] Database backup schedule confirmed.
- [ ] Restore drill completed in a separate project.
- [ ] Error and uptime monitoring configured with alert recipients.
- [ ] Staging deployment and rollback tested.
- [ ] Custom domain, HTTPS, DNS and Supabase redirect URLs verified.
- [ ] Contact/support and incident response owner identified.
- [ ] Final smoke test completed from a clean browser/device.
