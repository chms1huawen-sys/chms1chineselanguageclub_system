import { useEffect, useState } from 'react'
import { loginPresentation } from '../utils/loginPresentation'
import { PUBLIC_ORIGIN } from '../utils/siteOrigins.js'
import LoginPhoto from '../components/LoginPhoto'
import { supabase } from '../supabaseClient'
import { MEMBER_PROFILE_FIELDS } from '../utils/memberProfile'
import { authErrorMessage } from '../utils/authErrorMessage'
import { readLoginProfile } from '../utils/memberLoginTimeout'
import { Globe, ShieldAlert } from 'lucide-react'
import './MemberUi.css'

const TRANSLATIONS = {
  zh: {
    title: '古晋一中华文学会会员系统',
    subtitle: '华文学会内部管理平台',
    email: '电子邮箱',
    emailPlaceholder: '请输入电子邮箱',
    password: '登录密码',
    passwordPlaceholder: '请输入密码',
    login: '立即登录',
    loggingIn: '正在登录...',
    errorTitle: '登录失败',
    invalidCreds: '邮箱或密码不正确，请重新输入。',
    installNotice: '请依据主席及老师给予的账号及密码登入。',
    footer: '古晋一中华文学会会员系统'
  },
  en: {
    title: 'CLC_sys',
    subtitle: 'Internal Management & Task Reminder Platform',
    email: 'Email Address',
    emailPlaceholder: 'Enter your email',
    password: 'Password',
    passwordPlaceholder: 'Enter your password',
    login: 'Sign In',
    loggingIn: 'Signing in...',
    errorTitle: 'Sign In Failed',
    invalidCreds: 'Incorrect email or password. Please try again.',
    installNotice: 'Please log in with the account and password given by the president and teachers.',
    footer: 'CLC_sys'
  }
}

export default function Login({ onLoginSuccess }) {
  const [lang, setLang] = useState('zh')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const [presentation, setPresentation] = useState(() => loginPresentation())
  useEffect(() => {
    let active = true
    async function loadPresentation() {
      try {
        const response = await fetch(PUBLIC_ORIGIN+'/api/blog-login-settings',{signal:AbortSignal.timeout(8000)})
        if (response.ok) {
          const result = await response.json()
          if (active) setPresentation(loginPresentation(result.data))
          return
        }
        const {data,error} = await supabase.from('blog_settings').select('content').eq('id',1).single()
        if (active && !error && data) setPresentation(loginPresentation(data.content?.member_login))
      } catch { /* Keep built-in login presentation available during a source outage. */ }
    }
    loadPresentation()
    return () => { active = false }
  }, [])
  const en = lang === 'en'
  const t = { ...TRANSLATIONS[lang], ...Object.fromEntries(['title', 'subtitle', 'footer'].map(key => [key, presentation[en ? `${key}_en` : key]])) }

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })

      if (error) {
        setErrorMsg(error.name === 'AuthRetryableFetchError' || error.name === 'TimeoutError'
          ? (en ? 'Password verification could not reach the server. Check your connection and try again.' : '密码验证未能连接服务器，请检查网络后重试。')
          : authErrorMessage(error, lang))
        return
      }

      const { data: profile, error: profileError } = await readLoginProfile(supabase
        .from('users')
        .select(MEMBER_PROFILE_FIELDS)
        .eq('id', data.user.id))

      if (profileError || !profile) {
        setErrorMsg(en ? 'Could not load your member profile. Try again or contact an administrator.' : '未能读取会员资料，请重试；若持续发生，请联系管理员。')
        return
      }

      if (!profile.is_active) {
        setErrorMsg(lang === 'zh' ? '该账号已被停用，无法登录。' : 'This account has been deactivated.')
        await supabase.auth.signOut()
        return
      }

      onLoginSuccess(data.user, profile)
    } catch (err) {
      setErrorMsg(err.message === 'LOGIN_PROFILE_TIMEOUT'
        ? (en ? 'Loading your member profile timed out. Please try again.' : '读取会员资料超时，请重试。')
        : authErrorMessage(err, lang))
    } finally {
      setLoading(false)
    }
  }

  const toggleLanguage = () => setLang(prev => prev === 'zh' ? 'en' : 'zh')

  return (
    <div
      className="member-ui relative min-h-screen flex items-center justify-center px-4 py-8 overflow-hidden"
      style={{ background: '#e0f1ff', fontFamily: "'Outfit', 'Noto Sans SC', system-ui, sans-serif" }}>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(224, 241, 255, 0.90) 0%, rgba(240, 247, 255, 0.78) 48%, rgba(255, 233, 240, 0.78) 100%)' }} />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 18% 18%, rgba(149,203,255,0.45), transparent 34%), radial-gradient(circle at 82% 80%, rgba(255,179,198,0.38), transparent 30%)' }} />
      <div className="login-symbol-field" aria-hidden="true">
        <span className="login-symbol login-symbol-1">✦</span>
        <span className="login-symbol login-symbol-2">✧</span>
        <span className="login-symbol login-symbol-3">✶</span>
        <span className="login-symbol login-symbol-4">＋</span>
        <span className="login-symbol login-symbol-5">✦</span>
        <span className="login-symbol login-symbol-6">✧</span>
        <span className="login-dot login-dot-1" />
        <span className="login-dot login-dot-2" />
        <span className="login-dot login-dot-3" />
      </div>
      <div
        className="relative z-10 w-full max-w-6xl min-h-[680px] md:min-h-[760px] grid grid-cols-1 md:grid-cols-[1fr_440px] overflow-hidden rounded-3xl"
        style={{ boxShadow: '0 18px 56px rgba(90, 149, 202, 0.24)' }}>
        <div className="hidden md:flex relative overflow-hidden items-stretch"
          style={{ background: 'linear-gradient(135deg, #dff1ff 0%, #f0f7ff 48%, #ffe9f0 100%)' }}>
          <div className="relative w-full overflow-hidden flex items-center justify-center">
            {presentation.slides.map((photo, index) => (
              <div key={`${index}-${photo.path}`} className={`login-carousel-slide login-carousel-slide-${index + 1}`}>
                <LoginPhoto slide={photo} en={en} className={`login-photo-pan login-photo-pan-${index + 1}`} />
                <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.04), rgba(41,95,150,0.32))' }} />
                <div className="absolute left-6 right-6 bottom-6 z-20 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.18em]" style={{ color: 'white', textShadow: '0 2px 8px rgba(34,91,145,0.88)' }}>
                      {photo[en ? 'eyebrow_en' : 'eyebrow']}
                    </p>
                    <p className="text-2xl font-black mt-1 leading-tight" style={{ color: 'white', textShadow: '0 2px 12px rgba(34,91,145,0.88)' }}>
                      {photo[en ? 'title_en' : 'title']}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    {presentation.slides.map((_, dotIndex) => (
                      <span key={dotIndex} className={`w-2 h-2 rounded-full login-carousel-dot login-carousel-dot-${dotIndex + 1}`} />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex flex-col justify-center px-6 py-8 md:px-10 md:py-12 bg-white/94 backdrop-blur-sm rounded-3xl md:rounded-l-none"
          style={{ border: '1.5px solid rgba(224, 241, 255, 0.95)' }}>
          <button
            onClick={toggleLanguage}
            className="absolute top-5 right-5 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold transition cursor-pointer"
            style={{ background: '#f0f7ff', border: '1.5px solid #e0f1ff', color: '#244c67' }}>
            <Globe size={14} style={{ color: '#95CBFF' }} />
            {lang === 'zh' ? '英文' : '中文'}
          </button>

          <div className="text-center mb-8">
            <div
              className="inline-flex items-center justify-center w-24 h-24 rounded-full mb-5 overflow-hidden"
              style={{ boxShadow: '0 8px 24px rgba(149, 203, 255, 0.28)' }}>
              <img src="/logo-192.png" alt="CLC_sys" className="w-full h-full object-cover rounded-full" />
            </div>
            <h1 className="text-2xl font-black mb-2" style={{ color: '#1a1a1a', textWrap: 'balance' }}>{t.title}</h1>
            <p className="text-sm md:text-base font-semibold" style={{ color: '#7b8498' }}>{t.subtitle}</p>
            <div className="w-full h-px mt-7" style={{ background: '#e5e7eb' }} />
          </div>

          {errorMsg && (
            <div
              className="flex items-start gap-2.5 p-3.5 mb-6 rounded-2xl text-sm"
              style={{ background: '#fee2e2', border: '1.5px solid #fca5a5', color: '#dc2626' }}>
              <ShieldAlert size={18} style={{ color: '#ef4444', flexShrink: 0, marginTop: 2 }} />
              <div>
                <p className="font-bold">{t.errorTitle}</p>
                <p className="text-xs mt-0.5" style={{ color: '#b91c1c' }}>{errorMsg}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label htmlFor="member-email" className="block text-xs font-black mb-2" style={{ color: '#526779' }}>{t.email}</label>
              <input
                type="email"
                id="member-email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
                className="w-full px-4 py-3 rounded-2xl text-sm font-semibold transition outline-none"
                style={{ background: '#f0f7ff', border: '1.5px solid #95CBFF', color: '#1a1a1a' }}
                onFocus={e => e.target.style.border = '1.5px solid #6db8ff'}
                onBlur={e => e.target.style.border = '1.5px solid #95CBFF'}
              />
            </div>

            <div>
              <label htmlFor="member-password" className="block text-xs font-black mb-2" style={{ color: '#526779' }}>{t.password}</label>
              <input
                type="password"
                id="member-password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.passwordPlaceholder}
                className="w-full px-4 py-3 rounded-2xl text-sm font-semibold transition outline-none"
                style={{ background: '#f0f7ff', border: '1.5px solid #95CBFF', color: '#1a1a1a' }}
                onFocus={e => e.target.style.border = '1.5px solid #6db8ff'}
                onBlur={e => e.target.style.border = '1.5px solid #95CBFF'}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-4 px-4 rounded-2xl text-white font-black text-base transition cursor-pointer mt-7"
              style={{
                background: loading ? '#b8deff' : '#95CBFF',
                color: '#244c67',
                boxShadow: '0 10px 26px rgba(149, 203, 255, 0.38)',
                opacity: loading ? 0.7 : 1
              }}>
              {loading ? t.loggingIn : t.login}
            </button>
          </form>

          <div className="mt-7 text-center text-xs px-4 leading-relaxed font-semibold" style={{ color: '#6b7280' }}>
            {t.installNotice}
          </div>

          <div className="w-full h-px mt-7" style={{ background: '#e5e7eb' }} />
          <div className="mt-5 text-center text-xs font-bold" style={{ color: '#526779' }}>
            {t.footer}
          </div>
        </div>
      </div>
    </div>
  )
}
