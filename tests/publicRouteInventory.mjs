import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const origin='https://chms1clc.org'
const sitemap=await (await fetch(origin+'/sitemap.xml')).text()
const routes=[...new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>new URL(match[1]).pathname))]
assert.ok(routes.length>=7)
const entry=(await readFile('dist/index.html','utf8')).match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/)[1]
for(let offset=0;offset<routes.length;offset+=4){
 await Promise.all(routes.slice(offset,offset+4).map(async path=>{
  const response=await fetch(origin+path),html=await response.text()
  assert.equal(response.status,200,path)
  assert.ok(html.includes(entry),path+' must share the current public runtime')
  assert.ok(html.includes('name="public-home-runtime"'),path)
  if(path==='/')assert.ok(!html.includes('blog-album-grid'))
 }))
}
for(const path of ['/?view=blog','/?q=学会','/?app=blog','/activities?all=1']){
 const r=await fetch(origin+path);assert.equal(r.status,200,path);assert.ok((await r.text()).includes(entry),path)
}
const redirect=await fetch('https://www.chms1clc.org/about?test=1',{redirect:'manual'})
assert.equal(redirect.status,308);assert.equal(redirect.headers.get('Location'),origin+'/about?test=1')
const baseline=JSON.parse(await readFile('test-results/moments-integration/release-baseline.json','utf8'))
const member=await fetch(origin+'/member'),html=await member.text()
assert.equal(member.status,200)
if(process.env.EXPECT_MEMBER_UPDATE==='1'){
 const source=await fetch('https://chms1chineselanguageclubsystem.vercel.app/member')
 assert.equal(source.status,200)
 assert.equal(html,await source.text(),'member proxy must use the current Vercel release')
 assert.match(member.headers.get('X-Robots-Tag')||'',/noindex/)
 console.log(routes.length+' sitemap routes + query entries + www redirect passed; member proxy matches current Vercel release')
}else{
 assert.equal(createHash('sha256').update(html).digest('hex'),baseline['/member'].sha256,'member HTML must retain its original release')
 console.log(routes.length+' sitemap routes + query entries + www redirect passed; member HTML unchanged')
}
