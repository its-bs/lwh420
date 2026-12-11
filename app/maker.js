/* My Workbooks: turns a PDF workbook into a workbook app, on this device.
   The PDF is read here with pdf.js (app/pdf2wb.js guesses the structure), the person checks and fixes the result,
   and the workbook is saved in this browser's storage. Each workbook then runs on the shared app (app/app.js) from wb.html. */
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PJ='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',PW='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const UNITS=['Step','Chapter','Day','Action','Lesson','Week','Part','Section','Module','Session','Exercise'];

/* storage: the list and the workbooks live in 'wbmaker'; each workbook's answers and PDF live in its own database (named by its id), as in every app */
const dbs={};
function idb(name){return dbs[name]||(dbs[name]=new Promise((ok,no)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))}
async function get(k,n='wbmaker'){const d=await idb(n);return new Promise(ok=>{const q=d.transaction('k').objectStore('k').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok()})}
async function put(k,v,n='wbmaker'){const d=await idb(n);return new Promise((ok,no)=>{const t=d.transaction('k','readwrite');t.objectStore('k').put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error)})}
async function del(k,n='wbmaker'){const d=await idb(n);return new Promise(ok=>{const t=d.transaction('k','readwrite');t.objectStore('k').delete(k);t.oncomplete=ok;t.onerror=ok})}
async function dropDb(n){if(dbs[n]){(await dbs[n]).close();delete dbs[n]}return new Promise(ok=>{const r=indexedDB.deleteDatabase(n);r.onsuccess=r.onerror=r.onblocked=()=>ok()})}
const list=async()=>(await get('list'))||[];

function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
async function pdfLib(){if(window.pdfjsLib)return;await new Promise((ok,no)=>{const s=document.createElement('script');s.src=PJ;s.onload=ok;s.onerror=()=>no(new Error('offline'));document.head.append(s)});
 const w=await(await fetch(PW)).text();pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([w],{type:'text/javascript'}))}
async function out(name,type,body){const f=new File([body],name,{type});
 if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return 1}catch(e){if(e.name=='AbortError')return 0}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();return 1}
function ask(title,msg,fields,okText){return new Promise(r=>{const d=$('dlg');$('dlgt').textContent=title;$('dlgm').textContent=msg;$('dlgok').textContent=okText||'OK';
 $('dlgx').innerHTML=(fields||[]).map((f,i)=>`<label class="q" for="dx${i}">${esc(f)}</label><input type="password" id="dx${i}" autocomplete="off">`).join('');
 d.returnValue='';d.onclose=()=>r(d.returnValue=='ok'?(fields||[]).map((_,i)=>$('dx'+i).value):null);d.showModal()})}
/* backup decryption, same as app.js: PBKDF2 + AES-GCM */
const ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function dec(pw,e){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:ub64(e.salt),iterations:250000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt']);
 return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(e.iv)},key,ub64(e.ct)))}

/* state */
let view='lib',dr=null,pdf=null,bytes=null,editId=null,opts={},busy='',vpg=1;
const rendered=new Set(),openU=new Set();
const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches;

/* ---------- library ---------- */
async function libV(){const L=await list();
 let h=`<h1>My Workbooks</h1><p class="m">Turn a workbook PDF into a workbook you can fill in on your phone: questions with space to write, checklists, tables, progress and backups. Everything happens on this device. Your PDF and your answers are never uploaded.</p>`;
 if(!standalone())h+=`<div class="card c1"><b>Install first.</b> ${IOS?'In Safari tap Share, then Add to Home Screen, and open My Workbooks from your Home Screen.':'In Chrome tap the three dots (⋮), then Install app or Add to Home screen.'} The installed app keeps its own storage, separate from the browser, so make your workbooks inside it.</div>`;
 h+=`<div class="card c2"><h2>Make a workbook from a PDF</h2><p class="m">Works best with PDFs that have real text (you can select words in them) and clear headings and questions. Scanned pages can’t be read yet. You’ll check the result before it’s saved.</p><label class="btn pri">Choose a PDF<input type="file" id="pdfin" accept="application/pdf,.pdf" hidden></label></div>`;
 if(L.length)h+=`<h2 style="margin-top:18px">Your workbooks</h2>`+L.map(w=>`<div class="card"><div class="row sp"><h2>${esc(w.name)}</h2><span class="badge">${w.parts} ${esc(w.parts==1?(w.unit||'part'):(w.unit?w.unit+'s':'parts'))}</span></div><div class="m">${w.questions} questions${w.tables?`, ${w.tables} tables`:''}. Made ${new Date(w.made).toLocaleDateString()}.</div><div class="row" style="margin-top:10px"><a class="btn pri" href="wb.html?w=${encodeURIComponent(w.id)}">Open</a><button data-a="edit" data-id="${esc(w.id)}">Edit</button><button data-a="export" data-id="${esc(w.id)}">Share workbook file</button><button class="dng" data-a="delete" data-id="${esc(w.id)}">Delete</button></div></div>`).join('');
 h+=`<div class="card" style="margin-top:18px"><h2>Restore</h2><p class="m">Moving to a new phone, or from the browser to the installed app? Choose a backup you made inside a workbook (Backup tab), or a workbook file someone shared with you. Add the PDF again afterwards on the workbook’s PDF tab.</p><label class="btn">Choose a backup or workbook file<input type="file" id="rsin" accept="application/json,.json" hidden></label></div>
 <div class="card"><h2>Appearance</h2><div class="row">${[['dark','Dark'],['light','Light'],['auto','Automatic']].map(([v,t])=>`<button class="${theme()==v?'pri':''}" data-a="theme" data-v="${v}">${t}</button>`).join('')}</div></div>
 <p class="m">Workbooks you make here are for your own use. Only share a workbook file if you have the right to share the book’s text. The fellowship apps: <a href="../">Life with Hope (MA)</a>, <a href="../na/">Clean Steps (NA)</a>, <a href="../aa/">Sober Steps (AA)</a>.</p>`;
 return h}
const theme=()=>{try{return localStorage.getItem('wbmaker-theme')||'dark'}catch{return'dark'}};
function applyTheme(){const t=theme(),dk=t=='dark'||(t=='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dk?'dark':'light'}

/* ---------- reading a PDF ---------- */
async function readPdf(file){
 view='busy';busy='Opening the PDF…';render();
 try{
  bytes=await file.arrayBuffer();
  try{await pdfLib()}catch{throw new Error('The PDF reader needs an internet connection the first time. Connect and try again.')}
  try{pdf=await pdfjsLib.getDocument({data:bytes.slice(0)}).promise}
  catch(e){throw new Error(e&&e.name=='PasswordException'?'This PDF is password protected. Open it, save a copy without a password, and try that.':'That file doesn’t look like a PDF.')}
  const ex=await PDF2WB.extract(pdf,(n,t)=>{busy=`Reading page ${n} of ${t}…`;const b=$('busy');if(b){b.textContent=busy;$('busybar').style.width=(n/t*100)+'%'}});
  const chars=ex.pages.reduce((a,p)=>a+p.lines.reduce((b,l)=>b+l.t.length,0),0);
  if(chars<Math.max(200,ex.pages.length*40))throw new Error('This PDF has little or no text in it. It’s probably scanned pages (pictures of text), which can’t be read yet.');
  dr=PDF2WB.build(ex);
  opts={daily:dr.twelve,notes:true,cleanWord:'clean'};
  editId=null;rendered.clear();openU.clear();
  const first=dr.units.findIndex(u=>u.on);if(first>=0)openU.add(first);
  if(!dr.name)dr.name=file.name.replace(/\.pdf$/i,'').replace(/[_-]+/g,' ').trim();
  view='review';render();scrollTo(0,0);
 }catch(e){view='lib';await render();toast(e.message||'Something went wrong reading that PDF')}
}

/* ---------- review and edit ---------- */
const KINDS=[['q','Question'],['n','Reading text'],['c','Checkbox'],['w','Word to define'],['t','Table']];
const cnt=u=>{let q=0,t=0;for(const s of u.sections)for(const x of s.items){if(x.k=='t')t++;else if(x.k!='n')q++}return{q,t}};
const unitLabel=j=>{const U=opts.unit??dr.unit;if(!dr.units[j].on)return'Left out';const on=dr.units.filter(u=>u.on),n=on.indexOf(dr.units[j]),nums=PDF2WB.numbering(on);return(U||'Part')+' '+(nums?nums[n]:n+1)};
function reviewV(){
 const on=dr.units.filter(u=>u.on),tot=dr.units.reduce((a,u)=>{if(!u.on)return a;const c=cnt(u);a.q+=c.q;a.t+=c.t;return a},{q:0,t:0});
 const U=opts.unit??dr.unit;
 let h=`<div class="row sp"><button data-a="cancel">← ${editId?'Back':'Cancel'}</button><button class="pri" data-a="save">Save workbook</button></div><h1>${editId?'Edit':'Check'} your workbook</h1>`;
 if(!editId)h+=`<div class="card c2"><b>Found ${on.length} ${on.length==1?'part':'parts'}, ${tot.q} questions${tot.t?` and ${tot.t} ${tot.t==1?"table":"tables"}`:''}</b>${dr.pages?` in ${dr.pages} pages`:''}. Every PDF is laid out differently, so look through each part and fix anything that came out wrong: change what an item is, join pieces that were split, or leave parts out. Then tap Save. You can edit it again later.</div>`;
 else h+=`<div class="card c1">Answers are saved by position. Adding questions at the end of a section is safe. Removing or reordering questions above ones you’ve already answered will move those answers to the wrong question, so back up first.</div>`;
 h+=`<div class="card"><label class="q" for="wbn">Workbook name</label><input type="text" id="wbn" data-f="name" value="${esc(dr.name)}">
 <label class="q" for="wbu">Each part is a…</label><select id="wbu" data-f="unit">${UNITS.map(x=>`<option ${x==U?'selected':''}>${x}</option>`).join('')}<option value="" ${!U?'selected':''}>(no label, titles only)</option>${U&&!UNITS.includes(U)?`<option selected>${esc(U)}</option>`:''}</select>
 <label class="ck" style="margin-top:8px"><input type="checkbox" data-f="notes" ${opts.notes!==false?'checked':''}> Keep the reading text between the questions</label>
 <label class="ck"><input type="checkbox" data-f="daily" ${opts.daily?'checked':''}> Add a daily inventory, a daily actions checklist and a ${esc(opts.cleanWord||'clean')} time counter (for 12 Step workbooks)</label>
 ${opts.daily?`<div class="row" style="margin-left:30px"><span class="m">Counter says time</span><select data-f="cleanWord">${['clean','sober','abstinent','free'].map(w=>`<option ${w==opts.cleanWord?'selected':''}>${w}</option>`).join('')}</select></div>`:''}</div>`;
 h+=dr.units.map((u,j)=>unitV(u,j)).join('');
 h+=`<button data-a="uadd" style="margin-top:4px">+ Add a part</button><div class="row sp" style="margin:16px 0"><span></span><button class="pri" data-a="save">Save workbook</button></div>`;
 return h}
function unitV(u,j){const c=cnt(u),open=openU.has(j);
 return `<details class="card ru${u.on?'':' off'}" data-u="${j}" ${open?'open':''}><summary><span class="badge">${esc(unitLabel(j))}</span> <b>${esc(u.title)}</b> <span class="m">${u.sections.length} ${u.sections.length==1?'section':'sections'}, ${c.q} questions${c.t?`, ${c.t} ${c.t==1?"table":"tables"}`:''}${u.pg?`, from p. ${u.pg}`:''}</span></summary>${open?unitBody(u,j):''}</details>`}
function unitBody(u,j){rendered.add(j);
 let h=`<div class="ub"><label class="ck"><input type="checkbox" data-u="${j}" data-f="on" ${u.on?'checked':''}> Include this part</label>
 <label class="q">Title</label><input type="text" data-u="${j}" data-f="title" value="${esc(u.title)}">
 <label class="q">Subtitle (optional)</label><textarea class="sm" data-u="${j}" data-f="desc">${esc(u.desc||'')}</textarea>
 <div class="row" style="margin-top:8px">${pdf||editId?`<button data-a="view" data-p="${u.pg}">📄 View page ${u.pg}</button>`:''}${j?`<button data-a="umerge" data-u="${j}">Join with the part above</button>`:''}<button class="dng" data-a="udel" data-u="${j}">Delete part</button></div>`;
 h+=u.sections.map((s,k)=>`<div class="rs"><div class="row sp"><b class="m">Section ${k+1}</b><span class="row">${pdf||editId?`<button data-a="view" data-p="${s.pg}">📄 p. ${s.pg||'?'}</button>`:''}${k?`<button data-a="smerge" data-u="${j}" data-s="${k}">Join with section above</button><button data-a="split" data-u="${j}" data-s="${k}">Start a new part here</button>`:''}<button class="dng" data-a="sdel" data-u="${j}" data-s="${k}">Delete</button></span></div>
  <input type="text" data-u="${j}" data-s="${k}" data-f="stitle" value="${esc(s.title)}" aria-label="Section title">
  ${s.items.map((x,i)=>itemV(x,j,k,i)).join('')}
  <div class="row" style="margin-top:6px"><button data-a="iadd" data-u="${j}" data-s="${k}">+ Add a question</button></div></div>`).join('');
 return h+`<button data-a="sadd" data-u="${j}">+ Add a section</button></div>`}
function itemV(x,j,k,i){const at=`data-u="${j}" data-s="${k}" data-i="${i}"`,t=x.k=='t'?tbl(x.v):null;
 const body=x.k=='t'?`<textarea class="sm" ${at} data-f="cols" placeholder="One column heading per line">${esc((t?t.c:x.cols||[]).join('\n'))}</textarea><div class="m">Table columns, one per line. Rows to start with: <input type="number" ${at} data-f="rows" value="${t?t.r:10}" style="width:80px;padding:4px"></div>`
  :`<textarea class="${x.k=='q'?'':'sm'}" ${at} data-f="v">${esc(x.v)}</textarea>`;
 return `<div class="ri k${x.k}"><div class="row sp"><select ${at} data-f="k" aria-label="What this is">${KINDS.map(([v,t])=>`<option value="${v}" ${v==x.k?'selected':''}>${t}</option>`).join('')}</select><span class="row">${i?`<button data-a="ijoin" ${at} title="Join with the item above">⤒ Join</button>`:''}<button data-a="isplit" ${at} title="Start a new section here">New section</button><button class="dng" data-a="idel" ${at} aria-label="Delete">✕</button></span></div>${body}</div>`}
const tbl=key=>dr.tables.find(t=>t.key==key);
function newTable(cols){const key='t'+Date.now().toString(36)+dr.tables.length;dr.tables.push({key,c:cols.length?cols:['Column 1','Column 2','Column 3'],r:10});return key}
function itemText(x){return x.k=='t'?((tbl(x.v)||{}).c||[]).join(' · '):x.v}
function reU(j){const el=document.querySelector(`details[data-u="${j}"]`);if(!el)return render(1);const open=el.open;const d=document.createElement('div');d.innerHTML=unitV(dr.units[j],j);const n=d.firstElementChild;if(open){n.open=true;if(!n.querySelector('.ub'))n.insertAdjacentHTML('beforeend',unitBody(dr.units[j],j))}el.replaceWith(n)}

/* viewing a page of the PDF while reviewing */
async function showPage(p){if(!pdf&&editId){const ab=await get('book',editId);if(ab){await pdfLib();pdf=await pdfjsLib.getDocument({data:ab.slice(0)}).promise}}
 if(!pdf){toast('The PDF isn’t on this device. Add it on the workbook’s PDF tab.');return}
 vpg=Math.max(1,Math.min(pdf.numPages,p||1));const d=$('pv');$('pvn').textContent=`Page ${vpg} of ${pdf.numPages}`;if(!d.open)d.showModal();
 const pg=await pdf.getPage(vpg),cv=$('pvc'),w=Math.min(innerWidth-40,760),sc=w/pg.getViewport({scale:1}).width,v=pg.getViewport({scale:sc*(devicePixelRatio||1)});
 cv.width=v.width;cv.height=v.height;cv.style.width=w+'px';await pg.render({canvasContext:cv.getContext('2d'),viewport:v}).promise}

/* ---------- saving ---------- */
async function save(){
 if(!dr.units.some(u=>u.on)){toast('Include at least one part');return}
 const id=editId||('wb-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));
 const old=editId?await get('def:'+id):null;
 const wb=PDF2WB.toWB(dr,{id,daily:opts.daily,notes:opts.notes,cleanWord:opts.cleanWord});
 if(!wb.S.length){toast('Nothing to save yet: every part is empty or left out');return}
 if(opts.unit!=null)wb.unit=opts.unit;wb.tenth=opts.daily&&wb.unit=='Step'&&wb.S.length==12;
 wb.homeLink=['./','← My workbooks'];wb.tagline='Made from your PDF';
 if(old){wb.made=old.made;wb.version=(old.version||1)+1}
 await put('def:'+id,wb);await put('draft:'+id,{dr,opts});
 if(bytes&&!editId)await put('book',bytes,id);
 const L=(await list()).filter(w=>w.id!=id);
 L.unshift({id,name:wb.name,unit:wb.unit,parts:wb.S.length,questions:wb.S.reduce((a,s)=>a+s[2].reduce((b,c)=>b+c[2].filter(it=>typeof it=='string'||it[0]=='w'||it[0]=='c').length,0),0),tables:Object.keys(wb.T).length,made:wb.made});
 await put('list',L);
 view='saved';location.href='wb.html?w='+encodeURIComponent(id);
}
async function edit(id){const s=await get('draft:'+id);let d=s;
 if(!d){const wb=await get('def:'+id);if(!wb)return toast('That workbook is missing');d={dr:PDF2WB.fromWB(wb),opts:{daily:!!(wb.D&&wb.D.length),notes:true,cleanWord:wb.cleanWord||'clean',unit:wb.unit}}}
 dr=d.dr;opts=d.opts;editId=id;pdf=null;bytes=null;rendered.clear();openU.clear();view='review';render();scrollTo(0,0)}
async function restore(file){
 let o;try{o=JSON.parse(await file.text())}catch{return toast('That isn’t a backup or workbook file')}
 let wb=null,data=null;
 if(o.app=='wbmaker-workbook'){wb=o.wb}
 else if(o.data&&o.data._wb){wb=o.data._wb;data=o.data}
 else if(o.enc){const v=await ask('Backup password','This backup is protected. Enter its password to open it.',['Password'],'Open');if(!v)return;
  try{data=JSON.parse(await dec(v[0],o.enc))}catch{return toast('Wrong password')}wb=data._wb}
 if(!wb||!wb.S||!wb.id)return toast(o.app?'This backup is from one of the fellowship apps. Restore it inside that app.':'That isn’t a backup or workbook file');
 const L=await list(),had=L.find(w=>w.id==wb.id);
 if(o.app=='wbmaker-workbook'&&had){wb=Object.assign({},wb,{id:'wb-'+Date.now().toString(36),backupApp:null});wb.backupApp=wb.id}
 else if(had&&!confirm(`Replace “${had.name}” on this device with the one in this file?`))return;
 wb.homeLink=['./','← My workbooks'];
 await put('def:'+wb.id,wb);await del('draft:'+wb.id);
 if(data){delete data._wb;const cur=await get('st',wb.id);if(!cur||confirm('Replace the answers on this device with the ones in this backup?'))await put('st',data,wb.id)}
 const q=wb.S.reduce((a,s)=>a+s[2].reduce((b,c)=>b+c[2].filter(it=>typeof it=='string'||it[0]=='w'||it[0]=='c').length,0),0);
 await put('list',[{id:wb.id,name:wb.name,unit:wb.unit,parts:wb.S.length,questions:q,tables:Object.keys(wb.T||{}).length,made:wb.made||Date.now()},...L.filter(w=>w.id!=wb.id)]);
 toast(data?'Workbook and answers restored':'Workbook added');render();
}

/* ---------- render and events ---------- */
async function render(keep){const y=scrollY;
 $('app').innerHTML=view=='lib'?await libV():view=='busy'?`<h1>Reading your PDF</h1><div class="card"><div id="busy">${esc(busy)}</div><div class="bar" style="margin-top:10px"><i id="busybar" style="width:0"></i></div><p class="m">This stays on your device. Big books can take a minute.</p></div>`:reviewV();
 if(keep)scrollTo(0,y)}
document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches||!d.matches('details[data-u]'))return;const j=+d.dataset.u;
 if(d.open){openU.add(j);if(!d.querySelector('.ub'))d.insertAdjacentHTML('beforeend',unitBody(dr.units[j],j))}else openU.delete(j)},true);
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;if(view!='review'||!d.f)return;
 const u=d.u!=null?dr.units[+d.u]:null,s=u&&d.s!=null?u.sections[+d.s]:null,x=s&&d.i!=null?s.items[+d.i]:null;
 switch(d.f){
 case'name':dr.name=t.value;break;
 case'title':u.title=t.value;{const b=t.closest('details').querySelector('summary b');if(b)b.textContent=t.value}break;
 case'desc':u.desc=t.value;break;
 case'stitle':s.title=t.value;break;
 case'v':x.v=t.value;break;
 case'cols':{const T=tbl(x.v);if(T)T.c=t.value.split('\n').map(c=>c.trim()).filter(Boolean);break}
 case'rows':{const T=tbl(x.v);if(T)T.r=Math.max(1,Math.min(100,+t.value||10));break}}});
document.addEventListener('change',async e=>{const t=e.target,d=t.dataset;
 if(t.id=='pdfin'){const f=t.files[0];t.value='';if(f)readPdf(f);return}
 if(t.id=='rsin'){const f=t.files[0];t.value='';if(f)restore(f);return}
 if(view!='review'||!d.f)return;
 const u=d.u!=null?dr.units[+d.u]:null,s=u&&d.s!=null?u.sections[+d.s]:null,x=s&&d.i!=null?s.items[+d.i]:null;
 switch(d.f){
 case'unit':opts.unit=t.value;render(1);break;
 case'notes':opts.notes=t.checked;break;
 case'daily':opts.daily=t.checked;render(1);break;
 case'cleanWord':opts.cleanWord=t.value;break;
 case'on':u.on=t.checked;render(1);break;
 case'k':{const was=x.k,txt=itemText(x);x.k=t.value;
  if(x.k=='t'&&was!='t'){const c=txt.split(/\s*(?:·|\||\t|\n)\s*/).filter(Boolean).slice(0,8);x.v=newTable(c.length>1&&c.every(t=>t.length<=60)?c:[])}
  else if(was=='t'&&x.k!='t')x.v=txt;
  reU(+d.u);break}}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const d=b.dataset;
 const j=d.u!=null?+d.u:null,u=j!=null?dr.units[j]:null,k=d.s!=null?+d.s:null,s=u&&k!=null?u.sections[k]:null,i=d.i!=null?+d.i:null;
 switch(d.a){
 case'theme':try{localStorage.setItem('wbmaker-theme',d.v)}catch{}applyTheme();render(1);break;
 case'cancel':if(editId||confirm('Leave without saving this workbook?')){view='lib';dr=null;pdf=null;bytes=null;editId=null;render();scrollTo(0,0)}break;
 case'save':b.disabled=true;try{await save()}catch(x){toast('Couldn’t save: '+(x&&x.message||x));b.disabled=false}break;
 case'edit':edit(d.id);break;
 case'export':{const wb=await get('def:'+d.id);if(wb)await out(wb.backupFile+'-workbook.json','application/json',JSON.stringify({app:'wbmaker-workbook',v:1,date:new Date().toISOString(),wb}));break}
 case'delete':{const L=await list(),w=L.find(x=>x.id==d.id);if(!w||!confirm(`Delete “${w.name}” and all the answers in it? This can’t be undone.`)||!confirm('Really delete it? Back it up first (Backup tab inside the workbook) if you might want it.'))break;
  await put('list',L.filter(x=>x.id!=d.id));await del('def:'+d.id);await del('draft:'+d.id);await dropDb(d.id);try{localStorage.removeItem(d.id+'-theme')}catch{}render();toast('Deleted');break}
 case'view':showPage(+d.p||1);break;
 case'pvp':showPage(vpg-1);break;case'pvn':showPage(vpg+1);break;case'pvx':$('pv').close();break;
 case'uadd':dr.units.push({title:'New part',desc:'',pg:0,on:true,sections:[{title:'Questions',pg:0,items:[{k:'q',v:''}]}]});openU.add(dr.units.length-1);render(1);break;
 case'udel':if(confirm('Delete this whole part?')){dr.units.splice(j,1);shiftOpen(j,-1);render(1)}break;
 case'umerge':{const p=dr.units[j-1];p.sections.push(...u.sections);dr.units.splice(j,1);shiftOpen(j,-1);openU.add(j-1);render(1);break}
 case'split':{const rest=u.sections.splice(k);dr.units.splice(j+1,0,{title:rest[0].title,desc:'',pg:rest[0].pg,on:true,sections:rest});shiftOpen(j+1,1);openU.add(j+1);render(1);break}
 case'sadd':u.sections.push({title:'New section',pg:0,items:[{k:'q',v:''}]});reU(j);break;
 case'sdel':if(s.items.length<2||confirm('Delete this section and everything in it?')){u.sections.splice(k,1);if(!u.sections.length)u.sections.push({title:'Questions',pg:u.pg,items:[]});reU(j)}break;
 case'smerge':u.sections[k-1].items.push(...s.items);u.sections.splice(k,1);reU(j);break;
 case'iadd':s.items.push({k:'q',v:'',pg:s.pg});reU(j);break;
 case'idel':s.items.splice(i,1);reU(j);break;
 case'ijoin':{const a=s.items[i-1],x=s.items[i];if(a.k=='t'||x.k=='t'){toast('Tables can’t be joined');break}a.v=(a.v+' '+x.v).trim();if(x.k=='q'&&a.k=='n')a.k='q';s.items.splice(i,1);reU(j);break}
 case'isplit':{const rest=s.items.splice(i);u.sections.splice(k+1,0,{title:rest[0].k=='n'||rest[0].k=='q'?rest[0].v.slice(0,60):'New section',pg:rest[0].pg||s.pg,items:rest});reU(j);break}}});
function shiftOpen(from,by){const a=[...openU];openU.clear();a.forEach(x=>{if(x<from)openU.add(x);else if(!(by<0&&x==from))openU.add(x+by)})}
addEventListener('beforeunload',e=>{if(view=='review'){e.preventDefault();e.returnValue=''}});
applyTheme();
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
render();
