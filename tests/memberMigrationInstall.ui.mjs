import {createRequire} from 'node:module'
import {readFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const old='https://chms1chineselanguageclubsystem.vercel.app',current='https://chms1clc.org'
const browser=await chromium.launch({channel:'chrome'})
await mkdir('test-results/member-install',{recursive:true})
async function scenario(mode,ua='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:ua,serviceWorkers:'block'})
 await context.addInitScript(mode=>{
  localStorage.setItem('existing-session','unchanged')
  window.installCalls=[]
  Object.defineProperty(navigator,'install',{configurable:true,value:mode==='unsupported'?undefined:async options=>{
   window.installCalls.push(options)
   if(mode==='abort')throw new DOMException('Cancelled','AbortError')
   if(mode==='error')throw new DOMException('Unavailable','NotSupportedError')
   if(mode==='hold')return new Promise(resolve=>window.finishInstall=resolve)
  }})
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.copiedUrl=text}})
 },mode)
 await context.route('https://**/*',async route=>{
  const url=new URL(route.request().url())
  assert.ok([old,current].includes(url.origin),'no unexpected external destination')
  assert.ok(['GET','HEAD'].includes(route.request().method()),'migration must not write account data')
  if(url.origin===old&&url.pathname==='/member')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>Legacy fixture</title><script src="/legacy-member-update.js" defer></script>'})
  if(url.pathname==='/member')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Member web fixture</title><p>Web member entry</p>'})
  const files={'/legacy-member-update.js':'text/javascript','/member-install.js':'text/javascript','/member-install.css':'text/css','/member-install.html':'text/html','/manifest.json':'application/manifest+json','/logo-192.png':'image/png','/logo-512.png':'image/png','/favicon.ico':'image/x-icon'}
  if(files[url.pathname])return route.fulfill({contentType:files[url.pathname],body:await readFile('public'+url.pathname)})
  return route.fulfill({status:404,body:''})
 })
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
 return {p,context,errors}
}
try{
 for(const mode of ['unsupported','success','error','abort','hold']){
  const {p,context,errors}=await scenario(mode);await p.goto(old+'/member')
  const link=p.getByRole('link',{name:'前往新版',exact:true});await link.click()
  if(mode==='abort'){
   await p.getByRole('status').filter({hasText:'安装已取消'}).waitFor()
   assert.equal(new URL(p.url()).origin,old,'cancellation must not force navigation')
   assert.deepEqual(await p.evaluate(()=>window.installCalls),[{manifest:current+'/manifest.json'}])
   await link.click();await p.waitForURL(current+'/member-install.html')
  }else if(mode==='hold'){
   await link.dispatchEvent('click',{button:0});assert.equal(await p.evaluate(()=>window.installCalls.length),1,'repeated clicks must not duplicate installation')
   await p.evaluate(()=>window.finishInstall());await p.waitForURL(current+'/member#/')
  }else await p.waitForURL(current+(mode==='success'?'/member#/':'/member-install.html'))
  if(new URL(p.url()).origin===current&&mode!=='success'&&mode!=='hold'){
   assert.equal(await p.getByRole('link',{name:'直接使用网页版',exact:true}).getAttribute('href'),current+'/member#/')
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
  }
  assert.equal(await p.evaluate(()=>localStorage.getItem('existing-session')),'unchanged')
  assert.deepEqual(errors,[]);await context.close();console.log('legacy button',mode,'passed')
 }
 for(const mode of ['success','error','abort']){
  const {p,context,errors}=await scenario(mode);await p.goto(current+'/member-install.html');await p.locator('#install').click()
  await p.getByRole('status').filter({hasText:mode==='success'?'安装已完成':mode==='abort'?'已取消安装':'暂时无法直接安装'}).waitFor()
  assert.deepEqual(await p.evaluate(()=>window.installCalls),[{manifest:current+'/manifest.json'}])
  assert.deepEqual(errors,[]);await context.close();console.log('guide native',mode,'passed')
 }
 for(const [name,ua]of [['android',undefined],['ios','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'],['embedded','Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Version/4.0 Chrome/131.0 Mobile Safari/537.36 Instagram']]){
  const {p,context,errors}=await scenario('unsupported',ua);await p.goto(current+'/member-install.html')
  await p.getByRole('heading',{name:'安装新版会员系统'}).waitFor()
  assert.equal(await p.locator('#install').isVisible(),false,'unsupported browsers must not show a dead install button')
  if(name==='android'){
   await p.evaluate(()=>{const event=new Event('beforeinstallprompt',{cancelable:true});event.prompt=async()=>window.prompted=true;event.userChoice=Promise.resolve({outcome:'dismissed'});window.dispatchEvent(event)})
   await p.locator('#install').click();await p.getByRole('status').filter({hasText:'已取消安装'}).waitFor();assert.equal(await p.evaluate(()=>window.prompted),true)
   await p.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));await p.getByRole('status').filter({hasText:'新版已安装'}).waitFor()
  }else if(name==='ios')assert.match(await p.locator('#steps').textContent(),/Safari.*分享/s)
  else{await p.locator('#copy').click();assert.equal(await p.evaluate(()=>window.copiedUrl),current+'/member#/')}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
  await p.screenshot({path:'test-results/member-install/'+name+'.png',fullPage:true})
  await p.getByRole('link',{name:'直接使用网页版',exact:true}).click();await p.waitForURL(current+'/member#/')
  assert.deepEqual(errors,[]);await context.close();console.log('guide',name,'passed')
 }
}finally{await browser.close()}
