// The server cannot see hash routes. Hide public SSR before a member launch paints.
(() => {
  // Member HTML deliberately keeps its own release. Crossing into the public
  // site must load its document rather than render it with that older bundle.
  if (window.location.origin === 'https://chms1clc.org') {
    const publicHomeBoundary = event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target.closest?.('a[href]')
      if (!link || link.target || link.hasAttribute('download')) return
      const target = new URL(link.href, window.location.href)
      if (target.origin !== window.location.origin || target.pathname !== '/' || target.hash || target.searchParams.has('app')) return
      if (document.querySelector('meta[name="public-home-runtime"]')) return
      event.preventDefault()
      event.stopImmediatePropagation()
      window.location.assign(target.href)
    }
    document.addEventListener('click', publicHomeBoundary, true)
    window.addEventListener('popstate', () => {
      if (window.location.pathname === '/' && !window.location.hash.startsWith('#/') &&
          !document.querySelector('meta[name="public-home-runtime"]')) window.location.reload()
    })
  }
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
  if(url.origin==='https://chms1clc.org'&&/^\/member\/?$/.test(url.pathname)&&url.searchParams.get('install')==='1'){
    window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();window.clcMemberInstallPrompt=event})
    const style=document.createElement('link');style.rel='stylesheet';style.href='/legacy-member-update.css';document.head.append(style)
    const script=document.createElement('script');script.charset='utf-8';script.src='/member-install-prompt.js';document.head.append(script)
  }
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
