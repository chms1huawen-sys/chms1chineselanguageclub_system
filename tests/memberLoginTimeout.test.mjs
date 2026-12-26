import assert from 'node:assert/strict'
import test from 'node:test'
import { memberAuthFetch, readLoginProfile } from '../src/utils/memberLoginTimeout.js'

test('a stalled password request is aborted; unrelated requests are unchanged', async () => {
  const origin = 'https://project.example'
  const request = memberAuthFetch(origin, (url, init) => {
    if (!init?.signal) return Promise.resolve(url)
    return new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason), { once: true }))
  }, 10)
  const keepAlive = setTimeout(() => {}, 100)
  try {
    await assert.rejects(request(`${origin}/auth/v1/token?grant_type=password`), { name: 'TimeoutError' })
    const refresh = `${origin}/auth/v1/token?grant_type=refresh_token`
    assert.equal(await request(refresh), refresh)
  } finally { clearTimeout(keepAlive) }
})

test('a stalled profile query is aborted and cannot return a profile after timeout', async () => {
  let signal
  await assert.rejects(readLoginProfile({ abortSignal(value) {
    signal = value
    return { single: () => new Promise(() => {}) }
  } }, 10), /LOGIN_PROFILE_TIMEOUT/)
  assert.equal(signal.aborted, true)
})

test('a completed profile query preserves the server response', async () => {
  const response = { data: { is_active: false }, error: null }
  assert.equal(await readLoginProfile({ abortSignal: () => ({ single: async () => response }) }), response)
})
