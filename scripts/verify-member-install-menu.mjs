import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { PUBLIC_ORIGIN } from '../src/utils/siteOrigins.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const live = process.env.LIVE_MEMBER_INSTALL === '1'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const uid = '00000000-0000-4000-8000-000000000073'
try {
  for (const mode of ['phone', 'installed', 'desktop']) {
    const mobile = mode !== 'desktop'
    const context = await browser.newContext({ isMobile: mobile, hasTouch: mobile, viewport: { width: mobile ? 390 : 1280, height: 844 } })
    try {
      const page = await context.newPage()
      await page.addInitScript(({ mode, uid }) => {
        if (mode === 'installed') Object.defineProperty(navigator, 'standalone', { value: true })
        localStorage.setItem('cls_tutorial_completed_zh', '1')
        localStorage.setItem('sb-xvzxewqeadppzsbczfak-auth-token', JSON.stringify({
          access_token: 'mock-access', refresh_token: 'mock-refresh', expires_at: Date.now() / 1000 + 3600, user: { id: uid },
        }))
      }, { mode, uid })
      await page.route('**/*', async route => {
        const { origin, pathname, searchParams, hostname } = new URL(route.request().url())
        if (origin === PUBLIC_ORIGIN) {
          if (live) return route.continue()
          if (pathname === '/member') return route.fulfill({ path: 'dist/index.html', contentType: 'text/html; charset=utf-8' })
          if (!/^\/(?:assets\/[\w.-]+|app-launch\.js)$/.test(pathname)) return route.fulfill({ status: 404 })
          return route.fulfill({ body: await readFile('dist' + pathname), contentType: pathname.endsWith('.css') ? 'text/css' : 'application/javascript' })
        }
        if (!hostname.endsWith('.supabase.co')) return route.abort()
        if (pathname === '/auth/v1/user') return route.fulfill({ json: { id: uid } })
        if (pathname === '/rest/v1/users' && searchParams.get('id') === 'eq.' + uid) {
          return route.fulfill({ json: { id: uid, name: 'Test member', role: 'member', is_active: true } })
        }
        return route.fulfill({ json: [] })
      })
      await page.goto(PUBLIC_ORIGIN + '/member')
      const install = page.getByRole('button', { name: '安装会员系统', exact: true })
      const menu = page.getByRole('button', { name: '导航菜单', exact: true })
      if (mobile) await menu.waitFor()
      else await page.getByRole('link', { name: '学会网站首页' }).waitFor()
      assert.equal(await install.count(), 0)
      if (mobile) await menu.click()
      if (mode === 'phone') {
        await install.click()
        await page.getByText('iPhone：在 Safari', { exact: false }).waitFor()
        await page.evaluate(() => {
          const event = new Event('beforeinstallprompt', { cancelable: true })
          event.prompt = async () => { window.installPromptCalls = (window.installPromptCalls || 0) + 1 }
          event.userChoice = Promise.resolve({ outcome: 'accepted' })
          window.dispatchEvent(event)
        })
        await install.click()
        assert.equal(await page.evaluate(() => window.installPromptCalls), 1)
        await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
        await install.waitFor({ state: 'hidden' })
      } else assert.equal(await install.count(), 0)
      console.log(`${mode}: install menu visibility and applicable interactions passed.`)
    } finally { await context.close() }
  }
} finally { await browser.close() }
