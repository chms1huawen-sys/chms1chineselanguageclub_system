import test from 'node:test'
import assert from 'node:assert/strict'
import { clearLocalMemberSession } from '../src/utils/memberSessionRecovery.js'
test('session recovery removes only this project browser auth keys', () => {
  const removed = []
  clearLocalMemberSession('https://example.supabase.co', {removeItem:key=>removed.push(key)})
  assert.deepEqual(removed,['sb-example-auth-token','sb-example-auth-token-code-verifier','sb-example-auth-token-user'])
  assert.ok(!removed.includes('clc_blog_statistics'))
})
