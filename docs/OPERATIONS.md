# ReBook operations runbook

## Before each release

1. Merge changes through GitHub; avoid editing production files directly.
2. Run `npm run check`.
3. Test login, logout, email confirmation, listing, request, accept, handover, return and sign-out with two test accounts.
4. Test admin and non-admin accounts separately.
5. Apply SQL migrations in staging first and verify rollback/recovery instructions.
6. Deploy to staging and check mobile/desktop layouts.
7. Promote the tested commit to production.

## Monitor

- Frontend uptime and JavaScript errors.
- Authentication failures and unusual sign-up spikes.
- Database query latency, CPU, connections and failed transactions.
- Storage usage, bandwidth/egress and provider quota warnings.
- Failed uploads and moderation reports (once uploads are enabled).

## Incident response

1. Identify whether the issue is frontend, auth, database, storage or external publisher/API.
2. If a release caused it, roll back to the last known-good deployment.
3. If credentials are exposed, revoke/rotate them immediately and inspect logs.
4. If data integrity is affected, pause affected write actions, preserve logs and restore only after validating a backup.
5. Communicate service status and avoid claiming data is recovered until restoration is verified.

## Backups

Configure database backups according to the selected Supabase plan. Export important data on a schedule where appropriate. Perform a restore drill into a separate non-production project before launch and periodically thereafter. A backup that has never been restored is not a verified recovery plan.
