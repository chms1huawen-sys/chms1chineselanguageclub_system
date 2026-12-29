import { test } from 'node:test'
import assert from 'node:assert/strict'
import { homepageRuntime } from '../cloudflare/public-preview/homepageRuntime.js'

test('homepage deployment replaces only frontend asset tags, preserving content, metadata and data', () => {
  const html = '<html><head><title>Club</title><link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/assets/old.css"><script type="module" src="/assets/old.js"></script></head><body><div id="root">Public article</div><script type="application/json">{"title":"Club"}</script></body></html>'
  const template = '<head><link rel="stylesheet" href="/assets/new.css"><link rel="modulepreload" href="/assets/chunk.js"><script type="module" crossorigin src="/assets/new.js"></script></head>'
  const result = homepageRuntime(html, template)
  assert.doesNotMatch(result, /assets\/old/)
  for (const text of ['Public article','<title>Club</title>','href="/favicon.ico"','{"title":"Club"}','/assets/new.css','/assets/new.js','/assets/chunk.js']) assert.ok(result.includes(text))
  assert.throws(() => homepageRuntime(html, '<head></head>'))
})

test('initial snapshot never flashes the old moments grid while the new runtime loads', () => {
  const result=homepageRuntime('<head></head><section id="albums"><h2>精彩瞬间</h2><div class="blog-album-grid">Old cards</div></section><section>About</section>', '<head><script type="module" src="/assets/new.js"></script></head>')
  assert.doesNotMatch(result,/Old cards|blog-album-grid/)
  assert.match(result,/moments-album-host/)
  assert.match(result,/<section>About<\/section>/)
  assert.match(result,/public-home-runtime/)
})
