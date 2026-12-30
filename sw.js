const V='lwh-v14';
const SHELL=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','bricolage.woff2'];
/* Safari won't open a page from a saved copy that came through a redirect, so save a plain copy instead */
const plain=x=>x.redirected?new Response(x.body,{status:x.status,statusText:x.statusText,headers:x.headers}):x;
const keep=async(k,x)=>{if(x.ok)await(await caches.open(V)).put(k,plain(x))};
self.addEventListener('install',e=>e.waitUntil(Promise.all(SHELL.map(async u=>{const x=await fetch(u,{cache:'reload'});if(!x.ok)throw new Error(u);await keep(u,x)})).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
/* The saved copy opens first and never waits for the network, so the app opens in flight mode or on a bad connection.
   When online, a fresh copy is saved in the background and shows the next time the app opens. */
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(u.pathname.endsWith('.pdf'))return; // the app keeps its own copy of the book
  if(r.method!=='GET'||(u.origin!==location.origin&&u.hostname!=='cdnjs.cloudflare.com'))return;
  const page=r.mode==='navigate',k=page?'./':r,own=u.origin===location.origin;
  const net=()=>fetch(page?'./':r,own?{cache:'no-cache'}:{}).then(async x=>{const c=x.clone();await keep(k,c).catch(()=>{});return x});
  const saved=caches.match(k,{ignoreSearch:true,ignoreVary:true});
  e.respondWith(saved.then(m=>m||net().then(plain)));
  e.waitUntil(saved.then(m=>{if(m&&own&&self.navigator.onLine!==false)return net()}).catch(()=>{}));
});
