import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { makePublicSnapshot } from '../src/utils/publicSnapshot.js'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin='https://chms1clc.org',uid='00000000-0000-4000-8000-000000000023',drive='https://drive.google.com/drive/folders/test-album'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const member of [false,true])for(const linked of [false,true]){
  const context=await browser.newContext({serviceWorkers:'block'})
  if(member)await context.addInitScript(({uid})=>localStorage.setItem('sb-xvzxewqeadppzsbczfak-auth-token',JSON.stringify({access_token:'fixture-access',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:uid}})),{uid})
  const post={id:'event',slug:'test-event',title:'Original album test',status:'published',content_type:'event'}
  const snapshot=makePublicSnapshot({settings:{title:'Club'},posts:[post],media:[],links:[],downloads:linked?[{post_id:'event',drive_url:drive}]:[],categories:[],tags:[]})
  await context.route('**/*',async route=>{
   const {pathname,hostname}=new URL(route.request().url())
   if(pathname==='/api/blog-public')return route.fulfill({json:snapshot})
   if(pathname==='/api/blog-member')return route.fulfill({json:{active:true,links:[],drive_url:linked?drive:null}})
   if(hostname.endsWith('.supabase.co')){
    if(pathname==='/auth/v1/user')return route.fulfill({json:{id:uid}})
    if(pathname==='/rest/v1/users')return route.fulfill({json:{id:uid,name:'Test',role:'member',is_active:true}})
   }
   if(pathname.startsWith('/blog/'))return route.fulfill({path:'dist/index.html',contentType:'text/html'})
   if(pathname.startsWith('/assets/')||pathname==='/app-launch.js')return route.fulfill({body:await readFile('dist'+pathname),contentType:pathname.endsWith('.css')?'text/css':'application/javascript'})
   return route.abort()
  })
  const page=await context.newPage();await page.goto(origin+'/blog/test-event');await page.getByRole('heading',{name:post.title,exact:true}).waitFor()
  if(member&&linked)await page.getByRole('link',{name:'前往 Google Drive 下载'}).waitFor()
  else if(!member&&linked)await page.getByRole('link',{name:'会员登入后下载原图'}).waitFor()
  else {await page.waitForTimeout(300);assert.equal(await page.locator('.blog-download').count(),0)}
  console.log({member,linked,passed:true});await context.close()
 }
}finally{await browser.close()}
