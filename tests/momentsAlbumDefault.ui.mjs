import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:5187'
const browser=await chromium.launch({channel:'chrome'})
try{for(const width of [1400,390])for(const scenario of ['current','missing-month','missing-year','new-year-current','empty']){
 const context=await browser.newContext({viewport:{width,height:940},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block'})
 const p=await context.newPage(),errors=[]
 p.on('pageerror',error=>errors.push(error.message))
 await p.clock.install({time:new Date(scenario==='current'?'2026-04-15T04:00:00Z':scenario==='new-year-current'?'2027-04-15T04:00:00Z':scenario==='missing-year'?'2027-01-01T04:00:00Z':'2026-12-29T04:00:00Z')})
 await p.route('**/api/blog-public',async route=>{const response=await route.fetch();const data=await response.json();data.settings.content={...data.settings.content,annual_albums:{}};await route.fulfill({json:data})})
 if(scenario==='empty')await p.route('**/api/blog-public',async route=>{const response=await route.fetch();const data=await response.json();data.settings.content.annual_albums={};data.posts=[];data.media=[];data.links=[];await route.fulfill({json:data})})
 if(scenario==='new-year-current')await p.route('**/api/blog-public',async route=>{const response=await route.fetch();const data=await response.json();data.settings.content.annual_albums={};data.posts.find(post=>post.content_type==='event'&&post.show_in_moments!==false).event_date='2027-04-15';await route.fulfill({json:data})})
 await p.goto(origin,{waitUntil:'domcontentloaded'})
 const host=p.locator('.moments-album-host:not([aria-hidden])');await host.waitFor();await host.scrollIntoViewIfNeeded()
 if(scenario==='empty'){
  await host.locator('.album-empty').waitFor();assert.equal(await host.locator('.slot').isVisible(),false)
 }else{
  await host.locator('.slot').waitFor()
  if(scenario==='current'||scenario==='new-year-current'){
   await p.waitForFunction(()=>document.querySelector('.moments-album-host:not([aria-hidden])')?.shadowRoot?.querySelector('.album-root')?.dataset.state==='reading')
   assert.equal(await host.locator('.leaf.--simple .months .current').filter({visible:true}).first().getAttribute('aria-label'),'4月')
   if(scenario==='new-year-current')assert.equal(await host.locator('.album-root').getAttribute('data-album-year'),'2027')
   await p.keyboard.press('Escape');await host.locator('#stage').waitFor({state:'hidden'});await p.waitForTimeout(600)
   assert.equal(await host.locator('#stage').isVisible(),false,'closing must not automatically reopen')
  }else{
   await p.waitForTimeout(1600);assert.equal(await host.locator('#stage').isVisible(),false)
   assert.equal(await host.locator('[aria-label="打开 2027 年相册"]').count(),0)
   await host.locator('.slot').click();await p.waitForFunction(()=>document.querySelector('.moments-album-host:not([aria-hidden])')?.shadowRoot?.querySelector('.album-root')?.dataset.state==='reading')
   const unavailable=host.locator('.leaf.--simple [aria-label="12月（暂无照片）"]').filter({visible:true}).first();assert.equal(await unavailable.isDisabled(),true)
  }
 }
 assert.deepEqual(errors,[]);console.log(width,scenario,'passed');await context.close()
}}finally{await browser.close()}
