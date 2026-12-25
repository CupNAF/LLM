import fs from 'node:fs'
import { createHash } from 'node:crypto'
const files = fs
  .readdirSync('dist', { recursive: true })
  .filter((f) => fs.statSync('dist/' + f).isFile() && f !== 'sw.js')
  .map((f) => './' + f.replaceAll('\\', '/'))
  .sort()
const h = createHash('sha256')
for (const file of files) h.update(file).update(fs.readFileSync('dist/' + file))
fs.writeFileSync(
  'dist/sw.js',
  `
const prefix='show-'+self.registration.scope+'-'
const version=prefix+'${h.digest('hex').slice(0, 12)}'
const paths=${JSON.stringify(files)}
self.addEventListener('install',event=>event.waitUntil(
 caches.open(version).then(cache=>cache.addAll(paths)).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil(
 caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
))
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return
 event.respondWith((async()=>{
  const cache=await caches.open(version)
  const hit=await cache.match(event.request.mode==='navigate'?'./index.html':event.request,{ignoreSearch:true,ignoreVary:true})
  if(!hit)return fetch(event.request)
  const range=event.request.headers.get('range')
  if(!range)return hit
  const m=/^bytes=(\\d+)-(\\d*)$/.exec(range)
  if(!m)return hit
  const data=await hit.arrayBuffer(),start=Number(m[1]),end=Math.min(data.byteLength-1,m[2]?Number(m[2]):Infinity)
  if(start>end)return new Response(null,{status:416})
  return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Range':'bytes '+start+'-'+end+'/'+data.byteLength,'Content-Length':String(end-start+1),'Content-Type':hit.headers.get('Content-Type'),'Accept-Ranges':'bytes'}})
 })())
})
`,
)
