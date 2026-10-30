import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import process from 'node:process'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const output = resolve('test-results/public-audit-20261030')
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const report = []
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 1000 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    for (const [label, url] of [
      ['home', 'https://chms1clc.org/'],
      ['article', 'https://chms1clc.org/blog/story-2026-1bcc3918'],
      ['about', 'https://chms1clc.org/about'],
      ['login', 'https://chms1chineselanguageclubsystem.vercel.app/member#/login'],
    ]) {
      const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 })
      const result = await page.evaluate(() => ({
        title: document.title,
        overflow: document.documentElement.scrollWidth > innerWidth,
        h1: [...document.querySelectorAll('h1')].map(el => el.textContent),
        privacy: [...document.querySelectorAll('button')].some(el => el.textContent.includes('隐私设置')),
        memberLinks: [...document.querySelectorAll('a')].filter(el => /会员|Member/.test(el.textContent)).map(el => el.href),
        brokenImages: [...document.images].filter(el => el.complete && !el.naturalWidth).map(el => el.src),
        smallButtons: [...document.querySelectorAll('button')].filter(el => {
          const box = el.getBoundingClientRect()
          return box.width > 0 && box.height > 0 && (box.width < 40 || box.height < 40)
        }).map(el => ({ label: el.getAttribute('aria-label') || el.textContent, width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height })),
      }))
      await page.screenshot({ path: resolve(output, `${label}-${width}.png`), fullPage: true })
      report.push({ label, width, status: response.status(), ...result, errors: [...errors] })
      errors.length = 0
    }
    await page.close()
  }
} finally { await browser.close() }
await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))
