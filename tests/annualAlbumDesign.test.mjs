import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {imageSize} from 'image-size'
import {ANNUAL_ALBUM_PARTS,normalizeAnnualAlbums,validateAnnualAlbums,validateAnnualAlbumFile} from '../src/utils/annualAlbumDesign.js'
import {r2SiteUrl} from '../src/utils/r2Asset.js'
import {CMS_TABLES,cmsOperation,publicCmsSnapshot} from '../server/cmsModel.js'
import {staticPublicSnapshot} from '../server/staticPublicSnapshot.js'

const path='site/r2-10000000-0000-4000-8000-000000000001.png',url=r2SiteUrl(path)
test('templates preserve the current physical surface dimensions',async()=>{
 for(const [part,spec]of Object.entries(ANNUAL_ALBUM_PARTS)){
  const size=imageSize(await readFile(new URL('../src/moments-album/templates/'+part+'.png',import.meta.url)))
  const scale=part==='front'?2:1
  assert.equal(size.width,spec.width*scale);assert.equal(size.height,spec.height*scale)
 }
})
test('annual artwork rejects scripts, CSS injection, foreign URLs and invalid year/parts',()=>{
 assert.deepEqual(normalizeAnnualAlbums({2026:{front:url,spine:'/public-media/blog-site-media/'+path,private:'secret'},2027:{},bad:{front:url}}),{2026:{front:url,spine:'/public-media/blog-site-media/'+path},2027:{}})
 for(const value of [{2026:{front:'javascript:alert(1)'}},{2026:{front:'https://foreign.example/image.png'}},{2026:{front:'data:image/png;base64,AA=='}},{2026:{front:'blob:local'}},{2026:{layout:'change'}},{1960:{front:url}},{2201:{front:url}}])assert.throws(()=>validateAnnualAlbums(value))
 assert.equal(validateAnnualAlbums({2026:{front:url}})[2026].front,url)
})
test('upload validation accepts native and double size, rejects wrong ratios and oversized files',async()=>{
 let closed=0
 for(const [width,height] of [[785,830],[1570,1660],[972,910],[1944,1820]])await validateAnnualAlbumFile({type:'image/png',size:100},'front',false,async()=>({width,height,close(){closed++}}))
 await assert.rejects(()=>validateAnnualAlbumFile({type:'image/png',size:100},'front',false,async()=>({width:100,height:100,close(){closed++}})),/785/)
 await assert.rejects(()=>validateAnnualAlbumFile({type:'image/svg+xml',size:100},'front'))
 await assert.rejects(()=>validateAnnualAlbumFile({type:'image/png',size:11*1024*1024},'front'))
 assert.equal(closed,5)
})
test('existing CMS permission gates persist designs, public export strips extras and R2 copies include each asset',()=>{
 const data=Object.fromEntries(CMS_TABLES.map(table=>[table,[]]));data.blog_settings=[{id:1,title:'Club',content:{member_login:{title:'Private settings'},unrelated:'keep'}}]
 const command={table:'blog_settings',action:'update',filters:[{column:'id',value:1}],values:{content:{...data.blog_settings[0].content,annual_albums:{2026:{front:url},2027:{spine:url}}}}}
 assert.throws(()=>cmsOperation(data,command,{role:'ordinary_member',is_active:true}),/BLOG_FORBIDDEN/)
 assert.throws(()=>cmsOperation(data,command,{role:'media_lead',is_active:false}),/BLOG_FORBIDDEN/)
 const saved=cmsOperation(data,command,{role:'media_lead',is_active:true})
 assert.equal(saved.data.blog_settings[0].content.unrelated,'keep')
 assert.throws(()=>cmsOperation(data,{...command,values:{content:{annual_albums:{2026:{front:'javascript:bad'}}}}},{role:'media_lead',is_active:true}),/CMS_INVALID_ALBUM_DESIGN/)
 const snapshot=publicCmsSnapshot(saved.data)
 assert.equal(snapshot.settings.content.member_login,undefined)
 assert.equal(snapshot.settings.content.annual_albums[2026].front,url)
 const local=staticPublicSnapshot(snapshot,'https://example.supabase.co')
 assert.equal(local.snapshot.settings.content.annual_albums[2026].front,'/public-media/blog-site-media/'+path)
 assert.equal(local.candidates.filter(row=>row.path===path).length,1)
})
