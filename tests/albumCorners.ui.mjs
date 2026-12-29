import {createRequire} from 'node:module'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({channel:'chrome'})
await mkdir('test-results/album-corners',{recursive:true})
const parts={front:[972,910,'#ec6d72','封面'],spine:[166,934,'#369d9e','书脊'],left:[785,830,'#f4dc70','左内页背景'],right:[785,830,'#9edab0','右内页背景']}
try{for(const width of [1440,390]){
 const p=await browser.newPage({viewport:{width,height:940}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:5187/tests/fixtures/annual-album.html',{waitUntil:'domcontentloaded'})
 const editor=p.locator('.annual-album-settings')
 await editor.getByLabel('新增年份',{exact:true}).fill('2027');await editor.getByRole('button',{name:'添加年份',exact:true}).click()
 for(const [part,[w,h,color,label]]of Object.entries(parts)){
  const data=await p.evaluate(({w,h,color})=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,w,h);return canvas.toDataURL('image/png').split(',')[1]},{w,h,color})
  await editor.getByLabel('2027 '+label,{exact:true}).setInputFiles({name:part+'.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')})
  const artwork=editor.locator('.annual-artwork[data-part='+part+']');await artwork.locator('img').waitFor();await artwork.locator('img').evaluate(img=>img.decode())
  const bounds=await artwork.boundingBox();assert.ok(Math.abs(bounds.width/bounds.height-w/h)<.01,'preview keeps original artwork proportions')
  const png=await artwork.screenshot()
  const pixels=await p.evaluate(async base64=>{const image=await createImageBitmap(await(await fetch('data:image/png;base64,'+base64)).blob());const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);const pixel=(x,y)=>[...ctx.getImageData(x,y,1,1).data].slice(0,3);const result={left:pixel(0,0),right:pixel(image.width-1,0),gutterLeft:pixel(2,2),gutterRight:pixel(image.width-3,2),center:pixel(Math.floor(image.width/2),Math.floor(image.height/2))};image.close();return result},png.toString('base64'))
  const distance=(a,b)=>a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)
  if(part!=='right')assert.ok(distance(pixels.left,pixels.center)>40,part+' outer corner must clip to background')
  if(part!=='left')assert.ok(distance(pixels.right,pixels.center)>40,part+' outer corner must clip to background')
  if(part==='left')assert.ok(distance(pixels.gutterRight,pixels.center)<10,'left page gutter corner stays square')
  if(part==='right')assert.ok(distance(pixels.gutterLeft,pixels.center)<10,'right page gutter corner stays square')
 }
 await editor.screenshot({path:'test-results/album-corners/editor-'+width+'.png'})
 await editor.getByRole('button',{name:'预览该年度',exact:true}).click()
 const modal=p.getByRole('dialog',{name:'相册预览 2027',exact:true});await modal.locator('.slot').waitFor()
 assert.equal((await modal.locator('.slot .spine').textContent()).trim(),'','custom spine must not contain generated year labels')
 assert.match(await modal.locator('.slot .spine').evaluate(e=>getComputedStyle(e).borderTopLeftRadius),/16%/)
 await modal.locator('.slot').click();await modal.locator('.flight').waitFor({state:'attached'})
 assert.equal(await modal.locator('.flight').evaluate(e=>getComputedStyle(e).transformStyle),'preserve-3d')
 assert.notEqual(await modal.locator('.flight .face').evaluate(e=>getComputedStyle(e).borderTopLeftRadius),'0px')
 assert.equal((await modal.locator('.flight .spine').textContent()).trim(),'','retrieved custom spine must remain free of generated labels')
 await p.waitForFunction(()=>document.querySelector('.annual-preview-dialog .moments-album-host')?.shadowRoot?.querySelector('.album-root')?.dataset.state==='reading')
 await modal.screenshot({path:'test-results/album-corners/open-'+width+'.png'})
 await p.keyboard.press('Escape');await modal.locator('.return-volume').waitFor({state:'attached'})
 assert.equal(await modal.locator('.return-volume').evaluate(e=>getComputedStyle(e).transformStyle),'preserve-3d')
 assert.equal(await modal.locator('.return-volume').evaluate(e=>getComputedStyle(e).overflow),'visible')
 assert.notEqual(await modal.locator('.return-volume .board').first().evaluate(e=>getComputedStyle(e).borderTopLeftRadius),'0px')
 assert.equal((await modal.locator('.return-binding').textContent()).trim(),'','returning custom spine must not regenerate its year')
 await modal.locator('#stage').waitFor({state:'hidden'});assert.deepEqual(errors,[])
 assert.equal((await modal.locator('.slot .spine').textContent()).trim(),'')
 await modal.getByRole('button',{name:'关闭预览',exact:true}).click()
 await editor.getByRole('button',{name:'移除书脊',exact:true}).click();await editor.getByRole('button',{name:'预览该年度',exact:true}).click();await modal.locator('.slot').waitFor()
 assert.equal(await modal.locator('.slot .spine-year').textContent(),'2027','a year without custom spine artwork must keep its useful fallback label')
 console.log(width,'pixel-verified artwork corner clipping, unchanged proportions, shelf/open/return 3D surfaces passed');await p.close()
}}finally{await browser.close()}
