import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { showOriginalAlbum } from '../src/utils/blogDownload.js'
import { makePublicSnapshot } from '../src/utils/publicSnapshot.js'
const url='https://drive.google.com/drive/folders/private-album'
test('album availability requires a real Drive URL; public snapshots reveal only its presence',()=>{
 const row={id:'event',slug:'event',title:'Event',status:'published',content_type:'event'}
 const input={settings:{title:'Club'},posts:[row],media:[],links:[],categories:[],tags:[]}
 for(const drive_url of [null,'','https://example.com/not-drive',url]){
  const snapshot=makePublicSnapshot({...input,downloads:[{post_id:row.id,drive_url}]})
  const post=snapshot.posts[0]
  assert.equal(post.has_original_album,drive_url===url)
  assert.equal(showOriginalAlbum(post,false,null,[]),drive_url===url)
  assert.equal(showOriginalAlbum(post,true,drive_url,[]),drive_url===url)
  assert.ok(!JSON.stringify(snapshot).includes('private-album'))
 }
 assert.equal(showOriginalAlbum(row,false,null,[]),false)
 assert.equal(showOriginalAlbum({...row,has_original_album:true},true,null,[]),false)
 assert.equal(showOriginalAlbum({...row,has_original_album:true},true,url,[{type:'drive'}]),false)
})
test('explicit logout returns to member login instead of the public homepage',async()=>{
 const app=await readFile(new URL('../src/App.jsx',import.meta.url),'utf8')
 const logout=app.slice(app.indexOf('const handleLogout'),app.indexOf('if (window.location.pathname'))
 assert.match(logout,/supabase\.auth\.signOut\(\)/)
 assert.match(logout,/window\.location\.assign\('\/member#\/login'\)/)
 assert.doesNotMatch(logout,/publicHomeUrl/)
})
