import { useEffect, useState } from 'react'
import { isInstalledApp } from './pwaLaunch'
import { PUBLIC_ORIGIN } from './siteOrigins'

export function useMemberInstall() {
  const [install, setInstall] = useState(null)
  const [installed, setInstalled] = useState(isInstalledApp)
  useEffect(() => {
    if (location.origin !== PUBLIC_ORIGIN || !/^\/member\/?$/.test(location.pathname)) return
    const ready = event => { event.preventDefault(); setInstall(event) }
    const done = () => { setInstalled(true); setInstall(null) }
    window.addEventListener('beforeinstallprompt', ready)
    window.addEventListener('appinstalled', done)
    return () => { window.removeEventListener('beforeinstallprompt', ready); window.removeEventListener('appinstalled', done) }
  }, [])
  return { install, setInstall, installed }
}
