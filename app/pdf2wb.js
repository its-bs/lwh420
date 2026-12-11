/* PDF to workbook converter. Runs in the browser with pdf.js, and in Node for tests.
   extract(pdfDoc) reads text, positions, sizes and fonts from every page.
   build(extracted) guesses the structure: parts (Steps, chapters, days...), sections, questions, notes, checkboxes and tables.
   toWB(draft, options) turns the reviewed draft into a window.WB content object (see content/README.md).
   Nothing here sends the PDF anywhere. */
(function(G){
'use strict';
const NUMW=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const ORDW=['zeroth','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
const UNITW='step|chapter|part|section|lesson|week|day|action|module|unit|session|exercise|assignment|worksheet|stage|phase|principle|tradition|study';
const roman=s=>{const v={i:1,v:5,x:10,l:50,c:100};let n=0;s=s.toLowerCase();for(let i=0;i<s.length;i++){const a=v[s[i]],b=v[s[i+1]]||0;if(!a)return NaN;n+=a<b?-a:a}return n};
const numOf=s=>{s=String(s).toLowerCase().replace(/[^a-z0-9]/g,'');if(/^\d+$/.test(s))return +s;let i=NUMW.indexOf(s);if(i>0)return i;i=ORDW.indexOf(s);if(i>0)return i;if(/^[ivxlc]+$/.test(s)){const r=roman(s);return r>0&&r<200?r:NaN}return NaN};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1).toLowerCase();
const clean=s=>String(s).replace(/\s+/g,' ').replace(/­/g,'').trim();
const FILL=/_{4,}|\.{8,}|…{3,}/;
const isFill=t=>/^[\s_.…:\-–—|]*$/.test(t)&&/[_.…]{4,}/.test(t);
const BULLET=/^([•●▪◦○■□❑❒◻▢☐✓✔\-–*>]|\d{1,3}[.)]|\(\d{1,3}\)|\(?[a-hA-H][.)]|[ivx]{1,4}[.)]|Q\d*[.:)])\s*/;
const CHECK=/^([□❑❒◻▢☐❏○◯]|\[\s?\]|\(\s?\))\s*/;
const ASK=/^(\d{1,3}[a-z]?[.)]\s*|\(\d{1,3}\)\s*|Q\d*[.:)]\s*|questions?\s*\d*\s*[:.\-–]\s*)?(list|describe|write|explain|name|identify|give|share|record|reflect|think about|consider|make a list|make an? (ongoing )?list|note|answer|fill in|complete|respond|journal|discuss)\b/i;
const QLABEL=/^(questions?|q)\s*\d*\s*[:.\-–]/i;
const WORD=/^(?:define|definition of|look up|dictionary(?: definition)?(?: of)?\s*:?)\s+(?:the word\s+)?["“'‘]?([A-Za-z][A-Za-z\- ]{1,30}?)["”'’]?\s*[:.]?$/i;

/* ---------- extraction ---------- */
async function extract(doc,onProgress){
 const pages=[];
 for(let n=1;n<=doc.numPages;n++){
  const pg=await doc.getPage(n),vp=pg.getViewport({scale:1});
  try{await pg.getOperatorList()}catch(e){}
  const tc=await pg.getTextContent();
  const fname=id=>{try{const f=pg.commonObjs.get(id);return(f&&(f.name||f.loadedName))||''}catch(e){return''}};
  const fcache={},items=[];
  const m=vp.transform;
  for(const it of tc.items){
   if(!it.str||!it.str.trim())continue;
   /* into the page as displayed (this undoes page rotation), with y measured up from the bottom */
   const a=it.transform,t=[m[0]*a[0]+m[2]*a[1],m[1]*a[0]+m[3]*a[1],m[0]*a[2]+m[2]*a[3],m[1]*a[2]+m[3]*a[3],m[0]*a[4]+m[2]*a[5]+m[4],m[1]*a[4]+m[3]*a[5]+m[5]];
   const size=Math.hypot(t[2],t[3])||it.height||10;
   if(Math.abs(t[1])>Math.abs(t[0])*0.5||t[0]<0)continue; /* sideways or upside-down text: page edges, watermarks */
   const fn=fcache[it.fontName]??(fcache[it.fontName]=fname(it.fontName));
   items.push({s:it.str,x:t[4],y:vp.height-t[5],w:it.width||it.str.length*size*0.5,size,bold:/bold|black|heavy|semibold|demi/i.test(fn)});
  }
  pages.push({n,w:vp.width,h:vp.height,lines:groupLines(items)});
  pg.cleanup&&pg.cleanup();
  if(onProgress)onProgress(n,doc.numPages);
 }
 let outline=[];
 try{outline=await resolveOutline(doc,await doc.getOutline()||[],0)}catch(e){}
 let title='';try{const m=await doc.getMetadata();title=(m&&m.info&&m.info.Title)||''}catch(e){}
 return{pages,outline,title:clean(title)};
}
async function resolveOutline(doc,items,depth){
 const out=[];
 for(const o of items){
  let page=0;
  try{let d=o.dest;if(typeof d=='string')d=await doc.getDestination(d);if(Array.isArray(d)&&d[0]){page=typeof d[0]=='number'?d[0]+1:(await doc.getPageIndex(d[0]))+1}}catch(e){}
  out.push({title:clean(o.title||''),page,depth,items:depth<2&&o.items&&o.items.length?await resolveOutline(doc,o.items,depth+1):[]});
 }
 return out;
}
function groupLines(items){
 items.sort((a,b)=>b.y-a.y||a.x-b.x);
 const lines=[];
 for(const it of items){
  let L=null;
  for(let i=lines.length-1;i>=0&&i>=lines.length-4;i--){const l=lines[i];if(Math.abs(l.y-it.y)<Math.min(l.size,it.size)*0.45){L=l;break}}
  if(!L){L={y:it.y,size:it.size,items:[]};lines.push(L)}
  L.items.push(it);
 }
 return lines.map(L=>{
  const its=L.items.sort((a,b)=>a.x-b.x);let t='',segs=[],seg=null,last=null,chars=0,bold=0,sz={};
  for(const it of its){
   const gap=last?it.x-(last.x+last.w):0,sp=it.size*0.18;
   if(!seg||gap>it.size*2.2){seg={x:it.x,x2:it.x+it.w,t:''};segs.push(seg)}
   else if(gap>sp&&!/\s$/.test(seg.t)&&!/^\s/.test(it.s))seg.t+=' ';
   seg.t+=it.s;seg.x2=Math.max(seg.x2,it.x+it.w);
   const c=it.s.replace(/\s/g,'').length;chars+=c;if(it.bold)bold+=c;const k=Math.round(it.size*2)/2;sz[k]=(sz[k]||0)+c;last=it;
  }
  segs=segs.map(s=>({x:s.x,x2:s.x2,t:clean(s.t)})).filter(s=>s.t);
  t=segs.map(s=>s.t).join('   ');
  const size=+Object.entries(sz).sort((a,b)=>b[1]-a[1])[0][0];
  return{t:clean(segs.map(s=>s.t).join(' ')),segs,x:segs[0]?segs[0].x:0,x2:segs.length?segs[segs.length-1].x2:0,y:L.y,size,bold:chars?bold/chars>0.6:false};
 }).filter(l=>l.t);
}

/* ---------- structure ---------- */
const norm=t=>t.toLowerCase().replace(/\d+/g,'#').replace(/[^a-z#]+/g,' ').trim();
const caps=t=>{const L=t.replace(/[^A-Za-z]/g,'');return L.length>=4&&L===L.toUpperCase()};
const endsQ=t=>/\?["”’')\]]*\s*$/.test(t);
const term=t=>/[.?!:;"”’)]\s*$/.test(t);

function build(ex,opt){
 opt=opt||{};
 const P=ex.pages,np=P.length,all=[];
 /* body text size: the size with the most characters */
 const sc={};for(const p of P)for(const l of p.lines){const k=l.size;sc[k]=(sc[k]||0)+l.t.length}
 const body=+(Object.entries(sc).sort((a,b)=>b[1]-a[1])[0]||[11])[0];
 /* running headers and footers: text that repeats near the top or bottom of many pages, and bare page numbers */
 const rep={};
 for(const p of P){const seen=new Set();for(const l of p.lines){const edge=l.y>p.h*0.86||l.y<p.h*0.12;if(!edge)continue;const k=norm(l.t);if(k&&!seen.has(k)){seen.add(k);rep[k]=(rep[k]||0)+1}}}
 const minRep=Math.max(3,Math.ceil(np*0.25));
 /* table of contents pages: many lines ending in a page number */
 const tocRe=/^(.{3,140}?)[\s.·…_\-–—]+(\d{1,3})(\s*[-–]\s*\d{1,3})?$/;
 const toc=new Set(),tocEntries=[];
 for(const p of P.slice(0,Math.min(np,12))){const hits=p.lines.filter(l=>tocRe.test(l.t)&&!endsQ(l.t));if(hits.length>=5&&hits.length>=p.lines.length*0.25){toc.add(p.n);hits.forEach(l=>tocEntries.push(l.t.match(tocRe)[1]))}}
 /* a repeated line whose number follows the page number is a page footer, not a heading */
 const offs={};for(const p of P)for(const l of p.lines){const edge=l.y>p.h*0.86||l.y<p.h*0.12,m=l.t.match(/(\d+)\D*$/);if(edge&&m&&rep[norm(l.t)]>=minRep){const k=norm(l.t),o=offs[k]||(offs[k]={});const d=+m[1]-p.n;o[d]=(o[d]||0)+1}}
 const pgFoot={};for(const k in offs){const v=Object.values(offs[k]),t=v.reduce((a,b)=>a+b,0);if(Math.max(...v)>=t*0.6)pgFoot[k]=1}
 const seenTxt=new Set(),tocSeg=/^(\d{1,3}(\s*[-–]\s*\d{1,3})?|#)$/;
 for(const p of P){
  const right=pct(p.lines.map(l=>l.x2),0.9)||p.w*0.88,left=pct(p.lines.map(l=>l.x),0.1)||p.w*0.1;
  p.lines.forEach((l,i)=>{
   const edge=l.y>p.h*0.86||l.y<p.h*0.12;
   if(edge&&/^(page\s*)?[\divxlc]{1,4}(\s*(of|\/)\s*\d+)?$/i.test(l.t))return;
   /* repeated header or footer. One that carries a number ("Action 2", "Chapter 3") is kept the first time it appears, since it may be the heading */
   if(edge&&rep[norm(l.t)]>=minRep){if(!/\d/.test(l.t)||seenTxt.has(l.t)||pgFoot[norm(l.t)])return;seenTxt.add(l.t)}
   /* contents lines: a title, a gap, then a page number */
   if(p.n<=12&&l.segs.length>=2&&tocSeg.test(l.segs[l.segs.length-1].t)&&!endsQ(l.t))return;
   if(/^(page\s*)?\d{1,4}$/i.test(l.t)&&(i==p.lines.length-1||i==0))return;
   all.push(Object.assign({},l,{pg:p.n,toc:toc.has(p.n),right,left,center:Math.abs((l.x+l.x2)/2-p.w/2)<p.w*0.06&&l.x2-l.x<p.w*0.7&&l.x>left+body*2}));
  });
 }
 /* paragraphs */
 const paras=[];let cur=null;
 for(let i=0;i<all.length;i++){
  const l=all[i],prev=all[i-1];
  let brk=!cur||!prev||l.pg!=prev.pg&&(term(prev.t)||Math.abs(l.size-prev.size)>0.6)||l.toc;
  if(!brk){
   const gap=prev.y-l.y,ls=Math.max(l.size,prev.size);
   if(l.pg!=prev.pg)brk=false;
   else if(gap>ls*1.75||gap<-2)brk=true;
   else if(Math.abs(l.size-prev.size)>Math.max(0.6,body*0.08)||l.bold!=prev.bold&&(l.bold&&l.t.length<90||prev.bold&&prev.t.length<90))brk=true;
   else if(BULLET.test(l.t)||CHECK.test(l.t)||QLABEL.test(l.t))brk=true;
   else if(isFill(l.t)||isFill(prev.t))brk=true;
   else if(term(prev.t)&&prev.x2<prev.right-body*4)brk=true;
   else if(term(prev.t)&&l.x>prev.x+body*1.2)brk=true;
   else if(l.segs.length>=3||prev.segs.length>=3&&l.segs.length<2)brk=true;
  }
  if(brk){cur={lines:[],pg:l.pg,toc:l.toc};paras.push(cur)}
  cur.lines.push(l);
 }
 for(const p of paras){
  const L=p.lines;p.t=clean(L.map(l=>l.t).join(' ').replace(/(\w)- (\w)/g,(m,a,b)=>a+'-'+b));
  p.size=Math.max(...L.map(l=>l.size));p.bold=L.every(l=>l.bold);p.center=L.every(l=>l.center);p.n=L.length;p.segs=L.length==1?L[0].segs:null;
  p.fill=isFill(p.t);p.hasFill=FILL.test(p.t);
  p.head=!p.fill&&p.t.length<=110&&p.n<=3&&!endsQ(p.t)&&!/[,;]$/.test(p.t)&&!BULLET.test(p.t)&&!QLABEL.test(p.t)&&
   (p.size>=body*1.12||p.bold&&p.size>=body*0.95&&p.t.length<=80||p.center&&p.t.length<=90&&!/[.!]$/.test(p.t)||caps(p.t)&&p.t.split(' ').length>=2&&p.t.length<=70&&p.size>=body*0.95);
 }
 /* parts: outline, then numbered headings ("Step 4", "Chapter 2", "Day 07", "Fourth Step"), then the largest heading size */
 const content=paras.filter(p=>!p.toc);
 let units=null,unitWord='Part',how='';
 const ol=(ex.outline||[]).length==1&&ex.outline[0].items.length>=2?ex.outline[0].items:(ex.outline||[]);
 /* numbered */
 const re1=new RegExp('^('+UNITW+')\\s*[#:.]?\\s*(\\d{1,3}|[ivxlc]{1,6}\\b|'+NUMW.slice(1).join('|')+')\\b\\s*[:.\\-–—]?\\s*(.*)$','i');
 const re2=new RegExp('^('+ORDW.slice(1).join('|')+')\\s+('+UNITW+')\\b\\s*[:.\\-–—]?\\s*(.*)$','i');
 const cand={};
 content.forEach((p,i)=>{
  const L0=p.lines[0],t0=L0.t;let m=t0.match(re1),w,n,rest,pre;
  if(m){w=m[1];n=numOf(m[2]);rest=m[3];pre=t0.slice(0,t0.length-rest.length)}else if(m=t0.match(re2)){w=m[2];n=numOf(m[1]);rest=m[3];pre=t0.slice(0,t0.length-rest.length)}
  if(!m||!(n>0))return;
  if(/^[a-z]/.test(rest)&&!/^today/i.test(rest)||/^\s*(of|and|to|in|is|are|we|i|you|was|has|had|will|can)\b/i.test(rest)&&!/^is\s*_/i.test(rest))return;
  const strong=p.head||L0.bold||L0.center||L0.size>=body*1.05||caps(pre.replace(/[^A-Za-z]/g,'')+'xx'.toUpperCase());
  if(!strong||p.t.length>400&&!L0.bold)return;
  const k=w.toLowerCase()+'|'+[L0.center?1:0,L0.bold?1:0,Math.round(L0.size),caps(pre)?1:0].join('');(cand[k]=cand[k]||[]).push({i,n,rest:rest||'',full:clean(p.t.slice(pre.length)),size:p.size,p});
 });
 let best=null;
 for(const[k,c]of Object.entries(cand)){
  /* longest run of strictly increasing numbers, in reading order */
  const len=c.map(()=>1),prv=c.map(()=>-1);
  for(let a=0;a<c.length;a++)for(let b=0;b<a;b++)if(c[b].n<c[a].n&&(len[b]+1>len[a]||len[b]+1==len[a]&&c[a].n-c[b].n==1)){len[a]=len[b]+1;prv[a]=b}
  let e=len.indexOf(Math.max(...len));const list=[];while(e>=0){list.unshift(c[e]);e=prv[e]}
  const gaps=list.reduce((g,x,j)=>g+(j?x.n-list[j-1].n-1:0),0);
  const score=list.length-gaps*0.3+(k.startsWith('step|')?0.6:0);
  if(list.length>=3&&(!best||score>best.score))best={k,list,score};
 }
 if(ol.length>=2&&ol.length<=120&&ol.some(o=>o.page)){
  how='bookmarks';
  units=ol.filter(o=>o.page).map(o=>{const at=content.findIndex(p=>p.pg>=o.page&&(p.pg>o.page||sim(p.t,o.title)>0.6));const at2=at<0?content.findIndex(p=>p.pg>=o.page):at;return{title:o.title,i:at2<0?content.length:at2,pg:o.page,sub:o.items}});
  /* when most bookmarks are "Step 1", "Chapter Two"..., that word names the parts and the rest of each bookmark is its title */
  const wc={};for(const o of ol){const m=o.title.match(re1)||o.title.match(re2);if(m){const w=(m[1].match(new RegExp('^('+UNITW+')$','i'))?m[1]:m[2]).toLowerCase();wc[w]=(wc[w]||0)+1}}
  const top=Object.entries(wc).sort((a,b)=>b[1]-a[1])[0];
  if(top&&top[1]>=Math.max(2,ol.length*0.5)){unitWord=cap(top[0]);for(const u of units){const m=u.title.match(re1)||u.title.match(re2);if(m)u.title=clean(m[3].replace(/^[\s:.,\-–—"“”']+|[\s:.,\-–—"“”']+$/g,''))}}
 }else if(best){
  how='numbered headings';unitWord=cap(best.k.split('|')[0]);
  const tidy=t=>clean(t.replace(/today is[\s_.\-]*/i,'').replace(/_{2,}/g,' ').replace(/^[\s:.,\-–—"“”']+|[\s:.,\-–—"“”']+$/g,''));
  units=best.list.map(x=>{let t=tidy(x.rest),desc='';
   const nx=content[x.i+1];if(t.length<3&&nx&&nx.t.length<110&&(nx.head||nx.bold||nx.center))t=tidy(nx.t);
   const f=tidy(x.full);if(f.length>t.length+10)desc=f;
   if(t.length>80)t=t.slice(0,80).replace(/\s+\S*$/,'')+'…';
   return{title:t,desc,num:x.n,i:x.i,pg:x.p.pg}});
 }else{
  const hs=content.filter(p=>p.head&&p.size>=body*1.2);
  const lv=[...new Set(hs.map(p=>Math.round(p.size)))].sort((a,b)=>b-a);
  for(const s of lv){const h=hs.filter(p=>Math.round(p.size)>=s);if(h.length>=2&&h.length<=80){how='heading sizes';units=h.map(p=>({title:p.t,i:content.indexOf(p),pg:p.pg}));break}}
 }
 if(!units||!units.length){how='single';units=[{title:ex.title||'Workbook',i:0,pg:content[0]?content[0].pg:1}]}
 units.sort((a,b)=>a.i-b.i);
 /* drop units that start at the same paragraph */
 units=units.filter((u,j)=>j==0||u.i!=units[j-1].i);
 if(units[0].i>0){const pre=content.slice(0,units[0].i);if(pre.some(p=>!p.head&&p.t.length>40))units.unshift({title:'Introduction',i:0,pg:pre[0].pg,intro:1})}
 /* sections and items */
 const tables=[];
 const out=units.map((u,j)=>{
  const end=j+1<units.length?units[j+1].i:content.length,ps=content.slice(u.i,end);
  const skipHead=u.intro?0:1+(how=='numbered headings'&&ps[1]&&ps[1].head&&u.title&&sim(ps[1].t,u.title)>0.7?1:0);
  const secs=[];let sec=null;
  const newSec=(title,pg)=>{sec={title,pg,items:[]};secs.push(sec)};
  for(let k=skipHead;k<ps.length;k++){
   const p=ps[k];
   if(p.head&&!(p.segs&&p.segs.length>=3)){
    if(sec&&!sec.items.length&&sec.title.length+p.t.length<100&&p.pg==sec.pg)sec.title=sec.title+': '+p.t;else newSec(p.t,p.pg);continue}
   if(!sec)newSec(u.intro?'Introduction':'Getting started',p.pg);
   if(p.fill){const last=sec.items[sec.items.length-1];if(last&&last.k=='n'&&last.v.length<500)last.k='q';continue}
   /* table header: one line, 3+ short columns */
   if(p.segs&&p.segs.length>=3&&p.segs.every(s=>s.t.length<=45&&!endsQ(s.t))){
    const cols=p.segs.map(s=>s.t);let rows=[],k2=k+1;
    while(k2<ps.length&&ps[k2].segs&&ps[k2].segs.length>=2&&ps[k2].pg==p.pg){rows.push(ps[k2].segs.map(s=>s.t));k2++}
    /* a second header line under the first (wrapped column titles) */
    if(rows.length&&rows.length<=2&&rows[0].length==cols.length&&ps[k+1].size>=body*0.9&&ps[k+1].bold==p.bold){rows[0].forEach((t,c)=>cols[c]+=' '+t);rows.shift()}
    if(rows.length>=3){sec.items.push({k:'n',v:[cols.join(' · '),...rows.map(r=>r.join(' · '))].join('\n'),pg:p.pg})}
    else{const key='t'+(tables.length+1);tables.push({key,c:cols,r:10});sec.items.push({k:'t',v:key,cols,pg:p.pg});rows.forEach(r=>sec.items.push({k:'n',v:'Example: '+r.join(' · '),pg:p.pg}))}
    k=k2-1;continue}
   sec.items.push(...classify(p));
  }
  return{title:u.title||(how=='numbered headings'||how=='bookmarks'&&unitWord!='Part'?'':'Part '+(j+1)),desc:u.desc||'',num:u.num||null,pg:u.pg,on:true,intro:!!u.intro,sections:secs.filter(s=>s.items.length)};
 });
 for(const u of out){
  u.qs=u.sections.reduce((a,s)=>a+s.items.filter(x=>x.k!='n').length,0);
  if(!u.qs&&(u.intro||/^(appendix|notes?|index|bibliography|epilogue|about|contents|table of contents|preface|foreword|acknowledg)/i.test(u.title)))u.on=false; /* reading-only front and back matter starts switched off */
  if(!u.sections.length)u.sections=[{title:'Reading',pg:u.pg,items:[]}];
 }
 /* name: the biggest text on the first pages, else the PDF's own title */
 const big=paras.filter(p=>p.pg<=2&&p.t.length>=4&&p.t.length<=90&&!/^\d+$/.test(p.t)&&!/contents|^preface$|^foreword$/i.test(p.t)).sort((a,b)=>b.size-a.size||a.pg-b.pg)[0];
 const meta=ex.title&&ex.title.length<80&&!/^(untitled|microsoft|step\s|chapter\s|\S+\.(docx?|indd|pdf|pub))/i.test(ex.title)?ex.title:'';
 const name=big&&big.size>=body*1.3?big.t:meta;
 const total=out.reduce((a,u)=>a+u.qs,0);
 return{name:clean(name).slice(0,80),unit:how=='numbered headings'||how=='bookmarks'&&unitWord!='Part'?unitWord:'',how,body,units:out,tables,questions:total,pages:np,
  twelve:unitWord=='Step'&&out.filter(u=>u.on).length>=10||/twelve|12 ?step/i.test(name)};
}
const TAILASK=/(^|[.?!]\s+)(describe|explain|give (an |some )?examples?|list (them|some|a few|three|five|ten)?|discuss|be specific|why or why not|if so,? how|how so|in what ways?)\b[^.?!]*[.?!:]?\)?$/i;
function classify(p){
 let t=p.t.replace(/\s*_{3,}[\s_]*/g,' ').replace(/\s*\.{8,}\s*/g,' ').trim();
 const pg=p.pg;
 if(CHECK.test(p.t))return[{k:'c',v:t.replace(CHECK,''),pg}];
 const w=t.match(WORD);if(w&&p.t.length<60)return[{k:'w',v:w[1].trim(),pg}];
 const numbered=/^(\d{1,3}[a-z]?[.)]|\(\d{1,3}\))\s/.test(t);
 const isQ=endsQ(t)||QLABEL.test(t)||p.hasFill&&t.length>3||ASK.test(t)&&t.length<=320||TAILASK.test(t)&&t.length<700||numbered&&t.includes('?')&&t.length<700||/\?\s*\(?[^.?!]{0,40}\)?$/.test(t)&&t.length<600;
 if(!isQ)return[{k:'n',v:t,pg}];
 /* a long paragraph that ends in a question: the reading becomes a note and the question stands on its own */
 if(t.length>260&&!numbered&&!QLABEL.test(t)){
  const ss=t.match(/[^.?!]+[.?!]+["”’)\]]*\s*/g)||[t];let j=ss.length;
  while(j>0&&(/\?["”’)\]]*\s*$/.test(ss[j-1])||j==ss.length&&TAILASK.test(ss[j-1].trim())))j--;
  const head=ss.slice(0,j).join('').trim(),q=ss.slice(j).join('').trim();
  if(head.length>120&&q.length>8)return[{k:'n',v:head,pg},{k:'q',v:q,pg}];
 }
 return[{k:'q',v:t.replace(/:$/,''),pg}];
}
function pct(a,q){if(!a.length)return 0;a=[...a].sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.floor(a.length*q))]}
function sim(a,b){const A=new Set(norm(a).split(' ').filter(Boolean)),B=new Set(norm(b).split(' ').filter(Boolean));if(!A.size||!B.size)return 0;let n=0;for(const x of B)if(A.has(x))n++;return n/B.size}

/* ---------- output ---------- */
/* Generic daily lists for 12 Step workbooks, written for this app */
const DAILY=[['Was I resentful today?',1],['Was I selfish or self-seeking?',1],['Was I dishonest, with others or myself?',1],['Was I afraid? Of what?',1],['Do I owe anyone an apology?',1],['Did I keep something to myself that I should talk over with someone?',1],['Was I kind and loving toward everyone?',1],['Did I do something for someone else today?',1],['What went well today, and what am I grateful for?',2],['What could I do better tomorrow?',2]];
const JFT=[['m','Prayed or meditated'],['g','Went to a meeting'],['c','Called my sponsor or another member'],['r','Read recovery literature'],['w','Did some writing on my workbook'],['s','Helped someone else'],['t','Took a moment to be grateful']];
function toWB(d,o){
 o=o||{};
 const U=d.units.filter(u=>u.on&&u.sections.some(s=>s.items.some(x=>o.notes!==false||x.k!='n')));
 const T={};for(const t of d.tables)T[t.key]={r:t.r||10,c:t.c};
 const keep=x=>o.notes!==false||x.k!='n';
 const S=U.map((u,i)=>[i+1,u.desc||'',u.sections.filter(s=>s.items.some(keep)).map(s=>[s.title||'Section',s.pg||0,s.items.filter(keep).map(x=>
  x.k=='q'?x.v:x.k=='t'?['t',x.v]:[x.k,x.v])])]).filter(s=>s[2].length);
 const used=new Set();S.forEach(s=>s[2].forEach(c=>c[2].forEach(it=>{if(Array.isArray(it)&&it[0]=='t')used.add(it[1])})));for(const k in T)if(!used.has(k))delete T[k];
 const daily=!!o.daily,id=o.id,nums=numbering(U);
 return{id,custom:1,backupApp:id,backupFile:(d.name||'Workbook').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').slice(0,40)||'Workbook',version:1,
  name:d.name||'My workbook',short:(d.name||'Workbook').slice(0,24),tagline:o.tagline||'Made from your PDF',unit:d.unit||'',plain:1,tenth:daily&&d.unit=='Step'&&S.length==12,
  cleanWord:o.cleanWord||'clean',counter:daily,nums,P:U.map(u=>u.title),T,S,D:daily?DAILY:[],JF:daily?JFT.map(([id,q])=>({id,q,m:0})):[],
  book:{mode:'own',title:d.name||'Workbook',tab:'PDF',off:0,cal:false,intro:'This is the PDF this workbook was made from. If it’s missing (for example after restoring a backup on a new phone), choose it again here.',
   stepPages:U.map(u=>u.pg),readings:U.map((u,i)=>[u.title||((d.unit||'Part')+' '+(nums?nums[i]:i+1)),u.pg,1]),readingsNote:'Jump to the start of each part in the PDF.'},
  about:'You made this workbook from your own PDF. It stays on this device. The original PDF’s text and copyright belong to its authors.',
  made:Date.now()};
}
/* keep the book's own numbers ("Action 7") when every included part has one and they only go up; otherwise number 1, 2, 3... */
function numbering(U){const n=U.map(u=>u.num);return n.length&&n.every((x,i)=>x>0&&(!i||x>n[i-1]))&&n.some((x,i)=>x!=i+1)?n:null}
/* back from a saved workbook to an editable draft (for workbooks restored from a backup, which carry no draft) */
function fromWB(wb){
 const tables=Object.entries(wb.T||{}).map(([key,t])=>({key,c:t.c.map(c=>Array.isArray(c)?c[0]:c),r:t.r}));
 const units=wb.S.map((s,i)=>({title:(wb.P||[])[i]||'',num:wb.nums?wb.nums[i]:null,desc:s[1]||'',pg:(wb.book&&wb.book.stepPages||[])[i]||0,on:true,sections:s[2].map(c=>({title:c[0],pg:c[1],items:c[2].map(it=>
  typeof it=='string'?{k:'q',v:it}:it[0]=='t'?{k:'t',v:it[1],cols:(tables.find(t=>t.key==it[1])||{c:[]}).c}:{k:it[0],v:it[1]})}))}));
 return{name:wb.name,unit:wb.unit||'',how:'saved',units,tables,questions:0,pages:0,twelve:!!(wb.D&&wb.D.length)};
}
G.PDF2WB={extract,build,toWB,fromWB,numbering,classify,_t:{numOf,groupLines}};
})(typeof window!='undefined'?window:globalThis);
