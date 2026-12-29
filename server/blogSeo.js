import { cropStyles } from '../src/utils/photoCrop.js'
import { createElement } from 'react'
import process from 'node:process'
import { renderToStaticMarkup } from 'react-dom/server'
import { richBody, photoWidth, galleryPreview } from '../src/utils/blogRichText.js'
import { heroSlides, submissionNote, publicationYear } from '../src/utils/blogPresentation.js'
import { safePublicLink } from '../src/utils/blogContent.js'
import { publicBlogSettings, publicBlogArticle } from '../src/utils/blogBootstrap.js'
import { compareStories, featuredStories, HOME_STORY_COUNT, STORY_PAGE_SIZE } from '../src/utils/blogFeed.js'
import { safeSocialLink } from '../src/utils/socialLink.js'
import { siteName, brandedSettings, pageTitle, HOME_SEARCH_DESCRIPTION } from '../src/utils/siteBrand.js'
import { blogMediaUrl } from '../src/utils/blogMediaUrl.js'
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export const siteOrigin = env => new URL(env.BLOG_SITE_URL || 'https://chms1chineselanguageclubsystem.vercel.app').origin
const safeHref = url => typeof url === 'string' && /^https?:\/\//.test(url) ? url : ''

export function articleDescription(post) {
  if (!post) return ''
  const clean = text => String(text || '').replace(/\s+/g, ' ').trim()
  if (clean(post.summary)) return clean(post.summary).slice(0, 300)
  let count = 0
  const text = (node, depth = 0) => {
    if (!node || depth > 40 || ++count > 20000) return ''
    if (node.type === 'text') return String(node.text || '')
    const result = (Array.isArray(node.content) ? node.content : []).map(child => text(child, depth + 1)).join('')
    return result + (['paragraph', 'heading', 'hardBreak'].includes(node.type) ? ' ' : '')
  }
  return clean(post.body_document?.type === 'doc' ? text(post.body_document) : post.body).slice(0, 300)
}

export function renderBlogHtml(template, site, posts, media, slug, origin, view = 'home', links = [], search = '', browseAll = false, homeContent = {}) {
  site = brandedSettings(site)
  const name = siteName(site)
  const searching = !!search || browseAll
  const e = escapeHtml
  const bootstrap = '<script id="blog-site-settings" type="application/json">' + JSON.stringify(publicBlogSettings(site)).replace(/</g, '\\u003c') + '</script>'
  const post = slug ? posts[0] : null
  const names = { home: '首页', literature: '文学角落', activities: '活动记录', bookroom: '书坊', news: '学会资讯', about: '关于我们' }
  const title = view === 'home' && !slug && !searching ? name : pageTitle(searching ? (search ? `搜索结果: ${search}` : '全部内容') : slug ? (post?.title || '文章不存在') : names[view], site)
  const description = (view === 'home' && !slug && !searching ? HOME_SEARCH_DESCRIPTION : articleDescription(post) || site.intro || '').slice(0, 300)
  const canonical = origin + (slug ? `/blog/${encodeURIComponent(slug)}` : view === 'home' ? '/' : `/${view}`)
  const photoUrl = path => {
    const gateway = blogMediaUrl(path, process.env.VITE_SUPABASE_URL)
    return gateway.startsWith('/api/blog-media?') ? origin + gateway : safeHref(path) || (path?.startsWith('/') && !path.startsWith('//') ? origin + path : `${origin}/api/blog-media?path=${encodeURIComponent(path || '')}`)
  }
  const slide = heroSlides(site)[0]
  const cover = post?.cover_path || slide?.path || site.hero_path
  const image = cover ? `<meta property="og:image" content="${e(photoUrl(cover))}"><meta property="og:image:alt" content="${e(post?.title || name)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${e(photoUrl(cover))}">` : ''
  const structured = post
    ? { '@context': 'https://schema.org', '@type': post.content_type === 'publication' ? 'Book' : 'BlogPosting', ...(post.content_type === 'publication' ? { name: post.title, isbn: post.book_details?.isbn || undefined } : {}), headline: post.title, description, datePublished: post.published_at, dateModified: post.updated_at, mainEntityOfPage: canonical, image: cover ? photoUrl(cover) : undefined, author: { '@type': (post.author || post.book_details?.author) ? 'Person' : 'Organization', name: post.author || post.book_details?.author || site.title } }
    : { '@context': 'https://schema.org', '@type': 'Organization', name, alternateName: site.title, url: origin + '/', description }
  const website = view === 'home' && !slug ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name, alternateName: site.title, url: origin + '/' }).replace(/</g, '\\u003c')}</script>` : ''
  const metadata = `${searching ? '<meta name="robots" content="noindex,follow">' : ''}<title>${e(title)}</title><meta name="description" content="${e(description)}"><link rel="canonical" href="${e(canonical)}"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:url" content="${e(canonical)}"><meta property="og:type" content="${post ? 'article' : 'website'}">${image}<script type="application/ld+json">${JSON.stringify(structured).replace(/</g, '\\u003c')}</script>`
  const nav = `<header class="blog-nav"><a class="blog-brand" href="/"><img src="/logo-192.png" alt=""><span>${e(site.title)}<small>${e(site.subtitle)}</small></span></a><nav>${Object.entries(names).map(([key, name]) => `<a href="${key === 'home' ? '/' : '/' + key}">${name}</a>`).join('')}<a href="/member#/login">会员登入</a></nav><form class="blog-global-search" role="search" action="/" method="get"><input name="q" type="search" maxlength="200" required aria-label="搜索公开文章和书籍" value="${e(search)}" placeholder="搜索文章、书籍"><button type="submit">搜索</button></form></header>`
  const paragraphs = text => String(text || '').split(/\n\s*\n/).map(p => `<p>${e(p)}</p>`).join('')
  const picture = (path, alt, css = '') => renderToStaticMarkup(photoElement(path, alt, css))
  function photoElement(path, alt, css = '') {
    const styles = cropStyles(media.find(photo => photo.path === path)?.crop)
    const img = createElement('img', { src: photoUrl(path), alt, loading: 'lazy', className: styles ? undefined : css, style: styles?.image })
    return styles ? createElement('span', { className: css, style: styles.frame }, img) : img
  }
  const socials = values => (Array.isArray(values) ? values : []).filter(link => link && link.enabled !== false && link.label && safeSocialLink(link.url, link.platform)).map(link => `<a href="${e(safeSocialLink(link.url, link.platform))}"${link.platform === 'email' ? '' : ' target="_blank"'} rel="noopener noreferrer">${e(link.label)}</a>`).join(' ')
  const purchase = (details = {}) => {
    const valid = (Array.isArray(details.purchase_links) ? details.purchase_links : []).filter(link => link && link.enabled !== false && link.label && safeSocialLink(link.url, link.platform))
    if (!valid.length) return ''
    const label = e(details.purchase_label?.trim() || '联系购买')
    return valid.length === 1 ? `<a class="blog-purchase-button" href="${e(safeSocialLink(valid[0].url, valid[0].platform))}"${valid[0].platform === 'email' ? '' : ' target="_blank"'} rel="noopener noreferrer">${label}</a>` : `<details class="blog-purchase"><summary class="blog-purchase-button">${label}</summary><div class="blog-purchase-options">${socials(valid)}</div></details>`
  }
  const book = post?.content_type === 'publication' ? `<section class="blog-book-details"><dl>${[['author','作者'],['price','价格'],['published_on','出版日期'],['pages','页数'],['isbn','ISBN']].filter(([key]) => post.book_details?.[key]).map(([key,label]) => `<div><dt>${label}</dt><dd>${e(post.book_details[key])}</dd></div>`).join('')}</dl>${purchase(post.book_details)}${post.book_details?.author_bio ? `<h2>作者介绍</h2><p>${e(post.book_details.author_bio)}</p>` : ''}</section>` : ''
  const contactLinks = socials(site.content?.social_links)
  const contacts = view === 'about' && contactLinks ? `<section class="blog-about-contact" aria-label="联系我们"><h2>联系我们</h2><div class="blog-social-links">${contactLinks}</div></section>` : ''
  const about = `<section class="blog-about"><h2>${e(site.content?.about_title || '关于华文学会')}</h2><div>${site.content?.about_image ? picture(site.content.about_image, site.title) : ''}${paragraphs(view === 'about' ? site.about : (site.content?.about_notes ?? site.about))}${contacts}</div></section>`
  let body
  if (post) {
    const gallery = galleryPreview(media, post.cover_path)
    const coverPhoto = media.find(photo => photo.path === post.cover_path)
    body = `<main class="blog-main"><article class="blog-article">
      <header><h1>${e(post.title)}</h1>
        ${post.author ? `<p class="blog-article-author"><span>作者</span><strong>${e(post.author)}</strong></p>` : ''}
        <div class="blog-article-dates">${post.published_at ? `<span>发布于：<time datetime="${e(post.published_at)}">${e(post.published_at.slice(0, 10))}</time></span>` : ''}${post.event_date ? `<span>活动日期：<time datetime="${e(post.event_date)}">${e(post.event_date)}</time></span>` : ''}${post.location ? `<span>地点：${e(post.location)}</span>` : ''}</div>
        ${post.summary ? `<div class="blog-article-summary"><span>内容摘要</span><p>${e(post.summary)}</p></div>` : ''}
        ${post.credit ? `<p class="blog-credit">${e(post.credit)}</p>` : ''}
      </header>
      ${post.cover_path ? `<figure class="blog-cover-figure" style="width:${photoWidth(coverPhoto?.width_percent)}%">${picture(post.cover_path, post.title, 'blog-article-cover')}<figcaption>${e(coverPhoto?.caption || post.credit || post.title)}</figcaption></figure>` : ''}
      ${book}<div class="blog-prose">${renderToStaticMarkup(richBody(post.body_document, post.body, ({ path, alt }) => photoElement(path, alt), media))}</div>
      ${safeHref(post.video_url) ? `<p class="blog-prose"><a href="${e(post.video_url)}" target="_blank" rel="noopener noreferrer">观看影片</a></p>` : ''}
      ${gallery.photos.length ? `<div class="blog-gallery blog-photo-collage count-${gallery.photos.length}">${gallery.photos.map(({ photo }, index) => `<figure><div class="blog-collage-preview">${picture(photo.path, photo.caption || post.title)}${index === 3 && gallery.remaining ? `<span class="blog-photo-more">+${gallery.remaining}</span>` : ''}</div>${photo.caption?.trim() ? `<figcaption>${e(photo.caption)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
      ${post.behind_scenes ? `<section class="blog-prose"><h2>幕后花絮</h2><p>${e(post.behind_scenes)}</p></section>` : ''}
      ${links.length ? `<section><h2>相关链接</h2>${links.filter(l => safeHref(l.url)).map(l => `<p><a href="${e(l.url)}" target="_blank" rel="noopener noreferrer">${e(l.label)}</a></p>`).join('')}</section>` : ''}
    </article><a href="${({ article: '/literature', event: '/activities', publication: '/bookroom', notice: '/news' })[post.content_type] || '/literature'}">返回${({ article: '文学角落', event: '活动记录', publication: '书坊', notice: '学会资讯' })[post.content_type] || '文学角落'}</a></main>`
  } else if (slug) {
    body = '<main class="blog-main"><h1>文章不存在或尚未公开</h1><a href="/">返回首页</a></main>'
  } else if (view === 'about') {
    body = `<main class="blog-main"><h1>关于我们</h1>${about}</main>`
  } else {
    const hero = view === 'home' && !searching ? `<section class="blog-showcase"><div class="blog-showcase-slides"><div class="blog-showcase-slide is-active" data-position="${slide.position === 'right' ? 'right' : 'left'}" data-tone="${slide.tone === 'dark' ? 'dark' : 'light'}"><a class="blog-showcase-photo" href="${e(safePublicLink(slide.link) || '/activities')}">${picture(slide.path, slide.title)}</a><div class="blog-showcase-caption"><div><p>${e(site.subtitle)}</p><h1>${e(slide.title)}</h1><p>${e(slide.subtitle)}</p></div><a class="blog-showcase-cta" href="${e(safePublicLink(slide.link) || '/activities')}">${e(slide.cta || '探索我们的故事')}</a></div></div></div></section>` : ''
    const level = view === 'home' ? '2' : '1'
    const card = p => `<a class="blog-post" data-cover="${!!p.cover_path}" data-kind="${e(p.content_type)}" href="/blog/${e(p.slug)}">${p.cover_path ? picture(p.cover_path, p.title) : ''}<div class="blog-post-copy"><h3>${e(p.title)}${(p.content_type || 'article') === 'article' && p.author ? `<span class="blog-card-author"> / ${e(p.author)}</span>` : ''}</h3>${p.content_type === 'publication' ? `<p>${e(p.book_details?.author)}${p.book_details?.price ? ` · ${e(p.book_details.price)}` : ''}</p>` : ''}<p class="blog-post-excerpt">${e(p.summary)}</p>${p.content_type === 'event' && p.event_date ? `<p class="blog-event-date">活动日期：${e(p.event_date)}</p>` : ''}<div class="blog-post-meta"><time>发布于 ${e((p.published_at || '').slice(0,10) || publicationYear(p))}</time><span>${p.content_type === 'publication' ? '查看书籍' : '阅读全文'}</span></div></div></a>`
    const home = view === 'home' && !searching
    const ordered = [...posts].sort(compareStories)
    const visible = ordered.slice(0, home ? HOME_STORY_COUNT : STORY_PAGE_SIZE)
    const featured = featuredStories(homeContent.featured || posts)
    const moments = homeContent.moments || []
    body = `${hero}<main class="blog-main"><section class="blog-public-section" id="articles"><h${level}>${e(searching ? (search ? `搜索结果: ${search}` : '全部内容') : home ? (site.content?.latest_title || '最新活动') : names[view])}</h${level}>${view === 'literature' ? `<p class="blog-submission-note">${e(site.content?.submission_note ?? submissionNote(false))}</p>` : ''}<div class="blog-post-grid">${visible.map(card).join('')}</div></section>${home && featured.length ? `<section class="blog-public-section"><h2>${e(site.content?.featured_title || '精选内容')}</h2><div class="blog-post-grid">${featured.map(card).join('')}</div></section>` : ''}${home ? `<section class="blog-public-section blog-moments-section" id="albums" aria-label="${e(site.content?.albums_title || '精彩瞬间')}"><h2 class="moments-accessible-title">${e(site.content?.albums_title || '精彩瞬间')}</h2><div class="moments-album-host" aria-hidden="true"></div><noscript><p>精彩瞬间</p>${moments.map(item=>`<a href="/blog/${e(item.slug)}">${e(item.title)}</a>`).join(' · ')}</noscript></section>${about}` : ''}</main>`
  }
  return template.replace(/<title>[\s\S]*?<\/title>/, '').replace(/<meta name="description"[^>]*>/, '')
    .replace('</head>', () => metadata + website + `<meta property="og:site_name" content="${e(name)}">` + bootstrap + (post ? '<script id="blog-article-data" type="application/json">' + JSON.stringify(publicBlogArticle(post, media, links)).replace(/</g, '\\u003c') + '</script>' : '') + '</head>')
    .replace('<div id="root"></div>', () => `<div id="root"><div class="club-blog blog-public${view === 'home' && !slug && !searching ? ' blog-home' : ''}">${nav}${body}<footer class="blog-footer"><span>© ${new Date().getFullYear()} CHMS1 Chinese Language Club</span>${e(site.contact)} ${socials(site.content?.social_links)}</footer></div></div>`)
}
