import { Readable } from 'node:stream'

// Development-only, read-only access to the existing public Cloudflare copy.
// No cookies, authorization, write requests or configurable upstream are forwarded.
export function publicAlbumDev() {
  return {
    name: 'local-public-album-readonly',
    configureServer(server) {
      server.middlewares.use(async (req,res,next)=>{
        const url=new URL(req.url,'http://localhost')
        if(url.pathname!=='/api/blog-public'&&!url.pathname.startsWith('/public-media/'))return next()
        if(!['GET','HEAD'].includes(req.method)){res.statusCode=405;return res.end()}
        if(!/^\/(?:api\/blog-public|public-media\/[a-zA-Z0-9_./-]+)$/.test(url.pathname)||url.pathname.includes('..')){res.statusCode=400;return res.end()}
        try{
          const upstream=await fetch('https://chms1clc.org'+url.pathname,{method:req.method,redirect:'error',signal:AbortSignal.timeout(15000)})
          res.statusCode=upstream.status
          res.setHeader('Content-Type',upstream.headers.get('Content-Type')||'application/octet-stream')
          res.setHeader('Cache-Control','no-store')
          if(req.method==='HEAD'||!upstream.body)return res.end()
          Readable.fromWeb(upstream.body).on('error',()=>res.destroy()).pipe(res)
        }catch{res.statusCode=503;res.end('Public preview unavailable')}
      })
    },
  }
}
