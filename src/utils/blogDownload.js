export function originalAlbumUrl(value) {
  if (typeof value !== 'string') return null
  const url = value.trim()
  return /^https:\/\/drive\.google\.com\/(?:drive\/folders\/|file\/d\/)[A-Za-z0-9_-]+(?:[/?#].*)?$/.test(url) ? url : null
}
export function showOriginalAlbum(post, activeMember, download, visibleLinks) {
  return post?.content_type === 'event' &&
    (activeMember ? !!originalAlbumUrl(download) : post.has_original_album === true) &&
    !visibleLinks.some(link => ['drive', 'download'].includes(link.type))
}
