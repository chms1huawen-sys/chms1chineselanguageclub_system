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
  if(url.pathname==='/member')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Member web fixture</title><script src="/app-launch.js"></script><p>Web member entry</p>'})
  const files={'/app-launch.js':'text/javascript','/legacy-member-update.css':'text/css','/member-install-prompt.js':'text/javascript','/legacy-member-update.js':'text/javascript','/member-install.js':'text/javascript','/member-install.html':'text/html','/manifest.json':'application/manifest+json','/logo-192.png':'image/png','/logo-512.png':'image/png','/favicon.ico':'image/x-icon'}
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
   await link.click();await p.waitForURL(current+'/member?install=1#/')
  }else if(mode==='hold'){
   await link.dispatchEvent('click',{button:0});assert.equal(await p.evaluate(()=>window.installCalls.length),1,'repeated clicks must not duplicate installation')
   await p.evaluate(()=>window.finishInstall());await p.waitForURL(current+'/member#/')
  }else await p.waitForURL(current+(mode==='success'?'/member#/':'/member?install=1#/'))
  if(new URL(p.url()).origin===current&&mode!=='success'&&mode!=='hold'){
   const dialog=p.locator('.member-install-dialog');await dialog.waitFor()
   assert.equal(await p.getByRole('heading',{name:'安装步骤',exact:true}).count(),0)
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
   await dialog.getByRole('button',{name:'继续使用会员系统',exact:true}).click();await dialog.waitFor({state:'detached'})
   assert.equal(p.url(),current+'/member#/')
  }
  assert.equal(await p.evaluate(()=>localStorage.getItem('existing-session')),'unchanged')
  assert.deepEqual(errors,[]);await context.close();console.log('legacy button',mode,'passed')
 }
 for(const mode of ['success','error','abort']){
  const {p,context,errors}=await scenario(mode);await p.goto(current+'/member?install=1#/');await p.locator('[data-install]').click()
  if(mode==='success')await p.locator('.member-install-dialog').waitFor({state:'detached'})
  else await p.getByRole('status').filter({hasText:mode==='abort'?'安装已取消':'暂时无法打开安装弹窗'}).waitFor()
  assert.equal(await p.evaluate(()=>window.installCalls.length),1)
  assert.deepEqual(errors,[]);await context.close();console.log('guide native',mode,'passed')
 }
 for(const [name,ua]of [['android',undefined],['ios','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'],['embedded','Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Version/4.0 Chrome/131.0 Mobile Safari/537.36 Instagram']]){
  const {p,context,errors}=await scenario('unsupported',ua);await p.goto(current+'/member?install=1#/')
  await p.getByRole('heading',{name:'安装新版会员系统'}).waitFor()
  assert.equal(await p.locator('[data-install]').isDisabled(),true,'do not claim the native popup is available before the browser provides it')
  if(name==='android'){
   await p.evaluate(()=>{const event=new Event('beforeinstallprompt',{cancelable:true});event.prompt=async()=>window.prompted=true;event.userChoice=Promise.resolve({outcome:'dismissed'});window.dispatchEvent(event)})
   await p.locator('[data-install]').click();await p.getByRole('status').filter({hasText:'安装已取消'}).waitFor();assert.equal(await p.evaluate(()=>window.prompted),true)
   assert.equal(await p.locator('[data-install]').isDisabled(),true,'a consumed native prompt cannot be reused')
  }
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
  await p.screenshot({path:'test-results/member-install/'+name+'.png',fullPage:true})
  await p.getByRole('button',{name:'继续使用会员系统',exact:true}).click();await p.locator('.member-install-dialog').waitFor({state:'detached'});assert.equal(p.url(),current+'/member#/')
  assert.deepEqual(errors,[]);await context.close();console.log('guide',name,'passed')
 }
}finally{await browser.close()}
