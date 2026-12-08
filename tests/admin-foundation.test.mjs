import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../supabase/migrations/002_admin_controls.sql', import.meta.url), 'utf8');
const admin = await readFile(new URL('../admin.html', import.meta.url), 'utf8');
const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');

test('admin settings migration defines a constrained singleton and admin registry', () => {
  assert.match(migration, /site_mode text not null default 'public' check \(site_mode in \('public','restricted'\)\)/);
  assert.match(migration, /create table if not exists public\.rebook_admins/);
  assert.match(migration, /auth\.uid\(\).*public\.is_rebook_admin/s);
});

test('admin changes are made through a role-checked RPC, not direct table grants', () => {
  assert.match(migration, /create or replace function public\.update_rebook_settings/);
  assert.match(migration, /Administrator access required/);
  assert.match(migration, /revoke all on public\.rebook_settings from anon, authenticated/);
  assert.match(admin, /update_rebook_settings/);
});

test('project documentation warns that the admin companion needs main-app integration before launch', () => {
  assert.match(readme, /has not yet been fully wired to read every setting/);
  assert.match(readme, /not a guarantee of unlimited capacity/);
});
