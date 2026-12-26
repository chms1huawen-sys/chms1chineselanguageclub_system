import { useState } from 'react'
import { ExternalLink, Images, Play } from 'lucide-react'
import './BlogSocialEmbed.css'

export default function BlogSocialEmbed({ embed, en }) {
  const [loaded, setLoaded] = useState(false)
  const instagram = embed.platform === 'Instagram'
  const Icon = instagram ? Images : Play
  const label = en ? `Load ${embed.platform} ${instagram ? 'post' : 'player'}` : `加载 ${embed.platform} ${instagram ? '贴文' : '播放器'}`
  return <figure className={`blog-social-embed${instagram ? ' blog-social-embed-post' : ''}`}>
    {loaded ? <iframe className="blog-social-embed-frame" src={embed.src} title={embed.platform}
      allow={instagram ? undefined : 'encrypted-media; picture-in-picture; fullscreen'}
      allowFullScreen={!instagram} referrerPolicy="strict-origin-when-cross-origin" /> :
      <button className="blog-social-embed-load" type="button" onClick={() => setLoaded(true)}>
        <Icon size={22} aria-hidden="true" />{label}
      </button>}
    <figcaption><a href={embed.url} target="_blank" rel="noopener noreferrer">{en ? `Open on ${embed.platform}` : `在 ${embed.platform} 打开原帖`} <ExternalLink size={14} aria-hidden="true" /></a></figcaption>
  </figure>
}
