import assert from 'node:assert/strict'
import test from 'node:test'
import { socialEmbed } from '../src/utils/socialEmbed.js'
import { articleFramePolicy, securityHeaders } from '../cloudflare/public-preview/securityHeaders.js'

test('builds only provider-owned embed URLs', () => {
  assert.equal(socialEmbed('https://youtu.be/abcdefghijk?si=test').src, 'https://www.youtube-nocookie.com/embed/abcdefghijk')
  const facebook = new URL(socialEmbed('https://www.facebook.com/Club/videos/123456789/').src)
  assert.equal(facebook.pathname, '/plugins/video.php')
  assert.equal(facebook.searchParams.get('href'), 'https://www.facebook.com/watch/?v=123456789')
  assert.equal(socialEmbed('https://www.instagram.com/p/Fixture123/?img_index=2').src, 'https://www.instagram.com/p/Fixture123/embed/')
  for (const input of ['http://youtu.be/abcdefghijk', 'https://www.facebook.com.evil.test/watch?v=123456789',
    'https://evil.test@www.instagram.com/p/Fixture123', 'https://www.instagram.com/stories/user/12345', '<iframe src="https://youtu.be/abcdefghijk">']) {
    assert.equal(socialEmbed(input), null, input)
  }
})

test('article CSP adds specific frame origins without allowing scripts or framing the site', () => {
  const base = securityHeaders['Content-Security-Policy']
  const appended = articleFramePolicy(base)
  assert.equal(appended.replace(' https://www.youtube-nocookie.com https://www.facebook.com https://www.instagram.com', ''), base)
  assert.match(appended, /frame-ancestors 'none'/)
  assert.doesNotMatch(base, /instagram|facebook|youtube/)
})
