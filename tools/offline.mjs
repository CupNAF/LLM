import fs from 'node:fs'
import { createHash } from 'node:crypto'
const files = fs
  .readdirSync('dist', { recursive: true })
  .filter((f) => fs.statSync('dist/' + f).isFile() && f !== 'sw.js')
  .map((f) => './' + f.replaceAll('\\', '/'))
  .sort()
const h = createHash('sha256').update('full-audio-v1')
for (const file of files) h.update(file).update(fs.readFileSync('dist/' + file))
fs.writeFileSync(
  'dist/sw.js',
  `
const prefix='show-'+self.registration.scope+'-'
const version=prefix+'${h.digest('hex').slice(0, 12)}'
const paths=${JSON.stringify(files)}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version)
  // The audio element may already be loading the same URL with a Range
  // header. A 206 response cannot be inserted into Cache Storage.
  await cache.addAll(paths.filter(path=>!path.endsWith('.mp3')))
  for(const path of paths.filter(path=>path.endsWith('.mp3'))){
    const url=new URL(path,self.registration.scope)
    url.searchParams.set('precache',version.slice(-12))
    const track=await fetch(url,{cache:'reload'})
    if(track.status!==200)throw new Error('Expected the complete audio file, got '+track.status)
    await cache.put(path,track)
  }
  await self.skipWaiting()
})()))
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
