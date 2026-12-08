# Security and privacy baseline

## Secrets

- Browser code may contain only the Supabase publishable/anon key and project URL.
- Never commit service-role keys, database passwords, SMTP credentials or signing secrets.
- Use provider environment variables for server-side secrets if a trusted backend is added later.

## Authorization

- Enable Row Level Security on every table exposed through Supabase APIs.
- Treat the browser as untrusted. Check ownership and roles inside RLS policies or security-definer RPCs.
- Grant administrator membership manually to a verified account. Never let users self-assign admin status.
- Review every `SECURITY DEFINER` function for a fixed `search_path`, minimal grants, identity checks and safe input handling.
- The admin settings RPC checks `rebook_admins`; the admin companion is not a substitute for the main app's complete settings integration.

## User data

- Collect only information needed for the exchange. Do not ask users to publish home addresses or personal phone numbers.
- Use campus handover arrangements and avoid exposing sensitive contact details in public listings.
- Publish a privacy notice, retention/deletion process and contact channel before public registration.
- Restrict access to request messages to participants and authorised moderators.

## Uploads

Before enabling uploads: use a private bucket by default, enforce file-size limits, allow-list file types, validate actual content (not just filename/MIME), generate safe object names, prevent executable content, and define moderation and deletion procedures. Scan files with an appropriate service before making them downloadable. Do not enable public arbitrary PDF uploads without a copyright and abuse workflow.

## Operational controls

Enable provider MFA for project owners/admins, use least-privilege access, review audit logs, rotate exposed credentials, and test backup restoration. HTTPS is mandatory for production.

## Authentication and institutional verification

Email confirmation, password recovery, Google OAuth, and college-domain verification use Supabase Auth and a protected domain allowlist. Configure SMTP, confirmation redirects, Google OAuth credentials, and approved institutional domains as described in the README before production use. College-domain verification confirms that the user controls an email address at an approved domain; it does not prove current enrolment. The initial admin role must be assigned by a trusted operator through the Supabase SQL Editor. Client-side grants intentionally exclude the role and college_verified fields.
