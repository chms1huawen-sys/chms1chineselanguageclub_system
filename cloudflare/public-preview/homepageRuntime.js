// Public snapshots can outlive a frontend deployment. Public routes must share
// one release so client-side navigation cannot restore an obsolete homepage.
export function homepageRuntime(html, template) {
  const tags = template.match(/<script\b[^>]*\btype="module"[^>]*>[\s\S]*?<\/script>|<link\b[^>]*>/g) || []
  const assets = tags.filter(tag => /(?:src|href)="\/assets\/[a-zA-Z0-9_.-]+\.(?:js|css)"/.test(tag))
  if (!assets.some(tag => tag.startsWith('<script'))) throw new Error('Public homepage runtime unavailable')
  const oldAsset = tag => /(?:src|href)="(?:https:\/\/[^/"\s]+)?\/assets\/[a-zA-Z0-9_.-]+\.(?:js|css)"/.test(tag) ? '' : tag
  return html.replace(/<script\b[^>]*\btype="module"[^>]*>[\s\S]*?<\/script>|<link\b[^>]*>/g, oldAsset)
    .replace(/<section\b(?=[^>]*\bid="albums")[^>]*>[\s\S]*?<\/section>/g,
      '<section class="blog-public-section blog-moments-section" id="albums" aria-label="精彩瞬间"><div class="moments-album-host" aria-hidden="true"></div><p role="status">正在载入相册…</p></section>')
    .replace('</head>', '<meta name="public-home-runtime" content="album-v1">' + assets.join('') + '</head>')
}
