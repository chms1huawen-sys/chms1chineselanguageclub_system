import {test} from 'node:test'
import assert from 'node:assert/strict'
import {momentsAlbumDefault} from '../src/utils/momentsAlbumDefault.js'
const records=[{date:'2025-12-01'},{date:'2026-01-01'},{date:'2026-04-01'}]
test('opens only the current Kuala Lumpur year and month when photos exist',()=>{
 assert.deepEqual(momentsAlbumDefault(records,new Date('2026-03-31T16:01:00Z')),{year:2026,month:4,years:[2025,2026],autoOpen:true})
 assert.equal(momentsAlbumDefault(records,new Date('2026-03-31T15:59:00Z')).autoOpen,false)
})
test('missing year, missing month and entirely empty records stay on the shelf without invented books',()=>{
 for(const date of ['2026-12-28','2027-01-01'])assert.equal(momentsAlbumDefault(records,new Date(date)).autoOpen,false)
 assert.deepEqual(momentsAlbumDefault([],new Date('2027-01-01')),{year:2027,month:1,years:[],autoOpen:false})
 assert.deepEqual(momentsAlbumDefault(records,new Date('2027-01-01')).years,[2025,2026])
})
