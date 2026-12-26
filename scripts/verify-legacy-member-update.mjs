import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import process from 'node:process'
import { PUBLIC_ORIGIN, SOURCE_ORIGIN } from '../src/utils/siteOrigins.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const files = await Promise.all(['app-launch.js', 'legacy-member-update.js', 'legacy-member-update.css'].map(async name => [
  '/' + name, await readFile(new URL('../public/' + name, import.meta.url), 'utf8'),
]))
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  for (const mobile of [true, false]) {
    const context = await browser.newContext({ isMobile: mobile, hasTouch: mobile, viewport: { width: mobile ? 360 : 1280, height: mobile ? 640 : 900 } })
    try {
      const page = await context.newPage()
      const assets = new Map(files)
      const requested = []
      page.on('pageerror', error => console.error(error.message))
      page.on('request', request => { if (/\/legacy-member-update\./.test(request.url())) requested.push(request.url()) })
      await page.route('**/*', route => {
        const { origin, pathname } = new URL(route.request().url())
        if (![SOURCE_ORIGIN, PUBLIC_ORIGIN].includes(origin)) return route.abort()
        if (process.env.LIVE_LEGACY_UPDATE === '1') return route.continue()
        if (assets.has(pathname)) return route.fulfill({ body: assets.get(pathname), contentType: pathname.endsWith('.css') ? 'text/css' : 'application/javascript' })
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><script src="/app-launch.js"></script><body>Fixture</body></html>' })
      })
      const dialog = page.getByRole('dialog', { name: '更新版本' })
      for (const url of [PUBLIC_ORIGIN + '/', PUBLIC_ORIGIN + '/member', SOURCE_ORIGIN + '/']) {
        await page.goto(url, { waitUntil: 'load' })
        assert.equal(await dialog.count(), 0)
      }
      assert.equal(requested.length, 0)
      await page.goto(SOURCE_ORIGIN + '/member')
      await dialog.waitFor({ timeout: 10000 })
      const box = await dialog.boundingBox()
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= page.viewportSize().width && box.y + box.height <= page.viewportSize().height)
      assert.ok(Math.abs(box.x + box.width / 2 - page.viewportSize().width / 2) <= 2)
      assert.ok(Math.abs(box.y + box.height / 2 - page.viewportSize().height / 2) <= 2)
      await dialog.getByRole('button', { name: '稍后' }).click()
      await dialog.waitFor({ state: 'hidden' })
      await page.reload({ waitUntil: 'load' })
      assert.equal(await dialog.count(), 0)
      if (process.env.LIVE_LEGACY_UPDATE !== '1') await page.evaluate(() => localStorage.setItem('fixture-auth-token', 'fixture'))
      await page.evaluate(() => sessionStorage.removeItem('clc-legacy-migration-dismissed'))
      await page.reload()
      const destination = dialog.getByRole('link', { name: '前往新版' })
      await destination.click()
      await page.waitForURL(PUBLIC_ORIGIN + '/member#/')
      assert.equal(await dialog.count(), 0)
      if (process.env.LIVE_LEGACY_UPDATE !== '1') {
        await page.goto(SOURCE_ORIGIN + '/member')
        assert.equal(await page.evaluate(() => localStorage.getItem('fixture-auth-token')), 'fixture')
      }
      console.log(`${mobile ? 'Mobile' : 'Desktop'}: legacy dialog, dismissal and migration link passed; public and new pages unchanged.`)
    } finally { await context.close() }
  }
} finally { await browser.close() }
