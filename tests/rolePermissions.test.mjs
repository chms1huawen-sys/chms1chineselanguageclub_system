import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultPermissionOverrides, changeMemberRole, permissionPayload } from '../src/utils/rolePermissions.js'
import { hasPermission } from '../src/utils/permissions.js'
import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'

test('role changes clear grants and blog denial; same role preserves overrides', () => {
  const old = { role: 'chairperson', is_active: true, can_manage_finance: true, can_manage_accounts: true, can_manage_blog: false }
  const media = changeMemberRole(old, 'social_media_editor')
  assert.equal(hasPermission(media, 'can_manage_blog'), true)
  assert.equal(hasPermission(media, 'can_manage_finance'), false)
  assert.equal(hasPermission(media, 'can_manage_accounts'), false)
  assert.equal(changeMemberRole(old, old.role), old)
  assert.equal(permissionPayload(old).can_manage_finance, true)
  assert.deepEqual(permissionPayload({ ...media, can_manage_finance: true }, old.role), defaultPermissionOverrides())
  for (const role of ['convener_teacher', 'advisor_teacher', 'advisor', 'chairperson', 'treasurer', 'vice_treasurer']) {
    const profile = changeMemberRole(media, role)
    assert.equal(hasPermission(profile, 'can_manage_finance') || hasPermission(profile, 'can_approve_finance'), true)
  }
})

test('database clears overrides on role change, preserves same-role grants and other fields', async () => {
  const db = new PGlite()
  try {
    await db.exec('create role anon; create role authenticated;')
    const fields = Object.keys(defaultPermissionOverrides())
    await db.exec(`create table users(id int primary key, role text, name text, ${fields.map(f => `${f} boolean`).join(',')});`)
    await db.exec(await readFile(new URL('../supabase_migration_2026_10_29_role_permission_reset.sql', import.meta.url), 'utf8'))
    await db.exec("insert into users(id, role, name, can_manage_finance) values(1,'chairperson','Test',true); update users set role='social_media_editor', can_manage_finance=true where id=1;")
    let row = (await db.query('select * from users')).rows[0]
    for (const [key, value] of Object.entries(defaultPermissionOverrides())) assert.equal(row[key], value)
    assert.equal(row.name, 'Test')
    await db.exec('update users set can_manage_finance=true where id=1;')
    row = (await db.query('select * from users')).rows[0]
    assert.equal(row.can_manage_finance, true)
  } finally { await db.close() }
})
