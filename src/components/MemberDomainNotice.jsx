import { useEffect, useState } from 'react'
import { ExternalLink, Download } from 'lucide-react'
import { PUBLIC_ORIGIN, SOURCE_ORIGIN } from '../utils/siteOrigins'
import './MemberDomainNotice.css'

export default function MemberDomainNotice() {
  const [install, setInstall] = useState(null)
  const [help, setHelp] = useState(false)
  const [installed, setInstalled] = useState(() => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true)
  useEffect(() => {
    const ready = event => { event.preventDefault(); setInstall(event) }
    const done = () => { setInstalled(true); setInstall(null) }
    window.addEventListener('beforeinstallprompt', ready)
    window.addEventListener('appinstalled', done)
    return () => { window.removeEventListener('beforeinstallprompt', ready); window.removeEventListener('appinstalled', done) }
  }, [])
  if (location.origin === SOURCE_ORIGIN) return <aside className="member-domain-notice" aria-label="会员系统新网址"><span>会员系统已启用 chms1clc.org，旧版 App 暂时保留。</span><a href={`${PUBLIC_ORIGIN}/member#/`} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} />前往新版</a></aside>
  if (location.origin !== PUBLIC_ORIGIN || installed || !location.pathname.startsWith('/member')) return null
  return <aside className="member-domain-notice member-domain-install" aria-label="安装会员系统"><button onClick={async () => {
    if (!install) { setHelp(value => !value); return }
    try { await install.prompt(); await install.userChoice } catch { setHelp(true) } finally { setInstall(null) }
  }}><Download size={18} />安装会员系统</button>{help && <p>iPhone：用 Safari 打开，选择「分享」→「添加到主屏幕」。Android：在浏览器菜单选择「安装应用」或「添加到主屏幕」。新版登入后，请到个人设置重新开启推送；确认新版可用后再移除旧 App。</p>}</aside>
}
