import { useEffect, useRef, useState } from 'react'
import { readPublicSnapshot } from '../utils/publicSnapshotClient.js'
import { momentsAlbumRecords, identifyMoment } from '../utils/momentsAlbum.js'
import './MomentsAlbum.css'
import { normalizeAnnualAlbums } from '../utils/annualAlbumDesign.js'

export default function MomentsAlbum({ title = '精彩瞬间', en = false }) {
  const host = useRef(null)
  const [error,setError] = useState(false)
  const [retry,setRetry] = useState(0)
  const [loading,setLoading] = useState(true)
  useEffect(()=>{
    const element=host.current
    let active=true, runtime, signature='', pending=false
    async function load() {
      if (!active || pending || runtime?.isReading()) return
      pending=true
      try {
        const snapshot=await readPublicSnapshot()
        const records=momentsAlbumRecords(snapshot)
        const themes=normalizeAnnualAlbums(snapshot.settings?.content?.annual_albums)
        const next=JSON.stringify({records,themes})
        if (runtime && next===signature) return
        const [{mountMomentsAlbum}, identified]=await Promise.all([
          import('../moments-album/runtime.js'),
          Promise.all(records.map(record=>identifyMoment(record).catch(()=>null))),
        ])
        if(!active)return
        const available=identified.filter(Boolean)
        if(records.length && !available.length)throw new Error('Album images unavailable')
        runtime?.destroy()
        runtime=mountMomentsAlbum(element,available,themes)
        signature=next;setError(false);setLoading(false)
      } catch {if(active){setError(true);setLoading(false)}}
      finally {pending=false}
    }
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();load()}},{rootMargin:'400px'})
    observer.observe(element)
    const resume=()=>{if(!document.hidden && runtime)load()}
    window.addEventListener('focus',resume)
    document.addEventListener('visibilitychange',resume)
    return ()=>{active=false;observer.disconnect();window.removeEventListener('focus',resume);document.removeEventListener('visibilitychange',resume);runtime?.destroy()}
  },[retry])
  return <section className="blog-public-section blog-moments-section" id="albums" aria-label={title}>
    <h2 className="moments-accessible-title">{title}</h2>
    <div className="moments-album-host" ref={host} />
    {loading && <p className="moments-album-status" role="status">{en?'Loading photo albums…':'正在载入相册…'}</p>}
    {error && <div className="moments-album-status" role="alert"><p>{en?'Photo albums are temporarily unavailable.':'相册暂时未能载入。'}</p><button type="button" onClick={()=>{setError(false);setLoading(true);setRetry(v=>v+1)}}>{en?'Retry':'重试'}</button><a href="/activities">{en?'View activities':'查看活动记录'}</a></div>}
  </section>
}
