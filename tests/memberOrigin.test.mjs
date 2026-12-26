import test from 'node:test'
import assert from 'node:assert/strict'
import { memberResource, serveMemberResource } from '../cloudflare/public-preview/memberOrigin.js'
const origin = 'https://chms1clc.org'
test('only exact member routes and explicit member article views use the origin', () => {
  for (const path of ['/member','/blog-admin','/blog/story?member_view=1','/manifest.json','/firebase-messaging-sw.js','/api/blog-media']) {
    const url = new URL(path, origin)
    assert.ok(memberResource(url.pathname,url))
  }
  for (const path of ['/api/anything','/member/unknown','/blog/story','/blog/story?member_view=0']) {
    const url = new URL(path, origin)
    assert.equal(memberResource(url.pathname,url),null)
  }
})
test('member HTML forwards no credentials, strips cookies and disables caching', async () => {
  const response = await serveMemberResource(new Request(origin+'/member?target=https://evil.example',{headers:{Authorization:'Bearer secret',Cookie:'private=1'}}),'page',async(url,options)=>{
    assert.equal(url,'https://chms1chineselanguageclubsystem.vercel.app/member')
    assert.equal(options.headers,undefined)
    assert.equal(options.redirect,'manual')
    return new Response('<html>Member</html>',{headers:{'Content-Type':'text/html','Set-Cookie':'oops=1','Cache-Control':'public,max-age=3600'}})
  })
  assert.equal(response.status,200)
  assert.equal(response.headers.get('set-cookie'),null)
  assert.equal(response.headers.get('Cache-Control'),'private, no-store')
  assert.equal(response.headers.get('X-Robots-Tag'),'noindex, nofollow')
})
test('origin errors, external page redirects and wrong MIME fail closed; SW retains scope', async () => {
  const request = new Request(origin+'/member')
  assert.equal((await serveMemberResource(request,'page',async()=>new Response('',{headers:{'Content-Type':'application/json'}}))).status,502)
  assert.equal((await serveMemberResource(request,'page',async()=>new Response(null,{status:302,headers:{Location:'https://evil.example'}}))).status,502)
  assert.equal((await serveMemberResource(request,'page',async()=>{throw new Error('offline')})).status,503)
  const sw=await serveMemberResource(new Request(origin+'/firebase-messaging-sw.js'),'worker',async()=>new Response('/* sw */',{headers:{'Content-Type':'application/javascript'}}))
  assert.equal(sw.headers.get('Service-Worker-Allowed'),'/')
})
