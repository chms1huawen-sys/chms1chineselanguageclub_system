import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({channel:'chrome'})
try{for(const width of [1400,390]){
 const p=await browser.newPage({viewport:{width,height:940},isMobile:width<700,hasTouch:width<700}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.env.TEST_ORIGIN||'http://127.0.0.1:5187/')
 await p.locator('.moments-album-host:not([aria-hidden])').waitFor()
 await p.locator('#albums').scrollIntoViewIfNeeded()
 const a=p.locator('.moments-album-host');await a.locator('.slot').waitFor()
 const consent=p.getByRole('button',{name:'不允许',exact:true});if(await consent.isVisible())await consent.click()
 await a.locator('.slot').click();await p.waitForTimeout(2400)
 const inline=await a.evaluate(e=>{const r=e.shadowRoot;return {height:e.offsetHeight,stage:getComputedStyle(r.querySelector('#stage')).position,modal:r.querySelector('#stage').getAttribute('aria-modal'),touch:getComputedStyle(r.querySelector('#reader')).touchAction}})
 assert.equal(inline.stage,'absolute');assert.equal(inline.modal,null);assert.equal(inline.touch,'pan-y');assert.ok(inline.height<(width<700?450:700))
 await p.locator('#albums').evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(600)
 const start=await p.evaluate(()=>scrollY)
 if(width<700){
  const cdp=await p.context().newCDPSession(p),box=await a.locator('#reader').boundingBox(),x=box.x+box.width*.5,y=box.y+box.height*.15,end=900
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  for(let i=1;i<=14;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(end-y)*i/14}]});await p.waitForTimeout(16)}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }else{const box=await a.locator('#reader').boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.wheel(0,-650)}
 await p.waitForTimeout(900);assert.ok(await p.evaluate(()=>scrollY)<start-100,'open album must not prevent upward page scroll')
 assert.equal(await a.locator('#stage').getAttribute('hidden'),null)
 await p.locator('#albums').evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(700)
 if(width<700){
  const before=await a.locator('#counter').textContent(),cdp=await p.context().newCDPSession(p),box=await a.locator('#reader').boundingBox(),y=box.y+box.height*.75
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width-8,y}]})
  for(let i=1;i<=20;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+box.width-8-(box.width-16)*i/20,y}]});await p.waitForTimeout(16)}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(1000)
  assert.notEqual(await a.locator('#counter').textContent(),before,'horizontal touch drag must still turn a page')
 }
 const next=a.locator('.leaf.--simple [aria-label="4月"]').filter({visible:true}).first();await next.click();await p.waitForTimeout(900)
 await p.screenshot({path:'test-results/moments-integration/inline-'+width+'.png'})
 await p.keyboard.press('Escape');await a.locator('#stage').waitFor({state:'hidden'})
 assert.deepEqual(errors,[]);console.log(width,inline,'scrolls upward from album surface, stays inline, month and return passed');await p.close()
}}finally{await browser.close()}
