import { blogMediaUrl } from './blogMediaUrl.js'

export function momentsAlbumRecords(snapshot) {
  if (!Array.isArray(snapshot?.posts) || !Array.isArray(snapshot?.media)) return []
  return snapshot.posts.filter(post => post.status === 'published' && !post.deleted_at && post.content_type === 'event' && post.show_in_moments !== false)
    .sort((a, b) => String(a.event_date || a.published_at || '').localeCompare(String(b.event_date || b.published_at || '')) || String(a.id).localeCompare(String(b.id)))
    .flatMap(post => {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug || '')) return []
      const first = snapshot.media.filter(row => row.post_id === post.id).sort((a,b) => (a.position || 0) - (b.position || 0) || String(a.id).localeCompare(String(b.id)))[0]
      const path = first?.display_path || first?.path || post.cover_path
      if (typeof path !== 'string' || !path || /^\s*(?:javascript|data|blob):/i.test(path) || path.startsWith('//') || path.includes('\\')) return []
      const date = post.event_date || post.published_at?.slice(0,10) || (post.content_year ? post.content_year+'-01' : '')
      if (!/^\d{4}-\d{2}(?:-\d{2})?$/.test(date)) return []
      return [{ id: post.id, chapter: post.id, title: String(post.title || '').replaceAll('~','').trim(), date, url:'/blog/'+post.slug, src:blogMediaUrl(path) }]
    })
}

export async function identifyMoment(record, ImageClass = Image) {
  const image = new ImageClass()
  image.decoding = 'async'
  image.src = record.src
  await image.decode()
  const width=image.naturalWidth, height=image.naturalHeight
  if (!width || !height) throw new Error('Moment image unavailable')
  return {...record,width,height,orientation:Math.abs(width/height-1)<.05?'square':width>height?'landscape':'portrait'}
}
