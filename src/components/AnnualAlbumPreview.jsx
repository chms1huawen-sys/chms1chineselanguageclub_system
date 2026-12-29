import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { readPublicSnapshot } from '../utils/publicSnapshotClient.js'
import { momentsAlbumRecords, identifyMoment } from '../utils/momentsAlbum.js'
import { privateR2Image } from '../utils/blogData.js'
import { r2SitePath } from '../utils/r2Asset.js'
import './MomentsAlbum.css'

export default function AnnualAlbumPreview({year,themes,en,onClose}) {
  const host=useRef(null),close=useRef(null)
  const [error,setError]=useState(false),[loading,setLoading]=useState(true)
  useEffect(()=>{
    let active=true,runtime
    const previous=document.activeElement
    close.current?.focus({preventScroll:true})
    async function load(){
      try{
        const snapshot=await readPublicSnapshot()
        const records=(await Promise.all(momentsAlbumRecords(snapshot).filter(record=>Number(record.date.slice(0,4))===Number(year)).map(record=>identifyMoment(record).catch(()=>null)))).filter(Boolean)
        const previewThemes={[year]:themes[year]||{}}
        const assetUrls={}
        for(const value of new Set(Object.values(previewThemes[year]))){
          const path=r2SitePath(value)
          if(path)assetUrls[value]=(await privateR2Image('blog-site-media',path)).data.signedUrl
        }
        const {mountMomentsAlbum}=await import('../moments-album/runtime.js')
        if(!active)return
        runtime=mountMomentsAlbum(host.current,records,previewThemes,{previewYear:Number(year),assetUrls})
        setLoading(false)
      }catch{if(active){setLoading(false);setError(true)}}
    }
    load()
    return()=>{active=false;runtime?.destroy();previous?.focus({preventScroll:true})}
  },[year,themes])
  function keyboard(event){
    if(event.key==='Escape'){
      if(!host.current?.shadowRoot?.querySelector('#stage:not([hidden])')){event.stopPropagation();onClose()}
    }
    if(event.key==='Tab'){
      const dialog=event.currentTarget,shadow=host.current?.shadowRoot
      const controls=[...dialog.querySelectorAll('button,a[href]'),...(shadow?.querySelectorAll('button:not([disabled]),a[href]')||[])].filter(element=>element.getClientRects().length&&!element.closest('[inert]')&&(!element.closest('.leaf')||element.closest('.leaf').classList.contains('--simple')))
      const focused=shadow?.activeElement||document.activeElement,index=controls.indexOf(focused)
      if(event.shiftKey&&index<=0){event.preventDefault();controls.at(-1)?.focus()}
      else if(!event.shiftKey&&index===controls.length-1){event.preventDefault();controls[0]?.focus()}
    }
  }
  return <div className="annual-preview-overlay" role="presentation" onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    <section className="annual-preview-dialog" role="dialog" aria-modal="true" aria-label={(en?'Album preview ':'相册预览 ')+year} onKeyDown={keyboard}>
      <div className="annual-preview-heading"><h2>{year} · {en?'Album preview':'相册预览'}</h2><button ref={close} type="button" aria-label={en?'Close preview':'关闭预览'} onClick={onClose}><X size={20}/></button></div>
      {loading&&<p role="status">{en?'Loading preview…':'正在载入预览…'}</p>}
      {error&&<p role="alert">{en?'Preview unavailable. Your draft is unchanged.':'预览暂时无法载入，草稿未受影响。'}</p>}
      <div className="moments-album-host" ref={host}/>
    </section>
  </div>
}
