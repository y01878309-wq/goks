/* Goks service worker: يفتح التطبيق من غير نت (بعد أول زيارة بنت) */
const V='goks-v1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.add('/')).catch(()=>{}))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const lib=u=>(u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/'))||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(u.origin===location.origin&&(u.pathname.startsWith('/api/')||u.searchParams.has('_v')||u.pathname==='/sw.js'))return;
 if(lib(u)){
  e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}));
  return}
 if(u.origin!==location.origin)return;
 const nav=r.mode==='navigate';
 e.respondWith((async()=>{
  const c=await caches.open(V);
  try{
   const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),4000);
   const res=await fetch(r,{signal:ctl.signal});clearTimeout(t);
   if(res&&res.ok)c.put(nav?'/':r,res.clone());
   return res;
  }catch(_){
   const hit=await c.match(nav?'/':r);
   if(hit)return hit;
   return new Response('offline',{status:503,headers:{'Content-Type':'text/plain'}});
  }
 })());
});
