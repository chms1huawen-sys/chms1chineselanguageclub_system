import { useEffect, useState } from 'react'
import { isInstalledApp } from './pwaLaunch'
import { PUBLIC_ORIGIN } from './siteOrigins'

export function useMemberInstall() {
  const [install, setInstall] = useState(()=>location.origin===PUBLIC_ORIGIN?window.clcMemberInstallPrompt||null:null)
  const [installed, setInstalled] = useState(isInstalledApp)
  useEffect(() => {
    if (location.origin !== PUBLIC_ORIGIN || !/^\/member\/?$/.test(location.pathname)) return
    const ready = event => { event.preventDefault(); setInstall(event) }
    const done = () => { setInstalled(true); setInstall(null) }
    const consumed = () => setInstall(null)
    window.addEventListener('beforeinstallprompt', ready)
    window.addEventListener('appinstalled', done)
    window.addEventListener('member-install-consumed', consumed)
    return () => { window.removeEventListener('beforeinstallprompt', ready); window.removeEventListener('appinstalled', done);window.removeEventListener('member-install-consumed', consumed) }
  }, [])
  return { install, setInstall, installed }
}
