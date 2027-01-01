import { r2SitePath } from './r2Asset.js'

export const ANNUAL_ALBUM_PARTS = Object.freeze({
  front: { width: 785, height: 830, zh: '封面', en: 'Cover' },
  spine: { width: 166, height: 934, zh: '书脊', en: 'Spine' },
  left: { width: 785, height: 830, zh: '左内页背景', en: 'Left page background' },
  right: { width: 785, height: 830, zh: '右内页背景', en: 'Right page background' },
})
const plain = value => !!value && typeof value === 'object' && !Array.isArray(value)
export const validAlbumYear = value => /^(?:19\d\d|20\d\d|21\d\d|2200)$/.test(String(value)) && Number(value) >= 1975
export function annualAlbumAsset(value) {
  if (typeof value !== 'string' || value.length > 2048 || /[\s\\"'()]/.test(value)) return false
  if (r2SitePath(value)) return true
  if (/^\/public-media\/blog-site-media\/[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp)$/i.test(value)) return !value.split('/').some(part => part === '.' || part === '..')
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && /^[a-z0-9-]+\.supabase\.co$/.test(url.hostname) && !url.username && !url.password && !url.search && !url.hash &&
      /^\/storage\/v1\/object\/public\/blog-site-media\/[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp)$/i.test(url.pathname) && !url.pathname.split('/').some(part => part === '.' || part === '..')
  } catch { return false }
}
export function normalizeAnnualAlbums(value) {
  if (!plain(value)) return {}
  return Object.fromEntries(Object.entries(value).filter(([year, design]) => validAlbumYear(year) && plain(design)).slice(0,226)
    .map(([year, design]) => [year, Object.fromEntries(Object.keys(ANNUAL_ALBUM_PARTS).filter(part => annualAlbumAsset(design[part])).map(part => [part,design[part]]))]))
}
export function validateAnnualAlbums(value) {
  if (!plain(value) || Object.keys(value).length > 226) throw new Error('ALBUM_DESIGN_INVALID')
  for (const [year, design] of Object.entries(value)) {
    if (!validAlbumYear(year) || !plain(design) || Object.keys(design).some(part => !Object.hasOwn(ANNUAL_ALBUM_PARTS,part) || !annualAlbumAsset(design[part]))) throw new Error('ALBUM_DESIGN_INVALID')
  }
  return value
}
export async function validateAnnualAlbumFile(file, part, en = false, decode = createImageBitmap) {
  const spec = ANNUAL_ALBUM_PARTS[part]
  if (!spec || !['image/png','image/jpeg','image/webp'].includes(file?.type)) throw new Error(en ? 'Choose a PNG, JPG or WEBP image.' : '请选择 PNG、JPG 或 WEBP 图片。')
  if (!file.size || file.size > 10*1024*1024) throw new Error(en ? 'Image must not exceed 10MB.' : '图片不可超过 10MB。')
  const bitmap = await decode(file)
  try {
    const scale = bitmap.width / spec.width
    const legacyCover=part==='front'&&[1,2].some(factor=>bitmap.width===972*factor&&bitmap.height===910*factor)
    if (!legacyCover&&(![1,2].includes(scale) || bitmap.height !== spec.height*scale)) throw new Error(en ? `Use ${spec.width}×${spec.height} or ${spec.width*2}×${spec.height*2}px. Current: ${bitmap.width}×${bitmap.height}px.` : `请使用 ${spec.width}×${spec.height} 或 ${spec.width*2}×${spec.height*2} 像素；当前为 ${bitmap.width}×${bitmap.height}。`)
    return { width: bitmap.width, height: bitmap.height }
  } finally { bitmap.close() }
}
