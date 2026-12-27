import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Images, Play } from 'lucide-react'
import './BlogSocialEmbed.css'

const PREFERENCE = 'clc_instagram_autoload'
const PREFERENCE_CHANGED = 'clc-instagram-preference'

function readPreference() {
  try { return localStorage.getItem(PREFERENCE) === 'allowed' } catch { return false }
}

export default function BlogSocialEmbed({ embed, en, allowAutoLoad = false }) {
  const [loaded, setLoaded] = useState(false)
  const [allowed, setAllowed] = useState(readPreference)
  const [nearby, setNearby] = useState(false)
  const figure = useRef(null)
  const instagram = embed.platform === 'Instagram'
  const canAutoLoad = instagram && allowAutoLoad && typeof IntersectionObserver !== 'undefined' &&
    navigator.globalPrivacyControl !== true && navigator.doNotTrack !== '1'
  useEffect(() => {
    if (!canAutoLoad) return
    const update = () => setAllowed(readPreference())
    window.addEventListener(PREFERENCE_CHANGED, update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener(PREFERENCE_CHANGED, update)
      window.removeEventListener('storage', update)
    }
  }, [canAutoLoad])
  useEffect(() => {
    if (!canAutoLoad || !allowed || nearby) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setNearby(true)
    }, { rootMargin: '240px 0px' })
    observer.observe(figure.current)
    return () => observer.disconnect()
  }, [canAutoLoad, allowed, nearby])
  function toggleAutoLoad() {
    try {
      if (allowed) localStorage.removeItem(PREFERENCE)
      else localStorage.setItem(PREFERENCE, 'allowed')
      window.dispatchEvent(new Event(PREFERENCE_CHANGED))
    } catch { if (!allowed) setLoaded(true) }
  }
  const Icon = instagram ? Images : Play
  const label = en ? `Load ${embed.platform} ${instagram ? 'post' : 'player'}` : `加载 ${embed.platform} ${instagram ? '贴文' : '播放器'}`
  return <figure ref={figure} className={`blog-social-embed${instagram ? ' blog-social-embed-post' : ''}`}>
    {loaded || (canAutoLoad && allowed && nearby) ? <iframe className="blog-social-embed-frame" src={embed.src} title={embed.platform}
      allow={instagram ? undefined : 'encrypted-media; picture-in-picture; fullscreen'}
      allowFullScreen={!instagram} referrerPolicy="strict-origin-when-cross-origin" /> :
      <button className="blog-social-embed-load" type="button" onClick={() => setLoaded(true)}>
        <Icon size={22} aria-hidden="true" />{label}
      </button>}
    <figcaption><a href={embed.url} target="_blank" rel="noopener noreferrer">{en ? `Open on ${embed.platform}` : `在 ${embed.platform} 打开原帖`} <ExternalLink size={14} aria-hidden="true" /></a>
      {canAutoLoad && <label className="blog-social-autoload"><input type="checkbox" checked={allowed} onChange={toggleAutoLoad} />{en ? 'Automatically load Instagram posts' : '以后自动加载 Instagram 贴文'}</label>}
    </figcaption>
  </figure>
}
