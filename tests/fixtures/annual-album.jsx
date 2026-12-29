import {createRoot} from 'react-dom/client'
import {useEffect,useState} from 'react'
import {StudioSettings} from '/src/pages/BlogStudioEditors.jsx'
import BlogManagement from '/src/pages/BlogManagement.jsx'
import {supabase} from '/src/supabaseClient.js'
import {PUBLIC_ORIGIN} from '/src/utils/siteOrigins.js'
import '/src/index.css'
import '/src/pages/Blog.css'
import '/src/pages/BlogStudio.css'

// This fixture never sends admin writes to a connected service.
const db=await new Promise((resolve,reject)=>{const request=indexedDB.open('album-design-local-acceptance',1);request.onupgradeneeded=()=>request.result.createObjectStore('data');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})
const local=async(key,value)=>new Promise((resolve,reject)=>{const tx=db.transaction('data',value===undefined?'readonly':'readwrite'),store=tx.objectStore('data'),request=value===undefined?store.get(key):store.put(value,key);let result;request.onsuccess=()=>result=request.result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error)})
const nativeFetch=window.fetch.bind(window)
const snapshot=await(await nativeFetch('/api/blog-public')).json()
const localPosts=Array.from({length:26},(_,index)=>({...snapshot.posts[index%snapshot.posts.length],id:crypto.randomUUID(),title:'本地滚动验收 '+String(index+1).padStart(2,'0'),status:'published',content_type:'event',content_year:2026,updated_at:'2026-12-29T08:00:00Z'}))
const collections={blog_posts:localPosts,blog_categories:snapshot.categories,blog_tags:snapshot.tags,blog_years:[],blog_media:[],blog_links:[]}
let site=await local('settings')
if(!site){site=snapshot.settings;await local('settings',site)}
supabase.auth.getSession=async()=>({data:{session:{access_token:'local-acceptance-only'}},error:null})
window.fetch=async(input,init={})=>{
 const url=new URL(typeof input==='string'?input:input.url,location.href)
 if(url.origin===PUBLIC_ORIGIN&&url.pathname.startsWith('/api/blog-admin')){
  if(url.pathname.endsWith('/upload')){
   window.albumLocalUploadCount=(window.albumLocalUploadCount||0)+1
   if(window.albumLocalFailUpload)return Response.json({error:'LOCAL_UPLOAD_FAILURE'},{status:503})
   const file=init.body,path='site/r2-'+crypto.randomUUID()+'.'+({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[file.type])
   await local(path,file);return Response.json({data:{path},provider:'cloudflare-r2'})
  }
  const command=JSON.parse(init.body)
  if(command.action==='status')return Response.json({active:true})
  if(command.action==='image'){const file=await local(command.path);return file?new Response(file):new Response(null,{status:404})}
  if(command.table==='blog_settings'){
   if(command.action==='update'){site={...site,...command.values};await local('settings',site)}
   return Response.json({data:site})
  }
  if(command.action==='select'&&collections[command.table])return Response.json({data:collections[command.table].slice(command.start||0,(command.end??9999)+1)})
  return Response.json({error:'LOCAL_OPERATION_UNSUPPORTED'},{status:400})
 }
 if((init.method||'GET')!=='GET'&&(init.method||'GET')!=='HEAD')return new Response(null,{status:405})
 return nativeFetch(input,init)
}
window.albumLocalRead=()=>local('settings')
window.albumLocalAsset=path=>local(path)
export default function LocalSettings(){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('')
 useEffect(()=>{if(location.hash==='#annual-album-heading')document.getElementById('annual-album-heading')?.scrollIntoView({block:'start'})},[])
 async function run(work,success){setBusy(true);setMessage('');setError('');try{await work();setMessage(success||'本地已保存');return true}catch(err){setError(err.message);return false}finally{setBusy(false)}}
 const studio=new URLSearchParams(location.search).has('studio')
 return <main className="club-blog"><h1 style={{fontSize:22,padding:16}}>年度相册 · 本地验收</h1><p style={{padding:'0 16px'}}>仅存于本机浏览器，不会上传或保存到线上。</p>{studio?<BlogManagement profile={{id:'10000000-0000-4000-8000-000000000001',role:'media_lead',is_active:true}}/>:<div className="bs-layout" style={{display:'block'}}><div className="bs-workspace">{message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}<StudioSettings initial={site} busy={busy} run={run} reload={async()=>{}} setDirty={()=>{}} albumYears={[2025,2026]} en={false}/></div></div>}</main>
}
createRoot(document.getElementById('root')).render(<LocalSettings/> )
