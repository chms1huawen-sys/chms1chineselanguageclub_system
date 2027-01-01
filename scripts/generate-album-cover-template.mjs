import {createRequire} from 'node:module'
import {writeFile} from 'node:fs/promises'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const png=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=785;canvas.height=830
  const ctx=canvas.getContext('2d');ctx.fillStyle='#f4f8fc';ctx.fillRect(0,0,785,830)
  ctx.strokeStyle='#8baed0';ctx.lineWidth=2;ctx.setLineDash([8,8]);ctx.strokeRect(32,32,721,766)
  ctx.fillStyle='#24476b';ctx.textAlign='center';ctx.font='28px Georgia';ctx.fillText('PHOTO ALBUM',392.5,340)
  ctx.font='24px sans-serif';ctx.fillText('YEAR / THEME',392.5,410)
  ctx.font='16px sans-serif';ctx.fillText('785 x 830 px  |  1570 x 1660 px (2x)',392.5,750)
  ctx.fillText('Remove all template guides before export',392.5,780)
  return canvas.toDataURL('image/png').split(',')[1]
 })
 await writeFile(new URL('../src/moments-album/templates/front.png',import.meta.url),Buffer.from(png,'base64'))
}finally{await browser.close()}
