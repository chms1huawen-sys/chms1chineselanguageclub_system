// The server cannot see hash routes. Hide public SSR before a member launch paints.
(() => {
  // Only test previews leave their host; the formal domain serves members itself.
  const memberBoundary = event => {
    if (!document.querySelector('meta[name="public-static-preview"]')) return
    if (window.location.origin === 'https://chms1clc.org') return
    const link = event.target.closest?.('a[href]')
    if (!link) return
    const target = new URL(link.href, window.location.href)
    if (target.origin !== window.location.origin || !/^\/(?:member|blog-admin)(?:\/|$)/.test(target.pathname)) return
    link.href = new URL(target.pathname + target.search + target.hash, 'https://chms1chineselanguageclubsystem.vercel.app').href
  }
  document.addEventListener('click', memberBoundary, true)
  document.addEventListener('auxclick', memberBoundary, true)
  const url = new URL(window.location.href)
  const legacyMember = url.origin === 'https://chms1chineselanguageclubsystem.vercel.app' &&
    (/^\/member\/?$/.test(url.pathname) || (url.pathname === '/' && url.hash.startsWith('#/')))
  if (legacyMember) {
    const styles = document.createElement('link')
    styles.rel = 'stylesheet'
    styles.href = '/legacy-member-update.css'
    document.head.append(styles)
    const notice = document.createElement('script')
    notice.charset = 'utf-8'
    notice.src = '/legacy-member-update.js'
    document.head.append(notice)
  }
  if (url.hash.startsWith('#/') || /^\/member\/?$/.test(url.pathname)) {
    document.documentElement.setAttribute('data-member-launch', '')
    if (url.pathname === '/' || /^\/member\/?$/.test(url.pathname)) {
      url.pathname = '/member'
      if (!url.hash) url.hash = '/'
      window.history.replaceState(window.history.state, '', url.href)
    }
  }
})()
