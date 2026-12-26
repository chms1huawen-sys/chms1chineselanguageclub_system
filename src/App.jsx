import { lazy, Suspense, useState, useEffect, useLayoutEffect, useRef, useEffectEvent } from 'react'
import { readMemberProfile, supabase } from './supabaseClient'
import { loadMemberShell, loadMemberLogin, preloadMemberEntry } from './utils/memberModules'
const Login = lazy(loadMemberLogin)
const Blog = lazy(() => import('./pages/Blog'))
import BlogAnalyticsConsent from './components/BlogAnalyticsConsent'
const BlogAdminShell = lazy(() => import('./pages/BlogAdminShell'))
import { safeBlogReturn } from './utils/blog'
import PageLoading from './components/PageLoading'
import MemberDomainNotice, { MemberInstallMenuItem } from './components/MemberDomainNotice'
import { useMemberInstall } from './utils/useMemberInstall'
import { readStoredMemberSession } from './utils/memberSessionRecovery'
import { showForegroundPush, withPushTimeout } from './utils/pushRuntime'
import { navigateMemberLink, navigatePublicLink } from './utils/publicNavigation'
import { publicHomeUrl } from './utils/pwaLaunch'
const MemberShell = lazy(loadMemberShell)
const storedMemberSession = () => readStoredMemberSession(import.meta.env.VITE_SUPABASE_URL, window)

export default function App() {
  const installState = useMemberInstall()
  useLayoutEffect(() => {
    document.documentElement.removeAttribute('data-member-launch')
  }, [])
  const blogRedirecting = useRef(false)
  const profileRequest = useRef(null)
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
  const [loading, setLoading] = useState(() => !!storedMemberSession())
  const [restoringSession, setRestoringSession] = useState(loading)
  const [sessionSlow, setSessionSlow] = useState(false)
  useEffect(() => {
    if (!restoringSession) return
    const timer = setTimeout(() => {
      setSessionSlow(true)
      setLoading(false)
    }, 1800)
    return () => clearTimeout(timer)
  }, [restoringSession])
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

  async function fetchProfile(session, request, verifyStoredUser) {
    const current = () => profileRequest.current === request
    try {
      if (verifyStoredUser) {
        const { data, error } = await supabase.auth.getUser(session.access_token)
        if (!current()) return
        if (error || data.user?.id !== session.user.id) throw new Error('Stored session could not be verified.')
        session = { ...session, user: data.user }
      }
      const { data, error } = await readMemberProfile(session)
      if (!current()) return
      if (error || data?.id !== session.user.id) throw new Error('Profile could not be fetched.')
      if (!data.is_active) {
        setUser(null)
        setProfile(null)
        void supabase.auth.signOut().catch(() => {})
        return
      }
      request.verified = true
      setUser(session.user)
      setProfile(data)
    } catch (err) {
      if (!current()) return
      console.error('Profile fetch failed:', err.message)
      // A connectivity failure is not a logout. Revalidate when the app is resumed.
      setUser(null)
      setProfile(null)
    } finally {
      if (current()) {
        if (!request.verified) profileRequest.current = null
        setRestoringSession(false)
        setLoading(false)
      }
    }
  }

  const syncFetchProfile = useEffectEvent((session, verifyStoredUser = false) => {
    if (profileRequest.current?.token === session.access_token) return
    const request = { token: session.access_token, verified: false }
    profileRequest.current = request
    if (profile?.id !== session.user.id) {
      setUser(null)
      setProfile(null)
      setRestoringSession(true)
    }
    void fetchProfile(session, request, verifyStoredUser)
  })

  useEffect(() => {
    let active = true
    let sessionCheck
    const checkSession = () => {
      if (sessionCheck || !active || passwordLoginPending.current) return
      const epoch = profileEpoch.current
      sessionCheck = supabase.auth.getSession().then(({ data: { session }, error }) => {
        if (!active || profileEpoch.current !== epoch || passwordLoginPending.current || error) return
        if (session) syncFetchProfile(session)
        else if (!storedMemberSession()) clearSession()
      }).catch(() => {}).finally(() => { sessionCheck = null })
    }
    const restoreStoredSession = () => {
      if (!active || document.hidden || passwordLoginPending.current) return
      const session = storedMemberSession()
      // Expired tokens must be refreshed by Supabase, not accepted from storage.
      if (session && session.expires_at > Date.now() / 1000 + 30) syncFetchProfile(session, true)
      else if (session) checkSession()
    }
    const clearSession = () => {
      profileRequest.current = null
      setUser(null)
      setProfile(null)
      setRestoringSession(false)
      setLoading(false)
    }
    restoreStoredSession()
    checkSession()
    document.addEventListener('visibilitychange', restoreStoredSession)
    window.addEventListener('online', restoreStoredSession)

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        // Explicit sign-in owns its profile read; auth events only restore existing sessions.
        if (passwordLoginPending.current) return
        const epoch = profileEpoch.current
        setTimeout(() => {
          if (!active || epoch !== profileEpoch.current || passwordLoginPending.current) return
          syncFetchProfile(session)
        }, 0)
      } else {
        if (event === 'SIGNED_OUT') {
          profileEpoch.current++
          clearSession()
        } else if (!passwordLoginPending.current && !storedMemberSession()) clearSession()
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
      document.removeEventListener('visibilitychange', restoreStoredSession)
      window.removeEventListener('online', restoreStoredSession)
    }
  }, [])

  const signIn = async (email, password) => {
    passwordLoginPending.current = true
    const epoch = ++profileEpoch.current
    profileRequest.current = null
    setRestoringSession(false)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) return { error }
      const { data: memberProfile, error: profileError } = await readMemberProfile(data.session)
      if (epoch !== profileEpoch.current) return { profileError: true }
      if (memberProfile?.is_active) profileRequest.current = { token: data.session.access_token, verified: true }
      return { user: data.user, memberProfile, profileError }
    } finally {
      passwordLoginPending.current = false
    }
  }

  const handleLoginSuccess = (authUser, userProfile) => {
    setUser(authUser)
    setProfile(userProfile)
    setRestoringSession(false)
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

  if (loading || (user && profile && hash.startsWith('#/login?') && new URLSearchParams(hash.split('?')[1]).has('return'))) {
    return <PageLoading lang={lang} fullPage />
  }

  return (
    <Suspense fallback={<PageLoading lang={lang} fullPage />}>
      <MemberDomainNotice />
      {restoringSession && sessionSlow && <aside className="member-domain-notice" role="status">
        <span>{lang === 'zh' ? '正在自动恢复登入状态…' : 'Restoring your sign-in…'}</span>
      </aside>}
      {user && profile ? (
        <MemberShell profile={profile} onLogout={handleLogout} lang={lang} setLang={setLang} onProfileUpdate={setProfile} installMenuItem={<MemberInstallMenuItem installState={installState} lang={lang} />} />
      ) : (
        <Login signIn={signIn} onLoginSuccess={handleLoginSuccess} />
      )}
    </Suspense>
  )
}
