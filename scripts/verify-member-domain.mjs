import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import process from 'node:process'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const output = 'test-results/member-domain-verification'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const results = []
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({ viewport: { width: mobile ? 390 : 1440, height: 900 }, isMobile: mobile, hasTouch: mobile })
    const page = await context.newPage()
    const navigations = [], errors = []
    page.on('framenavigated', frame => { if (frame === page.mainFrame()) navigations.push(frame.url()) })
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('https://chms1clc.org/', { waitUntil: 'networkidle' })
    let clicked = false
    for (const link of await page.locator('a[href*="/member"]').all()) {
      if (await link.isVisible()) { await link.click(); clicked = true; break }
    }
    assert.ok(clicked, 'Homepage member entry must be visible')
    await page.getByRole('button', { name: '立即登录', exact: true }).waitFor()
    await page.waitForLoadState('networkidle')
    assert.equal(new URL(page.url()).origin, 'https://chms1clc.org')
    assert.equal(new URL(page.url()).pathname, '/member')
    assert.ok(!navigations.some(url => url.includes('.vercel.app')), 'Homepage click must never navigate to Vercel')
    const button = page.getByRole('button', { name: '安装会员系统', exact: true })
    assert.equal(await button.isVisible(), mobile)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    assert.equal(overflow, false)
    await page.screenshot({ path: `${output}/${mobile ? 'phone' : 'desktop'}.png`, fullPage: true })
    if (mobile) {
      await page.evaluate(() => {
        const event = new Event('beforeinstallprompt', { cancelable: true })
        event.prompt = async () => { window.installPromptCalls = (window.installPromptCalls || 0) + 1 }
        event.userChoice = Promise.resolve({ outcome: 'dismissed' })
        window.dispatchEvent(event)
      })
      await button.click()
      assert.equal(await page.evaluate(() => window.installPromptCalls), 1)
    }
    assert.deepEqual(errors, [])
    results.push({ mobile, url: page.url(), navigations, installVisible: mobile, nativePromptHandler: mobile ? 'simulated-event passed; physical OS confirmation untested' : 'hidden', overflow, errors })
    await context.close()
  }
} finally { await browser.close() }
await writeFile(`${output}/report.json`, JSON.stringify(results, null, 2))
console.log(JSON.stringify(results, null, 2))
