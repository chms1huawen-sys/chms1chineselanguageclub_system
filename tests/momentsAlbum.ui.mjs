import {createRequire} from 'node:module'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const root=process.env.TEST_ORIGIN||'http://127.0.0.1:5187'
const browser=await chromium.launch({channel:'chrome'})
await mkdir('test-results/moments-integration',{recursive:true})
try{for(const width of [1400,390]){
 const page=await browser.newPage({viewport:{width,height:940}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(root)
 await page.locator('.moments-album-host:not([aria-hidden])').waitFor()
 await page.locator('#albums').scrollIntoViewIfNeeded()
 const album=page.locator('.moments-album-host')
 await album.locator('.slot').waitFor({timeout:30000})
 await album.locator('#shelf-reveal[data-reveal=complete]').waitFor()
 const consent=page.getByRole('button',{name:'不允许',exact:true});if(await consent.isVisible())await consent.click()
 assert.equal(await page.locator('#albums .blog-album-grid').count(),0)
 assert.equal(await album.locator('#album-import,#annual-theme,.speed,#mute').count(),0)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
 await page.screenshot({path:'test-results/moments-integration/home-'+width+'.png'})
 await album.locator('.slot').click()
 await album.locator('#reader').waitFor({state:'visible'})
 await page.waitForTimeout(1400)
 const link=album.locator('.leaf.--simple .moment-link').filter({visible:true}).first()
 await link.waitFor();assert.match(await link.getAttribute('href'),/^\/blog\//)
 await page.screenshot({path:'test-results/moments-integration/open-'+width+'.png'})
 await album.locator('.leaf.--simple [aria-label="4月"]').filter({visible:true}).first().click()
 await page.waitForTimeout(900)
 await page.keyboard.press('Escape')
 await album.locator('#stage').waitFor({state:'hidden'})
 assert.deepEqual(errors,[])
 console.log(width,'actual homepage: isolated album, no admin controls, article links, April jump and close passed')
 await page.close()
}}finally{await browser.close()}
