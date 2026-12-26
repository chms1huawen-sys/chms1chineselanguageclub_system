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
  await page.getByText('无法恢复先前的登入状态，请重新登入。',{exact:true}).waitFor({timeout:22000})
  assert.equal(new URL(page.url()).origin,origin)
  await page.locator('input[type=email]').fill('test@example.invalid')
  await page.locator('input[type=password]').fill('mock-password')
  await page.getByRole('button',{name:'立即登录',exact:true}).click()
  await page.getByText('邮箱或密码不正确，请重新输入。',{exact:true}).waitFor()
  assert.equal(signInAttempts,1)
  assert.equal(await page.getByRole('button',{name:'退出系统',exact:true}).count(),0)
  await page.getByRole('button',{name:'重置本机登入',exact:true}).click()
  await page.getByRole('button',{name:'立即登录',exact:true}).waitFor({timeout:15000})
  assert.equal(await page.evaluate(()=>localStorage.getItem('sb-xvzxewqeadppzsbczfak-auth-token')),null)
  console.log('Stalled refresh: form remains usable, invalid credentials stay denied, and reset restores normal login.')
  await context.close()
  for (const stage of ['password', 'profile']) {
    const testContext = await browser.newContext({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
    try {
      const tab = await testContext.newPage()
      const uid = '00000000-0000-4000-8000-000000000001'
      await tab.route('**/rest/v1/users?**', () => {})
      await tab.route('**/auth/v1/token**', async route => {
        if (stage === 'password') return
        await route.fulfill({ json: { access_token: 'mock-access', refresh_token: 'mock-refresh', expires_in: 3600, token_type: 'bearer', user: { id: uid } } })
      })
      await tab.goto(origin + '/member#/')
      await tab.locator('input[type=email]').fill('test@example.invalid')
      await tab.locator('input[type=password]').fill('mock-password')
      const submit = tab.getByRole('button', { name: '立即登录', exact: true })
      await submit.click()
      const message = stage === 'password' ? '密码验证未能连接服务器，请检查网络后重试。' : '读取会员资料超时，请重试。'
      await tab.getByText(message, { exact: true }).waitFor({ timeout: 18000 })
      assert.ok(await submit.isEnabled())
      assert.equal(await tab.getByRole('button', { name: '退出系统', exact: true }).count(), 0)
      console.log(`Stalled ${stage}: stage-specific message, enabled retry, and no dashboard.`)
    } finally { await testContext.close() }
  }
} finally { await browser.close(); await server?.close() }
