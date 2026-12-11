/* Newton's Corner: gedeelde code voor alle pagina's */
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const page=document.body.dataset.page;

/* ---------- menu ---------- */
for(const a of document.querySelectorAll('.nav a[data-p]'))if(a.dataset.p===page)a.setAttribute('aria-current','page');
const mb=$('#menuBtn'),nav=$('#nav');
if(mb)mb.addEventListener('click',()=>{const o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',String(o));mb.setAttribute('aria-label',o?'Menu sluiten':'Menu openen');});
{const m=location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i),gl=$('#ghLink');if(m&&gl){const seg=location.pathname.split('/').filter(Boolean);const repo=seg.length&&!/\.html?$/i.test(seg[0])?seg[0]:location.hostname;gl.href=`https://github.com/${m[1]}/${repo}`;}}
const yr=$('#year');if(yr)yr.textContent=String(new Date().getFullYear());

/* ---------- data ---------- */
async function getJSON(url){const r=await fetch(url+(url.includes('?')?'&':'?')+'v='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
const loadGames=()=>getJSON('games/games.json').then(a=>Array.isArray(a)?a.filter(g=>g&&g.id&&g.title):[]);
const loadSite=()=>getJSON('site.json').catch(()=>({}));
let sitePromise=null;
const safePath=p=>{p=String(p||'');if(/^https:\/\//.test(p))return p;if(!p||p.includes('..')||/^[a-z]+:/i.test(p)||p.startsWith('/')||p.startsWith('\\'))return null;return p;};
const sorted=gs=>[...gs].sort((a,b)=>(a.order??999)-(b.order??999)||String(b.added||'').localeCompare(String(a.added||'')));
const featuredOf=gs=>gs.find(g=>g.featured)||sorted(gs)[0];
const fmtDate=d=>{if(!d)return '';const t=new Date(d+'T12:00:00');return isNaN(t)?String(d):t.toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'});};
const paras=t=>String(t||'').split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean).map(p=>`<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('');

/* ---------- omslag als er geen plaatje is ---------- */
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function genCover(g){
  let k=hash(g.id||g.title)||1;const r=()=>(k=(k*16807)%2147483647)/2147483647;
  const col=/^#[0-9a-f]{6}$/i.test(g.color||'')?g.color:'#2448cf';
  const W=800,H=500,pts=[];let y=420-r()*40;for(let i=0;i<=8;i++){pts.push([60+i*85,y]);y=Math.max(70,y-(20+r()*70)*(r()<.2?-.4:1));}
  let d=`M${pts[0][0]} ${pts[0][1]}`;for(let i=1;i<pts.length;i++){const [x0,y0]=pts[i-1],[x1,y1]=pts[i];d+=` C${x0+40} ${y0},${x1-40} ${y1},${x1} ${y1}`;}
  const [bx,by]=pts[Math.floor(3+r()*4)];
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs><pattern id="g" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="${col}" stroke-opacity=".16"/></pattern><radialGradient id="b" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#8aa3ff"/><stop offset=".5" stop-color="#3a5cf0"/><stop offset="1" stop-color="#1a2e9a"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#fff"/><rect width="${W}" height="${H}" fill="${col}" fill-opacity=".1"/><rect width="${W}" height="${H}" fill="url(#g)"/><circle cx="${W-120}" cy="110" r="${70+r()*40}" fill="${col}" fill-opacity=".14"/><path d="M60 460V40M60 460H760" stroke="#14224a" stroke-width="4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round"/><g transform="translate(${bx} ${by-34})"><ellipse cx="0" cy="36" rx="26" ry="6" fill="#0a1432" fill-opacity=".18"/><path d="M-24 -12l-16 5-3-13" stroke="#e8392f" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle r="32" fill="url(#b)" stroke="#0d1a52" stroke-width="3.5"/><path d="M-30 -13Q0 -35 30 -13" stroke="#e8392f" stroke-width="9" fill="none"/><ellipse cx="3" cy="-2" rx="7" ry="9" fill="#fff"/><ellipse cx="18" cy="-2" rx="7" ry="9" fill="#fff"/><circle cx="6" cy="0" r="4" fill="#0d1a52"/><circle cx="21" cy="0" r="4" fill="#0d1a52"/><path d="M2 14q9 9 19 0" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/></g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
const coverSrc=g=>safePath(g.cover)||genCover(g);
const chipList=t=>{t=(Array.isArray(t)?t:[]).slice(0,6);return t.length?`<ul class="chips">${t.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';};
const ARROW='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const card=g=>`<a class="panel card" href="spel.html?id=${encodeURIComponent(g.id)}"><div class="cover"><img src="${esc(coverSrc(g))}" alt="" loading="lazy">${g.subject?`<span class="subj">${esc(g.subject)}</span>`:''}</div><div class="body"><h3>${esc(g.title)}</h3><p>${esc(g.tagline||'')}</p>${chipList(g.topics)}<span class="go">Spelen ${ARROW}</span></div></a>`;
const SOONICON='<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="6 5"/><path d="M24 14v11l7 5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function soonCards(s,gs,generic){const have=new Set(gs.map(g=>String(g.title).toLowerCase()));
  const list=(Array.isArray(s.soon)?s.soon:[]).filter(x=>x&&x.title&&!have.has(String(x.title).toLowerCase())).slice(0,3);
  if(list.length)return list.map(x=>`<div class="soon"><div>${SOONICON}<span class="badge" style="margin:10px auto 0">Binnenkort</span><b>${esc(x.title)}</b>${esc(x.text||'')}</div></div>`).join('');
  return generic?`<div class="soon"><div>${SOONICON}<b>Nieuwe spellen in de maak</b>Hier verschijnt binnenkort het volgende spel.</div></div>`:'';}
const emptyBox=(t,s)=>`<div class="panel empty" style="grid-column:1/-1"><b>${esc(t)}</b>${esc(s)}</div>`;
window.NC={esc,genCover,coverSrc,card,safePath,sorted,loadGames,loadSite,fmtDate,paras,chipList};

/* ---------- per pagina ---------- */
const gamesP=loadGames();
gamesP.then(gs=>{const f=featuredOf(gs);const np=$('#navPlay');if(f&&np)np.href='spel.html?id='+encodeURIComponent(f.id);}).catch(()=>{});
sitePromise=loadSite();
sitePromise.then(s=>{if(s.school&&$('#footSchool'))$('#footSchool').textContent=s.school;if(s.question)for(const q of document.querySelectorAll('#question'))q.textContent=s.question;
  if(page==='over'&&Array.isArray(s.team)&&s.team.filter(Boolean).length){$('#teamBox').hidden=false;$('#team').innerHTML=s.team.filter(Boolean).map(n=>`<li><span class="av" aria-hidden="true">${esc(String(n).trim().charAt(0).toUpperCase())}</span>${esc(n)}</li>`).join('');$('#school').textContent=s.school?`${s.school}`:'';}});

if(page==='home'){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){const sv=document.querySelector('.sheet svg');if(sv&&sv.pauseAnimations)sv.pauseAnimations();}
  gamesP.then(gs=>{
    $('#factGames').textContent=String(gs.length);$('#factPl').textContent=gs.length===1?'':'len';
    const f=featuredOf(gs);
    if(!f){$('#featured').innerHTML=emptyBox('Nog geen spellen','Voeg via Beheer je eerste spel toe.');$('#latest').innerHTML='';return;}
    const hp=$('#heroPlay');hp.href='spel.html?id='+encodeURIComponent(f.id);hp.querySelector('span').textContent='Speel '+f.title;
    $('#featured').innerHTML=`<article class="panel feature"><a class="cover" href="spel.html?id=${encodeURIComponent(f.id)}" tabindex="-1" aria-hidden="true"><img src="${esc(coverSrc(f))}" alt=""></a><div class="body"><span class="badge">★ Uitgelicht${f.subject?' · '+esc(f.subject):''}</span><h3>${esc(f.title)}</h3><p class="tagline">${esc(f.tagline||'')}</p>${f.description?`<div style="color:var(--soft)">${paras(String(f.description).split(/\n\s*\n/)[0])}</div>`:''}${chipList(f.topics)}<div class="meta">${f.level?`<span>Niveau: ${esc(f.level)}</span>`:''}${f.makers?`<span>Door ${esc(f.makers)}</span>`:''}</div><div class="acts"><a class="btn primary" href="spel.html?id=${encodeURIComponent(f.id)}"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12-7.5z"/></svg>Speel ${esc(f.title)}</a></div></div></article>`;
    $('#latest').innerHTML=sorted(gs).slice(0,6).map(card).join('');
    sitePromise.then(st=>{$('#latest').insertAdjacentHTML('beforeend',soonCards(st,gs,gs.length<3));});
  }).catch(()=>{$('#featured').innerHTML=emptyBox('Spellen konden niet laden','Ververs de pagina of probeer het later opnieuw.');});
}

if(page==='spellen'){
  let all=[],subj='';
  const draw=()=>{const q=$('#q').value.trim().toLowerCase(),s=$('#sort').value;
    let list=all.filter(g=>(!subj||g.subject===subj)&&(!q||[g.title,g.tagline,g.subject,g.level,...(g.topics||[])].join(' ').toLowerCase().includes(q)));
    list=s==='az'?[...list].sort((a,b)=>a.title.localeCompare(b.title,'nl')):s==='new'?[...list].sort((a,b)=>String(b.added||'').localeCompare(String(a.added||''))):sorted(list);
    $('#all').innerHTML=list.length?list.map(card).join(''):emptyBox('Niets gevonden','Probeer een ander woord of kies een ander vak.');
    if(list.length&&!q&&!subj)sitePromise.then(st=>{if(!$('#q').value.trim()&&!subj&&!$('#all .soon'))$('#all').insertAdjacentHTML('beforeend',soonCards(st,all,false));});
    $('#count').textContent=`${list.length} ${list.length===1?'spel':'spellen'} gevonden`;};
  gamesP.then(gs=>{all=gs;const subs=[...new Set(gs.map(g=>g.subject).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'nl'));
    $('#subjects').innerHTML=subs.length>1?['',...subs].map(s=>`<button class="fchip" type="button" data-s="${esc(s)}" aria-pressed="${s===''}">${s?esc(s):'Alle vakken'}</button>`).join(''):'';
    draw();}).catch(()=>{$('#all').innerHTML=emptyBox('Spellen konden niet laden','Ververs de pagina of probeer het later opnieuw.');});
  $('#subjects').addEventListener('click',e=>{const b=e.target.closest('.fchip');if(!b)return;subj=b.dataset.s;for(const x of document.querySelectorAll('.fchip'))x.setAttribute('aria-pressed',String(x===b));draw();});
  $('#q').addEventListener('input',draw);$('#sort').addEventListener('change',draw);
  const pq=new URLSearchParams(location.search).get('q');if(pq)$('#q').value=pq;
}

if(page==='spel'){
  const id=new URLSearchParams(location.search).get('id');
  const fr=$('#frame'),st=$('#stage');
  gamesP.then(gs=>{const g=gs.find(x=>x.id===id);
    if(!g){$('#gTitle').textContent='Spel niet gevonden';$('#loading').textContent='Dit spel bestaat niet (meer).';for(const b of ['#reload','#full','#newTab'])$(b).hidden=true;$('#gDesc').innerHTML='<p>Kies een ander spel uit de lijst.</p>';$('#howH').hidden=true;
      $('#more').innerHTML=sorted(gs).slice(0,3).map(card).join('');return;}
    document.title=`${g.title} · Newton's Corner`;if(g.orientation==='landscape'){st.dataset.orient='landscape';if(touch)st.classList.add('rot');}$('#gTitle').textContent=g.title;
    const src=safePath(g.entry);if(src){fr.src=src;$('#newTab').href=src;}else $('#loading').textContent='Dit spel heeft geen geldig startbestand.';
    fr.addEventListener('load',()=>{$('#loading').hidden=true;},{once:true});
    $('#gDesc').innerHTML=paras(g.description||g.tagline||'');
    if(g.howto)$('#gHow').innerHTML=paras(g.howto);else $('#howH').hidden=true;
    const rows=[['Vak',g.subject],['Niveau',g.level],['Gemaakt door',g.makers],['Toegevoegd',fmtDate(g.added)]].filter(r=>r[1]);
    $('#gInfo').innerHTML=rows.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('');
    $('#gTopics').innerHTML=(g.topics||[]).map(x=>`<li>${esc(x)}</li>`).join('');
    const more=sorted(gs).filter(x=>x.id!==g.id).slice(0,3);
    $('#more').innerHTML=more.length?more.map(card).join(''):emptyBox('Binnenkort meer','We werken aan nieuwe spellen.');
  }).catch(()=>{$('#gTitle').textContent='Spel kon niet laden';});
  $('#reload').addEventListener('click',()=>{if(fr.src){$('#loading').hidden=false;fr.addEventListener('load',()=>{$('#loading').hidden=true;},{once:true});fr.src=fr.src;}});
  /* Volledig scherm: echt fullscreen waar het kan, anders (iPhone) een vaste laag over de hele pagina.
     Liggende spellen draaien we op een telefoon die rechtop staat een kwartslag. */
  const fsBtn=$('#full'),touch=matchMedia('(pointer:coarse)').matches;let pseudo=false;
  const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement||null;
  const inFs=()=>pseudo||fsEl()===st;
  const sync=()=>{const on=inFs();st.classList.toggle('in-fs',on);document.documentElement.classList.toggle('nc-lock',pseudo);fsBtn.lastChild.textContent=on?'Sluiten':'Volledig scherm';};
  const enter=async()=>{
    const req=st.requestFullscreen||st.webkitRequestFullscreen;
    if(req){try{await req.call(st,{navigationUI:'hide'});}catch(e){}}
    if(!fsEl()&&st.dataset.orient){await new Promise(r=>setTimeout(r,250));if(!fsEl())pseudo=true;}
    if(touch&&st.dataset.orient==='landscape'&&fsEl()&&screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(()=>{});
    sync();try{fr.focus();}catch(e){}
  };
  const leave=()=>{if(pseudo){pseudo=false;sync();}else if(fsEl()){try{(document.exitFullscreen||document.webkitExitFullscreen).call(document);}catch(e){}}
    try{screen.orientation&&screen.orientation.unlock&&screen.orientation.unlock();}catch(e){}};
  fsBtn.addEventListener('click',()=>{inFs()?leave():enter();});
  $('#fsX').addEventListener('click',leave);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pseudo)leave();});
  for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{sync();try{fr.focus();}catch(e){}});
}
})();
