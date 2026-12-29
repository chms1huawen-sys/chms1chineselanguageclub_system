import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { navigateMemberLink } from '../src/utils/publicNavigation.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const script = read('public/app-launch.js')

function launch(path, installed = false) {
  const attributes = new Map()
  runInNewContext(script, {
    URL,
    window: { location: { href: 'https://club.example' + path }, history: { replaceState() {} }, navigator: {}, matchMedia: () => ({ matches: installed }) },
    document: { addEventListener() {}, documentElement: { setAttribute: (name, value) => attributes.set(name, value) } },
  })
  return attributes.has('data-member-launch')
}

test('member deep links hide public SSR before application startup', () => {
  for (const path of ['/#/login', '/#/members', '/#/login?return=%2Fliterature', '/blog/story#/login']) assert.equal(launch(path), true)
})

test('preview capture redirects member links before SPA navigation without changing public or external links', () => {
  for (const preview of [false, true]) for (const origin of ['https://preview.example', 'https://chms1clc.org']) {
    const listeners = {}
    runInNewContext(script, {
      URL, window: { location: { href: origin + '/', origin }, addEventListener() {} },
      document: { documentElement: { setAttribute() {} }, querySelector: () => preview ? {} : null,
        addEventListener: (name, handler, capture) => { assert.equal(capture, true); listeners[name] = handler } },
    })
    for (const type of ['click', 'auxclick']) {
      for (const path of ['/member#/', '/member#/login?return=%2Fabout', '/blog-admin', '/literature', 'https://external.example/member']) {
        const initial = new URL(path, origin).href
        const link = { href: initial, target: '', hasAttribute: () => false }
        const event = { button: 0, target: { closest: () => link }, preventDefault() {} }
        listeners[type](event)
        const privatePath = path.startsWith('/member') || path === '/blog-admin'
        assert.equal(link.href, preview && privatePath && origin !== 'https://chms1clc.org' ? initial.replace(origin, 'https://chms1chineselanguageclubsystem.vercel.app') : initial)
        if (preview && privatePath && origin !== 'https://chms1clc.org') {
          assert.equal(navigateMemberLink(event, { location: { origin }, history: { pushState() { assert.fail('Preview must not render member SPA') } } }), false)
        }
      }
      listeners[type]({ target: { closest: () => null } })
    }
  }
})

test('old member runtime crosses into homepage with a document request, not a soft route', () => {
  const clicks=[],events={},assignments=[]
  let release=false,reloads=0
  const location={href:'https://chms1clc.org/member#/login',origin:'https://chms1clc.org',pathname:'/member',hash:'#/login',assign:value=>assignments.push(value),reload:()=>reloads++}
  runInNewContext(script, {URL,window:{location,history:{replaceState(){}},addEventListener:(name,handler)=>events[name]=handler},document:{querySelector:selector=>release&&selector.includes('public-home-runtime')?{}:null,documentElement:{setAttribute(){}},addEventListener:(name,handler)=>{if(name==='click')clicks.push(handler)}}})
  const click=(href,options={})=>{
    let prevented=false,stopped=false
    const link={href:new URL(href,location.href).href,target:options.target||'',hasAttribute:()=>!!options.download}
    const event={button:0,target:{closest:()=>link},preventDefault:()=>prevented=true,stopImmediatePropagation:()=>stopped=true,...options}
    clicks[0](event);return{prevented,stopped}
  }
  assert.deepEqual(click('/'),{prevented:true,stopped:true})
  assert.deepEqual(assignments,['https://chms1clc.org/'])
  for(const href of ['/member#/tasks','/blog-admin','/#albums','/?app=blog','https://external.example/'])assert.equal(click(href).prevented,false)
  for(const options of [{ctrlKey:true},{button:1},{target:'_blank'},{download:true}])assert.equal(click('/',options).prevented,false)
  location.pathname='/';location.hash='';events.popstate();assert.equal(reloads,1)
  release=true;assert.equal(click('/').prevented,false);events.popstate();assert.equal(reloads,1)
})

test('public SEO pages stay visible and explicit blog installs stay public', () => {
  for (const path of ['/', '/literature', '/blog/story', '/?view=blog', '/?app=blog']) assert.equal(launch(path), false)
  assert.equal(launch('/', true), false)
  assert.equal(launch('/?app=blog', true), false)
  assert.equal(launch('/literature', true), false)
})

test('launch guard precedes server-rendered root and loading uses a light surface', () => {
  const template = read('index.html')
  assert.ok(template.indexOf('src="/app-launch.js"') < template.indexOf('<body>'))
  assert.ok(template.includes('html[data-member-launch] #root > .club-blog { display: none; }'))
  assert.ok(!template.includes('bg-[#0b0f19]'))
  const app = read('src/App.jsx')
  assert.ok(app.includes("document.documentElement.removeAttribute('data-member-launch')"))
  assert.ok(app.includes('fallback={<PageLoading lang={lang} fullPage />}'))
  const css = read('src/index.css')
  assert.ok(css.includes('background-color: #f0f7ff;'))
  assert.ok(css.includes('.page-loading-full { min-height: 100svh; }'))
  assert.ok(css.includes('.page-loading-icon { animation: none; }'))
})
