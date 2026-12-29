import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({channel:'chrome'})
try{for(const width of [1440,800,390]){
 const p=await browser.newPage({viewport:{width,height:940},isMobile:width<650,hasTouch:width<650}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:5187/tests/fixtures/annual-album.html?studio')
 await p.getByRole('button',{name:'内容管理',exact:true}).click();await p.locator('.bs-table tbody tr').first().waitFor()
 assert.equal(await p.locator('.bs-table tbody tr').count(),20)
 const wrap=p.locator('.bs-table-wrap');assert.equal(await wrap.evaluate(e=>getComputedStyle(e).overscrollBehaviorY),'auto')
 await p.locator('.bs-table tbody tr').first().scrollIntoViewIfNeeded();await p.waitForTimeout(200)
 const before=await p.evaluate(()=>scrollY),box=await wrap.boundingBox(),x=box.x+box.width*.5,y=Math.max(150,Math.min(800,box.y+60))
 if(width>=650){await p.mouse.move(x,y);await p.mouse.wheel(0,600)}else{
  const cdp=await p.context().newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:Math.min(850,y+350)}]})
  for(let i=1;i<=12;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.min(850,y+350)-350*i/12}]});await p.waitForTimeout(16)}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 await p.waitForTimeout(600);assert.ok(await p.evaluate(()=>scrollY)>before+100,'list center must allow downward page scrolling')
 if(width>=650){const now=await p.evaluate(()=>scrollY);await p.mouse.move(x,400);await p.mouse.wheel(0,-400);await p.waitForTimeout(500);assert.ok(await p.evaluate(()=>scrollY)<now-100,'list center must allow upward page scrolling')}
 if(width===800){assert.ok(await wrap.evaluate(e=>e.scrollWidth>e.clientWidth));assert.ok(await wrap.evaluate(e=>{e.scrollLeft=60;return e.scrollLeft})>0,'desktop horizontal overflow must remain scrollable')}
 await p.getByRole('button',{name:'下一页',exact:true}).click();assert.equal(await p.locator('.bs-table tbody tr').count(),6)
 await p.getByRole('button',{name:'上一页',exact:true}).click();assert.equal(await p.locator('.bs-table tbody tr').count(),20)
 await p.getByRole('button',{name:'网站设置',exact:true}).click();await p.locator('.annual-album-settings').waitFor()
 assert.deepEqual(errors,[]);console.log(width,'center scrolling, pagination and annual settings navigation passed');await p.close()
}}finally{await browser.close()}
