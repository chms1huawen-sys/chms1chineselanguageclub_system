import {test} from 'node:test'
import assert from 'node:assert/strict'
import {publicAlbumDev} from '../scripts/lib/public-album-dev.mjs'
test('local preview proxy rejects writes instead of forwarding them to production',async()=>{
 let handler
 publicAlbumDev().configureServer({middlewares:{use(fn){handler=fn}}})
 const res={statusCode:200,ended:false,end(){this.ended=true}}
 await handler({url:'/api/blog-public',method:'POST',headers:{authorization:'must-not-forward'}},res,()=>{throw Error('Unexpected fallthrough')})
 assert.equal(res.statusCode,405);assert.equal(res.ended,true)
 let next=false
 await handler({url:'/api/other',method:'GET'},res,()=>{next=true})
 assert.equal(next,true)
})
