import {createRequire} from 'node:module'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:5187'
const browser=await chromium.launch({channel:'chrome'})
await mkdir('test-results/about-photos',{recursive:true})
try{for(const width of [1440,1024,390])for(const uncropped of process.env.ABOUT_SAVED_ONLY==='1'?[false]:[false,true]){
 const p=await browser.newPage({viewport:{width,height:940}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 if(uncropped)await p.route('**/api/blog-public',async route=>{const response=await route.fetch(),data=await response.json();data.settings.content.about_image_crop=null;await route.fulfill({json:data})})
 for(const path of ['/','/about']){
  await p.goto(origin+path,{waitUntil:'domcontentloaded'});const photo=p.locator('.blog-community-photo');await photo.waitFor({state:'attached'});await p.locator('.blog-community').scrollIntoViewIfNeeded()
  const consent=p.getByRole('button',{name:'不允许',exact:true});if(await consent.isVisible())await consent.click()
  if(uncropped)await p.waitForFunction(()=>document.querySelector('.blog-community-photo')?.tagName==='IMG')
  await p.evaluate(()=>document.fonts.ready)
  await photo.evaluate(e=>(e.matches('img')?e:e.querySelector('img')).decode())
  const geometry=await photo.evaluate(e=>{
   const img=e.matches('img')?e:e.querySelector('img'),r=e.getBoundingClientRect(),i=img.getBoundingClientRect(),counts=e.parentElement.querySelector('.blog-community-counts').getBoundingClientRect()
   return{center:r.x+r.width/2,reference:counts.x+counts.width/2,ratio:i.width/i.height,natural:img.naturalWidth/img.naturalHeight,top:r.top,height:r.height}
  })
  assert.ok(Math.abs(geometry.ratio-geometry.natural)<.003,'photo pixels must retain their natural aspect ratio: '+JSON.stringify({width,path,uncropped,geometry}))
  if(path==='/'){
   assert.ok(Math.abs(geometry.center-geometry.reference)<1,'homepage photo must center over the three statistics tiles')
   const baseline=await photo.evaluate(e=>{e.style.marginInline='0';const r=e.getBoundingClientRect();const result={top:r.top,height:r.height};e.style.removeProperty('margin-inline');return result})
   assert.ok(Math.abs(geometry.top-baseline.top)<.5,'homepage centering must not move the photo vertically')
   assert.ok(Math.abs(geometry.height-baseline.height)<.5,'homepage centering must not resize the photo')
  }
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
  assert.deepEqual(await p.locator('.blog-community-counts dd').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).color)),['rgb(57, 125, 166)','rgb(173, 85, 113)','rgb(86, 133, 103)'],'statistics colors must match across home and About')
  if(!uncropped)await p.locator('.blog-community').screenshot({path:'test-results/about-photos/'+(path==='/'?'home':'about')+'-'+width+'.png'})
 }
 assert.deepEqual(errors,[]);console.log(width,uncropped?'original image':'saved crop','home X-only centering and About aspect ratio passed');await p.close()
}}finally{await browser.close()}
