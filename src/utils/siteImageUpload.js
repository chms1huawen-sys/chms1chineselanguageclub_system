export async function prepareSiteImage(file, createPreview, en = false) {
  const types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
  const fail = (zh, english) => { throw new Error(en ? english : zh) }
  if (!types[file.type]) fail('图片格式不支持，请选择 JPG、PNG 或 WEBP。', 'Choose a JPG, PNG or WEBP image.')
  if (file.size <= 10 * 1024 * 1024) return file
  if (file.size > 30 * 1024 * 1024) fail('原图超过 30MB，请先缩小图片后上传。', 'Original exceeds 30MB. Resize it before uploading.')
  let preview
  try { preview = await createPreview(file) } catch {
    fail('大图无法处理，请先缩小图片后上传。', 'Unable to process this large image. Resize it before uploading.')
  }
  if (!preview || !types[preview.type] || preview.size > 10 * 1024 * 1024) {
    fail('压缩后仍超过 10MB，请先缩小图片后上传。', 'Optimized image still exceeds 10MB. Resize it before uploading.')
  }
  return preview
}
