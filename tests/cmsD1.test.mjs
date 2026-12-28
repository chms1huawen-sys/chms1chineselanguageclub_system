import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFile } from 'node:fs/promises'
import { CMS_TABLES, cmsOperation, publicCmsSnapshot } from '../server/cmsModel.js'
import { cmsProfile, commitCms, loadCms, createCmsHandler, publishDueCms, notifyPublishedCms } from '../cloudflare/public-preview/cms.js'

const id = '10000000-0000-4000-8000-000000000001'
const mediaId = '20000000-0000-4000-8000-000000000001'
const profile = {id,role:'media_lead',is_active:true}
function fixture() {
  const data = Object.fromEntries(CMS_TABLES.map(table=>[table,[]]))
  data.blog_settings=[{id:1,title:'Club',content:{}}]
  data.blog_posts=[{id,title:'Story',slug:'story',status:'published',content_type:'article',content_year:2026,version:1,published_at:'2026-10-01T00:00:00Z'}]
  data.blog_media=[{id:mediaId,post_id:id,path:`${id}/display.webp`,original_path:`${id}/private.jpg`}]
  data.blog_links=[{id:'link',post_id:id,label:'Private',url:'https://example.com/private',visibility:'member'}]
  return data
}
test('D1 enforces chair/teacher/media roles, revocations and archive permissions',()=>{
  const data=fixture(), command={table:'blog_posts',action:'select'}
  for(const role of ['ordinary_member','vice_chairperson','treasurer','custom']) assert.throws(()=>cmsOperation(data,command,{...profile,role,can_manage_blog:true}),/BLOG_FORBIDDEN/)
  for(const role of ['chairperson','convener_teacher','advisor_teacher','advisor','media_lead','vice_media_lead','social_media_editor']) assert.equal(cmsOperation(data,command,{...profile,role}).result.length,1)
  assert.throws(()=>cmsOperation(data,command,{...profile,is_active:false}),/BLOG_FORBIDDEN/)
  assert.throws(()=>cmsOperation(data,command,{...profile,can_manage_blog:false}),/BLOG_FORBIDDEN/)
  assert.throws(()=>cmsOperation(data,{table:'blog_years',action:'upsert',values:{year:2026,is_archived:true}},profile),/BLOG_ARCHIVE_FORBIDDEN/)
  data.blog_years=[{year:2026,is_archived:true}]
  assert.throws(()=>cmsOperation(data,{rpc:'blog_studio_save',args:{p_post:data.blog_posts[0],p_version:1}},profile),/BLOG_YEAR_ARCHIVED/)
})
test('D1 saves preserve fields, reject conflicting versions and cross-post media',()=>{
  const data=fixture(), post={...data.blog_posts[0],body:'New text',author:'Writer',book_details:{isbn:'123'}}
  const args={p_post:post,p_version:1,p_links:[],p_media:[{id:mediaId,caption:'Caption',crop:{unit:'%',x:0,y:0,width:100,height:100}}]}
  const saved=cmsOperation(data,{rpc:'blog_studio_save',args},profile)
  assert.equal(saved.result.version,2)
  assert.equal(saved.result.author,'Writer')
  assert.equal(saved.data.blog_media[0].caption,'Caption')
  assert.throws(()=>cmsOperation(data,{rpc:'blog_studio_save',args:{...args,p_version:0}},profile),/BLOG_EDIT_CONFLICT/)
  assert.throws(()=>cmsOperation(data,{rpc:'blog_studio_save',args:{...args,p_post:{...post,id:mediaId}}},profile),/BLOG_EDIT_CONFLICT/)
  assert.throws(()=>cmsOperation(data,{rpc:'blog_studio_save',args:{...args,p_media:[{id:'other'}]}},profile),/CMS_MEDIA_OWNER_MISMATCH/)
  assert.throws(()=>cmsOperation(data,{rpc:'blog_studio_save',args:{...args,p_links:[{label:'Bad',url:'javascript:alert(1)',visibility:'public'}]}},profile),/CMS_INVALID_LINK/)
})
test('D1 public export excludes drafts, private original paths and member links',()=>{
  const data=fixture()
  data.blog_posts.push({...data.blog_posts[0],id:mediaId,slug:'draft',status:'draft',body:'SECRET_DRAFT'})
  const text=JSON.stringify(publicCmsSnapshot(data))
  assert.equal(JSON.parse(text).posts.length,1)
  for(const secret of ['SECRET_DRAFT','private.jpg','https://example.com/private']) assert.ok(!text.includes(secret))
})
function d1Adapter(sql) {
  return {
    prepare(query) {
      let args=[]
      const statement={bind(...values){args=values;return statement},async all(){return{results:sql.prepare(query).all(...args)}},async first(){return sql.prepare(query).get(...args)||null},run(){return sql.prepare(query).run(...args)}}
      return statement
    },
    async batch(statements){sql.exec('BEGIN');try{const results=statements.map(statement=>({meta:{changes:statement.run().changes}}));sql.exec('COMMIT');return results}catch(error){sql.exec('ROLLBACK');throw error}},
  }
}

test('batch photo removal checks ownership, archive and references atomically', () => {
  const data = fixture()
  const second = '20000000-0000-4000-8000-000000000002'
  data.blog_media.push({ id: second, post_id: id, path: id + '/second.webp' })
  const command = { rpc: 'blog_remove_post_photos', args: { postId: id, ids: [mediaId, second] } }
  data.blog_posts[0].cover_path = data.blog_media[0].path
  assert.throws(() => cmsOperation(data, command, profile), /IMAGE_STILL_REFERENCED/)
  delete data.blog_posts[0].cover_path
  data.blog_posts[0].body_document = { type: 'doc', content: [{ type: 'photo', attrs: { path: data.blog_media[1].path } }] }
  assert.throws(() => cmsOperation(data, command, profile), /IMAGE_STILL_REFERENCED/)
  delete data.blog_posts[0].body_document
  data.blog_years = [{ year: 2026, is_archived: true }]
  assert.throws(() => cmsOperation(data, command, profile), /BLOG_YEAR_ARCHIVED/)
  data.blog_years = []
  assert.throws(() => cmsOperation(data, { ...command, args: { ...command.args, ids: [mediaId, id] } }, profile), /CMS_MEDIA_OWNER_MISMATCH/)
  assert.equal(data.blog_media.length, 2)
  assert.equal(cmsOperation(data, command, profile).data.blog_media.length, 0)
})

test('scheduled notices wait for the matching public page and remain pending on delivery failure', async () => {
  const sql = new DatabaseSync(':memory:')
  try {
    sql.exec(await readFile(new URL('../cloudflare/public-preview/migrations/0001_cms.sql', import.meta.url), 'utf8'))
    sql.exec(await readFile(new URL('../cloudflare/public-preview/migrations/0002_cms_rate.sql', import.meta.url), 'utf8'))
    sql.exec('UPDATE cms_state SET active=1 WHERE id=1')
    const env = { CMS: d1Adapter(sql), BLOG_PUBLICATION_NOTICE_SECRET: 'fixture', CMS_AUTH_URL: 'https://test.supabase.co', CMS_AUTH_ANON_KEY: 'fixture' }
    const data = fixture()
    Object.assign(data.blog_posts[0], { status: 'scheduled', scheduled_at: '2026-01-01T00:00:00Z' })
    await commitCms(env.CMS, await loadCms(env.CMS), data, data.blog_posts[0].scheduled_at)
    await publishDueCms(env)
    const current = await loadCms(env.CMS)
    const preview = { snapshot: { cmsRevision: current.state.revision, posts: current.data.blog_posts }, publicSite: { origin: 'https://chms1clc.org', pages: {} } }
    let count = 0
    const delivery = async () => { count++; return Response.json({ delivered: true }) }
    await notifyPublishedCms(env, preview, delivery)
    assert.equal(count, 0)
    preview.publicSite.pages['/blog/story'] = 'article'
    await assert.rejects(notifyPublishedCms(env, preview, async () => new Response(null, { status: 503 })))
    assert.ok((await loadCms(env.CMS)).data.blog_posts[0].publish_notice_pending)
    await notifyPublishedCms(env, preview, delivery)
    await notifyPublishedCms(env, preview, delivery)
    assert.equal(count, 1)
    assert.equal((await loadCms(env.CMS)).data.blog_posts[0].publish_notice_pending, undefined)
  } finally { sql.close() }
})
test('D1 commits are atomic, stale revisions cannot partially overwrite records',async()=>{
  const sql=new DatabaseSync(':memory:')
  try{
    sql.exec(await readFile(new URL('../cloudflare/public-preview/migrations/0001_cms.sql',import.meta.url),'utf8'))
    sql.exec('UPDATE cms_state SET active=1 WHERE id=1')
    const db=d1Adapter(sql), empty=await loadCms(db)
    await commitCms(db,empty,fixture(),'2026-10-18T00:00:00Z')
    const initial=await loadCms(db), a=structuredClone(initial.data), b=structuredClone(initial.data)
    a.blog_posts[0].title='First'; b.blog_posts[0].title='Second'
    await commitCms(db,initial,a,'2026-10-18T00:01:00Z')
    await assert.rejects(commitCms(db,initial,b,'2026-10-18T00:02:00Z'),/BLOG_EDIT_CONFLICT/)
    assert.equal((await loadCms(db)).data.blog_posts[0].title,'First')
  }finally{sql.close()}
})
test('Authentication verifies chair access and rejects vice-chair, inactive and revoked accounts',async()=>{
  const chairRequest=async url=>Response.json(String(url).includes('/auth/v1/user')?{id}:[{...profile,role:'chairperson'}])
  const chair=await cmsProfile(new Request('https://chms1clc.org/api/blog-admin',{headers:{Authorization:'Bearer test'}}),{CMS_AUTH_URL:'https://example.supabase.co',CMS_AUTH_ANON_KEY:'anon'},chairRequest)
  assert.equal(chair.role,'chairperson')
  for(const override of [{role:'vice_chairperson',can_manage_blog:true},{role:'chairperson',is_active:false},{role:'chairperson',can_manage_blog:false},{role:'media_lead',is_active:false},{role:'media_lead',can_manage_blog:false}]){
    let calls=0
    const request=async()=>Response.json(++calls===1?{id}:[{...profile,...override}])
    await assert.rejects(cmsProfile(new Request('https://chms1clc.org/api/blog-admin',{headers:{Authorization:'Bearer test'}}),{CMS_AUTH_URL:'https://example.supabase.co',CMS_AUTH_ANON_KEY:'anon'},request),/BLOG_FORBIDDEN/)
  }
  const handler=createCmsHandler({authenticate:async()=>{throw Object.assign(new Error('LOGIN_REQUIRED'),{status:401})}})
  const result=await handler(new Request('https://chms1clc.org/api/blog-admin',{method:'POST',body:'{}'}),{CMS:{}})
  assert.equal(result.status,401)
  const badOrigin=await handler(new Request('https://chms1clc.org/api/blog-admin',{method:'POST',headers:{Origin:'https://evil.example'},body:'{}'}),{CMS:{}})
  assert.equal(badOrigin.status,403)
})

test('Worker auth uses manual redirects and refuses credential forwarding',async()=>{
  const request=new Request('https://chms1clc.org/api/blog-admin',{headers:{Authorization:'Bearer test'}})
  const env={CMS_AUTH_URL:'https://example.supabase.co',CMS_AUTH_ANON_KEY:'anon'}
  for(const redirectAt of [0,1]){
    let calls=0
    await assert.rejects(cmsProfile(request,env,async(url,options)=>{
      assert.equal(options.redirect,'manual')
      return calls++===redirectAt?new Response(null,{status:302,headers:{Location:'https://untrusted.example'}}):Response.json({id})
    }),/AUTH_REDIRECT_REFUSED/)
    assert.equal(calls,redirectAt+1)
  }
  await assert.rejects(cmsProfile(request,env,async(url,options)=>{
    assert.equal(options.redirect,'manual')
    return Response.json({error:'Invalid token'},{status:401})
  }),/LOGIN_REQUIRED/)
})

test('Worker status and overview selects use the full authenticated handler',async()=>{
  const sql=new DatabaseSync(':memory:')
  try{
    sql.exec(await readFile(new URL('../cloudflare/public-preview/migrations/0001_cms.sql',import.meta.url),'utf8'))
    sql.exec(await readFile(new URL('../cloudflare/public-preview/migrations/0002_cms_rate.sql',import.meta.url),'utf8'))
    sql.exec('UPDATE cms_state SET active=1 WHERE id=1')
    const db=d1Adapter(sql)
    await commitCms(db,await loadCms(db),fixture(),new Date().toISOString())
    const handler=createCmsHandler({authenticate:async()=>({...profile,role:'chairperson'})})
    for(const command of [{action:'status'},...['blog_posts','blog_categories','blog_tags','blog_years','blog_settings'].map(table=>({action:'select',table,columns:'*',filters:[],orders:[],start:0,end:99}))]){
      const response=await handler(new Request('https://chms1clc.org/api/blog-admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)}),{CMS:db})
      assert.equal(response.status,200)
      const result=await response.json()
      if(command.action==='status')assert.equal(result.active,true)
      else assert.ok(Array.isArray(result.data))
    }
  }finally{sql.close()}
})

test('R2 upload validates bytes, stays private until referenced, and refuses deleting referenced media',async()=>{
  const sql=new DatabaseSync(':memory:'), objects=new Map()
  try{
    sql.exec(await readFile(new URL('../cloudflare/public-preview/migrations/0001_cms.sql',import.meta.url),'utf8'))
    sql.exec(await readFile(new URL('../cloudflare/public-preview/migrations/0002_cms_rate.sql',import.meta.url),'utf8'))
    sql.exec('UPDATE cms_state SET active=1 WHERE id=1')
    const db=d1Adapter(sql)
    await commitCms(db,await loadCms(db),fixture(),new Date().toISOString())
    const bucket={
      async put(key,bytes,options={}){if(objects.has(key)&&options.onlyIf)return null;objects.set(key,{body:bytes,size:bytes.byteLength,...options});return{key}},
      async get(key){return objects.get(key)||null},async head(key){return objects.get(key)||null},async delete(keys){for(const key of keys)objects.delete(key)},
    }
    const handler=createCmsHandler({authenticate:async()=>profile}), env={CMS:db,PUBLIC_SITE:bucket}
    const image=await readFile(new URL('../public/login-group-2026.jpeg',import.meta.url))
    const upload=bytes=>handler(new Request('https://chms1clc.org/api/blog-admin/upload',{method:'POST',headers:{'Content-Type':'image/jpeg','x-upload-bucket':'blog-photos','x-upload-owner':id},body:bytes}),env)
    const invalid=await upload(new TextEncoder().encode('<svg onload="alert(1)"></svg>'))
    assert.equal(invalid.status,400);assert.equal(objects.size,0)
    const response=await upload(image)
    assert.equal(response.status,200)
    const {data:{path}}=await response.json()
    assert.match(path,/\/r2-/);assert.equal(objects.size,2)
    const call=command=>handler(new Request('https://chms1clc.org/api/blog-admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)}),env)
    const inserted=await call({table:'blog_media',action:'insert',values:{post_id:id,path,caption:'R2 test'}})
    assert.equal(inserted.status,200)
    const imageRead=await call({action:'image',bucket:'blog-photos',path})
    assert.equal(imageRead.status,200);assert.equal(imageRead.headers.get('Cache-Control'),'private, no-store')
    const denied=await call({action:'removeImages',paths:[path]})
    assert.equal(denied.status,409);assert.equal(objects.size,2)
    const arbitrary=await call({action:'removeImages',paths:['backups/secret.7z']})
    assert.equal(arbitrary.status,400);assert.equal(objects.size,2)
    const secret=await call({table:'users',action:'select'})
    assert.equal(secret.status,400)
    // Settings images use a separate namespace and may be previewed before saving.
    const uploadSite=()=>handler(new Request('https://chms1clc.org/api/blog-admin/upload',{method:'POST',headers:{'Content-Type':'image/jpeg','x-upload-bucket':'blog-site-media','x-upload-owner':'site'},body:image}),env)
    const paths=[]
    for(let i=0;i<2;i++){
      const uploaded=await uploadSite()
      assert.equal(uploaded.status,200)
      const {data}=await uploaded.json();paths.push(data.path)
      assert.match(data.path,/^site\/r2-/)
      assert.equal((await call({action:'image',bucket:'blog-site-media',path:data.path})).status,200)
      assert.equal((await handler(new Request('https://chms1clc.org/api/blog-site-image?'+new URLSearchParams({path:data.path})),env)).status,404)
    }
    assert.notEqual(paths[0],paths[1])
    const settings={hero_path:'https://chms1clc.org/api/blog-site-image?'+new URLSearchParams({path:paths[1]}),content:{about_image:'https://chms1clc.org/api/blog-site-image?'+new URLSearchParams({path:paths[0]})}}
    assert.equal((await call({table:'blog_settings',action:'update',values:settings,filters:[{column:'id',value:1}]})).status,200)
    for(const path of paths)assert.equal((await handler(new Request('https://chms1clc.org/api/blog-site-image?'+new URLSearchParams({path})),env)).status,200)
  }finally{sql.close()}
})
