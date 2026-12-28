import { test } from 'node:test'
import assert from 'node:assert/strict'
import { prepareSiteImage } from '../src/utils/siteImageUpload.js'
test('site images retain small originals and optimize oversized originals before secure upload', async () => {
  const small={type:'image/jpeg',size:1024}
  assert.equal(await prepareSiteImage(small,()=>{throw Error('unneeded')}),small)
  const big={type:'image/jpeg',size:11591150},preview={type:'image/webp',size:500000}
  assert.equal(await prepareSiteImage(big,async file=>{assert.equal(file,big);return preview}),preview)
  await assert.rejects(prepareSiteImage({type:'image/gif',size:20},()=>{}),/格式/)
  await assert.rejects(prepareSiteImage({...big,size:31*1024*1024},()=>{}),/30MB/)
  await assert.rejects(prepareSiteImage(big,async()=>null),/10MB/)
  await assert.rejects(prepareSiteImage(big,async()=>{throw Error('decode')}),/无法处理/)
})
