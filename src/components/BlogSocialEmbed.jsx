import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Images, Play } from 'lucide-react'
import { INSTAGRAM_PREFERENCE_CHANGED, readInstagramPreference } from '../utils/instagramPreference'
import './BlogSocialEmbed.css'

export default function BlogSocialEmbed({ embed, en, allowAutoLoad = false }) {
  const [loaded, setLoaded] = useState(false)
  const [allowed, setAllowed] = useState(readInstagramPreference)
  const [nearby, setNearby] = useState(false)
  const figure = useRef(null)
  const instagram = embed.platform === 'Instagram'
  const canAutoLoad = instagram && allowAutoLoad && typeof IntersectionObserver !== 'undefined' &&
    navigator.globalPrivacyControl !== true && navigator.doNotTrack !== '1'
  useEffect(() => {
    if (!canAutoLoad) return
    const update = () => setAllowed(readInstagramPreference())
    window.addEventListener(INSTAGRAM_PREFERENCE_CHANGED, update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener(INSTAGRAM_PREFERENCE_CHANGED, update)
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
  const Icon = instagram ? Images : Play
  const label = en ? `Load ${embed.platform} ${instagram ? 'post' : 'player'}` : `加载 ${embed.platform} ${instagram ? '贴文' : '播放器'}`
  return <figure ref={figure} className={`blog-social-embed${instagram ? ' blog-social-embed-post' : ''}`}>
    {loaded || (canAutoLoad && allowed && nearby) ? <iframe className="blog-social-embed-frame" src={embed.src} title={embed.platform}
      allow={instagram ? undefined : 'encrypted-media; picture-in-picture; fullscreen'}
      allowFullScreen={!instagram} referrerPolicy="strict-origin-when-cross-origin" /> :
      <button className="blog-social-embed-load" type="button" onClick={() => setLoaded(true)}>
        <Icon size={22} aria-hidden="true" />{label}
      </button>}
    <figcaption><a href={embed.url} target="_blank" rel="noopener noreferrer">{en ? `Open on ${embed.platform}` : `在 ${embed.platform} 打开原帖`} <ExternalLink size={14} aria-hidden="true" /></a></figcaption>
  </figure>
}
