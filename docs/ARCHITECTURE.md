# ReBook architecture and scaling approach

## Runtime components

- Browser: responsive HTML/CSS/ES modules; PDF rendering is on-demand and limited to visible pages/spreads.
- Static hosting/CDN: serves frontend assets; use immutable caching for versioned assets and no-cache for runtime config.
- Supabase Auth: account identity; never trust client-supplied role flags.
- PostgreSQL: profiles, physical copies, requests, wishlists and global settings.
- Supabase Storage (future production integration): private/public object buckets for permitted cover images and approved user content. Do not store large binary files in PostgreSQL rows.
- External book sources: publisher/author pages and Open Library metadata API. Cache API results and respect source terms.

## Scalability safeguards

1. Paginate all growing datasets; never fetch an unlimited catalogue into browser memory.
2. Keep database queries indexed around common filters and sort keys; inspect query plans as data grows.
3. Load remote PDF pages on demand; cap file size and page count for user imports.
4. Use image resizing, modern formats and lazy loading for covers.
5. Cache static assets and safe public metadata. Do not cache private user or request data in a shared CDN cache.
6. Add rate limits to authentication-sensitive and write endpoints. Supabase policies are authorization controls, not a complete abuse-prevention strategy.
7. Avoid long-running work in browser requests; use a queue/worker only if future features genuinely need background processing.
8. Monitor provider quotas, database connections, storage, egress and API errors. Upgrade or optimise before quota exhaustion.

## Concurrency and integrity

A physical book is represented as one row per copy. Request creation and approval should lock the target row and validate availability in a single database transaction. The existing SQL RPC functions use row locks for key circulation transitions. Keep those transitions server-side; never let a browser directly set a copy to `borrowed`, `reserved` or `transferred`.

## Capacity targets

Initial suggested test stages—not capacity guarantees:

- 10 concurrent users: smoke test.
- 50 concurrent users: pilot-load test.
- 100 concurrent users: higher-load test.
- 200 concurrent users: stress test only after the lower stages pass.

Record p50/p95 response times, error rate, database CPU/connection usage, memory, bandwidth and provider quota consumption. Increase load gradually. Stop if error rate or latency rises sharply. These numbers are test stages, not claims that the current free-tier configuration can support them.

## Failure behaviour

- Show actionable retry states for temporary network failures.
- Do not silently discard a user's form submission.
- Make write operations idempotent where possible; prevent duplicate active requests with database constraints.
- Keep backups and test restoration into a separate project.
- Use staging for schema and frontend changes; maintain a rollback path.
