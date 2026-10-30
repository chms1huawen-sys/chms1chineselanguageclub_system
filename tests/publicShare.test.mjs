import test from 'node:test'
import assert from 'node:assert/strict'
import { renderStaticPreviewPage } from '../scripts/export-public-site.mjs'
import { articleDescription, renderBlogHtml } from '../server/blogSeo.js'

test('article description uses summary then bounded rich text without image attributes', () => {
  assert.equal(articleDescription({summary:' Own summary ',body:'Other'}), 'Own summary')
  assert.equal(articleDescription({body_document:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Hello'},{type:'text',text:' world'}]},{type:'photo',attrs:{path:'private'}}]}}), 'Hello world')
  assert.equal(articleDescription({body:'x'.repeat(500)}).length,300)
})

test('static article retains absolute social and schema images and local browser images', () => {
  const template='<html><head></head><body><div id="root"></div></body></html>'
  const post={id:'a',slug:'story',title:'A <title>',body:'Actual article text',status:'published',content_type:'article',cover_path:'/public-media/blog-photos/a/cover.webp'}
  const snapshot={settings:{title:'Club',content:{}},posts:[post],media:[],links:[],tags:[]}
  const {html}=renderStaticPreviewPage(template,snapshot,{slug:'story',view:'home',search:''},'https://chms1clc.org')
  assert.match(html,/property="og:image" content="https:\/\/chms1clc.org\/public-media\//)
  assert.match(html,/name="twitter:image" content="https:\/\/chms1clc.org\/public-media\//)
  assert.match(html,/src="\/public-media\//)
  assert.match(html,/property="og:description" content="Actual article text"/)
  assert.match(html,/href="\/literature">返回文学角落/)
  assert.match(html,/© \d{4} CHMS1 Chinese Language Club/)
  for (const [type,path] of [['event','activities'],['publication','bookroom'],['notice','news']]) {
    const page=renderBlogHtml(template,snapshot.settings,[{...post,content_type:type}],[],'story','https://chms1clc.org')
    assert.ok(page.includes(`href="/${path}">返回`))
  }
})
