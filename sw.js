
const prefix='show-'+self.registration.scope+'-'
const version=prefix+'696095cacf3e'
const paths=["./art/actors.json","./art/actors.png","./art/armL.webp","./art/armR.webp","./art/body.webp","./art/eyes.webp","./art/face.webp","./art/fingerL.webp","./art/fingerR.webp","./art/glove.webp","./art/glow.png","./art/grain.webp","./art/handL.webp","./art/handR.webp","./art/hat.webp","./art/head.webp","./art/host.webp","./art/jaw.webp","./art/left.webp","./art/lid.webp","./art/logo.png","./art/marks.webp","./art/mic.png","./art/note.png","./art/pink.png","./art/rail.webp","./art/right.webp","./art/shade.png","./art/shoulder.webp","./art/smile.webp","./art/spark.png","./art/stage.webp","./art/star.png","./art/warning.png","./art/wave.png","./assets/caprasimo-latin-400-normal-CPOhBPz8.woff","./assets/caprasimo-latin-400-normal-u3avbpQ7.woff2","./assets/index-C2eWh5Ds.js","./assets/index-mOO1YVu5.css","./assets/lilita-one-latin-400-normal-87r-Z-Re.woff2","./assets/lilita-one-latin-400-normal-DXkechA3.woff","./audio/show.mp3","./fonts/Caprasimo-LICENSE.txt","./fonts/Lilita-One-LICENSE.txt","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest"]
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
  const m=/^bytes=(\d+)-(\d*)$/.exec(range)
  if(!m)return hit
  const data=await hit.arrayBuffer(),start=Number(m[1]),end=Math.min(data.byteLength-1,m[2]?Number(m[2]):Infinity)
  if(start>end)return new Response(null,{status:416})
  return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Range':'bytes '+start+'-'+end+'/'+data.byteLength,'Content-Length':String(end-start+1),'Content-Type':hit.headers.get('Content-Type'),'Accept-Ranges':'bytes'}})
 })())
})
