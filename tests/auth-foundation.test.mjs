import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
const data = await readFile(new URL('../src/data.js', import.meta.url), 'utf8');
const migration = await readFile(new URL('../supabase/migrations/003_verified_auth_and_college_domains.sql', import.meta.url), 'utf8');
const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');

test('auth UI includes reset, Google OAuth, resend verification and college verification actions', () => {
  for (const term of ['password-reset', 'new-password', 'google-sign-in', 'resend-verification', 'verify-college-domain']) assert.ok(app.includes(term), `missing ${term}`);
});
test('Supabase auth adapter uses provider APIs for email confirmation, OAuth and password recovery', () => {
  for (const term of ['signInWithPassword', 'signInWithOAuth', 'resetPasswordForEmail', 'updateUser', 'resend', 'emailRedirectTo']) assert.ok(data.includes(term), `missing ${term}`);
});
test('database migration protects admin and college-verification fields from client self-assignment', () => {
  assert.match(migration, /revoke insert, update on public\.profiles from authenticated/i);
  assert.match(migration, /grant update \(display_name, account_type, institution_name, preferred_language, college_domain\)/i);
  assert.match(migration, /verify_my_college_domain/i);
  assert.match(migration, /role = 'admin'/i);
});
test('documentation explains required Google, email, domain allowlist and trusted admin setup', () => {
  for (const term of ['Google', 'SMTP', 'approved_college_domains', "role = 'admin'", 'password-reset']) assert.ok(readme.includes(term), `missing ${term}`);
});
