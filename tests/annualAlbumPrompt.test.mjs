import test from 'node:test'
import assert from 'node:assert/strict'
import {annualAlbumPrompt} from '../src/utils/annualAlbumPrompt.js'

test('yearly prompts use selected year and require editable theme and style',()=>{
 for(const part of ['front','spine','left','right']){
  const prompt=annualAlbumPrompt(part,2029)
  assert.match(prompt,/【2029】/)
  assert.match(prompt,/【填写主题名称】/)
  assert.match(prompt,/视觉风格/)
  assert.doesNotMatch(prompt,/2027/)
 }
})
test('cover and spine have separate approved text restrictions',()=>{
 assert.match(annualAlbumPrompt('front',2027),/三项文字：PHOTO ALBUM、指定年份、指定主题名称/)
 assert.match(annualAlbumPrompt('front',2027),/请使用 1570 × 1660 px/)
 assert.match(annualAlbumPrompt('spine',2027),/两项文字：指定年份、指定主题名称/)
 assert.match(annualAlbumPrompt('spine',2027),/不得添加 PHOTO ALBUM/)
 assert.match(annualAlbumPrompt('spine',2027),/另外上传的卡通图片/)
 assert.match(annualAlbumPrompt('spine',2027),/年份正上方/)
 assert.match(annualAlbumPrompt('spine',2027),/先向我索取/)
 assert.match(annualAlbumPrompt('spine',2027),/白色书页截面/)
 assert.match(annualAlbumPrompt('spine',2027),/参考 2026 年书脊/)
 assert.match(annualAlbumPrompt('spine',2027),/不是空白留边/)
 assert.match(annualAlbumPrompt('spine',2027),/柔和的左上方主光/)
 assert.match(annualAlbumPrompt('spine',2027),/微凸弧面/)
 assert.match(annualAlbumPrompt('spine',2027),/不复制它的主题、年份或风景/)
 assert.match(annualAlbumPrompt('left',2027),/完整左书页，包括外侧页边/)
 assert.match(annualAlbumPrompt('right',2027),/完整右书页，包括外侧页边/)
 assert.match(annualAlbumPrompt('left',2027),/785 × 830 px/)
 assert.equal(annualAlbumPrompt('invalid',2027),'')
})
