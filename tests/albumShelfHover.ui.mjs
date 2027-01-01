import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:5187'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1440,height:940}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(origin,{waitUntil:'domcontentloaded'})
 const host=p.locator('.moments-album-host:not([aria-hidden])')
 await host.waitFor();await host.scrollIntoViewIfNeeded();await p.waitForTimeout(1300)
 async function check(year){
  await p.mouse.move(5,5);await p.waitForTimeout(300)
  const button=host.locator('[aria-label="打开 '+year+' 年相册"]'),volume=button.locator('.volume'),shadow=button.locator('.contact')
  const start=await volume.boundingBox();await button.hover();await p.waitForTimeout(330)
  const raised=await volume.boundingBox(),lift=await volume.evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).m42);assert.ok(Math.abs(lift+18)<1,year+' rises 18px; actual transform y='+lift)
  assert.ok(Math.abs(raised.x-start.x)<1&&Math.abs(raised.width-start.width)<1,'hover must not rotate or expose the cover')
  assert.ok(Number(await shadow.evaluate(e=>getComputedStyle(e).opacity))<.2)
  await p.mouse.move(5,5);await p.waitForTimeout(300)
  assert.ok(Math.abs(await volume.evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).m42))<1,year+' returns to shelf')
 }
 await check(2026);await check(2027)
 for(const year of [2027,2026]){
  await host.locator('[aria-label="打开 '+year+' 年相册"]').hover();await p.waitForTimeout(300)
  await host.locator('[aria-label="打开 '+year+' 年相册"]').click()
  await p.waitForFunction(()=>document.querySelector('.moments-album-host:not([aria-hidden])')?.shadowRoot?.querySelector('.album-root')?.dataset.state==='reading')
  await p.keyboard.press('Escape');await host.locator('#stage').waitFor({state:'hidden'})
  await check(2026);await check(2027)
 }
 assert.deepEqual(errors,[]);console.log('Both years lift, drop, retain fixed hit areas and keep working after switching/opening/closing')
 await p.close()
}finally{await browser.close()}
