import {test} from 'node:test'
import assert from 'node:assert/strict'
import {momentsAlbumRecords,identifyMoment} from '../src/utils/momentsAlbum.js'
test('all public selected activities yield one display card, not all photos or just eight events',()=>{
 const posts=Array.from({length:12},(_,i)=>({id:'p'+i,slug:'event-'+i,title:'活动~ '+i,status:'published',content_type:'event',show_in_moments:true,event_date:'2026-01-'+String(i+1).padStart(2,'0')}))
 const media=posts.flatMap(p=>[2,1,0].map(position=>({id:p.id+'-'+position,post_id:p.id,path:'/public-media/blog-photos/'+p.id+'/'+position+'.jpg',position})))
 const snapshot={posts:[...posts,{...posts[0],id:'hidden',show_in_moments:false},{...posts[0],id:'draft',status:'draft'},{...posts[0],id:'trash',deleted_at:'today'}],media}
 const rows=momentsAlbumRecords(snapshot)
 assert.equal(rows.length,12);assert.equal(new Set(rows.map(p=>p.id)).size,12);assert.ok(rows.every(p=>p.src.endsWith('/0.jpg')&&!p.title.includes('~')&&p.url.startsWith('/blog/')))
 snapshot.posts[0].show_in_moments=false
 assert.equal(momentsAlbumRecords(snapshot).length,11)
 snapshot.posts[0].show_in_moments=true;media[0].path='javascript:alert(1)'
 assert.equal(momentsAlbumRecords({posts:[{...posts[0],slug:'javascript:bad'}],media}).length,0)
})
test('dimensions are decoded from the actual display image',async()=>{
 class Photo{naturalWidth=800;naturalHeight=1200;async decode(){}}
 assert.deepEqual(await identifyMoment({src:'/photo.jpg'},Photo),{src:'/photo.jpg',width:800,height:1200,orientation:'portrait'})
})
