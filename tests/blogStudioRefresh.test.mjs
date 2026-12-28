import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shouldRefreshStudioOnReturn } from '../src/utils/blogStudioRefresh.js'
import { readFile } from 'node:fs/promises'

const ready = { allowed: true, loading: false, dirty: false, editing: false, hidden: false, tab: 'dashboard' }
test('file picker focus cannot race site-image uploads with an automatic settings reload', () => {
  assert.equal(shouldRefreshStudioOnReturn({ ...ready, tab: 'settings' }), false)
  assert.equal(shouldRefreshStudioOnReturn(ready), true)
  for (const state of [{ allowed: false }, { loading: true }, { dirty: true }, { editing: true }, { hidden: true }]) {
    assert.equal(shouldRefreshStudioOnReturn({ ...ready, ...state }), false)
  }
})
test('site image staging does not sync unpublished settings', async () => {
  const source = await readFile(new URL('../src/pages/BlogStudioEditors.jsx', import.meta.url), 'utf8')
  const upload = source.slice(source.indexOf('async function upload(file, assign)'), source.indexOf('return <form className="bs-editor"'))
  assert.match(upload, /Image uploaded\. Save settings to publish the change\.'\), false\)/)
  assert.match(upload, /assign\(await cmsIsActive\(\)/)
})
