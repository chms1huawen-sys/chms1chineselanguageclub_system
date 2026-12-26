import { SOURCE_ORIGIN, PUBLIC_ORIGIN } from '../../src/utils/siteOrigins.js'
import { articleFramePolicy } from './securityHeaders.js'

// Only fixed member resources are proxied. No user-selected upstream or credentials.
export function memberResource(path, url) {
  if (['/member', '/blog-admin'].includes(path)) return 'page'
  if (/^\/blog\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) && url.searchParams.get('member_view') === '1') return 'page'
  if (path === '/manifest.json') return 'manifest'
  if (path === '/firebase-messaging-sw.js') return 'worker'
  if (path === '/api/blog-media') return 'media'
  return null
}

export async function serveMemberResource(request, kind, fetchOrigin) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 })
  const url = new URL(request.url)
  const target = new URL(kind === 'page' ? '/member' : url.pathname, SOURCE_ORIGIN)
  if (kind === 'media') target.search = url.search
  try {
    const upstream = await fetchOrigin(target.href, { method: request.method, redirect: 'manual', signal: AbortSignal.timeout(15000) })
    const headers = new Headers(upstream.headers)
    headers.delete('set-cookie')
    headers.set('Cache-Control', 'private, no-store')
    headers.set('X-Robots-Tag', 'noindex, nofollow')
    headers.set('X-Content-Type-Options', 'nosniff')
    if (/^\/blog\/[a-z0-9-]+$/.test(url.pathname) && headers.has('Content-Security-Policy')) {
      headers.set('Content-Security-Policy', articleFramePolicy(headers.get('Content-Security-Policy')))
    }
    const location = headers.get('Location')
    if (location) {
      const destination = new URL(location, SOURCE_ORIGIN)
      if (destination.origin === SOURCE_ORIGIN) headers.set('Location', PUBLIC_ORIGIN + destination.pathname + destination.search + destination.hash)
      else if (kind !== 'media') return new Response(null, { status: 502 })
    }
    if (kind === 'worker') headers.set('Service-Worker-Allowed', '/')
    const type = headers.get('Content-Type') || ''
    if (upstream.status === 200 && !({ page: /^text\/html\b/, manifest: /^(application\/(json|manifest\+json))\b/, worker: /^(application|text)\/javascript\b/, media: /^(image\/|application\/json)/ })[kind].test(type)) return new Response(null, { status: 502 })
    return new Response(request.method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers })
  } catch { return new Response('会员服务暂时无法连接，请稍后重试。', { status: 503, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } }) }
}
