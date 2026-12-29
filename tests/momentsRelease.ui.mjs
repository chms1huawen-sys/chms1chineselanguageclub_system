import { createServer } from 'node:http'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { homepageRuntime } from '../cloudflare/public-preview/homepageRuntime.js'
import { withPublicStyles } from '../server/publicStyles.js'

const origin='https://chms1clc.org'
const template=withPublicStyles(await readFile('dist/index.html','utf8'),JSON.parse(await readFile('dist/.vite/manifest.json','utf8')))
const html=homepageRuntime(await (await fetch(origin)).text(),template)
const mime={'.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.wav':'audio/wav','.json':'application/json'}
const baseline={}
for(const path of ['/member','/blog/story-2026-55a63375']){
 const response=await fetch(origin+path),body=await response.text()
 baseline[path]={status:response.status,sha256:createHash('sha256').update(body).digest('hex')}
}
await mkdir('test-results/moments-integration',{recursive:true})
await writeFile('test-results/moments-integration/release-baseline.json',JSON.stringify(baseline,null,2))
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost')
  if(url.pathname==='/'){res.setHeader('Content-Type','text/html');res.end(html);return}
  const file=resolve('dist','.'+decodeURIComponent(url.pathname))
  if(file.startsWith(resolve('dist')+'/')||file.startsWith(resolve('dist')+'\\')){
   const body=await readFile(file).catch(()=>null)
   if(body){res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(body);return}
  }
  const response=await fetch(origin+url.pathname+url.search)
  res.statusCode=response.status;res.setHeader('Content-Type',response.headers.get('Content-Type')||'application/octet-stream');res.end(Buffer.from(await response.arrayBuffer()))
 }catch(error){res.statusCode=500;res.end(String(error))}
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
try{
 for(const file of ['tests/momentsAlbum.ui.mjs','tests/momentsInline.ui.mjs'])await new Promise((done,reject)=>{
  const child=spawn(process.execPath,[file],{stdio:'inherit',env:{...process.env,TEST_ORIGIN:'http://127.0.0.1:'+server.address().port}})
  child.on('error',reject);child.on('exit',code=>code===0?done():reject(new Error(file+' failed: '+code)))
 })
}finally{await new Promise(done=>server.close(done))}
