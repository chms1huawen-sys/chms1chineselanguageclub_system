import BlogPhotoCrop from '../components/BlogPhotoCrop'
import { signBlogImage } from '../utils/blogImages'
import { uploadBlogPhoto } from '../utils/blogPhotoUpload'
import { uploadBlogAsset, privateR2Image, removeBlogFiles } from '../utils/blogData'
import { r2SitePath } from '../utils/r2Asset.js'
import { cropStyles } from '../utils/photoCrop'
import { useEffect, useState } from 'react'
import { Upload, Image, Trash2, ArrowUp, ArrowDown } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { blogData } from '../utils/blogData'

async function checked(query) {
  const result = await query
  if (result.error) throw result.error
  return result.data
}

export function StudioImage({ path, alt = '', publicAsset = false, crop, ...props }) {
  const [image, setImage] = useState(null)
  useEffect(() => {
    let active = true
    if (!path) return
    const sitePath = r2SitePath(path)
    if (sitePath) {
      privateR2Image('blog-site-media',sitePath).then(({data})=>{if(active)setImage({path,url:data.signedUrl})}).catch(()=>{if(active)setImage(null)})
      return () => { active = false }
    }
    if (/^https?:\/\//.test(path) || /^\/(?!\/)/.test(path)) {
      Promise.resolve().then(() => { if (active) setImage({ path, url: path }) })
    } else if (publicAsset) {
      const { data } = supabase.storage.from('blog-site-media').getPublicUrl(path)
      Promise.resolve().then(() => { if (active) setImage({ path, url: data.publicUrl }) })
    } else {
      signBlogImage(path).then(({ data }) => {
        if (active) setImage({ path, url: data?.signedUrl })
      }).catch(() => { if (active) setImage(null) })
    }
    return () => { active = false }
  }, [path, publicAsset])
  const styles = cropStyles(crop)
  if (styles) return <span style={{ ...styles.frame, ...props.style }}><StudioImage path={path} alt={alt} publicAsset={publicAsset} style={styles.image} /></span>
  return image?.path === path && image.url ? <img src={image.url} alt={alt} loading="lazy" {...props} /> : <span role="img" aria-label={alt}><Image size={28} /></span>
}

export default function StudioMedia({ owner, kind, media, setMedia, changeCover, savedCover, disabled, run, setDirty, en }) {
  const t = (zh, english) => en ? english : zh
  const field = kind === 'album' ? 'album_id' : 'post_id'
  const limit = 300
  const [cropping, setCropping] = useState(null)
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState([])
  const [cleanupWarning, setCleanupWarning] = useState(false)
  const protectedPhoto = item => [item.path, item.original_path, item.display_path].filter(Boolean).some(path =>
    path === savedCover || path === owner.cover_path || JSON.stringify(owner.body_document || {}).includes(path))
  const eligible = media.filter(item => !protectedPhoto(item))
  const marked = eligible.filter(item => selected.includes(item.id))
  async function removeSelected() {
    if (!marked.length || !window.confirm(t(`永久删除所选的 ${marked.length} 张照片？`, `Permanently delete ${marked.length} selected photos?`))) return
    const ids = marked.map(item => item.id)
    setCleanupWarning(false)
    await run(async () => {
      const paths = await checked(blogData.rpc('blog_remove_post_photos', { postId: owner.id, ids }))
      setMedia(items => items.filter(item => !ids.includes(item.id)))
      setSelected([]); setSelecting(false)
      try {
        for (let offset = 0; offset < paths.length; offset += 300) await removeBlogFiles(paths.slice(offset, offset + 300))
      } catch { setCleanupWarning(true) }
    }, t('所选照片已从文章移除。', 'Selected photos were removed from the article.'))
  }
  async function upload(files) {
    await run(async () => {
      if (files.length + media.length > limit) throw new Error(t(`最多 ${limit} 张照片。`, `Maximum ${limit} photos.`))
      const types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
      if (files.some(file => !types[file.type] || file.size > 10 * 1024 * 1024)) throw new Error(t('只支持 JPG、PNG、WEBP，每张最多 10MB。', 'Use JPG, PNG or WEBP, up to 10MB each.'))
      for (const file of files) {
        const paths = await uploadBlogPhoto({ upload: (path, file) => uploadBlogAsset('blog-photos', path, file), remove: removeBlogFiles }, file, owner.id, types[file.type])
        const row = await checked(blogData.from('blog_media').insert({ [field]: owner.id, ...paths, caption: '', position: media.length + files.indexOf(file) }).select().single())
        setMedia(items => [...items, row])
      }
    }, t('照片已上传。', 'Photos uploaded.'))
  }
  function move(index, delta) {
    const next = [...media]
    ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
    setMedia(next); setDirty(true)
  }
  return <section className="bs-section"><div className="bs-section-heading"><h3>{t('照片', 'Photos')} ({media.length}/{limit})</h3><label><Upload size={16} />{t('上传照片', 'Upload photos')}<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={disabled || !owner.id} onChange={e => { const files = Array.from(e.target.files || []); e.target.value = ''; if (files.length) upload(files) }} /></label></div>
    {!owner.id && <p>{t('请先保存内容，再上传照片。', 'Save the record before uploading photos.')}</p>}
    {owner.cover_path && <button type="button" disabled={disabled} onClick={() => changeCover('')}>{t('清除封面', 'Clear cover')}</button>}
    {kind === 'post' && media.length > 0 && <div className="bs-actions">
      <button type="button" aria-pressed={selecting} disabled={disabled} onClick={() => { setSelecting(value => !value); setSelected([]) }}>{selecting ? t('取消选择', 'Cancel selection') : t('选择照片', 'Select photos')}</button>
      {selecting && <><button type="button" disabled={disabled || !eligible.length} onClick={() => setSelected(marked.length === eligible.length ? [] : eligible.map(item => item.id))}>{marked.length && marked.length === eligible.length ? t('取消全选', 'Clear all') : t('全选可删除照片', 'Select all removable photos')}</button><button type="button" className="bs-danger" disabled={disabled || !marked.length} onClick={removeSelected}><Trash2 size={16} />{t('删除已选', 'Delete selected')} ({marked.length})</button></>}
    </div>}
    {selecting && media.length !== eligible.length && <p className="bs-muted">{t('封面或正在正文使用的照片不能删除。请先移除引用并保存文章。', 'Cover or inline photos are protected. Remove their references and save the article first.')}</p>}
    {cleanupWarning && <p role="status">{t('照片已从文章移除，部分储存文件暂未清理。', 'Photos were removed from the article; some storage files could not be cleaned up.')}</p>}
    <div className="bs-media-grid">{media.map((item, index) => <figure key={item.id}>{selecting && <label><input type="checkbox" checked={marked.some(photo => photo.id === item.id)} disabled={disabled || protectedPhoto(item)} onChange={event => setSelected(ids => event.target.checked ? [...ids, item.id] : ids.filter(id => id !== item.id))} />{t("选择照片", "Select photo")} {index + 1}</label>}<StudioImage path={item.path} alt={item.caption} crop={item.crop} style={{ width: '100%', margin: 'auto' }} /><button type="button" disabled={disabled} onClick={() => setCropping(item)}>{t('裁切照片', 'Crop photo')}</button><label>{t('照片说明', 'Caption')}<input disabled={disabled} value={item.caption || ''} onChange={e => { setMedia(items => items.map(m => m.id === item.id ? { ...m, caption: e.target.value } : m)); setDirty(true) }} /></label><div className="bs-actions">
      <button type="button" disabled={disabled} aria-pressed={owner.cover_path === item.path} onClick={() => changeCover(item.path)}>{t('设为封面', 'Set cover')}</button>
      <button type="button" title={t('前移', 'Move up')} disabled={disabled || !index} onClick={() => move(index, -1)}><ArrowUp size={16} /></button><button type="button" title={t('后移', 'Move down')} disabled={disabled || index === media.length - 1} onClick={() => move(index, 1)}><ArrowDown size={16} /></button>
      <button type="button" title={t('删除照片', 'Delete photo')} disabled={disabled || selecting || protectedPhoto(item)} onClick={() => { if (window.confirm(t('永久删除这张照片？', 'Permanently delete this photo?'))) run(async () => { await checked(blogData.from('blog_media').delete().eq('id', item.id).eq(field, owner.id)); setMedia(items => items.filter(m => m.id !== item.id)); await removeBlogFiles([item.path,item.original_path,item.display_path]) }) }}><Trash2 size={16} /></button>
    </div></figure>)}</div>{cropping && <BlogPhotoCrop path={cropping.path} value={cropping.crop} en={en} onClose={() => setCropping(null)} onSave={crop => { setMedia(items => items.map(item => item.id === cropping.id ? { ...item, crop, width_percent: 100 } : item)); setDirty(true) }} />}
  </section>
}
