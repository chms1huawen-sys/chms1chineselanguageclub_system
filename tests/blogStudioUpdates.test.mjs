import test from 'node:test'
import assert from 'node:assert/strict'
import { blogStudioTime } from '../src/utils/blogStudioTime.js'
import { createPublicationNotice } from '../supabase/functions/blog-publication-notice/handler.js'
import { validatePushPayload } from '../supabase/functions/send-push-notification/input.js'

test('studio timestamps show Malaysia date and minute', () => {
  assert.equal(blogStudioTime('2026-12-26T17:35:59Z'), '2026-12-27 01:35')
  assert.equal(blogStudioTime('invalid'), '-')
})

test('publication notice requires the server secret and deduplicates per authorized manager', async () => {
  const people = [{ id: 'teacher', role: 'advisor_teacher', is_active: true, notification_enabled: true }, { id: 'media', role: 'media_lead', is_active: true, notification_enabled: false },
    { id: 'ordinary', role: 'ordinary_member', is_active: true, notification_enabled: true }, { id: 'disabled', role: 'chairperson', is_active: false, notification_enabled: true },
    { id: 'revoked', role: 'chairperson', is_active: true, can_manage_blog: false, notification_enabled: true }]
  const delivered = new Map()
  const jobs = new Map()
  const deviceId = '20000000-0000-4000-8000-000000000001'
  let failQueue = true
  const db = { from(table) {
    if (table === 'users') return { select: () => ({ eq: () => ({ in: async () => ({ data: people }) }) }) }
    if (table === 'push_subscriptions') return { select: () => ({ in(column, ids) {
      assert.deepEqual([column, ids], ['user_id', ['teacher']])
      return { eq: async () => ({ data: [{ id: deviceId, user_id: 'teacher' }] }) }
    } }) }
    if (table === 'push_retry_jobs') return { async upsert(rows, options) {
      assert.deepEqual(options, { onConflict: 'notification_id,subscription_id', ignoreDuplicates: true })
      if (failQueue) return { error: new Error('temporary queue failure') }
      for (const row of rows) jobs.set(row.notification_id + row.subscription_id, row)
      return {}
    } }
    assert.equal(table, 'notifications')
    return { select: () => ({ in: async (_, keys) => ({ data: keys.map(key => delivered.get(key)) }) }), async upsert(rows, options) {
      assert.deepEqual(options, { onConflict: 'dedupe_key', ignoreDuplicates: true })
      for (const row of rows) if (!delivered.has(row.dedupe_key)) delivered.set(row.dedupe_key, { ...row, id: crypto.randomUUID() })
      return {}
    } }
  } }
  const handler = createPublicationNotice(db, 'test-secret')
  const post = { id: '10000000-0000-4000-8000-000000000001', slug: 'story', title: 'Story', publishedAt: '2026-12-27T00:00:00Z' }
  const send = secret => handler(new Request('https://test.example', { method: 'POST', headers: { 'x-blog-notice-secret': secret }, body: JSON.stringify([post]) }))
  assert.equal((await send('wrong')).status, 401)
  assert.equal(delivered.size, 0)
  assert.equal((await send('test-secret')).status, 503)
  assert.equal(delivered.size, 2)
  assert.equal(jobs.size, 0)
  failQueue = false
  assert.equal((await send('test-secret')).status, 200)
  assert.equal((await send('test-secret')).status, 200)
  assert.deepEqual([...delivered.values()].map(row => row.user_id).sort(), ['media', 'teacher'])
  assert.equal(jobs.size, 1)
  const job = [...jobs.values()][0]
  assert.equal(job.notification_id, [...delivered.values()].find(row => row.user_id === 'teacher').id)
  assert.equal(job.subscription_id, deviceId)
  assert.equal(validatePushPayload({ notification_ids: [job.notification_id], retry_subscription_id: job.subscription_id, url: job.target_url }).url, 'https://chms1clc.org/blog/story')
})
