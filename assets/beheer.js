/* Newton's Corner: beheerpagina. Slaat spellen op in de GitHub-repository van de site. */
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const NC=window.NC,esc=NC.esc;
const KEY='nc-github';
const API='https://api.github.com';
const COLORS=['#2448cf','#d4372c','#16824a','#b5179e','#e07a00','#0f8b9c','#14224a'];

/* ---------- instellingen ---------- */
function guessCfg(){const h=location.hostname,m=h.match(/^([a-z0-9-]+)\.github\.io$/i);let owner='',repo='';
  if(m){owner=m[1];const seg=location.pathname.split('/').filter(Boolean);repo=seg.length&&!/\.html?$/i.test(seg[0])?seg[0]:h;}
  return {owner,repo,branch:'main',token:'',remember:false,ok:false};}
function loadCfg(){for(const st of ['sessionStorage','localStorage']){try{const v=JSON.parse(window[st].getItem(KEY)||'null');if(v&&v.owner!==undefined)return {...guessCfg(),...v,ok:false};}catch(e){}}return guessCfg();}
function saveCfg(){try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);const {ok,...c}=cfg;(cfg.remember?localStorage:sessionStorage).setItem(KEY,JSON.stringify(c));}catch(e){}}
let cfg=loadCfg();

/* ---------- GitHub ---------- */
class GhErr extends Error{constructor(status,msg){super(msg);this.status=status;}}
async function gh(path,opt={}){
  if(!cfg.token)throw new GhErr(-1,'Er is nog geen sleutel ingevuld. Ga naar het tabblad Verbinding.');
  let r;
  try{r=await fetch(API+path,{method:opt.method||'GET',cache:'no-store',headers:{Authorization:'Bearer '+cfg.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(opt.body?{'Content-Type':'application/json'}:{})},body:opt.body?JSON.stringify(opt.body):undefined});}
  catch(e){throw new GhErr(0,'GitHub is niet bereikbaar. Controleer je internetverbinding.');}
  if(!r.ok){let m='';try{m=(await r.json()).message||'';}catch(e){}throw new GhErr(r.status,m);}
  return r.status===204?null:r.json();
}
function explain(e){const s=e.status,m=e.message||'';
  if(s===-1||s===0)return m;
  if(s===401)return 'GitHub accepteert de sleutel niet. Controleer of je hem helemaal hebt geplakt en of hij niet verlopen is.';
  if(s===403)return /rate limit/i.test(m)?'Je hebt even te veel verzoeken gedaan. Wacht een paar minuten en probeer het opnieuw.':'De sleutel mag deze repository niet aanpassen. Zet bij Permissions → Contents de rechten op Read and write.';
  if(s===404)return 'Repository of branch niet gevonden. Controleer de gebruikersnaam, de repository en de branch, en of de sleutel toegang heeft tot deze repository.';
  if(s===409)return 'De repository is nog leeg. Zet eerst de sitebestanden op GitHub (zie de handleiding in README.md).';
  if(s===422)return 'GitHub weigerde de wijziging'+(m?': '+m:'')+'.';
  return m||('Er ging iets mis (code '+s+').');}
const R=()=>`/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
const u8b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);};
const b64enc=str=>u8b64(new TextEncoder().encode(str));
const b64dec=s=>new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function readJSON(path,ref){try{const f=await gh(`${R()}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(ref||cfg.branch)}`);return JSON.parse(b64dec(f.content));}catch(e){if(e.status===404)return null;throw e;}}
async function pool(items,n,fn){let i=0;const w=async()=>{while(i<items.length){const it=items[i++];await fn(it);}};await Promise.all(Array.from({length:Math.min(n,items.length)},w));}

/* één commit met alle wijzigingen */
async function publish(build,message,st){
  st.set('prep','busy');
  const ref=await gh(`${R()}/git/ref/heads/${encodeURIComponent(cfg.branch)}`);
  const base=ref.object.sha,bc=await gh(`${R()}/git/commits/${base}`);
  let treeCache=null;
  const ctx={readJSON:p=>readJSON(p,base),list:async prefix=>{treeCache=treeCache||await gh(`${R()}/git/trees/${bc.tree.sha}?recursive=1`);return treeCache.tree.filter(e=>e.type==='blob'&&e.path.startsWith(prefix)).map(e=>e.path);}};
  const raw=await build(ctx);
  const byPath=new Map();for(const c of raw)byPath.set(c.path,c);const changes=[...byPath.values()];
  st.set('prep','done');
  const ups=changes.filter(c=>!c.del),tree=[];let n=0;
  st.set('files','busy',ups.length>1?`0 van ${ups.length}`:'');
  await pool(ups,4,async c=>{const b=await gh(`${R()}/git/blobs`,{method:'POST',body:{content:c.b64,encoding:'base64'}});tree.push({path:c.path,mode:'100644',type:'blob',sha:b.sha});n++;if(ups.length>1)st.set('files','busy',`${n} van ${ups.length}`);});
  for(const c of changes.filter(c=>c.del))tree.push({path:c.path,mode:'100644',type:'blob',sha:null});
  st.set('files','done');st.set('save','busy');
  const t=await gh(`${R()}/git/trees`,{method:'POST',body:{base_tree:bc.tree.sha,tree}});
  const cm=await gh(`${R()}/git/commits`,{method:'POST',body:{message,tree:t.sha,parents:[base]}});
  await gh(`${R()}/git/refs/heads/${encodeURIComponent(cfg.branch)}`,{method:'PATCH',body:{sha:cm.sha}});
  st.set('save','done');
  return cm.sha;
}
/* wachten tot GitHub Pages de nieuwe versie toont */
async function waitLive(path,check,st,maxMs=300000){
  st.set('live','busy');const t0=Date.now();
  while(Date.now()-t0<maxMs){try{const r=await fetch(path+'?v='+Date.now(),{cache:'no-store'});if(r.ok&&check(await r.json())){st.set('live','done');return true;}}catch(e){}
    st.set('live','busy',`${Math.round((Date.now()-t0)/1000)} s`);await new Promise(r=>setTimeout(r,4000));}
  st.set('live','fail','duurt langer dan normaal');return false;
}
function Steps(el){const L={prep:'Verbinden met GitHub',files:'Bestanden uploaden',save:'Opslaan op GitHub',live:'Wachten tot de site is bijgewerkt'};
  el.innerHTML=Object.entries(L).map(([k,v])=>`<li data-k="${k}">${v}<span></span></li>`).join('');el.hidden=false;
  return {set(k,state,extra){const li=el.querySelector(`[data-k="${k}"]`);if(!li)return;li.className=state;li.lastChild.textContent=extra?` (${extra})`:'';},
    fail(){const b=el.querySelector('.busy');if(b)b.className='fail';}};}
const showNote=(el,html,cls)=>{el.className='note'+(cls?' '+cls:'');el.innerHTML=html;el.hidden=!html;};

/* ---------- tabs ---------- */
const tabs=[...document.querySelectorAll('.tab')];
function openTab(id){for(const t of tabs){const on=t.id===id;t.setAttribute('aria-selected',String(on));$('#'+t.getAttribute('aria-controls')).hidden=!on;}}
for(const t of tabs)t.addEventListener('click',()=>openTab(t.id));
$('.tabs').addEventListener('keydown',e=>{const i=tabs.indexOf(document.activeElement);if(i<0)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const n=tabs[(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];n.focus();openTab(n.id);e.preventDefault();}});

/* ---------- verbinding ---------- */
function syncConn(){const c=$('#conn');c.classList.toggle('ok',!!cfg.ok);c.lastChild.textContent=cfg.ok?`Verbonden met ${cfg.owner}/${cfg.repo}`:'Niet verbonden met GitHub';}
function fillConn(){$('#c-owner').value=cfg.owner||'';$('#c-repo').value=cfg.repo||'';$('#c-branch').value=cfg.branch||'main';$('#c-token').value=cfg.token||'';$('#c-remember').checked=!!cfg.remember;}
async function testConn(quiet){
  const msg=$('#connMsg');
  if(!cfg.owner||!cfg.repo||!cfg.token){cfg.ok=false;syncConn();if(!quiet)showNote(msg,'Vul je gebruikersnaam, de repository en je sleutel in.','err');return false;}
  if(!quiet)showNote(msg,'Verbinden…','');
  try{await gh(R());await gh(`${R()}/git/ref/heads/${encodeURIComponent(cfg.branch)}`);cfg.ok=true;syncConn();
    if(!quiet)showNote(msg,`Gelukt! Verbonden met <b>${esc(cfg.owner)}/${esc(cfg.repo)}</b> (branch <code>${esc(cfg.branch)}</code>). Je kunt nu spellen publiceren.`,'ok');
    await loadAll();return true;}
  catch(e){cfg.ok=false;syncConn();if(!quiet)showNote(msg,esc(explain(e)),'err');return false;}
}
$('#connBtn').addEventListener('click',async()=>{cfg={...cfg,owner:$('#c-owner').value.trim(),repo:$('#c-repo').value.trim(),branch:$('#c-branch').value.trim()||'main',token:$('#c-token').value.trim(),remember:$('#c-remember').checked};saveCfg();await testConn(false);});
$('#forgetBtn').addEventListener('click',()=>{cfg={...cfg,token:'',ok:false};saveCfg();fillConn();syncConn();showNote($('#connMsg'),'De sleutel is van deze computer verwijderd.','ok');});
$('#showTok').addEventListener('click',e=>{const t=$('#c-token'),on=t.type==='password';t.type=on?'text':'password';e.target.textContent=on?'Verberg':'Toon';e.target.setAttribute('aria-pressed',String(on));});
const needConn=el=>{showNote(el,'Je bent nog niet verbonden met GitHub. <button class="btn sm" type="button" data-goconn>Naar Verbinding</button>','err');};
document.addEventListener('click',e=>{if(e.target.closest('[data-goconn]')){openTab('t-conn');$('#c-token').focus();}});

/* ---------- spellen laden ---------- */
let games=[];
async function loadAll(){
  try{games=cfg.ok?((await readJSON('games/games.json'))||[]):await NC.loadGames();}catch(e){games=[];}
  if(!Array.isArray(games))games=[];
  listBase=JSON.parse(JSON.stringify(games));listWork=JSON.parse(JSON.stringify(games));renderRows();
  try{const s=cfg.ok?((await readJSON('site.json'))||{}):await NC.loadSite();fillSite(s);}catch(e){}
  checkId();
}

/* ---------- formulier ---------- */
let Z=null,coverFile=null,coverURL=null,editing=null,color=COLORS[0],idTouched=false;
const f=id=>$('#f-'+id);
$('#colors').innerHTML=COLORS.map(c=>`<button type="button" data-c="${c}" style="background:${c}" aria-label="Kleur ${c}" aria-pressed="${c===color}"></button>`).join('');
$('#colors').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;color=b.dataset.c;for(const x of $('#colors').children)x.setAttribute('aria-pressed',String(x===b));renderPreview();});
const slug=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40).replace(/-+$/,'');
const validId=id=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
const today=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;};
function draft(){return {id:f('id').value.trim()||'nieuw-spel',title:f('title').value.trim()||'Titel van je spel',tagline:f('tagline').value.trim()||'Hier komt de korte zin.',subject:f('subject').value.trim(),topics:f('topics').value.split(',').map(s=>s.trim()).filter(Boolean),color,cover:coverFile?null:(editing&&!(games.find(g=>g.id===editing)||{}).coverAuto?(games.find(g=>g.id===editing)||{}).cover:null)};}
function renderPreview(){const pv=$('#pv');pv.innerHTML=NC.card(draft());const a=pv.querySelector('a');a.removeAttribute('href');a.setAttribute('aria-hidden','true');a.style.pointerEvents='none';if(coverURL)a.querySelector('img').src=coverURL;}
function checkId(){const id=f('id').value.trim(),h=$('#idHelp');
  if(editing){h.textContent='Het adres van een bestaand spel kan niet veranderen.';h.style.color='';return;}
  if(id&&!validId(id)){h.textContent='Gebruik alleen kleine letters, cijfers en streepjes.';h.style.color='var(--red)';return;}
  if(id&&games.some(g=>g.id===id)){h.textContent='Er bestaat al een spel met dit adres. Publiceren vervangt dat spel.';h.style.color='#b07800';return;}
  h.textContent=id?`Link: spel.html?id=${id}`:'Komt in de link: spel.html?id=…';h.style.color='';}
f('title').addEventListener('input',()=>{if(!idTouched&&!editing)f('id').value=slug(f('title').value);checkId();renderPreview();});
f('id').addEventListener('input',()=>{idTouched=true;f('id').value=f('id').value.toLowerCase().replace(/[^a-z0-9-]/g,'');checkId();renderPreview();});
for(const k of ['tagline','subject','topics'])f(k).addEventListener('input',renderPreview);
f('cover').addEventListener('change',async()=>{const file=f('cover').files[0];if(coverURL)URL.revokeObjectURL(coverURL);coverURL=null;coverFile=null;
  if(file){const ext=({'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/svg+xml':'svg'})[file.type];
    if(!ext){showNote($('#formErr'),'Kies een PNG-, JPG-, WebP- of SVG-afbeelding.','err');f('cover').value='';}
    else if(file.size>5*1024*1024){showNote($('#formErr'),'De omslagafbeelding is groter dan 5 MB. Kies een kleinere afbeelding.','err');f('cover').value='';}
    else{coverFile={ext,data:new Uint8Array(await file.arrayBuffer())};coverURL=URL.createObjectURL(file);$('#formErr').hidden=true;}}
  renderPreview();});

/* ---------- zip ---------- */
async function readZip(file){
  if(!window.JSZip)throw new Error('De zip-module kon niet laden. Controleer je internetverbinding en ververs de pagina.');
  if(!/\.zip$/i.test(file.name))throw new Error('Kies een .zip-bestand.');
  let zip;try{zip=await JSZip.loadAsync(file);}catch(e){throw new Error('Dit zip-bestand kan niet geopend worden. Is het beschadigd?');}
  const ents=Object.values(zip.files).filter(e=>!e.dir&&!/(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$|desktop\.ini$)/i.test(e.name));
  if(!ents.length)throw new Error('De zip is leeg.');
  const first=ents[0].name.split('/')[0],strip=ents.every(e=>e.name.includes('/')&&e.name.split('/')[0]===first)?first+'/':'';
  if(ents.length>600)throw new Error('De zip bevat meer dan 600 bestanden. Maak het spel kleiner of voeg bestanden samen.');
  const files=[];
  for(const e of ents){const p=e.name.slice(strip.length);if(!p||p.split('/').some(s=>s==='..'||s==='')||/[\\:*?"<>|]/.test(p))throw new Error('De zip bevat een ongeldige bestandsnaam: '+p);files.push({path:p,data:await e.async('uint8array')});}
  const total=files.reduce((s,x)=>s+x.data.length,0);
  if(total>100*1024*1024)throw new Error('Het spel is groter dan 100 MB. Dat is te groot om via deze pagina te uploaden. Bij Unity helpt Gzip-compressie (zie de uitleg onder het uploadvak).');
  const big=files.find(x=>x.data.length>50*1024*1024);if(big)throw new Error(`Het bestand ${big.path} is groter dan 50 MB. GitHub accepteert dat niet via deze pagina. Bij Unity helpt Gzip-compressie.`);
  const html=files.filter(x=>/\.html?$/i.test(x.path));
  const entry=html.find(x=>x.path.toLowerCase()==='index.html')||html.find(x=>!x.path.includes('/'))||html[0];
  if(!entry)throw new Error('Geen HTML-bestand gevonden. Een spel heeft een index.html nodig.');
  let title='';try{title=(new DOMParser().parseFromString(new TextDecoder().decode(entry.data),'text/html').title||'').trim();}catch(e){}
  const unity=files.some(x=>/\.loader\.js$/i.test(x.path))&&files.some(x=>/(^|\/)Build\//.test(x.path));
  const brotli=files.some(x=>/\.br$/i.test(x.path));
  return {name:file.name,files,entry:entry.path,total,title,unity,brotli};
}
const kb=n=>n>1048576?`${(n/1048576).toFixed(1).replace('.',',')} MB`:`${Math.max(1,Math.round(n/1024))} kB`;
async function takeZip(file){
  $('#zipErr').hidden=true;$('#dropT').textContent='Zip openen…';
  try{Z=await readZip(file);
    $('#zipInfo').hidden=false;$('#zipInfo').innerHTML=`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--green)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-11"/></svg><span><b>${esc(Z.name)}</b>: ${Z.files.length} ${Z.files.length===1?'bestand':'bestanden'}, ${kb(Z.total)}, start met <code>${esc(Z.entry)}</code></span>`;
    $('#dropT').textContent='Andere zip kiezen';$('#dropS').textContent='sleep een nieuwe zip hierheen of klik';$('#tryBtn').disabled=Z.unity;
    if(Z.brotli)showNote($('#zipErr'),'Dit spel gebruikt Brotli-compressie (<code>.br</code>). Dat werkt niet op GitHub Pages. Bouw het opnieuw met <b>Gzip</b> en <b>Decompression Fallback</b> aan.','warn');
    else if(Z.unity)showNote($('#zipErr'),'Unity-spel herkend. Proefspelen kan hier niet; na het publiceren speel je het op de site. Gebruik je Gzip, zet dan <b>Decompression Fallback</b> aan in Unity.','warn');
    if(!f('title').value&&Z.title&&!editing){f('title').value=Z.title.slice(0,60);if(!idTouched)f('id').value=slug(Z.title);checkId();renderPreview();}}
  catch(e){Z=null;$('#zipInfo').hidden=true;$('#tryBtn').disabled=!editing;showNote($('#zipErr'),esc(e.message),'err');$('#dropT').textContent='Sleep je zip hierheen';}
}
const drop=$('#drop');
$('#zipIn').addEventListener('change',()=>{const file=$('#zipIn').files[0];if(file)takeZip(file);$('#zipIn').value='';});
for(const ev of ['dragenter','dragover'])drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over');});
for(const ev of ['dragleave','drop'])drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('over');});
drop.addEventListener('drop',e=>{const file=e.dataTransfer.files[0];if(file)takeZip(file);});
drop.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#zipIn').click();}});
drop.tabIndex=0;

/* ---------- proefspelen ---------- */
const MIME={html:'text/html',htm:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml',ico:'image/x-icon',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',m4a:'audio/mp4',mp4:'video/mp4',webm:'video/webm',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',otf:'font/otf',wasm:'application/wasm',txt:'text/plain',xml:'application/xml'};
let tryUrls=[];
function tryGame(){
  if(Z&&Z.unity){showNote($('#formErr'),'Proefspelen werkt niet bij Unity-spellen. Publiceer het spel en speel het op de site.','warn');return;}
  if(!Z){showNote($('#formErr'),editing?'Proefspelen kan alleen met een nieuwe zip. Het spel zelf speel je op de site.':'Kies eerst een zip-bestand.','err');return;}
  for(const u of tryUrls)URL.revokeObjectURL(u);tryUrls=[];
  const byPath=new Map(Z.files.map(x=>[x.path,x]));
  const norm=(dir,v)=>{const parts=(dir+v.split(/[?#]/)[0]).split('/'),out=[];for(const q of parts){if(q==='.'||q==='')continue;if(q==='..')out.pop();else out.push(q);}return out.join('/');};
  const dirOf=pth=>pth.includes('/')?pth.slice(0,pth.lastIndexOf('/')+1):'';
  const local=v=>v&&!/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(v);
  const mime=pth=>MIME[(pth.split('.').pop()||'').toLowerCase()]||'application/octet-stream';
  const dataUri=x=>`data:${mime(x.path)};base64,${u8b64(x.data)}`;
  const txt=x=>new TextDecoder().decode(x.data);
  const fixCss=(css,dir)=>css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g,(m,q,v)=>{if(!local(v))return m;const x=byPath.get(norm(dir,v));return x?`url("${dataUri(x)}")`:m;});
  const entry=byPath.get(Z.entry),dir=dirOf(Z.entry);
  const doc=new DOMParser().parseFromString(txt(entry),'text/html');
  for(const el of doc.querySelectorAll('script[src]')){const v=el.getAttribute('src');if(!local(v))continue;const x=byPath.get(norm(dir,v));if(x){el.removeAttribute('src');el.textContent=txt(x).replace(/<\/script/gi,'<\\/script');}}
  for(const el of doc.querySelectorAll('link[rel~="stylesheet"][href]')){const v=el.getAttribute('href');if(!local(v))continue;const x=byPath.get(norm(dir,v));if(x){const st=doc.createElement('style');st.textContent=fixCss(txt(x),dirOf(x.path));el.replaceWith(st);}}
  for(const st of doc.querySelectorAll('style'))st.textContent=fixCss(st.textContent,dir);
  for(const el of doc.querySelectorAll('[src],[href],[poster]'))for(const at of ['src','href','poster']){const v=el.getAttribute(at);if(!local(v)||(el.tagName==='A'&&at==='href'))continue;const x=byPath.get(norm(dir,v));if(x)el.setAttribute(at,dataUri(x));}
  const html='<!DOCTYPE html>\n'+doc.documentElement.outerHTML;const u=URL.createObjectURL(new Blob([html],{type:'text/html'}));tryUrls.push(u);
  $('#tryFrame').src=u;$('#tryT').textContent='Proefspelen: '+(f('title').value.trim()||Z.name);$('#try').hidden=false;$('#tryClose').focus();
}
$('#tryBtn').addEventListener('click',tryGame);
function closeTry(){$('#try').hidden=true;$('#tryFrame').src='about:blank';}
$('#tryClose').addEventListener('click',closeTry);
$('#try').addEventListener('click',e=>{if(e.target.id==='try')closeTry();});

/* ---------- publiceren ---------- */
function resetForm(){editing=null;Z=null;coverFile=null;if(coverURL)URL.revokeObjectURL(coverURL);coverURL=null;idTouched=false;$('#form').reset();f('subject').value='Natuurkunde';f('id').disabled=false;color=COLORS[0];
  for(const x of $('#colors').children)x.setAttribute('aria-pressed',String(x.dataset.c===color));
  $('#zipInfo').hidden=true;$('#zipErr').hidden=true;$('#formErr').hidden=true;$('#dropT').textContent='Sleep je zip hierheen';$('#dropS').textContent='of klik om een bestand te kiezen';
  $('#addTitle').textContent='Nieuw spel';$('#addSub').innerHTML='Upload je spel als zip-bestand. In de zip moet een <code>index.html</code> zitten (of één ander HTML-bestand) met alles wat het spel nodig heeft.';
  $('#coverHelp').textContent='Liefst 1600 × 1000 pixels. Geen afbeelding? Dan maakt de site er zelf een in de kleur die je kiest.';
  $('#tryBtn').disabled=true;$('#resetBtn').hidden=true;$('#pubBtn').textContent='Publiceren';checkId();renderPreview();}
function editGame(id){const g=games.find(x=>x.id===id);if(!g)return;resetForm();editing=id;
  f('title').value=g.title||'';f('id').value=g.id;f('id').disabled=true;f('tagline').value=g.tagline||'';f('description').value=g.description||'';f('howto').value=g.howto||'';f('subject').value=g.subject||'';f('level').value=g.level||'';f('topics').value=(g.topics||[]).join(', ');f('makers').value=g.makers||'';f('orient').value=g.orientation||'';f('featured').checked=!!g.featured;
  color=COLORS.includes(g.color)?g.color:COLORS[0];for(const x of $('#colors').children)x.setAttribute('aria-pressed',String(x.dataset.c===color));
  $('#addTitle').textContent='Spel bewerken: '+g.title;$('#addSub').textContent='Pas de gegevens aan. Een nieuwe zip uploaden is niet nodig, alleen als je een nieuwe versie van het spel hebt.';
  $('#coverHelp').textContent=g.coverAuto?'Nu een automatische omslag. Kies een afbeelding om die te vervangen.':'Kies alleen een afbeelding als je de huidige omslag wilt vervangen.';
  $('#resetBtn').hidden=false;$('#pubBtn').textContent='Wijzigingen publiceren';checkId();renderPreview();openTab('t-add');$('#addTitle').scrollIntoView({block:'start'});}
$('#resetBtn').addEventListener('click',resetForm);
let busy=false;
$('#form').addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  const err=$('#formErr');err.hidden=true;$('#pubOk').hidden=true;
  for(const k of ['title','tagline'])f(k).classList.toggle('bad',!f(k).value.trim());
  const id=editing||f('id').value.trim();
  if(!f('title').value.trim()||!f('tagline').value.trim())return showNote(err,'Vul een titel en een korte zin in.','err');
  if(!validId(id))return showNote(err,'Het adres mag alleen kleine letters, cijfers en streepjes bevatten.','err');
  if(!editing&&!Z)return showNote(err,'Kies eerst een zip-bestand met je spel.','err');
  if(!cfg.ok&&!(await testConn(true)))return needConn(err);
  busy=true;$('#pubBtn').disabled=true;const st=Steps($('#steps'));
  const stamp=new Date().toISOString(),featured=f('featured').checked,title=f('title').value.trim();
  try{
    await publish(async ctx=>{
      const list=(await ctx.readJSON('games/games.json'))||[];const old=list.find(g=>g.id===id);const ch=[];
      let entry=old&&old.entry,cover=old&&old.cover,coverAuto=old?!!old.coverAuto:false;
      const dir=`games/${id}/`;
      if(Z){const existing=await ctx.list(dir),fresh=new Set(Z.files.map(x=>dir+x.path));
        for(const x of Z.files)ch.push({path:dir+x.path,b64:u8b64(x.data)});
        entry=dir+Z.entry;
        for(const p of existing)if(!fresh.has(p)&&!(p===cover&&!coverFile))ch.push({path:p,del:true});}
      if(coverFile){const p=`${dir}cover.${coverFile.ext}`;if(cover&&cover!==p&&cover.startsWith(dir))ch.push({path:cover,del:true});ch.push({path:p,b64:u8b64(coverFile.data)});cover=p;coverAuto=false;}
      else if(!cover||coverAuto){const svg=decodeURIComponent(NC.genCover({id,color}).split(',')[1]);cover=`${dir}cover-auto.svg`;coverAuto=true;ch.push({path:cover,b64:b64enc(svg)});}
      const g={id,title,tagline:f('tagline').value.trim(),description:f('description').value.trim(),howto:f('howto').value.trim(),subject:f('subject').value.trim(),level:f('level').value.trim(),
        topics:f('topics').value.split(',').map(s=>s.trim()).filter(Boolean).slice(0,10),makers:f('makers').value.trim(),orientation:f('orient').value||undefined,added:old&&old.added||today(),updated:stamp,cover,coverAuto,color,featured,
        order:old&&old.order!=null?old.order:list.reduce((m,x)=>Math.max(m,x.order||0),0)+1,entry};
      if(featured)for(const x of list)x.featured=false;
      const i=list.findIndex(x=>x.id===id);if(i>=0)list[i]=g;else list.push(g);
      ch.push({path:'games/games.json',b64:b64enc(JSON.stringify(list,null,2)+'\n')});
      return ch;
    },`${old0()?'Spel bijwerken':'Spel toevoegen'}: ${title}`,st);
    await loadAll();
    const live=await waitLive('games/games.json',a=>Array.isArray(a)&&a.some(g=>g.id===id&&g.updated===stamp),st);
    showNote($('#pubOk'),live?`<b>${esc(title)}</b> staat online! <a href="spel.html?id=${encodeURIComponent(id)}">Bekijk het spel</a>`:`<b>${esc(title)}</b> is opgeslagen op GitHub. De site wordt bijgewerkt; dat kan soms een paar minuten duren. <a href="spel.html?id=${encodeURIComponent(id)}">Probeer het spel</a>`,live?'ok':'warn');
    resetForm();
  }catch(e2){st.fail();showNote(err,esc(e2 instanceof GhErr?explain(e2):e2.message||String(e2)),'err');}
  finally{busy=false;$('#pubBtn').disabled=false;}
  function old0(){return games.some(g=>g.id===id);}
});

/* ---------- spellen beheren ---------- */
let listBase=[],listWork=[];
const ICON={up:'<path d="M12 19V5M5 12l7-7 7 7"/>',down:'<path d="M12 5v14M5 12l7 7 7-7"/>',star:'<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 16.8l-5.5 2.9 1.2-6.1-4.5-4.2 6.1-.8z"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',del:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',undo:'<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>'};
const ib=(k,label,data,pressed)=>`<button class="ib" type="button" data-act="${k}" data-id="${esc(data)}" aria-label="${esc(label)}" title="${esc(label)}"${pressed!=null?` aria-pressed="${pressed}"`:''}><svg viewBox="0 0 24 24" fill="${k==='star'&&pressed?'currentColor':'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg></button>`;
function renderRows(){
  const rows=$('#rows');
  if(!listWork.length){rows.innerHTML='<li class="empty">Er staan nog geen spellen op de site.</li>';}
  else rows.innerHTML=listWork.map((g,i)=>`<li class="rowg${g._del?' gone':''}"><img src="${esc(NC.coverSrc(g))}" alt=""><div><h3>${esc(g.title)}</h3><small>${g._del?'Wordt verwijderd':esc(g.id)+(g.featured?' · uitgelicht':'')}</small></div><div class="ra">${g._del?ib('undo','Niet verwijderen: '+g.title,g.id):`${ib('star','Uitlichten: '+g.title,g.id,!!g.featured)}${ib('up','Omhoog: '+g.title,g.id)}${ib('down','Omlaag: '+g.title,g.id)}${ib('edit','Bewerken: '+g.title,g.id)}${ib('del','Verwijderen: '+g.title,g.id)}`}</div></li>`).join('');
  const dirty=JSON.stringify(listWork)!==JSON.stringify(listBase);$('#saveList').disabled=!dirty||busy;$('#undoList').disabled=!dirty;
}
$('#rows').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const id=b.dataset.id,i=listWork.findIndex(g=>g.id===id);if(i<0)return;const g=listWork[i];
  switch(b.dataset.act){
    case 'star':{const on=!g.featured;for(const x of listWork)x.featured=false;g.featured=on;break;}
    case 'up':if(i>0)[listWork[i-1],listWork[i]]=[listWork[i],listWork[i-1]];break;
    case 'down':if(i<listWork.length-1)[listWork[i+1],listWork[i]]=[listWork[i],listWork[i+1]];break;
    case 'edit':return editGame(id);
    case 'del':return ask(`${g.title} verwijderen?`,'Het spel en al zijn bestanden worden van de site gehaald zodra je de wijzigingen publiceert. Daarna kun je het alleen terugzetten door de zip opnieuw te uploaden.',()=>{g._del=true;renderRows();});
    case 'undo':delete g._del;break;}
  renderRows();
  const again=$(`#rows [data-act="${b.dataset.act}"][data-id="${CSS.escape(id)}"]`);if(again)again.focus();});
$('#undoList').addEventListener('click',()=>{listWork=JSON.parse(JSON.stringify(listBase));renderRows();$('#listOk').hidden=true;});
$('#saveList').addEventListener('click',async()=>{
  const err=$('#listErr');err.hidden=true;$('#listOk').hidden=true;
  if(!cfg.ok&&!(await testConn(true)))return needConn(err);
  busy=true;renderRows();const st=Steps($('#listSteps'));
  const work=listWork.filter(g=>!g._del).map((g,i)=>({...g,order:i+1})),gone=listWork.filter(g=>g._del).map(g=>g.id);
  try{
    await publish(async ctx=>{
      const cur=(await ctx.readJSON('games/games.json'))||[];
      if(JSON.stringify(cur)!==JSON.stringify(listBase))throw new Error('De lijst met spellen is ondertussen ergens anders veranderd. Ververs deze pagina en probeer het opnieuw.');
      const ch=[];for(const id of gone)for(const p of await ctx.list(`games/${id}/`))ch.push({path:p,del:true});
      const out=work.map(({_del,...g})=>g);
      ch.push({path:'games/games.json',b64:b64enc(JSON.stringify(out,null,2)+'\n')});
      return ch;
    },`Spellen bijwerken${gone.length?' en '+gone.length+' verwijderen':''}`,st);
    const want=JSON.stringify(work.map(({_del,...g})=>g));
    await loadAll();
    const live=await waitLive('games/games.json',a=>JSON.stringify(a)===want,st);
    showNote($('#listOk'),live?'De wijzigingen staan online.':'De wijzigingen zijn opgeslagen. Het kan nog een paar minuten duren voordat ze op de site staan.',live?'ok':'warn');
  }catch(e){st.fail();showNote(err,esc(e instanceof GhErr?explain(e):e.message||String(e)),'err');}
  finally{busy=false;renderRows();}
});

/* ---------- site ---------- */
function fillSite(s){$('#s-question').value=s.question||'';$('#s-school').value=s.school||'';$('#s-team').value=(Array.isArray(s.team)?s.team:[]).join('\n');$('#s-soon').value=(Array.isArray(s.soon)?s.soon:[]).map(x=>x.text?`${x.title}: ${x.text}`:x.title).join('\n');}
$('#saveSite').addEventListener('click',async()=>{
  const err=$('#siteErr');err.hidden=true;$('#siteOk').hidden=true;
  if(!cfg.ok&&!(await testConn(true)))return needConn(err);
  const s={question:$('#s-question').value.trim(),school:$('#s-school').value.trim(),team:$('#s-team').value.split('\n').map(x=>x.trim()).filter(Boolean),
    soon:$('#s-soon').value.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf(':');return i>0?{title:x.slice(0,i).trim(),text:x.slice(i+1).trim()}:{title:x,text:''};})};
  const st=Steps($('#siteSteps'));$('#saveSite').disabled=true;
  try{await publish(async ctx=>{const cur=(await ctx.readJSON('site.json'))||{};return [{path:'site.json',b64:b64enc(JSON.stringify({...cur,...s},null,2)+'\n')}];},'Site-instellingen bijwerken',st);
    const live=await waitLive('site.json',a=>a&&a.question===s.question&&a.school===s.school&&JSON.stringify(a.team)===JSON.stringify(s.team)&&JSON.stringify(a.soon||[])===JSON.stringify(s.soon),st);
    showNote($('#siteOk'),live?'Opgeslagen en online.':'Opgeslagen. Het kan nog een paar minuten duren voordat het op de site staat.',live?'ok':'warn');}
  catch(e){st.fail();showNote(err,esc(e instanceof GhErr?explain(e):e.message||String(e)),'err');}
  finally{$('#saveSite').disabled=false;}
});

/* ---------- bevestigen ---------- */
let askFn=null,askBack=null;
function ask(t,p,fn){askFn=fn;askBack=document.activeElement;$('#askT').textContent=t;$('#askP').textContent=p;$('#ask').hidden=false;$('#askNo').focus();}
function closeAsk(){$('#ask').hidden=true;if(askBack&&askBack.focus)askBack.focus();}
$('#askNo').addEventListener('click',closeAsk);
$('#askYes').addEventListener('click',()=>{const fn=askFn;closeAsk();if(fn)fn();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#ask').hidden)closeAsk();if(!$('#try').hidden)closeTry();}});

/* ---------- start ---------- */
fillConn();syncConn();renderPreview();
if(cfg.token)testConn(true).then(ok=>{if(!ok)loadAll();});else loadAll();
if(!cfg.token)openTab('t-conn');
})();
