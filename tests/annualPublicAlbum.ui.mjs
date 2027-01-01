import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:5187',parts=['front','spine','left','right']
const paths=Object.fromEntries(parts.map((part,i)=>[part,'/public-media/blog-site-media/site/r2-60000000-0000-4000-8000-00000000000'+i+'.png']))
const browser=await chromium.launch({channel:'chrome'})
try{for(const width of [1400,390]){
 const p=await browser.newPage({viewport:{width,height:940}}),errors=[]
 p.on('pageerror',error=>errors.push(error.message))
 await p.clock.install({time:new Date('2026-12-29T04:00:00Z')})
 await p.route('**/api/blog-public',async route=>{const response=await route.fetch(),data=await response.json();data.settings.content.annual_albums={2026:paths,2027:{front:paths.front},2028:{}};await route.fulfill({json:data})})
 for(const part of parts)await p.route('**'+paths[part],route=>readFile('src/moments-album/templates/'+part+'.png').then(body=>route.fulfill({body,contentType:'image/png'})))
 await p.goto(origin);const host=p.locator('.moments-album-host:not([aria-hidden])');await host.waitFor();await host.scrollIntoViewIfNeeded();await host.locator('.slot').waitFor()
 assert.equal(await host.locator('[aria-label="打开 2027 年相册"]').count(),1,'a saved design must create its book even without photos')
 assert.equal(await host.locator('[aria-label="打开 2028 年相册"]').count(),0,'an empty year entry without artwork or photos must not create a book')
 const first=await host.locator('[aria-label="打开 2026 年相册"]').boundingBox(),next=await host.locator('[aria-label="打开 2027 年相册"]').boundingBox();assert.ok(next.x>first.x,'2027 follows 2026 on the shelf')
 assert.equal(await host.locator('#stage').isVisible(),false,'a year without photos must remain on the shelf')
 assert.ok((await host.locator('.slot .spine').evaluate(e=>getComputedStyle(e).backgroundImage)).includes(paths.spine))
 await host.locator('.slot').click();await p.waitForFunction(()=>document.querySelector('.moments-album-host:not([aria-hidden])')?.shadowRoot?.querySelector('.album-root')?.dataset.state==='reading')
 assert.ok((await host.locator('.recto .paper').first().evaluate(e=>getComputedStyle(e).backgroundImage)).includes(paths.left))
 assert.ok((await host.locator('.verso .paper').first().evaluate(e=>getComputedStyle(e).backgroundImage)).includes(paths.right))
 await host.locator('.leaf.--simple [aria-label="4月"]').filter({visible:true}).first().click();await p.waitForTimeout(900)
 assert.ok(await host.locator('.leaf.--simple .moment-link').filter({visible:true}).count()>0)
 await p.keyboard.press('Escape');await host.locator('#stage').waitFor({state:'hidden'})
 await host.locator('[aria-label="打开 2027 年相册"]').click()
 await p.waitForFunction(()=>document.querySelector('.moments-album-host:not([aria-hidden])')?.shadowRoot?.querySelector('.album-root')?.dataset.state==='reading')
 assert.equal(await host.locator('.album-root').getAttribute('data-album-year'),'2027')
 assert.equal(await host.locator('.auto-photo').count(),0,'a design-only year must not borrow photos from another year')
 await p.keyboard.press('Escape');await host.locator('#stage').waitFor({state:'hidden'})
 await p.clock.setSystemTime(new Date('2027-01-01T04:00:00Z'));await p.reload({waitUntil:'domcontentloaded'});await host.scrollIntoViewIfNeeded();await host.locator('.slot').waitFor();await p.waitForTimeout(1200)
 assert.equal(await host.locator('.album-root').getAttribute('data-album-year'),'2027')
 assert.equal(await host.locator('#stage').isVisible(),false,'a current-year design without current-month photos must not auto-open')
 assert.deepEqual(errors,[]);console.log(width,'public snapshot artwork, year isolation, fixed pages, month navigation and close passed')
 await p.close()
}}finally{await browser.close()}
