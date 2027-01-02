import { useState } from 'react'
import { ExternalLink, Download } from 'lucide-react'
import { PUBLIC_ORIGIN, SOURCE_ORIGIN } from '../utils/siteOrigins'
import './MemberDomainNotice.css'

export default function MemberDomainNotice() {
  if (location.origin !== SOURCE_ORIGIN) return null
  return <aside className="member-domain-notice" aria-label="会员系统新网址"><span>会员系统已启用 chms1clc.org，旧版 App 暂时保留。</span><a href={`${PUBLIC_ORIGIN}/member-install.html`} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} />前往新版</a></aside>
}

export function MemberInstallMenuItem({ installState, lang }) {
  const [help, setHelp] = useState(false)
  const { install, setInstall, installed } = installState
  const zh = lang === 'zh'
  if (location.origin !== PUBLIC_ORIGIN || installed) return null
  return <div className="member-domain-install"><button type="button" aria-expanded={help} onClick={async () => {
    if (!install) { setHelp(value => !value); return }
    try { await install.prompt(); await install.userChoice } catch { setHelp(true) } finally { setInstall(null) }
  }}><Download size={18} aria-hidden="true" />{zh ? '安装会员系统' : 'Install member app'}</button>{help && <p>{zh ? 'iPhone：在 Safari 选择「分享」→「添加到主屏幕」。Android：在浏览器菜单选择「安装应用」或「添加到主屏幕」。' : 'iPhone: in Safari, choose Share, then Add to Home Screen. Android: open the browser menu and choose Install app or Add to Home screen.'}</p>}</div>
}
