export function socialEmbed(value) {
  let url
  try { url = new URL(value) } catch { return null }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
  const host = url.hostname
  const path = url.pathname.replace(/\/$/, '')
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(host)) {
    const match = host === 'youtu.be' ? /^\/([\w-]{11})$/.exec(path) :
      /^\/(?:shorts|live|embed)\/([\w-]{11})$/.exec(path)
    const id = match?.[1] || (host !== 'youtu.be' && path === '/watch' ? url.searchParams.get('v') : '')
    if (/^[\w-]{11}$/.test(id || '')) return {
      platform: 'YouTube', url: 'https://www.youtube.com/watch?v=' + id, src: 'https://www.youtube-nocookie.com/embed/' + id,
    }
  }
  if (['facebook.com', 'www.facebook.com', 'm.facebook.com'].includes(host)) {
    const id = /^\/(?:[^/]+\/)?videos\/(\d+)$/.exec(path)?.[1] ||
      (['/watch', '/video.php'].includes(path) ? url.searchParams.get('v') : '')
    if (/^\d{5,25}$/.test(id || '')) {
      const original = 'https://www.facebook.com/watch/?v=' + id
      return { platform: 'Facebook', url: original, src: 'https://www.facebook.com/plugins/video.php?' + new URLSearchParams({ href: original, show_text: 'false' }) }
    }
  }
  if (['instagram.com', 'www.instagram.com'].includes(host)) {
    const match = /^\/(p|reel|tv)\/([\w-]{5,32})$/.exec(path)
    if (match) {
      const original = 'https://www.instagram.com/' + match[1] + '/' + match[2] + '/'
      return { platform: 'Instagram', url: original, src: original + 'embed/' }
    }
  }
  return null
}
