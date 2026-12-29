import {createRequire} from 'node:module'
import {readFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {homepageRuntime} from '../cloudflare/public-preview/homepageRuntime.js'
import {withPublicStyles} from '../server/publicStyles.js'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin='https://chms1clc.org',live=process.env.TEST_LIVE==='1'
const template=withPublicStyles(await readFile('dist/index.html','utf8'),JSON.parse(await readFile('dist/.vite/manifest.json','utf8')))
const paths=['/','/literature','/activities','/bookroom','/news','/about','/blog/story-2026-55a63375']
const cache=new Map()
async function source(url){
 if(!cache.has(url))cache.set(url,fetch(url,{signal:AbortSignal.timeout(25000)}).then(async response=>({status:response.status,headers:{'content-type':response.headers.get('content-type')||'application/octet-stream'},body:Buffer.from(await response.arrayBuffer())})))
 return cache.get(url)
}
const browser=await chromium.launch({channel:'chrome'})
await mkdir('test-results/moments-routes',{recursive:true})
try{for(const width of [1400,390]){
 const context=await browser.newContext({viewport:{width,height:940},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block'})
 if(!live)await context.route(origin+'/**',async route=>{
  const url=new URL(route.request().url()),path=url.pathname
  if(path==='/app-launch.js')return route.fulfill({body:await readFile('dist/app-launch.js'),contentType:'text/javascript'})
  if(path.startsWith('/assets/')){
   const body=await readFile('dist'+path).catch(()=>null)
   if(body)return route.fulfill({body,contentType:path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':path.endsWith('.woff2')?'font/woff2':path.endsWith('.wav')?'audio/wav':'image/webp'})
  }
  const response=await source(route.request().url())
  if(paths.includes(path))return route.fulfill({...response,body:homepageRuntime(response.body.toString(),template)})
  return route.fulfill(response)
 })
 const p=await context.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 for(const path of paths){
  await p.goto(origin+path,{waitUntil:'domcontentloaded'})
  await p.locator('.blog-brand').waitFor();await p.waitForTimeout(350)
  await p.locator('.blog-brand').click()
  await p.waitForURL(origin+'/')
  await p.locator('.moments-album-host:not([aria-hidden])').waitFor()
  await p.locator('#albums').scrollIntoViewIfNeeded()
  await p.locator('.moments-album-host .slot').waitFor({timeout:30000})
  assert.equal(await p.locator('#albums .blog-album-grid').count(),0)
  console.log(width,path,'-> home bookshelf passed')
 }
 // Existing member bundle, using the same navigation attribute as its sidebar.
 await p.goto(origin+'/member#/login',{waitUntil:'domcontentloaded'})
 await p.waitForTimeout(1000)
 await p.evaluate(()=>{const a=document.createElement('a');a.dataset.publicNavigation='';a.href='/';a.id='route-test-home';a.textContent='Club website';Object.assign(a.style,{position:'fixed',top:'0',left:'0',zIndex:'99999',background:'white'});document.body.append(a)})
 const loaded=p.waitForEvent('framenavigated',{predicate:f=>f===p.mainFrame()&&f.url()===origin+'/'})
 await p.locator('#route-test-home').click();await loaded
 await p.locator('.moments-album-host:not([aria-hidden])').waitFor();assert.equal(await p.locator('#route-test-home').count(),0)
 await p.locator('#albums').scrollIntoViewIfNeeded();await p.locator('.moments-album-host .slot').waitFor()
 console.log(width,'member document -> public home performed full document navigation')
 await p.goto(origin+'/about');await p.locator('.blog-brand').waitFor();await p.waitForTimeout(350);await p.locator('.blog-brand').click();await p.locator('.moments-album-host').waitFor()
 await p.goBack();await p.waitForURL(origin+'/about');await p.goForward();await p.waitForURL(origin+'/');await p.locator('.moments-album-host').waitFor()
 assert.equal(await p.locator('#albums .blog-album-grid').count(),0)
 await p.screenshot({path:'test-results/moments-routes/'+(live?'live-':'preview-')+width+'.png'})
 assert.deepEqual(errors,[])
 await context.close()
}}finally{await browser.close()}
