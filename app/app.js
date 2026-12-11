const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* Fellowship content and settings come from window.WB, set by content/<fellowship>.js. See content/README.md */
const WB=window.WB,BK=WB.book||{},{P,T,S,D,JF}=WB,PG=BK.stepPages||[],WH=WB.wordHelp||'Look up the dictionary definition and write what the word means to you.';
/* Parts of the workbook. 'Step' for the fellowship apps; workbooks made from a PDF may use 'Chapter', 'Day', '' (titles only), etc.
   WB.plain shows "Chapter 2: Title" instead of a principle badge. */
/* WB.nums: optional printed numbers for the parts, when they don't run 1, 2, 3... */
const U=WB.unit??'Step',NS=S.length,UP=U?U+'s':'Parts',UW=U||'Part',ut=n=>(P&&P[n-1])||'',nn=n=>(WB.nums&&WB.nums[n-1])||n,lab=n=>U?U+' '+nn(n):ut(n),
 fullT=n=>U?(ut(n)?`${U} ${nn(n)}: ${ut(n)}`:`${U} ${nn(n)}`):ut(n),full=n=>WB.plain?esc(fullT(n)):`${U} ${n}: ${P[n-1]}`,
 WK=U=='Step'?'Step work':'workbook time',WKC=WK[0].toUpperCase()+WK.slice(1),TEN=(WB.tenth??!WB.custom)&&D.length>0,HASD=D.length>0,HASJ=JF.length>0;
const JT=Object.assign({title:'Just for Today',tab:'Today',note:'Your daily recovery actions. Do what you can; every one counts.'},WB.jft),DI=Object.assign({title:'Daily Check-in',note:'Step Ten’s daily inventory. Not part of your Step progress. Progress, not perfection.'},WB.daily),CW=WB.cleanWord||'clean';
/* book: mode 'pdf' (free PDF the app can download), 'own' (the person adds a copy they own) or 'links' (chapter PDFs on the web, opened in the browser). Pages in content are printed page numbers. */
const off=()=>st.boff!=null?st.boff:(BK.off||0);
const linkFor=p=>{const L=(BK.links||[]).find(l=>l[2]&&p>=l[2]&&p<=l[3]);return L?L[1]+'#page='+(p-L[2]+1):null};
const PJ='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',PW='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
/* storage */
const db=new Promise((ok,no)=>{const r=indexedDB.open(WB.id,1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=no});
const get=async k=>{const d=await db;return new Promise(ok=>{const q=d.transaction('k').objectStore('k').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok()})};
const put=async(k,v)=>{const d=await db;return new Promise(ok=>{const t=d.transaction('k','readwrite');t.objectStore('k').put(v,k);t.oncomplete=ok;t.onerror=ok})};
const def=()=>({done:{},ans:{},tbl:{},daily:{},jft:{},stats:{},cq:{daily:[],jft:[]},hid:{},sober:'',notes:{},last:null,lastBackup:0,nudge:0,pin:null,salt:null,theme:'dark',tv:1});
let st=def(),A=st.ans,tab='steps',cs=null,from=null,pdf=null,pg=1,loading=0,tried=0,task=null,tm,hiddenAt=0;const sc={};
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');let day=ymd(new Date());
const flush=()=>{clearTimeout(tm);return put('st',st)};
const save=()=>{clearTimeout(tm);tm=setTimeout(flush,300)};
const MQ=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){const t=st.theme||'dark',dk=t=='dark'||(t=='auto'&&MQ.matches);document.documentElement.dataset.theme=dk?'dark':'light';
 document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()||(dk?'#121815':'#f7f5ef');try{localStorage.setItem(WB.id+'-theme',t)}catch{}}
MQ.addEventListener&&MQ.addEventListener('change',applyTheme);
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400)}

/* platform and install */
const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1);
let bip=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();bip=e;if(tab=='steps'&&!cs)render(1)});
addEventListener('appinstalled',()=>{bip=null;if(tab=='steps'&&!cs)render(1)});

/* in-app dialog with masked fields. fs: [[label, numeric?]]. Resolves to array of values, or null if cancelled */
function dlg(t,m,fs,ok){return new Promise(r=>{const d=$('dlg');$('dlgt').textContent=t;$('dlgm').textContent=m;$('dlgok').textContent=ok||'OK';
 $('dlgx').innerHTML=fs.map((f,i)=>`<label class="q" for="dx${i}">${esc(f[0])}</label><input type="password" id="dx${i}" autocomplete="${f[1]?'off':'new-password'}" ${f[1]?'inputmode="numeric"':''}>`).join('');
 d.returnValue='';d.onclose=()=>r(d.returnValue=='ok'?fs.map((_,i)=>$('dx'+i).value):null);d.showModal()})}

/* backup encryption: PBKDF2 + AES-GCM */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
const ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function kdf(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function enc(pw,str){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await kdf(pw,salt),new TextEncoder().encode(str)));return{salt:b64(salt),iv:b64(iv),ct:b64(ct)}}
async function dec(pw,e){const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(e.iv)},await kdf(pw,ub64(e.salt)),ub64(e.ct));return new TextDecoder().decode(pt)}

/* Step work timer. Counts while you're on a Step, up to IDLE after your last touch, scroll or keystroke.
   So reading and thinking count, but leaving the phone on the table doesn't. */
const IDLE=18e4;let ts=0,tsn=0,la=0;
function tOff(){if(!ts)return;const end=Math.min(Date.now(),la+IDLE),e=Math.max(0,(end-ts)/1000),k=ymd(new Date(ts)),s=st.stats[k]||(st.stats[k]={sec:0,w:0});s.sec+=e;s.n=s.n||{};s.n[tsn]=(s.n[tsn]||0)+e;ts=0;save()}
function poke(){if(!(tab=='steps'&&cs)||document.hidden)return;const now=Date.now();if(ts&&(now-la>IDLE||tsn!=cs))tOff();if(!ts){ts=now;tsn=cs}la=now}
['input','scroll','touchstart','keydown','pointerdown'].forEach(ev=>document.addEventListener(ev,poke,{passive:true,capture:true}));
const wc=s=>(String(s||'').trim().match(/\S+/g)||[]).length;
const tk=(o,n)=>{const k=ymd(new Date()),s=st.stats[k]||(st.stats[k]={sec:0,w:0});s.w+=Math.max(0,wc(n)-wc(o))};
const lb=c=>Array.isArray(c)?c[0]:c,mk=d=>d.c.map(c=>Array.isArray(c)?{s:[],o:''}:''),fmt=x=>x&&typeof x=='object'?[...x.s,x.o].filter(Boolean).join(', '):(x||'');
const gc=(id,r,c)=>{let x=st.tbl[id][r][c];if(typeof x!='object')x=st.tbl[id][r][c]={s:[],o:x||''};return x};
const hasT=s=>s[2].some(c=>c[2].some(it=>Array.isArray(it)&&it[0]=='t'));
function cell(id,i,j,x,c){if(!Array.isArray(c))return `<td><textarea data-t="${id}" data-r="${i}" data-c="${j}" aria-label="Row ${i+1}, ${esc(c)}">${esc(x)}</textarea></td>`;
 const v=typeof x=='object'?x:{s:[],o:x||''},at=`data-r="${i}" data-c="${j}"`;
 return `<td><details class="dd"><summary>${esc(fmt(v))||'Select…'}</summary><div class="pop">${c[1].map(o=>`<label><input type="checkbox" data-ms="${id}" ${at} data-o="${esc(o)}" ${v.s.includes(o)?'checked':''}> ${esc(o)}</label>`).join('')}<input type="text" placeholder="Other (type your own)" data-mo="${id}" ${at} value="${esc(v.o)}"></div></details></td>`}
function tablesOut(n){const s=S[n-1];let h=`<meta charset="utf-8"><title>${esc(lab(n))} tables</title><style>body{font:14px Georgia,serif;margin:24px}table{border-collapse:collapse;width:100%;margin:8px 0 28px}th,td{border:1px solid #888;padding:6px 8px;text-align:left;vertical-align:top}th{background:#eee}</style><h1>${full(n)}</h1>`;
 s[2].forEach((c,si)=>c[2].forEach((it,ii)=>{if(Array.isArray(it)&&it[0]=='t'){const d=T[it[1]],R=(st.tbl[n+'.'+si+'.'+ii]||[]).filter(r=>r.some(x=>fmt(x).trim()));
  h+=`<h2>${esc(c[0])}</h2><table><tr><th>#</th>${d.c.map(x=>`<th>${esc(lb(x))}</th>`).join('')}</tr>${R.map((r,i)=>`<tr><td>${i+1}</td>${r.map(x=>`<td>${esc(fmt(x)).replace(/\n/g,'<br>')}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${d.c.length+1}">No rows filled in yet</td></tr>`}</table>`}}));
 out(`${UW}-${n}-Tables.html`,'text/html',h)}
/* quick-fire lists: Daily inventory and Just for Today */
const vis=l=>[...(l=='daily'?D.map(([q,m],i)=>({id:String(i),q,m})):JF),...st.cq[l]].filter(x=>!st.hid[x.id]);
const sa=(l,id)=>{const o=st[l][day]||(st[l][day]={});return o[id]||(o[id]={})};
const det=l=>vis(l).filter(x=>(st[l][day]||{})[x.id]&&st[l][day][x.id].more);
const sp=l=>{const a=st[l][day]||{},i=vis(l).findIndex(x=>!(a[x.id]&&a[x.id].v));return i<0?{i:0,di:0,ph:'e'}:{i,di:0,ph:'q'}};
let es={daily:{i:0,di:0,ph:'q'},jft:{i:0,di:0,ph:'q'}};
function adv(l){const e=es[l],it=vis(l);if(e.ph=='q'){if(e.i<it.length-1)e.i++;else{e.ph=det(l).length?'d':'e';e.di=0}}else if(e.ph=='d'){if(e.di<det(l).length-1)e.di++;else e.ph='e'}}
function ring(d,n){const c=251.3,p=n?d/n:0;return `<svg width="84" height="84" viewBox="0 0 100 100" role="img" aria-label="${d} of ${n}"><circle cx="50" cy="50" r="40" fill="none" style="stroke:var(--tr)" stroke-width="11"/><circle cx="50" cy="50" r="40" fill="none" style="stroke:var(${n&&d==n?'--yb':'--g'})" stroke-width="11" stroke-linecap="round" stroke-dasharray="${c*p} ${c}" transform="rotate(-90 50 50)"/><text x="50" y="57" text-anchor="middle" font-size="22" font-weight="700" style="fill:var(--t)">${d}/${n}</text></svg>`}
function qv(l){const e=es[l],J=l=='jft',it=vis(l),a=st[l][day]||{},ok=x=>a[x.id]&&(J?a[x.id].v=='y':a[x.id].v),dn=it.filter(ok).length,Y=J?'Done':'Yes',N=J?'Not today':'No';
 let h=`<div class="row sp"><h1>${J?JT.title:DI.title}</h1><button data-act="manage" data-l="${l}">Edit list</button></div><p class="m">${J?JT.note:DI.note}</p><div class="row"><button data-act="dprev" aria-label="Previous day">←</button><input type="date" id="dt" value="${day}" style="flex:1"><button data-act="dnext" aria-label="Next day">→</button></div>`;
 if(e.ph=='m')return h+`<div class="card" style="margin-top:12px"><h2>Show or hide questions</h2>`+[...(J?JF:D.map(([q,m],i)=>({id:String(i),q,m}))),...st.cq[l]].map(x=>`<div class="row sp"><label class="row" style="min-height:44px;flex:1"><input type="checkbox" data-hid="${x.id}" ${st.hid[x.id]?'':'checked'}> ${esc(x.q)}</label>${String(x.id)[0]=='c'?`<button class="dng" data-act="mdel" data-l="${l}" data-id="${x.id}">Delete</button>`:''}</div>`).join('')+`<label class="q" for="cq">Add your own</label><input type="text" id="cq" placeholder="Type a question"><div class="row" style="margin-top:8px"><button data-act="madd" data-l="${l}">Add</button><button class="pri" data-act="mdone" data-l="${l}">Done</button></div></div>`;
 h+=`<div class="row" style="margin:12px 0;gap:14px">${ring(dn,it.length)}<div class="m">${dn} of ${it.length} ${J?'done':'answered'}${J&&it.length&&dn==it.length?'. All done, well done! 🎉':''}</div></div>`;
 if(!it.length)return h+`<div class="card">No questions are showing. Tap Edit list to turn some on.</div>`;
 const B=(t,act,c)=>`<button class="${c||''}" data-act="${act}" data-l="${l}">${t}</button>`;
 if(e.i>=it.length)e.i=it.length-1;
 if(e.ph=='q'){const q=it[e.i],x=a[q.id]||{},bt=(v,t)=>`<button class="${x.v==v?'pri':''}" style="flex:1;justify-content:center" data-act="qa" data-l="${l}" data-v="${v}">${t}</button>`;
  return h+`<div class="card"><div class="m">Question ${e.i+1} of ${it.length}</div><div class="bar" style="margin:6px 0 12px"><i style="width:${(e.i+1)/it.length*100}%"></i></div><div style="font-size:1.15rem;font-weight:600;margin-bottom:14px">${esc(q.q)}</div><div class="row">${bt('y',Y)}${bt('n',N)}</div><label class="row" style="min-height:44px;margin-top:8px"><input type="checkbox" data-more="${q.id}" data-l="${l}" ${x.more?'checked':''}> I want to add more detail</label><div class="row sp">${B('← Back','qb')}${B('Skip →','qs')}</div></div>`}
 if(e.ph=='d'){const L=det(l),q=L[e.di];if(!q){e.ph='e';return qv(l)}
  return h+`<div class="card"><div class="m">Extra detail ${e.di+1} of ${L.length}</div><div style="font-weight:600;margin:8px 0">${esc(q.q)}</div><textarea data-dt="${q.id}" data-l="${l}" placeholder="Write here">${esc((a[q.id]||{}).t||'')}</textarea><div class="row sp" style="margin-top:8px">${B('← Back','qb')}${B('Skip','qs')}${B('Next →','qs','pri')}</div></div>`}
 return h+`<div class="card"><h2>${dn==it.length?'All answered':'Summary'}</h2>${it.map(x=>{const v=(a[x.id]||{}).v;return `<div class="row" style="min-height:36px"><span>${v=='y'?'✅':v=='n'?'⬜':'➖'}</span><span>${esc(x.q)}</span></div>`}).join('')}<div class="row" style="margin-top:10px">${B('Go back through','qre')}${det(l).length?B('Edit details','qd'):''}</div></div>`}
let hd='';
function histV(){const all=l=>[...(l=='daily'?D.map(([q,m],i)=>({id:String(i),q,m})):JF),...st.cq[l]];
 const days=Array.from({length:35},(_,i)=>{const x=new Date();x.setDate(x.getDate()-34+i);return ymd(x)}),cnt=d=>{const c=(act.step(d)?1:0)+(act.inv(d)?1:0)+(act.jft(d)?1:0);return HASD||HASJ?c:c*3},col=['var(--h0)','var(--h1)','var(--h2)','var(--h3)'];
 const w=days.slice(-7),wm=Math.round(w.reduce((a,d)=>a+((st.stats[d]||{}).sec||0),0)/60),ww=w.reduce((a,d)=>a+((st.stats[d]||{}).w||0),0);
 const s=st.stats[hd]||{sec:0,w:0},sn=Object.entries(s.n||{}).map(([n,t])=>`${esc(lab(n))} (${Math.max(1,Math.round(t/60))} min)`).join(', ');
 const rows=l=>all(l).filter(x=>((st[l][hd]||{})[x.id]||{}).v).map(x=>{const a=st[l][hd][x.id];return `<div style="margin:6px 0"><div>${a.v=='y'?'✅':'⬜'} ${esc(x.q)}</div>${a.t?`<div class="m" style="margin-left:26px;white-space:pre-wrap">${esc(a.t)}</div>`:''}</div>`}).join('')||'<div class="m">Nothing recorded.</div>';
 const ans=l=>all(l).filter(x=>((st[l][hd]||{})[x.id]||{}).v).length,jd=all('jft').filter(x=>((st.jft[hd]||{})[x.id]||{}).v=='y').length;
 return `<div class="row sp"><button data-act="home">← Dashboard</button></div><h1>History</h1><div class="card"><div class="m">Last 5 weeks. Darker means more of: ${[WKC,HASD?'Inventory':'',HASJ?JT.title:''].filter(Boolean).join(', ')}.</div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:10px 0">${days.map(d=>`<button data-act="hday" data-d="${d}" aria-label="${d}" style="min-height:44px;padding:0;justify-content:center;background:${col[cnt(d)]};color:${cnt(d)>2?'var(--h3t)':'var(--t)'};border:${d==hd?'3px solid var(--t)':'1px solid var(--b)'}">${+d.slice(8)}</button>`).join('')}</div><div class="m">Last 7 days: ${wm} min of ${WK}, ${ww} words, ${w.filter(d=>cnt(d)>0).length} active days.</div></div>
 <div class="card"><h2>${new Date(hd+'T12:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</h2><p><b>${WKC}:</b> ${Math.round((s.sec||0)/60)} min, ${s.w||0} words${sn?'. '+sn:''}</p>${HASD?`<h2>Daily inventory (${ans('daily')} of ${vis('daily').length} answered)</h2>${rows('daily')}<button data-act="hgo" data-l="daily" style="margin-top:6px">Open in Inventory</button>`:''}${HASJ?`<h2 style="margin-top:14px">${JT.title} (${jd} done, ${ans('jft')} of ${vis('jft').length} answered)</h2>${rows('jft')}<button data-act="hgo" data-l="jft" style="margin-top:6px">Open in ${JT.title}</button>`:''}</div>`}
/* today, streaks, time clean. A Step-work day needs some writing, or 5 minutes of active time */
const act={step:d=>{const s=st.stats[d]||{};return s.w>0||s.sec>=300},inv:d=>Object.values(st.daily[d]||{}).some(x=>x.v),jft:d=>Object.values(st.jft[d]||{}).some(x=>x.v=='y')};
const streak=f=>{const x=new Date();let n=0;if(!f(ymd(x)))x.setDate(x.getDate()-1);while(f(ymd(x))){n++;x.setDate(x.getDate()-1)}return n};
function todayCard(){const k=ymd(new Date()),s=st.stats[k]||{sec:0,w:0},it=vis('jft'),a=st.jft[k]||{},dn=it.filter(x=>a[x.id]&&a[x.id].v=='y').length,n=st.sober?Math.round((new Date(k+'T00:00')-new Date(st.sober+'T00:00'))/864e5):null;
 return `<div class="card"><h2>Today</h2><div class="row" style="gap:16px">${HASJ?ring(dn,it.length):''}<div><div><b>${Math.round(s.sec/60)} min</b> of ${WK}</div><div><b>${s.w}</b> words written</div>${HASJ?`<div class="m">${JT.title}: ${dn} of ${it.length}</div>`:''}</div></div><div class="row" style="margin-top:10px"><span class="badge">🔥 ${WKC} ${streak(act.step)}</span>${HASD?`<span class="badge">🔥 Inventory ${streak(act.inv)}</span>`:''}${HASJ?`<span class="badge">🔥 ${JT.title} ${streak(act.jft)}</span>`:''}</div><div class="row" style="margin-top:10px">${HASJ?`<button data-tab="jft">Open ${JT.title}</button>`:''}<button data-act="hist">History</button></div></div>${WB.counter===false?'':`<div class="card"><h2>Time ${CW}</h2>${n!=null?`<div style="font-size:2.4rem;font-weight:700;font-family:Georgia,serif">${n} <span style="font-size:1rem">${n==1?'day':'days'}</span></div>`:`<div class="m">Add your ${CW} date to start your counter.</div>`}<label class="q" for="sd">${n!=null?CW[0].toUpperCase()+CW.slice(1)+' date':'My '+CW+' date'}</label><input type="date" id="sd" value="${st.sober||''}"></div>`}`}
/* progress (the daily inventory is never counted) */
const pr=s=>{const t=s[2].length;return Math.round(s[2].filter((_,i)=>st.done[s[0]+'.'+i]).length/t*100)};
const cls=p=>p>=100?2:p>0?1:0;

/* views */
function ta(id,ph){return `<textarea id="a${id}" data-k="${id}" placeholder="${esc(ph||'')}">${esc(A[id]||'')}</textarea>`}
function item(id,it){
 if(typeof it=='string')return `<label class="q" for="a${id}">${esc(it)}</label>${ta(id)}`;
 const[k,v]=it;
 if(k=='w')return `<div class="q">Dictionary: ${v}</div><div class="m">${WH}</div>`+ta(id+'d','Dictionary definition')+ta(id+'m','What “'+v+'” means to me');
 if(k=='c')return `<label class="row" style="min-height:44px"><input type="checkbox" data-k="${id}" ${A[id]?'checked':''}> ${esc(v)}</label>`;
 if(k=='n')return `<p class="m">${esc(v)}</p>`;
 if(k=='t'){const d=T[v],R=st.tbl[id]||(st.tbl[id]=Array.from({length:d.r},()=>mk(d)));
  return `<div class="tw"><table><tr><th>#</th>${d.c.map(c=>`<th>${esc(lb(c))}</th>`).join('')}</tr>${R.map((r,i)=>`<tr><td class="n">${i+1}</td>${r.map((x,j)=>cell(id,i,j,x,d.c[j])).join('')}</tr>`).join('')}</table></div><button data-act="row" data-id="${id}" data-v="${v}" style="margin-top:8px">Add a row</button>`}
 return ''}
function banner(){let h='';
 if(!(navigator.standalone||matchMedia('(display-mode: standalone)').matches))h+=`<div class="card c1"><b>Install first.</b> ${IOS?'In Safari tap Share, then Add to Home Screen, and open the app from your Home Screen.':'In Chrome tap the three dots (⋮), then Install app or Add to Home screen, and open the app from your home screen.'} The installed app keeps its own saved answers, separate from the browser.${bip?'<div class="row" style="margin-top:8px"><button class="pri" data-act="install">Install now</button></div>':''}<div class="m" style="margin-top:6px">Already written something here? Back it up on the Backup tab, then restore it inside the installed app.</div></div>`;
 if(st.nudge||(Object.keys(A).length&&Date.now()-st.lastBackup>6048e5))h+=`<div class="card c1">Time for a backup. <button data-act="backup" style="margin-left:6px">Back up now</button></div>`;return h}
function home(){const ps=S.map(pr),done=ps.filter(p=>p==100).length,all=Math.round(ps.reduce((a,b)=>a+b,0)/NS);
 const cur=S.find((s,i)=>ps[i]>0&&ps[i]<100)||S.find((s,i)=>ps[i]<100);
 let h=banner()+(WB.homeLink?`<a class="btn" href="${esc(WB.homeLink[0])}" style="margin-bottom:8px">${esc(WB.homeLink[1])}</a>`:'')+`<h1>${esc(WB.name)}</h1><div class="m">${esc(WB.tagline||'12 Step Workbook')}. Saves automatically on this phone.</div><div class="card" style="margin-top:12px"><div class="row sp"><b>Overall progress</b><span>${all}%, ${done} of ${NS} ${NS==1?UW:UP} complete</span></div><div class="bar" style="height:14px;margin-top:6px"><i style="width:${all}%"></i></div></div>`+todayCard();
 if(st.last){const[n,i]=st.last.split('.');h+=`<button class="pri" style="width:100%;margin:12px 0;justify-content:center" data-act="cont">Continue: ${esc(lab(n))}, ${esc(S[n-1][2][i][0])}</button>`}
 if(cur){const i=cur[0]-1;h+=`<div class="card big c${cls(ps[i])}" data-act="step" data-n="${cur[0]}"><div class="m">Your current ${U||'part'}</div><h2>${full(cur[0])}</h2><div class="bar"><i style="width:${ps[i]}%"></i></div><div class="m">${ps[i]}% of sections done</div></div>`}
 return h+S.map((s,i)=>`<div class="card c${cls(ps[i])}" data-act="step" data-n="${s[0]}">${WB.plain?`<h2>${full(s[0])}</h2>`:`<div class="row sp"><h2>Step ${s[0]}</h2><span class="badge">${P[i]}</span></div>`}${s[1]?`<div class="m" style="margin:4px 0 8px">${esc(s[1])}</div>`:'<div style="height:8px"></div>'}<div class="bar"><i style="width:${ps[i]}%"></i></div><div class="row" style="margin-top:10px"><button data-act="read" data-n="${s[0]}">📖 Read about it</button><button class="pri" data-act="step" data-n="${s[0]}">✏️ Do it</button></div></div>`).join('')}
function stepV(n){const s=S[n-1],p=pr(s);
 let h=`<div class="row sp"><button data-act="home">← All ${UP}</button><button data-act="read" data-n="${n}">📖 Read ${esc(U?lab(n):'it')}</button></div>${WB.plain?`<h1>${full(n)}</h1>`:`<h1>Step ${n} <span class="badge">${P[n-1]}</span></h1>`}${s[1]?`<p class="m"><i>${esc(s[1])}</i></p>`:''}<div class="bar"><i style="width:${p}%"></i></div>`;
 if(n==10&&TEN)h+=`<div class="card" style="margin-top:12px">Your daily inventory is in the <b>Inventory</b> tab. It isn’t counted in your progress, and you can start it any time.<br><button class="pri" data-tab="daily" style="margin-top:8px">Open Daily Check-in</button></div>`;
 h+=s[2].map((c,i)=>`<section class="card" style="margin-top:12px" data-s="${n}.${i}" id="sec${n}-${i}"><div class="row sp"><h2>${esc(c[0])}</h2>${c[1]?`<button data-act="read" data-n="${n}" data-p="${c[1]}">📖 p. ${c[1]}</button>`:''}</div>${c[2].map((it,j)=>item(n+'.'+i+'.'+j,it)).join('')}<div class="row sp" style="margin-top:14px"><label class="row" style="min-height:44px"><input type="checkbox" data-sec="${n}.${i}" ${st.done[n+'.'+i]?'checked':''}> Section done</label><button data-act="reset" data-s="${n}.${i}">Reset section</button></div></section>`).join('');
 return h+`<div class="card"><label class="q" for="nt">My notes for this ${U||'part'} (optional, not part of the workbook, not counted)</label><textarea id="nt" data-notes="${n}">${esc(st.notes[n]||'')}</textarea></div><div class="row"><label class="row" style="min-height:44px"><input type="checkbox" data-stepdone="${n}" ${p==100?'checked':''}> Mark whole ${U||'part'} done</label><button data-act="share" data-n="${n}">Share ${U||'part'} as text</button>${hasT(s)?`<button data-act="tables" data-n="${n}">Share tables (.html)</button>`:''}</div>`}
function bookV(){const BT=esc(BK.title||'Book');let h=`<div class="row sp"><h1>${BT}</h1>${from?`<button data-act="back">← Back to ${esc(lab(from))}</button>`:''}</div>`;
 const rb=([t,p,raw])=>`<button data-act="read" ${raw?'data-pg':'data-p'}="${p}" style="margin:4px 4px 0 0">${esc(t)}</button>`;
 if(BK.mode=='links')h+=`<div class="card"><p class="m">${BK.intro||''}</p>${(BK.links||[]).map(([t,u,a,b])=>`<button data-act="link" data-u="${esc(u)}" style="margin:4px 4px 0 0;text-align:left">${esc(t)}${a?` <span class="m">&nbsp;pp. ${a}–${b}</span>`:''}</button>`).join('')}</div>`;
 else if(pdf){h+=`<div class="row bk"><button data-act="pp">‹ Prev</button><input id="pgn" type="number" inputmode="numeric" style="width:84px" value="${pg}" aria-label="PDF page"><button data-act="pn">Next ›</button><span class="m">of ${pdf.numPages}</span></div><div id="cw"><canvas id="cv"></canvas></div>`;
  if(BK.mode=='own')h+=BK.cal===false?`<details class="card" style="margin-top:12px"><summary><b>Use a different copy</b></summary><label class="btn">Choose another file<input type="file" id="pdfin" accept="application/pdf" hidden></label></details>`:`<details class="card" style="margin-top:12px"><summary><b>Page links landing on the wrong page?</b></summary><p class="m">Copies of the book differ. Go to any page that shows a printed page number, type that number here and tap Save. Every page link will then line up with your copy.</p><div class="row"><input id="calp" type="number" inputmode="numeric" style="width:110px" placeholder="Printed no."><button data-act="calib">Save</button></div><p class="m" style="margin-top:10px">To use a different copy, choose it here.</p><label class="btn">Choose another file<input type="file" id="pdfin" accept="application/pdf" hidden></label></details>`}
 else if(BK.mode=='own')h+=`<div class="card">${loading?'Loading the book…':`<h2>${esc(BK.addTitle||'Add your copy of the book (one time)')}</h2><p class="m">${BK.intro||''} The book is then kept on this phone and works offline.</p>${BK.buy?`<a class="btn" href="${esc(BK.buy)}" target="_blank" rel="noopener">Where to get it</a>`:''}<div class="card c0" style="margin-top:12px"><b>Choose your PDF</b><p class="m">Tap the button and pick the PDF file from where you keep it (usually Files or Downloads).</p><label class="btn pri">Choose the file<input type="file" id="pdfin" accept="application/pdf" hidden></label></div><p class="m">You can use the whole workbook without the book. The 📖 buttons need it.</p>`}</div>`;
 else h+=`<div class="card">${loading?'Loading the book…':`<h2>Add the book (one time)</h2><p class="m">Two quick steps. The book is then kept on this phone and works offline.</p><div class="card c0"><b>Step 1: Download the book</b><p class="m">Tap the button. On iPhone, tap the Share button in the viewer, then <b>Save to Files</b>, then <b>Save</b>. On Android, tap the download icon.</p><a class="btn pri" href="${esc(BK.url)}" target="_blank" rel="noopener" download>Download the book</a></div><div class="card c0"><b>Step 2: Choose the file you saved</b><p class="m">Tap the button and pick the file from the folder where you saved it (usually Downloads).</p><label class="btn pri">Choose the saved file<input type="file" id="pdfin" accept="application/pdf" hidden></label></div>`}</div>`;
 if(BK.readings&&BK.readings.length&&(BK.mode!='own'||pdf))h+=`<div class="card" style="margin-top:12px"><h2>Useful readings</h2><p class="m">${BK.readingsNote||''}</p>${BK.readings.map(rb).join('')}</div>`;
 if(BK.extra&&BK.extra.length)h+=`<div class="card" style="margin-top:12px"><h2>More to read online</h2>${BK.extra.map(([t,u])=>`<button data-act="link" data-u="${esc(u)}" style="margin:4px 4px 0 0">${esc(t)} ↗</button>`).join('')}</div>`;
 return h}
function moreV(){const lb=st.lastBackup?new Date(st.lastBackup).toLocaleDateString():'never';
 return `<h1>Backup</h1><div class="card"><h2>Your work is saved automatically</h2><p class="m">Everything you write is kept on this phone as you type. A backup protects you if you delete the app or change phones. It saves one file to Files or iCloud. You can protect it with a password so nobody else can read it. If iOS asks, tap Replace so you keep a single file. Last backup: ${lb}.</p><div class="row"><button class="pri" data-act="backup">Back up now</button><label class="btn">Restore a backup<input type="file" id="rs" accept="application/json,.json" hidden></label><button data-act="share">Share everything as text</button></div></div>
 <div class="card"><h2>Appearance</h2><p class="m">Dark mode is on by default. Automatic follows your phone’s setting.</p><div class="row">${[['dark','Dark'],['light','Light'],['auto','Automatic']].map(([v,t])=>`<button class="${(st.theme||'dark')==v?'pri':''}" data-act="theme" data-v="${v}" aria-pressed="${(st.theme||'dark')==v}">${t}</button>`).join('')}</div></div>
 <div class="card"><h2>Passcode</h2><p class="m">${st.pin?'A passcode is on. The screen is hidden whenever you leave the app, and it asks for the passcode again after a minute away.':'Add a passcode to keep your writing private if someone picks up your phone. It also hides the screen when you switch apps.'} It stops casual snooping but isn’t encryption, and there is no recovery if you forget it (reinstalling and restoring a backup is the only way back in).</p><div class="row"><button data-act="setpin">${st.pin?'Change passcode':'Set a passcode'}</button>${st.pin?'<button data-act="rmpin">Remove passcode</button>':''}</div></div>
 <div class="card"><h2>About</h2><p class="m">${WB.about} Your answers never leave this phone unless you share a file. Test version ${WB.version||1}.</p><button class="dng" data-act="resetall">Erase all my answers</button></div>`}
const key=()=>tab=='steps'?'s'+(cs||''):tab;
function render(keep){const y=scrollY;$('app').innerHTML=tab=='steps'?(cs?stepV(cs):home()):tab=='daily'||tab=='jft'?qv(tab):tab=='hist'?histV():tab=='book'?bookV():moreV();
 document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab==tab));
 scrollTo(0,keep?y:(sc[key()]||0));if(tab=='book'&&pdf)showPg(pg);if(tab=='steps'&&cs)poke();else tOff()}
const nav=f=>{sc[key()]=scrollY;f();render()};

/* book reader */
async function pdfLib(){if(window.pdfjsLib)return;await new Promise((ok,no)=>{const s=document.createElement('script');s.src=PJ;s.onload=ok;s.onerror=no;document.head.append(s)});
 const w=await(await fetch(PW)).text();pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([w],{type:'text/javascript'}))}
async function openPdf(ab){await pdfLib();pdf=await pdfjsLib.getDocument({data:ab.slice(0)}).promise}
async function ensureBook(){if(pdf||loading||BK.mode=='links')return;loading=1;render(1);
 let ab=await get('book'),fresh=0;
 if(!ab&&!tried&&BK.url){tried=1;try{const r=await fetch(BK.url);if(r.ok){ab=await r.arrayBuffer();fresh=1}}catch{}}
 if(ab){try{await openPdf(ab);if(fresh)await put('book',ab)}catch{pdf=null}}
 loading=0;render(1)}
async function showPg(n){if(!pdf)return;pg=Math.max(1,Math.min(pdf.numPages,n||1));const cv=$('cv');if(!cv)return;
 const p=await pdf.getPage(pg),w=cv.parentElement.clientWidth,sc0=w/p.getViewport({scale:1}).width,v=p.getViewport({scale:sc0*(devicePixelRatio||1)});
 if(task)try{task.cancel()}catch{}
 cv.width=v.width;cv.height=v.height;cv.style.width=w+'px';
 task=p.render({canvasContext:cv.getContext('2d'),viewport:v});try{await task.promise}catch{}
 const g=$('pgn');if(g)g.value=pg}
async function openBook(p){if(p)pg=p;tab='book';render();await ensureBook();if(pdf)showPg(pg)}

/* export and backup */
async function out(name,type,body){const f=new File([body],name,{type});
 if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return 1}catch(e){if(e.name=='AbortError')return 0}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();return 1}
function txt(n){const o=[];for(const s of S){if(n&&s[0]!=n)continue;o.push((WB.plain?fullT(s[0]).toUpperCase():`STEP ${s[0]}: ${P[s[0]-1]}`)+(s[1]?'\n'+s[1]:''));
 s[2].forEach((c,si)=>{o.push(`\n## ${c[0]}`);c[2].forEach((it,ii)=>{const id=s[0]+'.'+si+'.'+ii;
  if(typeof it=='string')o.push(`\n${it}\n${A[id]||'(no answer yet)'}`);
  else if(it[0]=='w')o.push(`\n${it[1]}\nDefinition: ${A[id+'d']||''}\nMeans to me: ${A[id+'m']||''}`);
  else if(it[0]=='c')o.push(`[${A[id]?'x':' '}] ${it[1]}`);
  else if(it[0]=='t'){const d=T[it[1]],f=x=>fmt(x).replace(/\n/g,' ');o.push('\n| # | '+d.c.map(lb).join(' | ')+' |');o.push('|'+'---|'.repeat(d.c.length+1));(st.tbl[id]||[]).forEach((r,i)=>{if(r.some(x=>fmt(x).trim()))o.push(`| ${i+1} | `+r.map(f).join(' | ')+' |')})}});});
 if(st.notes[s[0]])o.push('\nMy notes:\n'+st.notes[s[0]]);o.push('\n')}return o.join('\n')}
const hash=async(p,salt)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+p)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const lock=()=>{if(st.pin){$('lock').hidden=false;$('pin').value=''}};
/* privacy cover: hides the screen the moment the app loses focus, so the app switcher preview shows no answers */
const cover=on=>{$('cover').hidden=!(on&&st.pin)};
const dd=i=>{const o=st.daily[day]||(st.daily[day]={});return o[i]||(o[i]={})};
const shift=k=>{const x=new Date(day+'T12:00');x.setDate(x.getDate()+k);day=ymd(x);es.daily=sp('daily');es.jft=sp('jft');render(1)};

/* events */
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;
 if(d.k){const o=String(A[d.k]||'');A[d.k]=t.type=='checkbox'?t.checked:t.value;if(t.type!='checkbox')tk(o,t.value)}
 else if(d.t){const o=st.tbl[d.t][+d.r][+d.c];st.tbl[d.t][+d.r][+d.c]=t.value;tk(o,t.value)}
 else if(d.mo!=null){const c=gc(d.mo,+d.r,+d.c),o=c.o;c.o=t.value;tk(o,t.value);t.closest('details').querySelector('summary').textContent=fmt(c)||'Select…'}
 else if(d.dt!=null)sa(d.l,d.dt).t=t.value;
 else if(d.notes){const o=st.notes[d.notes]||'';st.notes[d.notes]=t.value;tk(o,t.value)}
 else return;save()});
document.addEventListener('focusin',e=>{const s=e.target.closest&&e.target.closest('section[data-s]');if(s&&st.last!=s.dataset.s){st.last=s.dataset.s;save()}});
document.addEventListener('change',async e=>{const t=e.target,d=t.dataset;
 if(d.sec){st.done[d.sec]=t.checked;const n=+d.sec.split('.')[0];if(pr(S[n-1])==100)st.nudge=1;save();render(1)}
 else if(d.stepdone){const n=+d.stepdone;S[n-1][2].forEach((_,i)=>st.done[n+'.'+i]=t.checked);if(t.checked)st.nudge=1;save();render(1)}
 else if(d.ms!=null){const c=gc(d.ms,+d.r,+d.c),i=c.s.indexOf(d.o);if(i<0)c.s.push(d.o);else c.s.splice(i,1);t.closest('details').querySelector('summary').textContent=fmt(c)||'Select…';save()}
 else if(d.more!=null){sa(d.l,d.more).more=t.checked;save()}
 else if(d.hid!=null){if(t.checked)delete st.hid[d.hid];else st.hid[d.hid]=1;save()}
 else if(t.id=='sd'){st.sober=t.value;save();render(1)}
 else if(t.id=='dt'){if(t.value){day=t.value;es.daily=sp('daily');es.jft=sp('jft');render(1)}}
 else if(t.id=='pgn')showPg(+t.value);
 else if(t.id=='pdfin'){try{const ab=await t.files[0].arrayBuffer();await openPdf(ab);await put('book',ab);render(1);toast('Book added')}catch{toast('That doesn’t look like a PDF')}}
 else if(t.id=='rs'){try{const o=JSON.parse(await t.files[0].text());if(o.app!=WB.backupApp)throw 0;let data=o.data;
  if(o.enc){const v=await dlg('Backup password','This backup is protected. Enter its password to open it.',[['Password']],'Open');if(!v)return;
   try{data=JSON.parse(await dec(v[0],o.enc))}catch{throw 'pw'}}
  if(!data||!confirm('Replace everything in the app with this backup?'))return;delete data._wb;
  const keep={pin:st.pin,salt:st.salt};st=Object.assign(def(),data,keep);A=st.ans;applyTheme();await flush();render(1);toast('Backup restored')}
 catch(x){toast(x=='pw'?'Wrong password':'That isn’t a valid backup file')}finally{t.value=''}}});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='pin')document.querySelector('[data-act=unlock]').click()});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act],[data-tab]');if(!b)return;const d=b.dataset;
 if(d.tab){if(d.tab==tab&&d.tab!='steps')return;if(d.tab=='book'){sc[key()]=scrollY;from=null;return openBook()}return nav(()=>{tab=d.tab;if(tab=='steps')cs=null;if(tab=='daily'||tab=='jft')es[tab]=sp(tab)})}
 switch(d.act){
 case'home':nav(()=>{tab='steps';cs=null});break;
 case'theme':st.theme=d.v;applyTheme();save();render(1);break;
 case'reload':location.reload();break;
 case'install':if(bip){bip.prompt();bip=null;render(1)}break;
 case'hist':nav(()=>{tab='hist';hd=ymd(new Date())});break;
 case'hday':hd=d.d;render(1);break;
 case'hgo':day=hd;es.daily=sp('daily');es.jft=sp('jft');nav(()=>{tab=d.l});break;
 case'step':nav(()=>{tab='steps';cs=+d.n});break;
 case'read':{const p=d.p?+d.p:d.pg?+d.pg:PG[d.n-1];if(BK.mode=='links'){const u=linkFor(p);if(u)open(u,'_blank','noopener');else nav(()=>{tab='book'});break}sc[key()]=scrollY;from=(tab=='steps'&&cs)?cs:null;openBook(p?p+off():0);break}
 case'calib':{const v=+$('calp').value;if(!v){toast('Type the printed page number first');break}st.boff=pg-v;save();render(1);toast('Page links adjusted');break}
 case'link':open(d.u,'_blank','noopener');break;
 case'back':nav(()=>{tab='steps';cs=from;from=null});break;
 case'cont':{const[n,i]=st.last.split('.');nav(()=>{tab='steps';cs=+n});const el=$('sec'+n+'-'+i);if(el)el.scrollIntoView();break}
 case'reset':{if(!confirm('Clear everything you wrote in this section?'))break;const pre=d.s+'.';for(const k in A)if(k.startsWith(pre))delete A[k];for(const k in st.tbl)if(k.startsWith(pre))delete st.tbl[k];delete st.done[d.s];save();render(1);break}
 case'row':st.tbl[d.id].push(Array(T[d.v].c.length).fill(''));save();render(1);break;
 case'dprev':shift(-1);break;case'dnext':shift(1);break;
 case'qa':{const e=es[d.l],q=vis(d.l)[e.i],x=sa(d.l,q.id);x.v=d.v;if(d.v=='y'&&d.l=='daily'&&q.m&&x.more==null)x.more=true;if(q.m==2)x.more=true;adv(d.l);save();render(1);break}
 case'qs':adv(d.l);render(1);break;
 case'qb':{const e=es[d.l];if(e.ph=='q')e.i=Math.max(0,e.i-1);else if(e.ph=='d'&&e.di>0)e.di--;else{e.ph='q';e.i=vis(d.l).length-1}render(1);break}
 case'manage':es[d.l].ph='m';render(1);break;
 case'mdone':es[d.l]=sp(d.l);render(1);break;
 case'madd':{const v=$('cq').value.trim();if(!v)break;st.cq[d.l].push({id:'c'+Date.now(),q:v,m:0});save();render(1);break}
 case'mdel':st.cq[d.l]=st.cq[d.l].filter(x=>x.id!=d.id);save();render(1);break;
 case'qre':es[d.l]={i:0,di:0,ph:'q'};render(1);break;
 case'qd':es[d.l]={i:0,di:0,ph:'d'};render(1);break;
 case'tables':tablesOut(+d.n);toast('Open the file, then print or save it as PDF if you like');break;
 case'pp':showPg(pg-1);break;case'pn':showPg(pg+1);break;
 case'share':await out(d.n?`${UW}-${d.n}-Workbook.txt`:WB.backupFile+'.txt','text/plain',txt(d.n?+d.n:0));break;
 case'backup':{const v=await dlg('Back up','Add a password so nobody else can read this file. Leave both boxes blank for no password. If you forget the password, the backup can’t be opened.',[['Backup password (optional)'],['Enter it again']],'Back up');if(!v)break;
  if(v[0]!=v[1]){toast('Passwords didn’t match');break}
  const{pin,salt,...data}=st,o={app:WB.backupApp,date:new Date().toISOString()};
  /* a workbook made from a PDF travels inside its backup, so it can be rebuilt on a new phone (the PDF itself does not) */
  if(WB.custom)data._wb=WB;
  if(v[0]){o.v=2;o.enc=await enc(v[0],JSON.stringify(data));
   /* encryption takes a moment, so ask for one more tap: the phone only opens the save sheet straight after a tap */
   if(!await dlg('Backup ready','Your backup is locked with your password. Tap Save to keep it in Files or iCloud.',[],'Save'))break}
  else{o.v=1;o.data=data}
  if(await out(WB.backupFile+'-Backup.json','application/json',JSON.stringify(o))){st.lastBackup=Date.now();st.nudge=0;save();render(1);toast('Backed up')}break}
 case'setpin':{const v=await dlg(st.pin?'Change passcode':'Set a passcode','Choose 4 to 6 digits. It can’t be recovered, so keep a backup.',[['Passcode',1],['Enter it again',1]],'Save');if(!v)break;const[p,p2]=v;
  if(!/^\d{4,6}$/.test(p)){toast('Use 4 to 6 digits');break}if(p2!=p){toast('Passcodes didn’t match');break}st.salt=crypto.randomUUID();st.pin=await hash(p,st.salt);await flush();render(1);toast('Passcode set');break}
 case'rmpin':if(confirm('Remove the passcode?')){st.pin=st.salt=null;cover(0);save();render(1)}break;
 case'unlock':if(await hash($('pin').value,st.salt)==st.pin){$('lock').hidden=true;$('pin').value='';$('lm').textContent=''}else{$('lm').textContent='Incorrect passcode';$('pin').value=''}break;
 case'resetall':if(confirm('Erase ALL answers, tables and progress? This can’t be undone.')&&confirm('Really erase everything? Back up first if you might want it.')){const keep={pin:st.pin,salt:st.salt,theme:st.theme};st=Object.assign(def(),keep);A=st.ans;await flush();cs=null;render();toast('Erased')}break}});
let tx;document.addEventListener('touchstart',e=>{tx=e.target.closest('#cw')?e.touches[0].clientX:null},{passive:true});
document.addEventListener('touchend',e=>{if(tx==null)return;const dx=e.changedTouches[0].clientX-tx;tx=null;if(Math.abs(dx)>70)showPg(pg+(dx<0?1:-1))},{passive:true});
addEventListener('blur',()=>cover(1));
addEventListener('focus',()=>{if(!document.hidden)cover(0)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cover(1);hiddenAt=Date.now();tOff();flush()}else{if(ymd(new Date(hiddenAt))!=ymd(new Date())){day=ymd(new Date());es.daily=sp('daily');es.jft=sp('jft');render(1)}poke();if(st.pin&&Date.now()-hiddenAt>6e4)lock();cover(0)}});
addEventListener('pagehide',()=>{cover(1);tOff();flush()});
const _r=render;render=function(k){try{_r(k)}catch(e){$('app').innerHTML='<div class="card"><b>Something went wrong showing this page.</b><div class="m">'+esc(e.message)+'</div><button data-act="reload" style="margin-top:8px">Reload</button></div>'}};
document.querySelectorAll('#lock h1,#cover h1').forEach(h=>h.textContent=WB.short||WB.name);
{const t=document.querySelector('#tabs [data-tab=jft] span'),b=document.querySelector('#tabs [data-tab=book] span'),w=document.querySelector('#tabs [data-tab=steps] span');if(t)t.textContent=JT.tab;if(b)b.textContent=BK.tab||'Book';if(w&&WB.custom)w.textContent=UP;
 /* a workbook without a daily inventory or daily actions list doesn't show those tabs */
 if(!HASD)document.querySelector('#tabs [data-tab=daily]')?.remove();if(!HASJ)document.querySelector('#tabs [data-tab=jft]')?.remove()}
(async()=>{const sv=await get('st');st=Object.assign(def(),sv||{});
 /* one-time switch to the new dark default for people who were on the old Automatic default */
 if(sv&&!sv.tv){if(!sv.theme||sv.theme=='auto')st.theme='dark';st.tv=1;save()}
 A=st.ans;applyTheme();if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');es.daily=sp('daily');es.jft=sp('jft');lock();render()})();
