# ReBook v1.2 — PDF reader improvements

- PDF pages render to a 2×–3× canvas backing resolution for sharper output on normal and HiDPI screens.
- The reader fits each PDF page to both the available width and height, instead of sizing only by width.
- Added zoom out, fit/reset and zoom in controls (80%–200%).
- Desktop/tablet readers use a two-page spread; narrow mobile screens use one full-width page and advance one page at a time.
- Corrected the page-turn reverse side to show the next physical page in the sequence.
- Added a persistent CORS fallback panel with publisher-reader, official-PDF and Reading Room actions.
- Improved explanation of the CORS restriction. It is controlled by the file host and cannot be disabled from frontend code.

## 2.0.1 — verified-auth foundation
- Added Supabase email confirmation and resend-confirmation flow.
- Added password-reset email and authenticated password update flow.
- Added Google OAuth sign-in/sign-up initiation (requires Google provider configuration in Supabase).
- Added college-domain verification against an administrator-managed allowlist.
- Added protected member/admin roles and trusted SQL-based initial admin assignment.
- Added database privileges preventing browser clients from self-assigning admin or college-verified status.
- Added setup instructions and automated auth-foundation checks.
