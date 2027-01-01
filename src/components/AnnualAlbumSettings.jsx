import { useState } from 'react'
import { Plus, Download, Copy, RotateCcw, Trash2, ImagePlus, Eye } from 'lucide-react'
import AnnualAlbumPreview from './AnnualAlbumPreview.jsx'
import { ANNUAL_ALBUM_PARTS, normalizeAnnualAlbums, validAlbumYear, validateAnnualAlbumFile } from '../utils/annualAlbumDesign.js'
import { annualAlbumPrompt } from '../utils/annualAlbumPrompt.js'
import { StudioImage } from '../pages/BlogStudioMedia.jsx'
import frontTemplate from '../moments-album/templates/front.png'
import spineTemplate from '../moments-album/templates/spine.png'
import leftTemplate from '../moments-album/templates/left.png'
import rightTemplate from '../moments-album/templates/right.png'
import templateGuide from '../moments-album/templates/README.txt?url'
import './AnnualAlbumSettings.css'

const templates = {front:frontTemplate,spine:spineTemplate,left:leftTemplate,right:rightTemplate}
export default function AnnualAlbumSettings({value={},onChange,upload,years=[],en=false}) {
  const t=(zh,english)=>en?english:zh
  const current=Number(new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'Asia/Kuala_Lumpur'}).format(new Date()))
  const [year,setYear]=useState(String(current)),[nextYear,setNextYear]=useState(String(current+1)),[error,setError]=useState(''),[pending,setPending]=useState(false)
  const [preview,setPreview]=useState(null)
  const [copied,setCopied]=useState('')
  const designs=normalizeAnnualAlbums(value),design=designs[year]||{}
  const options=[...new Set([String(current),year,...years.map(String),...Object.keys(designs)])].filter(validAlbumYear).sort((a,b)=>Number(b)-Number(a))
  const previous=Object.keys(designs).filter(y=>Number(y)<Number(year)&&Object.keys(designs[y]).length).sort((a,b)=>Number(b)-Number(a))[0]
  const change=(part,path)=>{const next={...design};if(path)next[part]=path;else delete next[part];onChange({...designs,[year]:next})}
  async function copyPrompt(part){
    setError('');setCopied('')
    try{await navigator.clipboard.writeText(annualAlbumPrompt(part,year));setCopied(part)}
    catch{setError(t('无法复制，请允许浏览器访问剪贴板后重试。','Clipboard unavailable. Allow clipboard access and retry.'))}
  }
  async function choose(file,part){
    if(!file)return
    setPending(true);setError('')
    try{await validateAnnualAlbumFile(file,part,en);const result=await upload(file,path=>change(part,path),{preserveDimensions:true});if(result===false)setError(t('上传未完成，原来的设计已保留，请重试。','Upload did not complete. The previous artwork is unchanged; retry.'))}
    catch(err){setError(err.message)}finally{setPending(false)}
  }
  return <section className="bs-section annual-album-settings" aria-labelledby="annual-album-heading">
    <h2 id="annual-album-heading">{t('年度相册设计','Annual album designs')}</h2>
    <a className="annual-template-guide" href={templateGuide} download="album-design-guide.txt"><Download size={16}/>{t('模板设计规范','Template specifications')}</a>
    <fieldset disabled={pending}>
      <div className="annual-year-toolbar">
        <label>{t('设计年份','Design year')}<select aria-label={t('设计年份','Design year')} value={year} onChange={e=>{setYear(e.target.value);setError('')}}>{options.map(y=><option key={y}>{y}</option>)}</select></label>
        <label>{t('新增年份','New year')}<input type="number" min="1975" max="2200" step="1" value={nextYear} onChange={e=>setNextYear(e.target.value)} /></label>
        <button type="button" onClick={()=>{if(!validAlbumYear(nextYear)){setError(t('年份须为 1975–2200。','Use a year from 1975 to 2200.'));return}onChange({...designs,[nextYear]:designs[nextYear]||{}});setYear(nextYear);setError('')}}><Plus size={17}/>{t('添加年份','Add year')}</button>
        <button type="button" disabled={!previous} title={previous?t('复制 '+previous+' 年的素材','Copy '+previous+' artwork'):t('尚无可沿用的较早设计','No earlier custom design')} onClick={()=>{if(Object.keys(design).length&&!window.confirm(t('替换该年度目前的设计？','Replace this year’s current artwork?')))return;onChange({...designs,[year]:{...designs[previous]}})}}><Copy size={17}/>{t('沿用上一年设计','Copy previous design')}</button>
        <button type="button" disabled={!Object.keys(design).length} onClick={()=>{if(window.confirm(t('恢复该年度默认设计？','Restore this year’s default artwork?')))onChange({...designs,[year]:{}})}}><RotateCcw size={17}/>{t('恢复默认','Restore default')}</button>
        <button type="button" onClick={()=>setPreview({year,themes:designs})}><Eye size={17}/>{t('预览该年度','Preview year')}</button>
      </div>
      {error&&<p className="bs-alert bs-error" role="alert">{error}</p>}
      {pending&&<p role="status">{t('正在检查并上传设计…','Checking and uploading artwork…')}</p>}
      {copied&&<p role="status">{t(ANNUAL_ALBUM_PARTS[copied].zh+' Prompt 已复制','Design prompt copied')}</p>}
      <div className="annual-design-assets">{Object.entries(ANNUAL_ALBUM_PARTS).map(([part,spec])=><article className="annual-design-asset" key={part}>
        <div className="annual-asset-heading"><h3>{t(spec.zh,spec.en)}</h3><span>{spec.width*(part==='front'?2:1)} × {spec.height*(part==='front'?2:1)} px{part==='front'?t('（建议）',' (recommended)'):''}</span></div>
        <p className="annual-asset-spec">{part==='front'?t('建议上传 1570 × 1660 px PNG，设计铺满画布，四周不要额外留白。','Upload a 1570 × 1660 px PNG; fill the canvas without extra margins.'):spec.width*2+' × '+spec.height*2+' px'+t('（高清）。',' (2x).')}{t(' PNG / JPG / WEBP，最大 10MB。',' PNG / JPG / WEBP, up to 10MB.')}</p>
        <p className="annual-asset-spec">{part==='front'?t('文字仅限 PHOTO ALBUM、年份和主题。','Text: PHOTO ALBUM, year and theme only.'):part==='spine'?t('文字仅限年份和主题；将另外提供的卡通图片放在年份上方。','Text: year and theme only; place the supplied cartoon above the year.'):t('覆盖完整书页；为卡通退出、页眉、月份导航和照片预留空间。','Full-page artwork; reserve space for the cartoon exit, header, months and photos.')}</p>
        {part==='front'&&<p className="annual-asset-spec">{t('兼容旧版 972 × 910 / 1944 × 1820 px，按原比例显示；新设计请使用统一尺寸。','Legacy 972 × 910 / 1944 × 1820 px covers keep their original proportions. Use the unified size for new designs.')}</p>}
        <div className="annual-asset-preview" data-part={part}>{design[part]?<div className="annual-artwork" data-part={part} style={{'--art-ratio':spec.width/spec.height}}><StudioImage path={design[part]} publicAsset alt={year+' '+t(spec.zh,spec.en)} loading="eager" width={spec.width} height={spec.height}/></div>:<span className="bs-muted">{t('默认设计','Default artwork')}</span>}</div>
        <label className="annual-asset-upload"><span><ImagePlus size={16}/>{design[part]?t('替换图片','Replace image'):t('上传图片','Upload image')}</span><input type="file" aria-label={year+' '+t(spec.zh,spec.en)} accept="image/png,image/jpeg,image/webp" onChange={e=>{choose(e.target.files?.[0],part);e.target.value=''}}/></label>
        <div className="annual-asset-actions"><a href={templates[part]} download={'album-'+part+'-'+spec.width*(part==='front'?2:1)+'x'+spec.height*(part==='front'?2:1)+'.png'}><Download size={16}/>{t('PNG 尺寸模板','PNG template')}</a><button type="button" aria-label={t('复制'+spec.zh+' Prompt','Copy '+spec.en+' prompt')} title={t('复制'+spec.zh+' Prompt','Copy '+spec.en+' prompt')} onClick={()=>copyPrompt(part)}><Copy size={17}/></button><button type="button" disabled={!design[part]} aria-label={t('移除'+spec.zh,'Remove '+spec.en)} title={t('恢复此部分默认设计','Restore default for this part')} onClick={()=>change(part,'')}><Trash2 size={17}/></button></div>
      </article>)}</div>
    </fieldset>
    {preview&&<AnnualAlbumPreview {...preview} en={en} onClose={()=>setPreview(null)}/>}
  </section>
}
