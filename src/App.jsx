import { lazy, Suspense, useState, useEffect, useLayoutEffect, useRef, useEffectEvent } from 'react'
import { readMemberProfile, supabase } from './supabaseClient'
import { loadMemberShell, loadMemberLogin, preloadMemberEntry } from './utils/memberModules'
const Login = lazy(loadMemberLogin)
const Blog = lazy(() => import('./pages/Blog'))
import BlogAnalyticsConsent from './components/BlogAnalyticsConsent'
const BlogAdminShell = lazy(() => import('./pages/BlogAdminShell'))
import { safeBlogReturn } from './utils/blog'
import PageLoading from './components/PageLoading'
import MemberDomainNotice from './components/MemberDomainNotice'
import { clearLocalMemberSession } from './utils/memberSessionRecovery'
import { showForegroundPush, withPushTimeout } from './utils/pushRuntime'
import { navigateMemberLink, navigatePublicLink } from './utils/publicNavigation'
import { publicHomeUrl } from './utils/pwaLaunch'
const MemberShell = lazy(loadMemberShell)

export default function App() {
  useLayoutEffect(() => {
    document.documentElement.removeAttribute('data-member-launch')
  }, [])
  const blogRedirecting = useRef(false)
  const profileRequests = useRef(new Map())
  const passwordLoginPending = useRef(false)
  const profileEpoch = useRef(0)
  const [hash, setHash] = useState(window.location.hash)
  const [publicRoute, setPublicRoute] = useState(window.location.pathname + window.location.search)
  useEffect(() => {
    const update = () => {
      setPublicRoute(window.location.pathname + window.location.search)
      setHash(window.location.hash)
    }
    const navigate = event => {
      if (!navigatePublicLink(event, window) && !navigateMemberLink(event, window)) return
      update()
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    window.addEventListener('popstate', update)
    document.addEventListener('click', navigate)
    return () => { window.removeEventListener('popstate', update); document.removeEventListener('click', navigate) }
  }, [])
  useEffect(() => {
    const update = () => setHash(window.location.hash)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  useEffect(() => {
    if (!profile?.is_active || !profile?.notification_enabled) return
    let active = true
    let pending = false
    let lastAttempt = 0
    const refresh = async () => {
      if (!active || document.hidden || pending || Date.now() - lastAttempt < 3600000) return
      pending = true
      lastAttempt = Date.now()
      try {
        const { refreshPushRegistration } = await import('./utils/refreshPushRegistration')
        if (active) await refreshPushRegistration(profile.id, () => active)
      } catch (error) {
        console.warn('Push registration refresh failed:', error.message)
      } finally { pending = false }
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('online', refresh)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [profile?.id, profile?.is_active, profile?.notification_enabled])
  useEffect(() => {
    if (!profile?.is_active) return
    let unsubscribe = () => {}
    let active = true

    import('./firebase').then(({ listenForegroundMessages }) => active ? listenForegroundMessages((payload) => {
      if (!active || !('Notification' in window) || Notification.permission !== 'granted') return

      withPushTimeout(navigator.serviceWorker.ready)
        .then(registration => active ? showForegroundPush(payload, registration) : undefined)
        .catch(error => console.warn('Foreground notification failed:', error.message))
    }) : undefined).then((cleanup) => {
      if (typeof cleanup !== 'function') return
      if (active) unsubscribe = cleanup
      else cleanup()
    }).catch(error => console.warn('Foreground notifications unavailable:', error.message))

    return () => {
      active = false
      unsubscribe()
    }
  }, [profile?.id, profile?.is_active])
  const [loading, setLoading] = useState(true)
  const [sessionFailed, setSessionFailed] = useState(false)
  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setSessionFailed(true), 15000)
    return () => clearTimeout(timer)
  }, [loading])
  // Global bilingual state — persisted to localStorage
  const [lang, setLangState] = useState(() => localStorage.getItem('cls_lang') || 'zh')
  const memberSurface = hash.startsWith('#/')
  useEffect(() => {
    if (memberSurface) preloadMemberEntry(hash).catch(error => console.warn('Member preload failed:', error.message))
  }, [memberSurface, hash])
  useEffect(() => {
    if (!memberSurface && window.location.pathname !== '/blog-admin') return
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'
    document.head.appendChild(robots)
    return () => robots.remove()
  }, [memberSurface])
  useEffect(() => {
    if (user && profile && hash.startsWith('#/login?')) {
      const params = new URLSearchParams(hash.split('?')[1])
      if (params.has('return') && !blogRedirecting.current) {
        blogRedirecting.current = true
        window.location.replace(safeBlogReturn(params.get('return')))
      }
    } else {
      blogRedirecting.current = false
    }
  }, [user, profile, hash])

  const setLang = (val) => {
    const next = typeof val === 'function' ? val(lang) : val
    setLangState(next)
    localStorage.setItem('cls_lang', next)
  }

  async function fetchProfile(session, epoch) {
    try {
      let result = await readMemberProfile(session)
      if (profileEpoch.current !== epoch) return
      if (result.error || !result.data) {
        await new Promise(resolve => setTimeout(resolve, 800))
        if (profileEpoch.current !== epoch) return
        result = await readMemberProfile(session)
      }
      if (profileEpoch.current !== epoch) return
      const { data, error } = result
      if (error || !data) throw new Error('Profile could not be fetched.')
      if (!data.is_active) throw new Error('User deactivated.')
      setProfile(data)
    } catch (err) {
      if (profileEpoch.current !== epoch) return
      console.error('Profile fetch failed:', err.message)
      setUser(null)
      setProfile(null)
      if (err.message === 'LOGIN_PROFILE_TIMEOUT') setSessionFailed(true)
      else void supabase.auth.signOut().catch(() => {})
    } finally {
      if (profileEpoch.current === epoch) setLoading(false)
    }
  }

  const syncFetchProfile = useEffectEvent(session => {
    const key = `${profileEpoch.current}:${session.user.id}`
    if (!profileRequests.current.has(key)) {
      const request = fetchProfile(session, profileEpoch.current).finally(() => profileRequests.current.delete(key))
      profileRequests.current.set(key, request)
    }
  })

  useEffect(() => {
    let active = true
    const initialEpoch = profileEpoch.current
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (!active || profileEpoch.current !== initialEpoch || passwordLoginPending.current) return
      if (error) { setSessionFailed(true); return }
      if (session) {
        setUser(session.user)
        syncFetchProfile(session)
      } else {
        setLoading(false)
      }
    }).catch(() => { if (active && profileEpoch.current === initialEpoch) setSessionFailed(true) })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        // Explicit sign-in owns its profile read; auth events only restore existing sessions.
        if (passwordLoginPending.current) return
        const epoch = profileEpoch.current
        setTimeout(() => {
          if (!active || epoch !== profileEpoch.current || passwordLoginPending.current) return
          setUser(session.user)
          syncFetchProfile(session)
        }, 0)
      } else {
        if (event === 'SIGNED_OUT' || !passwordLoginPending.current) profileEpoch.current++
        setUser(null)
        setProfile(null)
        setLoading(false)
      }
    })

    return () => { active = false; subscription.unsubscribe() }
  }, [])

  const signIn = async (email, password) => {
    passwordLoginPending.current = true
    const epoch = ++profileEpoch.current
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) return { error }
      const { data: memberProfile, error: profileError } = await readMemberProfile(data.session)
      if (epoch !== profileEpoch.current) return { profileError: true }
      return { user: data.user, memberProfile, profileError }
    } finally {
      passwordLoginPending.current = false
    }
  }

  const handleLoginSuccess = (authUser, userProfile) => {
    setUser(authUser)
    setProfile(userProfile)
    setSessionFailed(false)
    setLoading(false)
  }

  const handleLogout = async () => {
    setLoading(true)
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      setUser(null)
      setProfile(null)
      window.location.assign(publicHomeUrl())
    } catch {
      window.alert(lang === 'zh' ? '退出失败，请检查网络后重试。' : 'Could not sign out. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  if (window.location.pathname === '/blog-admin' || hash === '#/blog-management') return <Suspense fallback={<PageLoading lang={lang} fullPage />}><BlogAdminShell profile={profile} loading={loading} lang={lang} setLang={setLang} /></Suspense>
  if (!memberSurface) return <Suspense fallback={<PageLoading lang={lang} fullPage />}><Blog key={publicRoute} profile={profile} lang={lang} setLang={setLang} /><BlogAnalyticsConsent lang={lang} /></Suspense>

  const recoveringSession = loading && sessionFailed
  if ((loading && !sessionFailed) || (user && profile && hash.startsWith('#/login?') && new URLSearchParams(hash.split('?')[1]).has('return'))) {
    return <PageLoading lang={lang} fullPage />
  }

  return (
    <Suspense fallback={<PageLoading lang={lang} fullPage />}>
      <MemberDomainNotice />
      {recoveringSession && <aside className="member-domain-notice" role="status">
        <span>{lang === 'zh' ? '无法恢复先前的登入状态，请重新登入。' : 'Could not restore your session. Please sign in again.'}</span>
        <button onClick={() => {
          try { clearLocalMemberSession(import.meta.env.VITE_SUPABASE_URL, localStorage); location.reload() }
          catch { window.alert(lang === 'zh' ? '无法重置登入状态，请使用浏览器的无痕窗口重试。' : 'Could not reset sign-in. Try a private window.') }
        }}>{lang === 'zh' ? '重置本机登入' : 'Reset browser sign-in'}</button>
      </aside>}
      {!recoveringSession && user && profile ? (
        <MemberShell profile={profile} onLogout={handleLogout} lang={lang} setLang={setLang} onProfileUpdate={setProfile} />
      ) : (
        <Login signIn={signIn} onLoginSuccess={handleLoginSuccess} />
      )}
    </Suspense>
  )
}
