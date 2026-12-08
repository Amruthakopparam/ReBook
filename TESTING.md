# ReBook v1.2 test checklist

## Automated checks

Run:

```bash
npm run check
```

The automated suite covers:

- Open Library record normalization, including incomplete records.
- Digital-library records having author, publisher, source and licence metadata.
- Real book search and subject filtering.
- Allow-list validation for remote PDF sources.
- Text reader pagination preserving all input words.
- PDF fit/zoom calculations, high-DPI output scaling and zoom bounds.
- Local physical-copy request lifecycle, duplicate/self-request checks, withdrawal rules, donation handover and decline behaviour.

## Manual browser checks

### Digital Library

1. Start the app. On the welcome screen, choose **Browse the digital library** without creating a profile.
2. Confirm the public Digital Library opens without authentication.
3. Confirm that the curated open-textbook collection appears, including titles from OpenStax, Green Tea Press and BCcampus.
4. Search for `Python`; confirm programming titles appear.
5. Filter by Mathematics; confirm Calculus Volume 1 and Prealgebra 2e appear.
6. Select **Read online** and confirm that the full-text author/publisher reader opens.
7. Select **Source & licence** and check the original book/licensing page.
8. Select **Official PDF** for a PDF-enabled title; confirm it opens/downloads from the official book source.
9. Return to the welcome screen, create a profile and verify the same Digital Library is available inside the signed-in workspace.
10. Switch the interface to Kannada; verify the main navigation and Digital Library interface labels translate.

### In-app page-flip reader

1. On a PDF-enabled digital title (e.g. Think Python 2e, Python for Everybody, Calculus Volume 1 or a BCcampus title), select **Read with page flip**.
2. If the publisher permits cross-origin PDF access, confirm the book opens inside ReBook with a two-page spread on desktop. Check the zoom-out, fit/reset and zoom-in controls, including the 200% maximum.
3. Use Next and Previous; confirm the rendered pages and page counter update with the page-turn animation.
4. If the source blocks cross-origin access, confirm that ReBook displays a persistent fallback panel with the Official PDF, Publisher reader and Reading Room actions. Download the Official PDF from the fallback panel, open **Reading Room**, import the downloaded PDF and repeat the navigation test.
5. Resize the browser to a phone width (390×844): confirm the reader switches to one full-width page, and Next/Previous advance one page at a time. Resize back to desktop and confirm it returns to a spread. Test a local TXT or Markdown file in the same reader.
6. Close the reader and confirm that the app returns to the Reading Room upload screen. Imported files must not appear in IndexedDB, Supabase or server uploads.
7. Check a PDF with an odd page count and confirm the last page does not cause navigation to go past the document.

PDF.js is loaded from cdnjs when a PDF is opened. The PDF reader therefore requires internet access to load its JavaScript/worker files. A remote PDF also requires the publisher's server to allow cross-origin reads; otherwise use the official download + local-import fallback.

### Physical Book Exchange

1. In Local workspace mode, create Profile A and list one physical book.
2. Switch to Profile B in the same browser and request the book.
3. Switch back to Profile A and approve the request.
4. Confirm issue/handover.
5. Switch to Profile B and request return.
6. Switch to Profile A and confirm return.
7. Confirm the book becomes available again.
8. Check that an owner cannot request their own book and two active users cannot reserve the same copy.
9. Test donation handover and exchange request creation separately.

### Responsive layout

1. Test desktop viewport at 1366×768.
2. Test tablet viewport around 768×1024.
3. Test mobile viewport around 390×844.
4. Confirm the Digital Library cards, filter chips, reading room controls and physical-book forms fit within the viewport without horizontal page overflow.

### Deployment

After connecting Supabase, repeat the physical exchange workflow with two different authenticated accounts (preferably in separate browser profiles). Confirm RLS prevents one user from changing another user's profile, listings and requests. Check email confirmation and redirect URLs before inviting real users.

## Verified authentication checks

The automated suite includes source-level checks for email/password auth, email confirmation/resend, Google OAuth initiation, password recovery/update, college-domain verification RPC wiring, and database restrictions on client-side admin/verification self-assignment. These are not substitutes for live provider tests. Before launch, follow the Verified authentication setup in README.md and run the full manual staging checklist with real test accounts and configured SMTP/Google OAuth.
