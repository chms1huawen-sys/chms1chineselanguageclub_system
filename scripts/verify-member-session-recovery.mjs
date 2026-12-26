import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import process from 'node:process'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const local = process.env.LOCAL_MEMBER_TEST === '1'
const server = local ? await (await import('vite')).createServer({ server: { host: '127.0.0.1', port: 5188 } }) : null
const origin = local ? 'http://127.0.0.1:5188' : 'https://chms1clc.org'
await server?.listen()
const browser = await chromium.launch({channel:'msedge',headless:true})
try {
  // Disposable browser context, synthetic expired session, and intercepted refresh only.
  const context = await browser.newContext({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
  const page = await context.newPage()
  let signInAttempts = 0
  await page.route('**/auth/v1/token**', async route => {
    if (new URL(route.request().url()).searchParams.get('grant_type') !== 'password') return
    signInAttempts++
    await route.fulfill({ status: 400, json: { code: 'invalid_credentials', message: 'Invalid login credentials' } })
  })
  await page.goto(origin + '/member#/')
  await page.getByRole('button',{name:'立即登录',exact:true}).waitFor()
  await page.evaluate(() => localStorage.setItem('sb-xvzxewqeadppzsbczfak-auth-token',JSON.stringify({
    access_token:'synthetic-expired-test-token',refresh_token:'synthetic-test-only',expires_at:1,
    expires_in:3600,token_type:'bearer',user:{id:'00000000-0000-4000-8000-000000000000'},
  })))
  await page.reload()
  await page.getByText('正在自动恢复登入状态…',{exact:true}).waitFor({timeout:6000})
  assert.equal(new URL(page.url()).origin,origin)
  await page.locator('input[type=email]').fill('test@example.invalid')
  await page.locator('input[type=password]').fill('mock-password')
  await page.getByRole('button',{name:'立即登录',exact:true}).click()
  await page.getByText('邮箱或密码不正确，请重新输入。',{exact:true}).waitFor()
  assert.equal(signInAttempts,1)
  assert.equal(await page.getByRole('button',{name:'退出系统',exact:true}).count(),0)
  assert.equal(await page.evaluate(()=>!!localStorage.getItem('sb-xvzxewqeadppzsbczfak-auth-token')),true)
  console.log('Stalled refresh: form available promptly, invalid credentials denied, saved session preserved.')
  await context.close()
  for (const state of ['empty', 'valid', 'retry', 'expired', 'inactive', 'identity-mismatch']) {
    const browserContext = await browser.newContext({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
    try {
      const tab = await browserContext.newPage()
      const uid = '00000000-0000-4000-8000-000000000002'
      let verificationAttempts = 0
      let profileReads = 0
      let refreshes = 0
      let logout = false
      await tab.addInitScript(({ state, uid }) => {
        const key = 'sb-xvzxewqeadppzsbczfak-auth-token'
        if (state !== 'empty') localStorage.setItem(key, JSON.stringify({
          access_token: 'saved-access', refresh_token: 'saved-refresh', expires_in: 3600,
          expires_at: state === 'expired' ? 1 : Math.floor(Date.now() / 1000) + 3600, user: { id: uid },
        }))
        if (state !== 'expired' && state !== 'inactive') void navigator.locks.request('lock:' + key, () => new Promise(resolve => { window.releaseStartupLock = resolve }))
      }, { state, uid })
      await tab.route('**/auth/v1/token**', async route => {
        refreshes++
        assert.equal(state, 'expired')
        await route.fulfill({ json: { access_token: 'refreshed-access', refresh_token: 'new-refresh', expires_in: 3600, user: { id: uid } } })
      })
      await tab.route('**/auth/v1/user**', async route => {
        assert.equal(route.request().headers().authorization, 'Bearer saved-access')
        verificationAttempts++
        if (state === 'retry' && verificationAttempts === 1) return route.abort()
        await route.fulfill({ json: { id: state === 'identity-mismatch' ? 'another-member' : uid } })
      })
      await tab.route('**/auth/v1/logout**', route => { logout = true; return route.fulfill({ status: 204 }) })
      await tab.route('**/rest/v1/**', async route => {
        const url = new URL(route.request().url())
        if (!url.pathname.endsWith('/users') || url.searchParams.get('id') !== 'eq.' + uid) return route.fulfill({ json: [] })
        profileReads++
        assert.equal(route.request().headers().authorization, state === 'expired' ? 'Bearer refreshed-access' : 'Bearer saved-access')
        await route.fulfill({ json: { id: uid, name: 'Test Member', role: 'member', is_active: state !== 'inactive' } })
      })
      await tab.goto(origin + '/member#/')
      const form = tab.getByRole('button', { name: '立即登录', exact: true })
      const dashboard = tab.getByRole('button', { name: '导航菜单', exact: true })
      if (state === 'retry') {
        await form.waitFor({ timeout: 5000 })
        assert.equal(await tab.evaluate(() => !!localStorage.getItem('sb-xvzxewqeadppzsbczfak-auth-token')), true)
        await tab.evaluate(() => window.dispatchEvent(new Event('online')))
      }
      if (['valid', 'expired', 'retry'].includes(state)) {
        await dashboard.waitFor({ timeout: 6000 })
        assert.equal(await form.count(), 0)
        assert.equal(profileReads, 1)
        if (state !== 'expired') {
          assert.equal(verificationAttempts, state === 'retry' ? 2 : 1)
          await tab.evaluate(() => window.releaseStartupLock())
        } else assert.equal(refreshes, 1)
      } else {
        await form.waitFor({ timeout: 6000 })
        assert.equal(await dashboard.count(), 0)
        assert.equal(profileReads, state === 'inactive' ? 1 : 0)
        if (state === 'inactive') assert.ok(logout)
        if (state === 'identity-mismatch') assert.equal(verificationAttempts, 1)
      }
      console.log(`Startup ${state}: passed.`)
    } finally { await browserContext.close() }
  }
  for (const stage of ['password', 'profile', 'session-lock', 'inactive']) {
    const testContext = await browser.newContext({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
    try {
      const tab = await testContext.newPage()
      const uid = '00000000-0000-4000-8000-000000000001'
      let profileReads = 0
      let profileAuthorization
      await tab.route('**/rest/v1/**', async route => {
        const url = new URL(route.request().url())
        if (!url.pathname.endsWith('/users') || url.searchParams.get('id') !== 'eq.' + uid) {
          await route.fulfill({ json: [] })
          return
        }
        profileReads++
        profileAuthorization = route.request().headers().authorization
        if (stage === 'profile') return
        await route.fulfill({ json: { id: uid, name: 'Test Member', role: 'member', is_active: stage !== 'inactive' } })
      })
      await tab.route('**/auth/v1/logout**', route => route.fulfill({ status: 204 }))
      await tab.route('**/auth/v1/token**', async route => {
        if (stage === 'password') return
        await route.fulfill({ json: { access_token: 'mock-access', refresh_token: 'mock-refresh', expires_in: 3600, token_type: 'bearer', user: { id: uid } } })
      })
      await tab.goto(origin + '/member#/')
      await tab.locator('input[type=email]').fill('test@example.invalid')
      await tab.locator('input[type=password]').fill('mock-password')
      const submit = tab.getByRole('button', { name: '立即登录', exact: true })
      if (stage === 'session-lock') {
        await tab.evaluate(() => new Promise(resolve => {
          void navigator.locks.request('lock:sb-xvzxewqeadppzsbczfak-auth-token', () => new Promise(release => {
            window.releaseTestSessionLock = release
            resolve()
          }))
        }))
      }
      await submit.click()
      if (stage === 'session-lock') {
        await tab.getByRole('button', { name: '导航菜单', exact: true }).waitFor({ timeout: 4500 })
        assert.equal(profileReads, 1)
        assert.equal(profileAuthorization, 'Bearer mock-access')
        await tab.evaluate(() => window.releaseTestSessionLock())
        console.log('Held session lock: signed in using the returned token with one profile read.')
        continue
      }
      const message = {
        password: '密码验证未能连接服务器，请检查网络后重试。',
        profile: '读取会员资料超时，请重试。',
        inactive: '该账号已被停用，无法登录。',
      }[stage]
      await tab.getByText(message, { exact: true }).waitFor({ timeout: 18000 })
      assert.ok(await submit.isEnabled())
      assert.equal(await tab.getByRole('button', { name: '导航菜单', exact: true }).count(), 0)
      assert.equal(profileReads, stage === 'password' ? 0 : 1)
      console.log(`${stage}: stage-specific message, enabled retry, and no dashboard.`)
    } finally { await testContext.close() }
  }
} finally { await browser.close(); await server?.close() }
