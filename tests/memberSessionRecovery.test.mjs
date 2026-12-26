import test from 'node:test'
import assert from 'node:assert/strict'
import { clearLocalMemberSession, readStoredMemberSession } from '../src/utils/memberSessionRecovery.js'
test('session recovery removes only this project browser auth keys', () => {
  const removed = []
  clearLocalMemberSession('https://example.supabase.co', {removeItem:key=>removed.push(key)})
  assert.deepEqual(removed,['sb-example-auth-token','sb-example-auth-token-code-verifier','sb-example-auth-token-user'])
  assert.ok(!removed.includes('clc_blog_statistics'))
})

test('startup reads the project session without changing storage', () => {
  const project = 'https://example.supabase.co'
  const session = { access_token: 'access', refresh_token: 'refresh', expires_at: 1, user: { id: 'member' } }
  const read = value => readStoredMemberSession(project, { localStorage: { getItem(key) {
    assert.equal(key, 'sb-example-auth-token')
    return value
  } } })
  assert.deepEqual(read(JSON.stringify(session)), session)
  assert.equal(read(null), null)
  assert.equal(read('{'), null)
  assert.equal(read(JSON.stringify({ ...session, refresh_token: '' })), null)
  assert.equal(readStoredMemberSession(project, { get localStorage() { throw Error('blocked') } }), null)
})
