/* Festival hub. Generated from the hub design by port.py. */
{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STAR='<svg class="star" viewBox="0 0 24 24" role="img" aria-label="Abby\'s pick"><polygon points="12,2 15,9 22,9.3 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9.3 9,9" fill="#D65A28"/></svg>';
const PIN='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#EC7A45" stroke-width="2.5"><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>';
const slug=s=>String(s).toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const yy=y=>"'"+String(y).slice(2);
const span=ys=>{ys=[...ys].sort((a,b)=>a-b);const out=[];let s=ys[0],p=ys[0];for(const y of ys.slice(1).concat([null])){if(y===p+1){p=y;continue}out.push(s===p?String(s):p===s+1?s+', '+p:s+' to '+p);s=p=y}return out.join(', ')};
const FAV_ORDER=['peacemaker','diamondstone','born-and-raised','mile-0-fest','caveman-music-festival'];
const FAV_COPY={
 'peacemaker':{best:'first-timers',type:'The first-timer',why:"Small town, close hotels, everything downtown on the river. October leaves on the drive in.",tip:'Fly Fort Smith, or Tulsa or KC and drive.'},
 'diamondstone':{best:'campers',type:'The camper',also:['north-springs'],why:"A camping family on the Illinois River. Float by day, pickin' around the campground at night. Turnpike's hometown.",tip:'Camp if you can. That is the whole experience.'},
 'born-and-raised':{best:'big-name hunters',type:'The big-name hunter',why:"The one big festival I'll put my name behind. Still Red Dirt, with major names.",tip:'Do it right: camp close, get the right pass, plan for heat.'},
 'mile-0-fest':{best:'making friends',type:'The friend-maker',why:"Capped tickets, stages all over Key West. Strangers turn into your people.",tip:''},
 'caveman-music-festival':{best:'wilderness lovers',type:'The wilderness lover',why:"A mountain lake and music you can hear from your campsite. Warm days, cold nights.",tip:'Book in September. Mind the altitude.'}
};
let D,A={},F={},artistSlug={};

let AW={};
const AWN={grammy:'Grammy',cma:'CMA',acm:'ACM',americana:'Americana Honors',ameripolitan:'Ameripolitan',tcma:'Texas Country Music Awards'},AWO=Object.keys(AWN);
Promise.all([fetch('/festivals/data/festivals.json').then(r=>r.json()),fetch('/festivals/data/awards.json').then(r=>r.json()).catch(()=>({artists:{}}))]).then(([d,w])=>{AW=w.artists||{};init(d)}).catch(()=>{$('#view').innerHTML='<div class="wrap"><p>Lineups could not load. Try again in a minute.</p></div>'});

function init(d){
  D=d;
  d.artists.forEach(a=>{a.s=slug(a.n);if(artistSlug[a.s])a.s+='-'+a.id;artistSlug[a.s]=a;A[a.id]=a;a.h=a.l.includes('established_headliners');a.o=a.l.includes('og_trustees');a.stubs=[]});
  const hosted={};(d.hosted||[]).forEach(h=>{hosted[h.id+'|'+h.f]=1});
  d.festivals.forEach(f=>{
    F[f.s]=f;const by={};
    f.years.forEach(y=>{const b=by[y.y]||(by[y.y]={y:y.y,ann:y.ann,ids:new Set(),u:0});y.ids.forEach(i=>b.ids.add(i));b.u+=y.u});
    f.yrs=Object.values(by).sort((a,b)=>a.y-b.y);
    f.yrs.forEach(y=>{const got=new Set(y.ids);y.ids.forEach(i=>(d.duos[i]||[]).forEach(m=>got.add(m)));
      got.forEach(i=>{const a=A[i];if(a)a.stubs.push({f,y:y.y,ann:y.ann,host:!!hosted[i+'|'+f.n]})})});
  });
  d.artists.forEach(a=>{const hs=a.stubs.filter(s=>s.host);a.total=a.stubs.length-(hs.length?hs.length-1:0)});
  const k=new Date(d.k20_refreshed);
  window.ASOF=k.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/Chicago'});
  $('#asof').textContent='From public festival lineups KCRDC has loaded. KCRDC 20 as of '+ASOF+', refreshed hourly.';
  buildHero();buildSelect();buildFavs();buildTypes();route();
  addEventListener('hashchange',route);
}

function buildHero(){
  const fy={};let n=0;
  Object.values(F).forEach(f=>f.yrs.forEach(y=>{if(y.ids.size){n++;const b=fy[y.y]||(fy[y.y]={c:0,ann:y.ann});b.c++}}));
  const arts=D.artists.filter(a=>a.total>0).length;
  $('#big3').innerHTML='<div><b>'+Object.keys(F).length+'</b><span>festivals &amp; cruises</span></div><div><b>'+n+'</b><span>lineups</span></div><div><b>'+arts+'</b><span>artists</span></div>';
  const ys=Object.keys(fy).map(Number).sort((a,b)=>a-b),mx=Math.max(...ys.map(y=>fy[y].c));
  $('#hbars').innerHTML=ys.map(y=>'<div><span>'+fy[y].c+'</span><i class="'+(fy[y].ann?'ann':'')+'" style="height:'+(fy[y].c/mx*140)+'px"></i></div>').join('');
  $('#hbars').setAttribute('aria-label','Lineups loaded per year: '+ys.map(y=>y+' '+fy[y].c).join(', '));
  $('#hyrs').innerHTML=ys.map(y=>'<span>'+yy(y)+'</span>').join('');
}

function fstats(f){
  const rows=f.yrs.map(y=>{const ids=[...y.ids].map(i=>A[i]).filter(Boolean);
    const c={h:0,o:0,k:0,e:0,x:0};ids.forEach(a=>{a.out?c.x++:a.h?c.h++:a.o?c.o++:a.k?c.k++:c.e++});return {y:y.y,ann:y.ann,u:y.u,n:ids.length,c,ids}});
  const years={};rows.forEach(r=>r.ids.forEach(a=>{(years[a.id]=years[a.id]||{a,ys:[]}).ys.push(r.y)}));
  return {rows,years:Object.values(years)};
}

function buildSelect(){
  const fs=Object.values(F);
  const fav=FAV_ORDER.map(s=>F[s]).filter(Boolean),run=fs.filter(f=>!FAV_ORDER.includes(f.s)&&!f.ended),past=fs.filter(f=>f.ended);
  const o=l=>l.map(f=>'<option value="'+esc(f.s)+'">'+esc(f.n)+'</option>').join('');
  $('#fsel').innerHTML='<optgroup label="Abby\'s five">'+o(fav)+'</optgroup><optgroup label="All festivals and cruises">'+o(run)+'</optgroup><optgroup label="Past festivals, lineups only">'+o(past.map(f=>({...f,n:f.n+' (ended)'})))+'</optgroup>';
  $('#fsel').addEventListener('change',e=>{location.hash='f-'+e.target.value});
  document.querySelectorAll('input[name=mode]').forEach(r=>r.addEventListener('change',()=>{
    const a=$('#m-a').checked;$('#af').hidden=!a;$('#ff').hidden=a;
    if(a){$('#asel').focus()}else{location.hash='f-'+$('#fsel').value}
  }));
  combo();
}

function combo(){
  const inp=$('#asel'),ul=$('#aopts');let list=[],act=-1;
  const pool=()=>D.artists.filter(a=>!a.x&&a.total>0);
  const close=()=>{ul.hidden=true;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');act=-1};
  const draw=()=>{const q=inp.value.trim().toLowerCase();if(!q){close();return}
    list=pool().filter(a=>a.n.toLowerCase().includes(q)).sort((a,b)=>(a.n.toLowerCase().startsWith(q)?0:1)-(b.n.toLowerCase().startsWith(q)?0:1)||b.total-a.total).slice(0,8);
    ul.innerHTML=list.length?list.map((a,i)=>'<li role="option" id="ao'+i+'" aria-selected="'+(i===act)+'" data-s="'+esc(a.s)+'"><span>'+esc(a.n)+'</span><span class="c">'+a.total+' stub'+(a.total===1?'':'s')+'</span></li>').join(''):'<li role="option" aria-disabled="true">No match in our loaded lineups</li>';
    ul.hidden=false;inp.setAttribute('aria-expanded','true');if(act>=0)inp.setAttribute('aria-activedescendant','ao'+act)};
  const pick=a=>{inp.value=a.n;close();location.hash='a-'+a.s};
  inp.addEventListener('input',()=>{act=-1;draw()});
  inp.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){e.preventDefault();act=Math.min(act+1,list.length-1);draw()}
    else if(e.key==='ArrowUp'){e.preventDefault();act=Math.max(act-1,0);draw()}
    else if(e.key==='Enter'){if(list[act>=0?act:0]){e.preventDefault();pick(list[act>=0?act:0])}}
    else if(e.key==='Escape'){close()}
  });
  ul.addEventListener('mousedown',e=>{const li=e.target.closest('li[data-s]');if(li){e.preventDefault();pick(artistSlug[li.dataset.s])}});
  inp.addEventListener('blur',()=>setTimeout(close,120));
}

function route(){
  const h=location.hash.slice(1);
  if(h.startsWith('a-')&&artistSlug[h.slice(2)]){const a=artistSlug[h.slice(2)];$('#m-a').checked=true;$('#af').hidden=false;$('#ff').hidden=true;$('#asel').value=a.n;showArtist(a);$('#view').scrollIntoView({block:'start'});return}
  const s=h.startsWith('f-')&&F[h.slice(2)]?h.slice(2):'peacemaker';
  $('#m-f').checked=true;$('#af').hidden=true;$('#ff').hidden=false;$('#fsel').value=s;showFest(F[s]);
  if(h.startsWith('f-'))$('#view').scrollIntoView({block:'start'});
}

const alink=a=>!a?'':a.x||!a.total?esc(a.n):'<button type="button" class="alink" data-a="'+esc(a.s)+'">'+esc(a.n)+'</button>';
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b){location.hash='a-'+b.dataset.a}const g=e.target.closest('[data-f]');if(g){location.hash='f-'+g.dataset.f}});
const tier=x=>x.h?0:x.o?1:x.k?2:3;
const pop=(x,y)=>(tier(x)-tier(y))||((y.ml??-1)-(x.ml??-1))||((x.k||99)-(y.k||99));
const tag=a=>a.h?'<span class="tag h">Headliner</span>':a.o?'<span class="tag">OG</span>':'';

function stackBars(rows){
  return rows.map(r=>r.none?'<div class="yrow"><span class="y" style="color:#8A8070">'+r.y+'</span><div class="bar none"></div><span class="t">Nothing loaded yet</span></div>':
   '<div class="yrow"><span class="y">'+r.y+'</span><div class="bar" role="img" aria-label="'+r.y+': '+r.n+' acts"><i class="c-h" style="width:'+(r.c.h/r.max*100)+'%"></i><i class="c-o" style="width:'+(r.c.o/r.max*100)+'%"></i><i class="c-k" style="width:'+(r.c.k/r.max*100)+'%"></i><i class="c-e" style="width:'+(r.c.e/r.max*100)+'%"></i><i class="c-x" style="width:'+(r.c.x/r.max*100)+'%"></i></div><span class="t">'+r.n+' acts'+(r.ann?' so far':'')+' · H '+r.c.h+' · OG '+r.c.o+' · K20 '+r.c.k+(r.c.x?' · Out '+r.c.x:'')+'</span></div>').join('');
}

// Three nested counts, competitive wins only (no lifetime honors):
// all = has any win on file; after = won something in a later year than the first booking here;
// early = first win on file came after the first booking (OG Trustees not tagged early).
function awards(f){
  const rk=x=>AWO.indexOf(x.wins[0].b);
  const out=[];
  D.artists.forEach(a=>{const w=AW[a.id];if(!w||a.x||!w.w.length)return;
    const ys=a.stubs.filter(s=>s.f===f&&!s.ann).map(s=>s.y);if(!ys.length)return;
    const y=Math.min(...ys),later=w.w.filter(x=>x.y>y),early=!a.o&&w.first>y;
    const wins=(later.length?later:w.w).slice().sort((p,q)=>AWO.indexOf(p.b)-AWO.indexOf(q.b)||p.y-q.y);
    out.push({a,y,early,after:later.length>0,won:Math.min(...(later.length?later:w.w).map(x=>x.y)),wins})});
  return out.sort((p,q)=>rk(p)-rk(q)||q.wins.length-p.wins.length||p.a.n.localeCompare(q.a.n));
}
function awardsHtml(f,l){
  if(!l.length)return '';
  const after=l.filter(x=>x.after),early=l.filter(x=>x.early),rest=after.filter(x=>!x.early),had=l.filter(x=>!x.after),n=l.length;
  const line=w=>esc(AWN[w.b]||w.b)+' '+w.y+': '+esc(w.c)+(w.t?', “'+esc(w.t)+'”':'');
  const row=x=>'<li><span class="jump" role="img" aria-label="Booked '+x.y+', won '+x.won+'"><span><small>Booked</small>'+x.y+'</span><i></i><b><small>Won</small>'+x.won+'</b></span><span class="who">'+alink(x.a)+(x.early?' <span class="tag h">Called it early</span>':'')+'</span><span class="won">'+x.wins.slice(0,2).map(w=>'<span>'+line(w)+'</span>').join('')+(x.wins.length>2?'<span class="note">+'+(x.wins.length-2)+' more on file</span>':'')+'</span></li>';
  const cell=(k,t)=>'<div><b>'+k+'</b><div class="aw-t"><i style="width:'+(k/n*100)+'%"></i></div><span>'+t+'</span></div>';
  return '<div class="blk"><h3>The trophy case</h3><div class="aw3">'+
   cell(n,'award winner'+(n===1?' has':'s have')+' played '+esc(f.n))+
   (after.length?cell(after.length,'won something after being booked here'):'')+
   (early.length?cell(early.length,'booked before their first win on file'):'')+'</div>'+
   (after.length?'<ul class="early">'+early.concat(rest).map(row).join('')+'</ul>':'')+
   (had.length?'<p style="margin:20px 0 8px;font-weight:700">'+(after.length?'Also played with a trophy on file':'Played with a trophy on file')+'</p><div class="names">'+had.map(x=>'<span class="nm">'+alink(x.a)+'<span class="tag">'+esc(AWN[x.wins[0].b]||x.wins[0].b)+' '+x.wins[0].y+'</span></span>').join('')+'</div>':'')+
   '<p class="note" style="margin-top:16px">Each number is part of the one before it. Booked = first year we have them on this lineup. Same-year wins count in the first number only. Lifetime honors aren\'t counted, and OG Trustees don\'t get the early tag. Not every award year is loaded.</p></div>';
}

function showFest(f){
  const aw=awards(f);
  const {rows,years}=fstats(f);
  const loaded=rows.filter(r=>r.n>0);
  const first=loaded[0]?.y,last=loaded[loaded.length-1]?.y;
  const endY=f.ended?last:Math.max(last||2027,2027);
  const max=Math.max(...loaded.map(r=>r.n),1);
  const all=[];for(let y=first;y<=endY;y++){const r=rows.find(r=>r.y===y&&r.n>0);all.push(r?{...r,max}:{y,none:true})}
  const past=loaded.filter(r=>r.y<=2024&&!r.ann);
  const pickH=past.slice().sort((a,b)=>b.c.h-a.c.h||a.y-b.y)[0];
  const one=(n,s,p)=>n===1?s:p;
  let s1='';if(pickH&&pickH.c.h>0){const nm=pickH.ids.filter(a=>a.h).map(a=>a.n);s1='<div class="stat"><b>'+pickH.c.h+'</b>'+one(pickH.c.h,'act','acts')+' on the '+pickH.y+' lineup '+one(pickH.c.h,'is','are')+' Established Headliners today'+(nm.length<=4?': '+esc(nm.join(', ')).replace(/\.$/,'')+'.':'.')+'</div>'}
  const pickK=loaded.slice().sort((a,b)=>b.c.k-a.c.k||b.y-a.y)[0];
  let s2='';if(pickK&&pickK.c.k>0){const top=pickK.ids.filter(a=>a.k).sort((a,b)=>a.k-b.k)[0];s2='<div class="stat"><b>'+pickK.c.k+'</b>'+one(pickK.c.k,'act','acts')+' on the '+pickK.y+(pickK.ann?' announced':'')+' lineup '+one(pickK.c.k,'is','are')+' on today\'s KCRDC 20'+(top?', including #'+top.k+' '+esc(top.n):'')+'.</div>'}
  const need=Math.max(3,Math.ceil(loaded.length/2));
  const srt=(a,b)=>pop(a.a,b.a)||b.ys.length-a.ys.length||a.a.n.localeCompare(b.a.n);
  const regs=years.filter(r=>r.ys.length>=need).sort(srt);
  const more=years.filter(r=>r.ys.length>=3&&r.ys.length<need).sort(srt);
  let s3='';if(regs[0]){const r=regs[0];s3='<div class="stat"><b>'+r.ys.length+' years</b>for '+esc(r.a.n)+': '+span(r.ys)+'.</div>'}
  const wall={};loaded.forEach(r=>{const l=r.ids.filter(a=>a.h||a.o);if(l.length)wall[r.y]=l});
  const wallHtml=Object.keys(wall).sort().map(y=>'<div><span class="y">'+y+'</span><div class="names">'+wall[y].sort((a,b)=>(b.h-a.h)||a.n.localeCompare(b.n)).map(a=>'<span class="nm">'+alink(a)+tag(a)+'</span>').join('')+'</div></div>').join('');
  const where=[f.city,f.st].filter(Boolean).join(', ');
  $('#view').className='';
  $('#view').innerHTML='<div class="wrap">'+
  '<div class="vh">'+(FAV_ORDER.includes(f.s)?'<div class="kick">'+STAR+'<span>One of Abby\'s five</span></div>':f.ended?'<div class="kick">No longer running. Here for the lineups.</div>':'')+
  '<h2>'+esc(f.n)+'</h2><p>'+(where?esc(where)+' · ':'')+loaded.length+' lineups, '+first+' to '+last+'</p>'+
  '<div class="chips"><button type="button" class="btn fill" id="share">Copy link</button></div></div>'+
  (s1||s2||s3?'<div class="stats">'+s1+s2+s3+'</div>':'')+awardsHtml(f,aw)+
  '<div class="blk"><h3>Year by year</h3><div class="legend"><span><i class="sw c-h"></i>Headliner</span><span><i class="sw c-o"></i>OG</span><span><i class="sw c-k"></i>On today\'s KCRDC 20</span><span><i class="sw c-e"></i>Everyone else</span><span><i class="sw c-x"></i>Outside our lane</span></div>'+stackBars(all)+'<div class="mixnote"><p>Good festivals mix it up. Not every act on the poster is Red Dirt, Americana or Outlaw, and that\'s one of the best parts of this scene. The only thing that matters is good music. Acts like The Wallflowers get as much love out here as the OGs.</p>'+(loaded.some(r=>r.c.x)?'<p class="note">Outside our lane here: '+esc([...new Set(loaded.flatMap(r=>r.ids.filter(a=>a.out).map(a=>a.n)))].slice(0,8).join(', '))+'.</p>':'')+'</div>'+'</div>'+
  '<div class="two">'+
  (wallHtml?'<div class="blk"><h3>The alumni wall</h3><div class="key"><span><span class="tag h">Headliner</span>a headliner today. Look how early '+esc(f.n)+' had them.</span><span><span class="tag">OG</span>OG Trustee</span></div><div class="wall">'+wallHtml+'</div></div>':'<div></div>')+
  '<div class="blk"><h3>The regulars</h3><p class="note" style="margin:0 0 10px">On '+need+'+ of '+loaded.length+' lineups. Most popular first.</p>'+(regs.length?'<ul class="reg">'+regs.slice(0,8).map(r=>'<li>'+alink(r.a)+'<span class="t">'+r.ys.length+' yrs</span></li>').join('')+'</ul>':'<p class="note">Nobody that often yet.</p>')+
  (more.length?'<p class="note" style="margin-top:14px">Also back 3+ times: '+esc(more.slice(0,12).map(t=>t.a.n).join(', '))+(more.length>12?', +'+(more.length-12)+' more':'')+'</p>':'')+'</div></div>'+
  '<div class="blk"><h3>Every lineup</h3>'+loaded.slice().reverse().map(r=>'<details><summary><span class="y">'+r.y+'</span>'+r.n+' acts'+(r.ann?' so far':'')+'</summary><div class="names">'+r.ids.sort((a,b)=>a.n.localeCompare(b.n)).map(a=>'<span class="nm">'+alink(a)+tag(a)+'</span>').join('')+(r.u?'<span class="note">+'+r.u+' not matched yet</span>':'')+'</div></details>').join('')+'</div>'+
  '</div>';
  $('#share').addEventListener('click',e=>{navigator.clipboard?.writeText(location.href.split('#')[0]+'#f-'+f.s).then(()=>{e.target.textContent='Link copied'},()=>{e.target.textContent='Use the address bar'})});
}

function showArtist(a){
  const st=a.stubs.slice().sort((x,y)=>x.y-y.y||x.f.n.localeCompare(y.f.n));
  const ys=[...new Set(st.map(s=>s.y))];const y0=ys[0],y1=ys[ys.length-1];
  const by={};st.forEach(s=>(by[s.y]=by[s.y]||[]).push(s));
  const range=[];for(let y=y0;y<=y1;y++)range.push(y);
  const cnt=y=>new Set((by[y]||[]).map(s=>s.f.s)).size;
  const allAnn=y=>(by[y]||[]).length&&(by[y]||[]).every(s=>s.ann);
  const mx=Math.max(...range.map(cnt),1),pk=Math.max(0,...range.filter(y=>!allAnn(y)).map(cnt));
  const favs=FAV_ORDER.map(s=>F[s]).filter(Boolean).map(f=>({f,y:[...new Set(st.filter(s=>s.f===f).map(s=>s.y))]}));
  const chips=[];if(a.k)chips.push('<span class="chip on">#'+a.k+' on today\'s KCRDC 20</span>');
  if(a.h)chips.push('<span class="chip">Headliner</span>');if(a.o)chips.push('<span class="chip">OG Trustee</span>');
  if(a.l.includes('before_the_big_stage'))chips.push('<span class="chip">Get \'Em Before the Big Stage</span>');
  if(a.l.includes('catching_fire_5'))chips.push('<span class="chip">Catching Fire</span>');if(a.l.includes('womens_corner'))chips.push('<span class="chip">Women\'s Corner</span>');
  $('#view').className='aview';
  $('#view').innerHTML='<div class="wrap">'+
  '<div class="vh"><div class="kick">Festival stubs</div><h2>'+esc(a.n)+'</h2><p><b style="font-family:Anton,Impact,sans-serif;font-weight:400;font-size:44px">'+a.total+'</b> stubs, '+(y0===y1?y0:y0+' to '+y1)+'</p>'+(chips.length?'<div class="chips">'+chips.join('')+'</div>':'')+
  '<div class="chips"><button type="button" class="btn" id="share">Copy link</button></div></div>'+
  '<div class="blk"><h3>Abby\'s five</h3><div class="sfav">'+favs.map(x=>x.y.length?'<div><span style="display:flex;gap:6px;align-items:center;font-weight:700;font-size:14px">'+STAR+esc(x.f.n)+'</span><b>'+x.y.length+'×</b><span class="mono" style="font-size:12px">'+x.y.map(yy).join(' ')+'</span></div>':'<div class="no"><span style="font-weight:700;font-size:14px">'+esc(x.f.n)+'</span><span style="font-size:14px">Not loaded</span></div>').join('')+'</div></div>'+
  (range.length>1?'<div class="blk"><h3>The climb</h3><div class="climb" role="img" aria-label="'+esc(range.map(y=>y+': '+cnt(y)).join(', '))+'">'+range.map(y=>{const c=cnt(y);return '<div><span>'+(c||'')+'</span><i class="'+(c===0?'zero':allAnn(y)?'ann':c===pk?'pk':'')+'" style="height:'+(c/mx*190)+'px"></i></div>'}).join('')+'</div><div class="cyrs">'+range.map(y=>'<span>'+y+(allAnn(y)?'*':'')+'</span>').join('')+'</div>'+(range.some(allAnn)?'<p class="note" style="margin-top:8px">*Announced so far</p>':'')+'</div>':'')+
  '<div class="blk"><h3>Every stub</h3><div class="stubs">'+range.map(y=>'<div class="scol"><span class="y">'+y+(allAnn(y)?'*':'')+'</span>'+((by[y]||[]).length?by[y].map(s=>'<div class="stub'+(s.ann?' ann':'')+'"><span class="n">'+(FAV_ORDER.includes(s.f.s)?STAR:'')+'<button type="button" data-f="'+esc(s.f.s)+'">'+esc(s.f.n)+(s.f.ended?' · ended':'')+(s.host?' · host':'')+'</button></span><span class="yy">'+yy(s.y)+'</span></div>').join(''):'<div class="empty">Nothing loaded</div>')+'</div>').join('')+'</div></div>'+
  '</div>';
  $('#share').addEventListener('click',e=>{navigator.clipboard?.writeText(location.href.split('#')[0]+'#a-'+a.s).then(()=>{e.target.textContent='Link copied'},()=>{e.target.textContent='Use the address bar'})});
}

function buildFavs(){
  $('#favs').innerHTML=FAV_ORDER.map(s=>F[s]).filter(Boolean).map(f=>{
    const {rows,years}=fstats(f),c=FAV_COPY[f.s];const ld=rows.filter(r=>r.n>0);const where=[f.city,f.st].filter(Boolean).join(', ');
    const hs=years.filter(r=>r.a.h).length,k=years.filter(r=>r.a.k).length;
    const mx=Math.max(...ld.map(r=>r.n)),y0=ld[0].y,y1=ld[ld.length-1].y,yrs=[];for(let y=y0;y<=y1;y++)yrs.push(y);
    const mini=yrs.map(y=>{const r=ld.find(r=>r.y===y);if(!r)return '<div><i class="gap"></i></div>';const h=v=>(v/mx*70)+'px';return '<div title="'+y+': '+r.n+' acts"><i class="c-e" style="height:'+h(r.c.e)+'"></i><i class="c-k" style="height:'+h(r.c.k)+'"></i><i class="c-o" style="height:'+h(r.c.o)+'"></i><i class="c-h" style="height:'+h(r.c.h)+'"></i><i class="c-x" style="height:'+h(r.c.x)+'"></i></div>'}).join('');
    return '<article class="fav"><div class="best">Best for '+esc(c.best)+'</div><h3>'+STAR+esc(f.n)+'</h3>'+
    (where?'<div class="tip">'+PIN+'<span>'+esc(where)+'</span></div>':'')+
    '<p class="why">'+esc(c.why)+'</p>'+
    '<div><div class="mini" role="img" aria-label="Acts per lineup, '+y0+' to '+y1+'">'+mini+'</div><div class="minix"><span>'+y0+'</span><span>Lineups by year</span><span>'+y1+'</span></div></div>'+
    '<div class="fnums"><div><b style="color:var(--org2)">'+hs+'</b><span>headliners played it</span></div><div><b style="color:var(--olive)">'+k+'</b><span>on today\'s KCRDC 20 played it</span></div></div>'+
    (c.tip?'<div class="tip" style="color:var(--mute)"><b style="color:var(--cream)">Tip:</b> '+esc(c.tip)+'</div>':'')+
    '<a class="btn" href="#f-'+esc(f.s)+'">See the scorecard</a></article>'}).join('');
}

const TYPES=[
 ...FAV_ORDER.map(s=>({id:s,n:FAV_COPY[s].type,d:FAV_COPY[s].why,
  pick:()=>[s,...(FAV_COPY[s].also||[])].filter(x=>F[x]).map(x=>({f:F[x],why:'Abby\'s pick'}))})),
 {id:'disc',n:'The discovery junkie',d:'Most acts on today\'s KCRDC 20, 2024 to 2026.',pick:()=>rank(f=>cntRecent(f,a=>a.k),n=>n+' on the KCRDC 20')},
 {id:'big',n:'The arena-name spotter',d:'Most Established Headliners, 2024 to 2026.',pick:()=>rank(f=>cntRecent(f,a=>a.h),n=>n+' headliners')},
 {id:'og',n:'The legend chaser',d:'Most OG Trustees, 2024 to 2026.',pick:()=>rank(f=>cntRecent(f,a=>a.o),n=>n+' OGs')},
 {id:'beach',n:'The sun seeker',d:'Sun, sand and salt water.',pick:()=>Object.values(F).filter(f=>!f.ended&&/cruise|rock the coast|boots on the beach/i.test(f.n)).map(f=>({f,why:/beach/i.test(f.n)?'Beach':'Cruise'}))}
];
function cntRecent(f,test){const s=new Set();f.yrs.filter(y=>y.y>=2024&&y.y<=2026).forEach(y=>y.ids.forEach(i=>{const a=A[i];if(a&&test(a))s.add(i)}));return s.size}
function rank(score,label){return Object.values(F).filter(f=>!f.ended).map(f=>({f,n:score(f)})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n||a.f.n.localeCompare(b.f.n)).slice(0,5).map(x=>({f:x.f,why:label(x.n)}))}
function buildTypes(){
  $('#types').innerHTML=TYPES.map((t,i)=>'<button type="button" aria-pressed="'+(i===0)+'" data-t="'+t.id+'">'+esc(t.n)+'</button>').join('');
  $('#types').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;document.querySelectorAll('#types button').forEach(x=>x.setAttribute('aria-pressed',x===b));showType(b.dataset.t)});
  showType(TYPES[0].id);
}
function showType(id){const t=TYPES.find(x=>x.id===id),l=t.pick();
  $('#matchout').innerHTML='<div><h3>'+esc(t.n)+'</h3><p>'+esc(t.d)+'</p></div><ul class="mlist">'+l.map(x=>'<li><a href="#f-'+esc(x.f.s)+'">'+(FAV_ORDER.includes(x.f.s)?STAR:'')+esc(x.f.n)+'</a><span class="note">'+esc(x.why)+'</span></li>').join('')+'</ul>'}
}
