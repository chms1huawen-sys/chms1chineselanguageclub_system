import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { PUBLIC_ORIGIN } from '../src/utils/siteOrigins.js'
import { postTags } from '../src/utils/blogContent.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const actual = await (await fetch(PUBLIC_ORIGIN + '/api/blog-public')).json()
const event = actual.posts.find(post => post.content_type === 'event')
const tag = actual.tags.find(tag => tag.is_visible !== false)
assert.ok(event && tag, 'The public site needs an existing event and a visible tag')
const linked = actual.posts.filter(post => postTags(post, actual.tags).some(item => item.id === tag.id))
const snapshot = linked.length ? actual : {
  ...actual,
  posts: actual.posts.map(post => post.id === event.id ? { ...post, tag_ids: [tag.id] } : post),
}
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const uid = '00000000-0000-4000-8000-000000000023'
const album = 'https://drive.google.com/drive/folders/fixture-album'
const live = process.env.LIVE_DRIVE_TEST === '1'
const embeds = [
  ['YouTube', 'https://youtu.be/abcdefghijk', 'https://www.youtube-nocookie.com'],
  ['Facebook', 'https://www.facebook.com/watch/?v=123456789', 'https://www.facebook.com'],
  ['Instagram', 'https://www.instagram.com/p/Fixture123/', 'https://www.instagram.com'],
]
if (!live) snapshot.posts = snapshot.posts.map(post => post.id === event.id ? {
  ...post,
  body_document: { type: 'doc', content: [
    ...Array.from({ length: 60 }, () => ({ type: 'paragraph', content: [{ type: 'text', text: 'Fixture article paragraph' }] })),
    ...embeds.map(([, url]) => ({ type: 'paragraph', content: [{ type: 'text', text: url, marks: [{ type: 'link', attrs: { href: url } }] }] })),
  ] },
} : post)
try {
  for (const [mode, width] of [['guest', 390], ['linked', 1440], ['missing', 390], ['invalid', 390]]) {
    const context = await browser.newContext({ viewport: { width, height: 850 }, serviceWorkers: 'block' })
    try {
      const page = await context.newPage()
      let extras = 0
      let playerRequests = 0
      if (mode !== 'guest') await page.addInitScript(({ uid }) => {
        localStorage.setItem('sb-xvzxewqeadppzsbczfak-auth-token', JSON.stringify({
          access_token: 'fixture-access', refresh_token: 'fixture-refresh', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid },
        }))
      }, { uid })
      await page.route('**/*', async route => {
        const { origin, pathname, hostname } = new URL(route.request().url())
        if (origin === PUBLIC_ORIGIN) {
          if (pathname === '/api/blog-public') return route.fulfill({ json: snapshot })
          if (pathname === '/api/blog-member') {
            assert.notEqual(mode, 'guest')
            assert.equal(route.request().headers().authorization, 'Bearer fixture-access')
            extras++
            return route.fulfill({ json: { active: true, links: [{ id: 'fixture', label: 'Fixture member link', url: 'https://example.com/', visibility: 'member' }], drive_url: mode === 'linked' ? album : mode === 'invalid' ? 'https://example.com/not-drive' : null } })
          }
          if (live) return route.continue()
          if (pathname.startsWith('/blog/') || pathname === '/') return route.fulfill({ path: 'dist/index.html', contentType: 'text/html; charset=utf-8' })
          if (/^\/(?:assets\/[\w.-]+|app-launch\.js)$/.test(pathname)) {
            return route.fulfill({ body: await readFile('dist' + pathname), contentType: pathname.endsWith('.css') ? 'text/css' : 'application/javascript' })
          }
        }
        if (embeds.some(([, , source]) => origin === source)) {
          playerRequests++
          return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Simulated provider</title>' })
        }
        if (hostname.endsWith('.supabase.co')) {
          if (pathname === '/auth/v1/user') return route.fulfill({ json: { id: uid } })
          if (pathname === '/rest/v1/users') return route.fulfill({ json: { id: uid, name: 'Fixture member', role: 'member', is_active: true } })
        }
        return route.abort()
      })
      await page.goto(PUBLIC_ORIGIN + '/blog/' + event.slug)
      await page.getByRole('heading', { level: 1, name: event.title }).waitFor()
      const original = page.getByRole('link', { name: '前往 Google Drive 下载' })
      if (mode === 'guest') {
        await page.getByRole('link', { name: '会员登入后下载原图' }).waitFor()
        assert.equal(extras, 0)
        if (!live) {
          assert.equal(playerRequests, 0)
          for (const [platform, , source] of embeds) {
            const request = page.waitForRequest(url => new URL(url.url()).origin === source)
            await page.getByRole('button', { name: new RegExp('加载 ' + platform) }).click()
            await request
            assert.equal(await page.locator(`iframe[title="${platform}"]`).count(), 1)
          }
          assert.equal(playerRequests, 3)
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
          assert.equal(await page.locator('.blog-social-embed input').count(), 0)
          await page.getByRole('button', { name: '不允许', exact: true }).click()
          const privacy = page.getByRole('button', { name: '隐私设置', exact: true })
          const preference = page.getByRole('checkbox', { name: '以后自动加载 Instagram 贴文' })
          await privacy.click()
          await preference.check()
          assert.equal(await page.evaluate(() => localStorage.getItem('clc_blog_statistics')), 'declined')
          await page.goto(PUBLIC_ORIGIN + '/blog/' + event.slug)
          await page.getByRole('heading', { level: 1, name: event.title }).waitFor()
          assert.equal(await page.locator('iframe[title="Instagram"]').count(), 0)
          const request = page.waitForRequest(request => new URL(request.url()).origin === 'https://www.instagram.com')
          await page.locator('.blog-social-embed-post').scrollIntoViewIfNeeded()
          await request
          assert.equal(await page.locator('iframe[title="Instagram"]').count(), 1)
          assert.equal(await page.locator('iframe[title="Facebook"], iframe[title="YouTube"]').count(), 0)
          await privacy.click()
          assert.equal(await preference.isChecked(), true)
          await preference.uncheck()
          await page.locator('iframe[title="Instagram"]').waitFor({ state: 'detached' })
          console.log('Instagram: remembered consent, viewport loading, and opt-out passed.')
        }
        await page.goto(PUBLIC_ORIGIN + '/?q=')
        const select = page.getByLabel('标签', { exact: true })
        await select.getByRole('option', { name: '#' + tag.name }).waitFor({ state: 'attached' })
        await select.selectOption(tag.name)
        const expected = new Set((linked.length ? linked : [event]).map(post => '/blog/' + post.slug))
        const cards = await page.locator('#articles .blog-post').evaluateAll(items => items.map(item => item.getAttribute('href')))
        assert.ok(cards.length > 0 && cards.every(path => expected.has(path)))
        console.log(`Tag "${tag.name}": correct results using existing content${linked.length ? '' : ' (tag linked in browser fixture only)'}.`)
      } else {
        await page.getByRole('link', { name: /Fixture member link/ }).waitFor()
        assert.equal(extras, 1)
        if (mode === 'linked') assert.equal(await original.getAttribute('href'), album)
        else assert.equal(await original.count(), 0)
      }
      assert.equal(await page.getByRole('button', { name: '取得原图相册' }).count(), 0)
      console.log(`${mode}: original album visibility passed.`)
    } finally { await context.close() }
  }
} finally { await browser.close() }
