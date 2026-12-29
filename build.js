// Builds the whole site into /dist. No dependencies. Run: node build.js
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=__dirname,DIST=path.join(ROOT,'dist');
const site=JSON.parse(fs.readFileSync(path.join(ROOT,'site.json'),'utf8'));
const L=site.links,TZ=site.timezone,NOW=Date.now();
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const write=(p,c)=>{const f=path.join(DIST,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,c);};
const CSSV=crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT,'public/styles.css'))).digest('hex').slice(0,8);
fs.rmSync(DIST,{recursive:true,force:true});fs.mkdirSync(DIST);fs.cpSync(path.join(ROOT,'public'),DIST,{recursive:true});

/* ---------- dates ---------- */
const dt=(ms,o)=>new Intl.DateTimeFormat('en-US',{timeZone:TZ,...o}).format(new Date(ms));
const ymd=ms=>{const[m,d,y]=dt(ms,{year:'numeric',month:'2-digit',day:'2-digit'}).split('/');return y+m+d;};
const stamp=ms=>new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g,'');

/* ---------- events ---------- */
let raw=[];try{raw=JSON.parse(fs.readFileSync(path.join(ROOT,'data/events.json'),'utf8')).events||[];}catch{}
const events=raw.map(e=>{const s=Date.parse(e.start),en=e.end?Date.parse(e.end):(e.allDay?s+864e5:s+3*36e5);
  return{...e,s,en,id:crypto.createHash('sha1').update(e.uid+e.start).digest('hex').slice(0,12)};})
  .filter(e=>e.en>NOW).sort((a,b)=>a.s-b.s);
const gcal=e=>'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(e.title)+'&dates='+(e.allDay?ymd(e.s)+'/'+ymd(e.en):stamp(e.s)+'/'+stamp(e.en))+(e.location?'&location='+encodeURIComponent(e.location):'')+(e.url?'&details='+encodeURIComponent(e.url):'');
const icsText=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
const ics=e=>['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//KCRDC//Gig Board//EN','BEGIN:VEVENT','UID:'+e.id+'@kcrdc.com','DTSTAMP:'+stamp(NOW),
  e.allDay?'DTSTART;VALUE=DATE:'+ymd(e.s)+'\r\nDTEND;VALUE=DATE:'+ymd(e.en):'DTSTART:'+stamp(e.s)+'\r\nDTEND:'+stamp(e.en),
  'SUMMARY:'+icsText(e.title),e.location&&'LOCATION:'+icsText(e.location),e.url&&'URL:'+e.url,'END:VEVENT','END:VCALENDAR'].filter(Boolean).join('\r\n')+'\r\n';
events.forEach(e=>write('ics/'+e.id+'.ics',ics(e)));

const showRow=e=>{const when=e.allDay?'All day':dt(e.s,{hour:'numeric',minute:'2-digit'})+' CT';
  const q=(e.title+' '+e.location).toLowerCase();
  return`<article class="show" id="show-${e.id}" data-start="${e.s}" data-end="${e.en}" data-q="${esc(q)}"><div class="d"><small>${dt(e.s,{weekday:'short'})}</small>${dt(e.s,{day:'numeric'})}<small>${dt(e.s,{month:'short'})}</small></div>
<div><h3>${esc(e.title)}</h3><div class="meta">${when}${e.location?' / <a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(e.location)+'">'+esc(e.location)+'</a>':''}</div>${e.description?'<p>'+esc(e.description.length>240?e.description.slice(0,237)+'...':e.description)+'</p>':''}</div>
<div class="act">${e.url?'<a class="btn" href="'+esc(e.url)+'">Details &amp; tickets</a>':''}<a class="btn o" href="${esc(gcal(e))}" aria-label="Add ${esc(e.title)} to Google Calendar">+ Google</a><a class="btn o" href="/ics/${e.id}.ics" aria-label="Download ${esc(e.title)} for Apple Calendar">+ Apple</a></div></article>`;};

/* ---------- interviews ---------- */
const ytId=u=>{const m=String(u||'').match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/)([\w-]{11})/);return m?m[1]:'';};
const md=s=>esc(s).replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,'<a href="$2">$1</a>');
const paras=b=>b.split(/\n{2,}/).filter(Boolean).map(p=>'<p>'+md(p)+'</p>').join('');
function parseMd(t){const m=t.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);if(!m)return null;const fm={links:[]};
  for(const line of m[1].split(/\r?\n/)){const i=line.indexOf(':');if(i<1)continue;const k=line.slice(0,i).trim().toLowerCase(),v=line.slice(i+1).trim();
    if(k==='link'){const[a,...b]=v.split('|');if(b.length)fm.links.push({label:a.trim(),url:b.join('|').trim()});}else fm[k]=v;}return{fm,body:m[2].trim()};}
const dir=path.join(ROOT,'content/interviews');
const mdInterviews=fs.readdirSync(dir).filter(f=>f.endsWith('.md')&&!f.startsWith('_')).map(f=>{
  const p=parseMd(fs.readFileSync(path.join(dir,f),'utf8'));if(!p||!p.fm.title){console.warn('SKIPPED (needs a title and --- header):',f);return null;}
  const yt=ytId(p.fm.youtube);return{slug:f.replace(/\.md$/,''),...p.fm,body:p.body,yt,thumb:p.fm.image||(yt?'https://i.ytimg.com/vi/'+yt+'/hqdefault.jpg':'')};})
  .filter(i=>i&&String(i.draft||'').toLowerCase()!=='yes').sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
let vids=[];try{vids=JSON.parse(fs.readFileSync(path.join(ROOT,'data/videos.json'),'utf8')).videos||[];}catch{}
const slugify=s=>s.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50);
const linkify=h=>h.replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1">$1</a>');
const haveYt=new Set(mdInterviews.filter(i=>i.yt).map(i=>i.yt));
const auto=vids.filter(v=>!haveYt.has(v.id)).map(v=>({slug:slugify(v.title)+'-'+v.id.slice(0,4).toLowerCase(),title:v.title,date:v.date,yt:v.id,thumb:'https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg',links:[],body:'',rawDesc:v.description,dek:(v.description.split('\n')[0]||'').slice(0,160)}));
const interviews=[...mdInterviews,...auto].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
const featured=interviews.find(i=>String(i.featured||'').toLowerCase()==='yes')||interviews[0];
const player=i=>i.yt?`<button class="thumb" data-yt="${i.yt}" data-title="${esc(i.title)}" aria-label="Play video: ${esc(i.title)}">${i.thumb?'<img src="'+esc(i.thumb)+'" alt="" loading="lazy">':''}</button>`:(i.thumb?`<img src="${esc(i.thumb)}" alt="${esc(i.title)}">`:'');

let merch=[];try{merch=JSON.parse(fs.readFileSync(path.join(ROOT,'content/merch.json'),'utf8'));}catch{}
/* ---------- layout ---------- */
const nav=[['/shows/','Find a Show'],['/charts/','The Charts'],['/festivals/','Festivals'],['/outlaws-and-overshares/','Outlaws & Overshares'],['/merch/','The Merch Table'],['/backporch/','Backporch'],['/about/','About']];
function page({title,desc,p,body,ld,og,ogTitle,ogSize}){const url=site.url+p,t=title?title+' | KCRDC':'KCRDC | Kansas City Red Dirt Club';
  return`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t)}</title>
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="Kansas City Red Dirt Club"><meta property="og:title" content="${esc(ogTitle||t)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${esc(og||site.url+'/logo.png')}">${ogSize?`<meta property="og:image:width" content="${ogSize[0]}"><meta property="og:image:height" content="${ogSize[1]}"><meta property="og:image:alt" content="${esc(ogTitle||t)}"><meta name="twitter:image" content="${esc(og)}">`:''}<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600&family=Archivo+Black&family=IBM+Plex+Mono:wght@500;600&family=Reenie+Beanie&display=swap"><link rel="stylesheet" href="/styles.css?v=${CSSV}">${ld?'<script type="application/ld+json">'+JSON.stringify(ld)+'</script>':''}</head><body>
<a class="skip" href="#main">Skip to content</a><header class="top"><a class="brand" href="/"><img src="/logo.png" alt="KCRDC, Kansas City Red Dirt Club" width="54" height="52"></a>
<nav aria-label="Main">${nav.map(([h,n])=>`<a href="${h}"${p===h?' aria-current="page"':''}>${esc(n)}</a>`).join('')}</nav><a class="btn or sub" href="/shows/#subscribe">Subscribe</a></header>
<main id="main">${body}</main>
<footer class="foot"><p>KCRDC is where we celebrate the music. Backporch Sound Collective is how we help keep it alive.</p><a class="btn" href="${esc(L.backporch||'/backporch/')}">Backporch Sound Collective</a></footer>
${site.legalLine?'<div class="small">'+esc(site.legalLine)+'</div>':''}<script src="/site.js" defer></script></body></html>`;}
const social=()=>[['Instagram',L.instagram],['YouTube',L.youtube],['Facebook group',L.facebook],['Spotify playlist',L.spotify]].filter(x=>x[1]).map(([n,u])=>`<a class="btn o" href="${esc(u)}">${n}</a>`).join('');
const subscribe=()=>`<section class="sub-box" id="subscribe"><h2>Stop finding out about concerts the day after they happened.</h2><p>We already did the digging. Subscribe once and upcoming independent country and roots shows land in your own calendar. Changes update on their own.</p>
<div class="row"><a class="btn" href="${esc(L.calendarGoogle)}">Google Calendar</a><a class="btn" href="${esc(L.calendarApple)}">Apple / iPhone</a></div>
<details><summary>How does this work?</summary><p><b>Google Calendar:</b> tap the button, then confirm the prompt to add the calendar. <b>iPhone or Mac:</b> tap the Apple button and choose Subscribe when Calendar opens. Either way you're following one live calendar, so new shows and changes show up automatically.</p></details></section>`;

/* ---------- charts ---------- */
let charts=null;try{charts=JSON.parse(fs.readFileSync(path.join(ROOT,'data/charts.json'),'utf8'));}catch{}
const fmtN=n=>Number(n).toLocaleString('en-US');
const fmtD=s=>s?new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'}).format(new Date(s+'T12:00:00Z')):'';
const LISTS=charts?charts.lists||{}:{},names=c=>(LISTS[c]&&LISTS[c].artists)||[];
const K20=charts&&charts.kcrdc20?charts.kcrdc20:null;
const STARRED=['Peacemaker','Medicine Stone / DiamondStone','Born & Raised','Mile 0 Fest','Caveman Music Festival'];
const PLACES={'Mile 0 Fest':'Key West, FL'};
const ul=a=>'<ul class="plain">'+a.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>';
const move=e=>e.is_new?'<span class="mv new">New</span>':(e.movement==null?'<span class="mv">First edition</span>':e.movement>0?'<span class="mv up">Up '+e.movement+'</span>':e.movement<0?'<span class="mv dn">Down '+Math.abs(e.movement)+'</span>':'<span class="mv">Holding</span>');
const kcShow=a=>{const re=new RegExp('(^|[^a-z0-9])'+a.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-z0-9]|$)');return events.find(e=>re.test(e.title.toLowerCase()));};
const kcTag=a=>{const e=kcShow(a);return e?`<a class="kcplay" href="/shows/#show-${e.id}" data-end="${e.en}">Playing KC &middot; ${dt(e.s,{month:'short',day:'numeric'})}</a>`:'';};
const T50=(charts.top50&&charts.top50.entries)||[];
const k20Rows=(list)=>list.map(e=>`<li class="k20"><span class="rk">${e.rank}</span><span class="nm"><b>${esc(e.artist)}</b>${kcTag(e.artist)}</span>${move(e)}</li>`).join('');
let nerd=null;try{nerd=JSON.parse(fs.readFileSync(path.join(ROOT,'data/nerd.json'),'utf8'));}catch{}
const BARS=[['festivals','Festivals','Lineup points. A full bar is 10 or more.'],['spotify','Spotify listeners','Where they stand among everyone ranked.'],['social','Instagram + TikTok','Where they stand among everyone ranked.'],['youtube','YouTube views','Where they stand among everyone ranked.'],['milestones','Milestone venues','Bucket-list rooms played.'],['nods','Nods','Bonus from The Ranch, CC50 and Whiskey Riff.']];
function barsSection(){
  if(!nerd||!Array.isArray(nerd.artists)||!nerd.artists.length)return'';
  const cell=(a,k,l)=>{const v=a[k];return v==null?`<div class="bc nd"><span class="bl">${l}</span><span class="bt" aria-hidden="true"></span><span class="bv">no data</span></div>`:`<div class="bc" data-k="${k}"><span class="bl">${l}</span><span class="bt" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></span><span class="bv">${Math.round(v)}</span></div>`;};
  const rows=nerd.artists.map(a=>`<li class="sr${a.rank>20?' more':''}" data-rank="${a.rank}"${BARS.map(([k])=>` data-${k}="${a[k]==null?-1:a[k]}"`).join('')}><div class="sn"><span class="rk">${a.rank}</span><b>${esc(a.artist)}</b></div><div class="sb">${BARS.map(([k,l])=>cell(a,k,l)).join('')}</div></li>`).join('');
  return`<section class="sec" id="stack"><div class="mono" style="color:var(--red)">The nerd stuff, with pictures</div><h2 class="h">How each artist stacks up</h2>
<p class="lede">The score blends all of this into one rank. Here's each piece on its own, so you can see why an artist sits where they do.</p>
<div class="prose"><p>Every bar is where an artist stands among everyone we rank, from 0 to 100. A full bar means top of the pack. These are standings, not fan counts. A gap that says "no data" means we haven't found a number yet. It's skipped, never scored as zero.</p>
<p>Festival bars work differently. They show lineup points, and 10 or more fills the bar. Newer lineups count more.</p></div>
<div class="sortbar" role="group" aria-label="Sort the bars"><span class="mono">Sort by</span><button type="button" class="sbtn on" data-sort="rank">Overall rank</button>${BARS.map(([k,l])=>`<button type="button" class="sbtn" data-sort="${k}">${l}</button>`).join('')}</div>
<ol class="stack" id="stackList">${rows}</ol>
<div class="row"><button type="button" class="btn o" id="stackMore" aria-expanded="false">Show 21 to ${nerd.artists.length}</button></div>
<p class="small0">Updated every hour with the charts. Edition: ${esc(nerd.edition||'')}.</p>
<script>(function(){var L=document.getElementById('stackList');if(!L)return;var B=document.querySelectorAll('.sbtn'),M=document.getElementById('stackMore');
function sort(k){var r=[].slice.call(L.children);r.sort(function(a,b){if(k==='rank')return a.dataset.rank-b.dataset.rank;var x=parseFloat(a.dataset[k]),y=parseFloat(b.dataset[k]);return (y-x)||(a.dataset.rank-b.dataset.rank)});r.forEach(function(n){L.appendChild(n)});[].forEach.call(B,function(b){b.classList.toggle('on',b.dataset.sort===k)});L.dataset.sort=k;[].forEach.call(L.querySelectorAll('.bc'),function(c){c.classList.toggle('hot',c.dataset.k===k)});}
[].forEach.call(B,function(b){b.addEventListener('click',function(){sort(b.dataset.sort)})});
M.addEventListener('click',function(){var o=L.classList.toggle('all');M.setAttribute('aria-expanded',o);M.textContent=o?'Show the top 20 only':'Show 21 to ${nerd.artists.length}'});})();</script></section>`;
}
function chartsPage(){
  if(!K20||!K20.entries||!K20.entries.length)return`<section class="sec"><div class="mono" style="color:var(--red)">The Charts</div><h1 class="big">The KCRDC 20</h1><div class="empty">The first edition is on its way. Check back soon.</div></section>`;
  const fest=(charts.festivals||[]).reduce((m,f)=>{const key=f.name.startsWith('Hwy 30')?'Hwy 30':f.name;(m[key]=m[key]||[]).push(f);return m;},{});
  const ENDED=['Hwy 30'],frank=k=>k==='Mile 0 Fest'?0:STARRED.includes(k)?1:ENDED.includes(k)?3:2;
  const festRows=Object.keys(fest).sort((a,b)=>frank(a)-frank(b)||a.localeCompare(b)).map(k=>{const fs_=fest[k],main=fs_.find(f=>f.name===k)||fs_[0],extra=fs_.filter(f=>f!==main);
    const place=main.city?main.city+', '+main.state:(PLACES[k]||'');
    const years=main.years+(extra.length?', plus the '+extra.map(x=>x.years+' '+x.name.replace(k,'').trim()+(x.city?' ('+x.city+', '+x.state+')':'')).join(', '):'');
    const star=STARRED.includes(k),MON=['January','February','March','April','May','June','July','August','September','October','November','December'],when=main.month?MON[main.month-1]:'';
    return`<tr${star?' class="fav"':''}><th scope="row">${star?'<span class="star" aria-label="Abby\'s pick">&#9733;</span> ':''}${esc(k)}${ENDED.includes(k)?' <span class="ended">No longer running</span>':''}</th><td>${esc(place)}</td><td>${esc(when)}</td><td>${esc(years)}</td></tr>`;}).join('');
  const nFest=Object.keys(fest).length,nLine=(charts.festivals||[]).reduce((s,f)=>s+f.lineups,0);
  const fw=charts.festival_workers||[],fwin=charts.festival_window||{},fmx=Math.max(1,...fw.map(r=>r.posters)),rl=charts.rising_listeners||[],ry=charts.rising_youtube||[],mx=Math.max(1,...rl.map(r=>r.listeners));
  const lDates=[...new Set(rl.map(r=>fmtD(r.date)))].join(' and '),yDate=ry[0]?fmtD(ry[0].date):'';
  const mapRow=(n,w,on,air,off)=>`<tr${off?' class="off"':''}><th scope="row">${n}</th><td>${w}</td><td class="${off?'no':'yes'}">${on}</td></tr>`;
  return`
<section class="sec chart-mast"><div class="mono">kcrdc.com/charts / ${esc(K20.edition)}</div><h1 class="big">The Charts</h1><p class="lede">What Red Dirt is playing, who's climbing, and who you need to hear before everybody else does.</p>
<div class="genres"><b>What belongs here</b><ul class="gchips"><li>Red Dirt</li><li>Texas Country</li><li>Americana</li><li>Outlaw</li><li>Honky Tonk</li><li>Gruntry and Shred Dirt</li><li class="no"><s>Pop country</s></li></ul><p>Anything but pop country.</p></div>
<nav class="jump" aria-label="On this page"><a href="#k20">The KCRDC 20</a><a href="#how">How we built it</a><a href="#start">Start here</a><a href="#made-it">Already made it</a><a href="#circuit">Festival circuit</a><a href="#festivals">Festivals</a><a href="#youtube">YouTube</a></nav></section>

<section class="sec" id="k20"><div class="two"><div><div class="mono" style="color:var(--red)">${esc(fmtD(K20.edition_date))}</div><h2 class="h">The KCRDC 20</h2>
<p class="lede">The artists to get to know. Some are on their way to being known all over the world. For now, they're climbing.</p>
<p>Household-name headliners and the OGs who built this scene sit this one out. <a href="#made-it">Here's why.</a></p>
<p class="small0">This is our first edition and it's open for feedback. Think somebody should climb, drop, or be on here at all?</p><div class="row"><a class="btn or" href="/charts/feedback/">Make the case</a></div></div>
<div><ol class="k20list">${k20Rows(K20.entries)}</ol>${T50.length>20?'<a class="t50link" href="/charts/top-50/">See the expanded Top 50 &rarr;</a>':''}</div></div></section>

<section class="sec dark" id="how"><div class="two"><div><div class="mono" style="color:var(--orange)">The logic</div><h2 class="h">How we built this list</h2><p class="h3 or">Need a new band? These are rising.</p></div>
<div class="prose"><p>The KCRDC 20 answers one question: <b>who should I be listening to?</b> It's for non-mainstream, yet damn good music.</p>
<p>Spotify listeners and festival lineups carry the most weight. YouTube views, milestone venues, a little social following and a few media and social nods round it out.</p>
<p>When an artist becomes a name everybody knows, they move up to Known Headliners. Not a snub. A promotion.</p>
<div class="row"><a class="btn or" href="/charts/how-we-built-it/">Here's the nerd stuff. Read about the logic &rarr;</a></div></div></div></section>

<section class="sec" id="start"><div class="mono" style="color:var(--red)">Still climbing. Still on the KCRDC 20.</div><h2 class="h">Start Here</h2><p class="lede">The artists we'd hand you if you ask where to start.</p>
<div class="lists">
<div class="lc" style="border-color:var(--orange)"><h3>Catching Fire 5</h3><p>The streaming numbers haven't caught up yet. The chatter has. They're blowing up on social and landing on next year's festival posters. That's the stuff data won't show you.</p>${ul(names('catching_fire_5'))}</div>
<div class="lc" style="border-color:var(--red)"><h3>Women's Corner</h3><p>Women writing and playing some of the best music in the genre. Radio doesn't always give them the spins. We will.</p>${ul(names('womens_corner'))}</div>
<div class="lc" style="border-color:var(--olive)"><h3>Get 'Em Before the Big Stage</h3><p>Get 'em while they're hot. They're about to graduate from the KCRDC 20 to Known Headliner. See them in a small room now, before they're playing arenas.</p>${ul(names('before_the_big_stage'))}</div>
<div class="lc" style="border-color:var(--black)"><h3>Abby's Picks</h3><p>Artists I can't shut up about right now. Just my picks. No boost, no ranking, just good music.</p>${ul(charts.abbys_picks||[])}</div></div></section>

${ry.length?`<section class="sec dark" id="youtube"><div class="mono" style="color:var(--orange)">On our radar</div><h2 class="h">Rising on YouTube</h2><p class="lede">Turns out the music video didn't die with MTV. These artists are showing some impressive YouTube numbers but aren't in the top 20.</p>
<div class="yt">${ry.map(r=>`<a class="ytc" href="https://www.youtube.com/results?search_query=${encodeURIComponent(r.artist)}" target="_blank" rel="noopener"><h3>${esc(r.artist)}</h3><p class="mono">${fmtN(r.subscribers)} subscribers</p><p class="mono dim">${fmtN(r.views)} total views</p><p class="mono go">Watch on YouTube &rarr;</p></a>`).join('')}</div>
<p class="small0">Data from YouTube, checked ${esc(yDate)}.</p></section>`:''}

${fw.length?`<section class="sec" id="circuit"><div class="mono" style="color:var(--red)">On every poster</div><h2 class="h">Hardest Working on the Festival Circuit</h2><p class="lede">You've seen them on every lineup. Go see them live.</p>
<p>None of them are in the KCRDC 20. They're too busy playing. Ranked by how many festival posters they're on from ${esc(fwin.from)} to ${esc(fwin.to)}.</p>
<div class="scroll"><table class="tbl"><thead><tr><th scope="col">#</th><th scope="col">Artist</th><th scope="col">Festival posters</th><th scope="col">Different festivals</th><th scope="col"><span class="vh">Scale</span></th></tr></thead><tbody>${fw.map((r,i)=>`<tr><td class="num">${i+1}</td><th scope="row">${esc(r.artist)}${kcTag(r.artist)}</th><td class="num">${r.posters}</td><td class="num">${r.festivals}</td><td class="barc"><span class="bar" style="width:${Math.max(3,Math.round(r.posters/fmx*100))}%"></span></td></tr>`).join('')}</tbody></table></div>
<p class="small0">Counted from the <a href="#festivals">festival lineups listed below</a>.</p></section>`:''}

<section class="sec" id="festivals"><div class="mono" style="color:var(--red)">Festivals on file</div><h2 class="h">The lineups we've counted</h2><p class="lede">${nFest} festivals. ${nLine} lineups. Newer lineups count more toward the KCRDC 20.</p>
<div class="scroll"><table class="tbl fest"><thead><tr><th scope="col">Festival</th><th scope="col">Where</th><th scope="col">When</th><th scope="col">Years included</th></tr></thead><tbody>${festRows}</tbody></table></div>
<p class="mono" style="margin-top:12px"><span class="star">&#9733;</span> Abby's picks</p>
<div class="ask"><div><h3>Missing a poster? Send it.</h3><p>See a festival or a year that's not here? Send us the band poster and we'll add it. All the help is welcome, and appreciated.</p></div><a class="btn" href="${esc(L.instagram)}">DM us on Instagram</a></div></section>

<section class="sec"><div class="mono" style="color:var(--red)">How it fits together</div><h2 class="h">Every artist lands somewhere</h2>
<div class="scroll"><table class="tbl map"><thead><tr><th scope="col">List</th><th scope="col">Who's on it</th><th scope="col">On the KCRDC 20?</th></tr></thead><tbody>
${mapRow('The KCRDC 20','Artists on the climb, ranked','This is it','If they get spins')}${mapRow('Catching Fire 5','Buzz the numbers can\'t see yet','Yes, can rank','If they get spins')}${mapRow("Women's Corner","Women making some of the genre's best music",'Yes, can rank','If they get spins')}${mapRow("Get 'Em Before the Big Stage",'Next up for headliner status','Yes, can rank','If they get spins')}${mapRow("Abby's Picks","Artists Abby can't stop playing",'Yes, can rank. No boost','If they get spins')}${mapRow('Known Headliners','Household names. Famous now.','No. Sits out','Yes',1)}${mapRow('OG Trustees','Built the scene. Here first.','No. Sits out','Yes',1)}
</tbody></table></div></section>

<section class="sec dark" id="made-it"><div class="mono" style="color:var(--orange)">Why they're not on the KCRDC 20</div><h2 class="h">Already made it</h2><p class="lede">The KCRDC 20 is for artists on the climb. These folks already got there, so they sit it out. Not a snub. A promotion.</p>
<div class="lists two-up"><div class="lc" style="border-color:var(--orange)"><div class="mono" style="color:var(--orange)">Here first</div><h3>OG Trustees</h3><p>The ones who built this scene from way back. Red Dirt doesn't exist without them, and everybody on our list owes them a beer.</p>${ul(names('og_trustees'))}
<div class="lc" style="border-color:var(--cream)"><div class="mono">Famous now</div><h3>Known Headliners</h3><p>Big today. If somebody who only listens to the radio knows them, they're here. Go see them anyway.</p>${ul(names('established_headliners'))}</div></div></div></section>

<section class="sec ss" id="songstats"><div class="mono" style="color:var(--red)">Who makes this possible</div>
<div class="ss-logo"><img src="/img/songstats-icon.png" alt="" width="84" height="84"><img src="/img/songstats-wordmark-black.svg" alt="Songstats" class="ss-word"></div>
<h2 class="h">Big thanks to Songstats</h2>
<p class="lede">Songstats gave our nonprofit discounted access to Spotify data and went out of their way to help us build this. The listener and follower numbers behind the KCRDC 20 are a lot better because of them.</p>
<div class="row"><a class="btn" href="https://songstats.com">Check out Songstats</a></div></section>
<section class="sec"><div class="mono" style="color:var(--red)">Credit where it's due</div><h2 class="h">Everyone else who makes this possible</h2><p class="lede">Every number on this page comes from somebody else's hard work. We credit and link every one of them.</p>
<div class="lists"><div class="lc" style="border-color:var(--black)"><h3>YouTube</h3><p>Channel views, through the YouTube Data API.</p><div class="mono" style="color:var(--red)">Live</div></div>
<div class="lc" style="border-color:var(--black)"><h3>The festivals</h3><p>Official lineups and posters, including the ones fans send in.</p><div class="mono" style="color:var(--red)">Live</div></div>
<div class="lc" style="border-color:var(--black)"><h3>Media and social nods</h3><p><a href="https://countrycentral.com/cc50/">Country Central CC50</a>, <a href="https://www.whiskeyriff.com/2026/12/02/35-new-country-songs-that-need-to-be-on-your-radar-december-2026/">Whiskey Riff</a> Under The Radar and the <a href="https://www.959theranch.com/">95.9 The Ranch</a> Top 12.</p><div class="mono" style="color:var(--red)">Live</div></div></div></section>

<section class="sec dark pl" id="playlist"><div class="mono" style="color:var(--orange)">Abby's playlist</div><h2 class="h">Red Dirt Morning Motivation</h2>
<div class="pl-grid"><a class="pl-cover" href="https://open.spotify.com/playlist/6ALfk41LyezcTCFpVJ1Gvc"><img src="/img/red-dirt-morning-motivation.jpg" alt="Red Dirt Morning Motivation playlist cover: the KCRDC Kansas City Red Dirt Club logo on a blue gradient" width="900" height="890" loading="lazy"></a>
<div class="prose"><p class="lede">This curated playlist isn't necessarily a top 20. It's music with momentum. Driving beats, instrumental jams, rhythmic energy and buildups. Music researchers call the amount of musical activity happening over time <i>event density</i>.</p>
<p>There's a difference between emotionally uplifting music and physically energizing music.</p>
<p>Introducing someone to new music is an art. DJing is an alchemy of grooves, and knowing your audience is just as important as knowing your music.</p>
<p>If you're trying to get your friends hooked on Red Dirt while everyone's having beers and enjoying themselves&hellip; maybe save the emotionally devastating acoustic ballad for another night.</p>
<p>Did you unconsciously tap your foot, nod your head or drum on your steering wheel?</p>
<p class="h3 or">Yessssss. That's the shit we're after. LFG!</p>
<p class="h3">Crack a beer. Crank it up. Spread the Dirt.</p></div></div>
<div class="row"><a class="btn or" href="https://open.spotify.com/playlist/6ALfk41LyezcTCFpVJ1Gvc">&#127911; Listen on Spotify</a></div></section>
<section class="sec srcs" id="sources"><div class="mono" style="color:var(--red)">Receipts</div><h2 class="h">The lists we used</h2>
<div class="lists"><div class="lc" style="border-color:var(--black)"><h3>Whiskey Riff: New Country Songs That Need To Be On Your Radar</h3><p>Their monthly under-the-radar picks. We count the last four.</p><ul class="plain srcl">
<li><a href="https://www.whiskeyriff.com/2026/12/02/35-new-country-songs-that-need-to-be-on-your-radar-december-2026/">December 2026</a></li>
<li><a href="https://www.whiskeyriff.com/2026/11/02/35-new-country-songs-that-need-to-be-on-your-radar-november-2026/">November 2026</a></li>
<li><a href="https://www.whiskeyriff.com/?p=653795">October 2026</a></li>
<li><a href="https://www.whiskeyriff.com/2026/09/07/35-new-country-songs-that-need-to-be-on-your-radar-september-2026/">September 2026</a></li></ul></div>
<div class="lc" style="border-color:var(--black)"><h3>Country Central CC50</h3><p>The fan-voted chart. Where they rank sets the points.</p><ul class="plain srcl"><li><a href="https://countrycentral.com/cc50/">See the CC50</a></li></ul></div>
<div class="lc" style="border-color:var(--black)"><h3>95.9 The Ranch Top 12</h3><p>The station's weekly Top 12, posted on their socials.</p><ul class="plain srcl"><li><a href="https://www.959theranch.com/">95.9 The Ranch</a></li></ul></div></div></section>`;}
write('charts/how-we-built-it/index.html',page({title:'How we built the KCRDC 20',desc:'The nerd stuff: how the KCRDC 20 is scored, who is in the running, and why radio is not part of it yet.',p:'/charts/how-we-built-it/',og:site.url+'/img/og-kcrdc-top-20.png',ogSize:[1200,630],ogTitle:'How we built the KCRDC Top 20',body:`
<section class="sec dark" id="logic"><div class="two"><div><div class="mono" style="color:var(--orange)"><a href="/charts/" style="color:inherit">The Charts</a> / The nerd stuff</div><h1 class="h">How we built this list</h1><p class="h3 or">Need a new band? These are rising.</p></div>
<div class="prose"><p>The KCRDC 20 answers one question: <b>who should I be listening to?</b></p>
<p>It's for non-mainstream, yet damn good music. The artists we want to put in front of the Red Dirt community and say, need a new band? Start here.</p>
<p>Here's the test. If I send somebody a Kaitlin Butts song and they say "never heard of her," she's not a headliner yet. But from everything we're seeing, she'll be a household name soon. That's exactly who this list is for.</p>
<p>The OGs and Known Headliners aren't ranked, and that's on purpose. They're your guide to the staples. People who've loved this genre for years already know their music. If you're new, start there. The KCRDC 20 is for the ones still climbing.</p>
<p>When an artist becomes a name everybody knows, they move up to Known Headliners. That's the goal. Not a snub. A promotion.</p>
<h3 class="mono" style="margin-top:28px;color:var(--orange)">What goes into the score</h3>
<table class="tbl wt"><thead><tr><th scope="col">Signal</th><th scope="col">Points</th></tr></thead><tbody>
<tr><th scope="row">Spotify monthly listeners</th><td>30</td></tr><tr><th scope="row">Festival lineups</th><td>25</td></tr><tr><th scope="row">Milestone venues (Red Rocks, the Ryman, the Opry, Cain's Ballroom, Gruene Hall, Billy Bob's Texas, RodeoHouston)</th><td>10</td></tr>
<tr><th scope="row">YouTube views</th><td>15</td></tr><tr><th scope="row">Instagram and TikTok followers</th><td>10</td></tr><tr><th scope="row">Media and social nods (<a href="https://www.959theranch.com/">95.9 The Ranch</a> Top 12, <a href="https://countrycentral.com/cc50/">Country Central CC50</a>, <a href="https://www.whiskeyriff.com/2026/12/02/35-new-country-songs-that-need-to-be-on-your-radar-december-2026/">Whiskey Riff</a> Under The Radar)</th><td>10</td></tr></tbody></table>
<p>Spotify listeners count a little more than festivals, because listeners are fans actually playing the music. But festivals are where truly up-and-coming artists get found, and listeners follow once fans discover an act at a festival or on social media. Newer lineups count more, and lineups before 2022 don't add to the score. They still count toward who's in the running. A gig that got canceled doesn't count, and neither does a one-night festival side-show that isn't a real act. Nods only add, so an artist with no nod loses nothing. Missing data is skipped, never scored as zero.</p>
<p><b>Why social counts so little:</b> followers show who's popular, not who fans are actually listening to. Somebody can have a huge following because they're funny or good looking. That doesn't mean anyone is playing their songs. Listeners follow the music, so we don't pre-reward popularity. That's also why YouTube subscribers are out and YouTube views, which are actual plays, are in.</p>
<p><b>Who's in the running:</b> artists on 2 or more festival lineups from past years, anyone on a 2026 or 2027 lineup just once, anyone on The Ranch Top 12, plus a few we pin by hand because they don't play festivals anymore. Once you're in, you stay in. If an artist has no Spotify number of their own yet, we use the one from Songstats.</p>
<div class="radio"><div class="mono" style="color:var(--orange)">Radio spins. Coming soon.</div><p>Radio charts only count songs that get sent to stations and fingerprinted. No single sent out, no spins counted. So a band can sell out rooms and land on every festival poster without ever touching a radio chart. Radio will count here as soon as chart services grant our nonprofit permission. We've asked CDX TRACtion and the American Country Music Chart.</p></div></div></div><div class="row" style="margin-top:32px"><a class="btn or" href="/charts/">&larr; Back to the charts</a><a class="btn" href="/charts/feedback/">Make the case</a></div></section>${barsSection()}`}));
write('charts/top-50/index.html',page({title:'The Expanded Top 50',desc:'The KCRDC 20 plus the next 30: Red Dirt, Texas Country, Americana, Outlaw and Honky Tonk artists close to the top 20.',p:'/charts/top-50/',og:site.url+'/img/og-kcrdc-top-20.png',ogSize:[1200,630],ogTitle:'KCRDC Expanded Top 50',body:`
<section class="sec chart-mast"><div class="mono"><a href="/charts/" style="color:inherit">KCRDC.com/charts</a> / ${esc(K20?K20.edition:'')}</div><h1 class="big">The Top 50</h1>
<p class="lede">The KCRDC 20, plus the next 30. These artists are close. Same math, same rules. They just fell outside the top 20 this time.</p></section>
<section class="sec"><div class="t50">
<h2 class="h">The KCRDC 20</h2><ol class="k20list">${k20Rows(T50.filter(e=>e.rank<=20))}</ol>
<h2 class="h t50h">Just outside the 20</h2><ol class="k20list" start="21">${k20Rows(T50.filter(e=>e.rank>20))}</ol>
<div class="row"><a class="btn" href="/charts/#how">How we built it</a><a class="btn or" href="/charts/feedback/">Make the case</a></div></div></section>`}));
write('charts/index.html',page({title:'The Charts',desc:'The KCRDC 20: the Red Dirt, Texas Country, Americana, Outlaw and Honky Tonk artists to get to know, ranked on festivals, listeners, YouTube views, a little social following and milestone venues.',p:'/charts/',og:site.url+'/img/og-kcrdc-top-20.png',ogSize:[1200,630],ogTitle:'KCRDC Top 20',body:chartsPage()}));

/* ---------- fan feedback ---------- */
const FB_API=site.supabase&&site.supabase.url?site.supabase.url+'/functions/v1/kcrdc-feedback':'';
write('charts/feedback/index.html',page({title:'Make the case',desc:'Vote KCRDC 20 artists up or down, or tell us who we are missing. One vote per artist, per email.',p:'/charts/feedback/',body:`
<section class="sec chart-mast"><div class="mono">The Charts / Fan feedback</div><h1 class="big">Make the case.</h1><p class="lede">Somebody deserves to climb. Somebody's riding too high. Somebody's missing entirely. Tell us who.</p></section>
<div class="fblane"><span>Red Dirt</span><span>Texas Country</span><span>Americana</span><span>Outlaw</span><span>Honky Tonk</span><span>Appalachian</span><span>Southern roots rock</span><span>Gruntry and Shred Dirt</span><span><s>Pop country</s></span></div>
<div data-feedback data-api="${esc(FB_API)}" data-extra="${esc(JSON.stringify({kh:names('established_headliners'),og:names('og_trustees')}))}">
<section class="sec"><div class="fbgrid">
<div>
<form id="fb-form" class="fbform" novalidate>
<fieldset><legend>What's your move?</legend><div class="fbmoves">
<input type="radio" name="fb-move" id="fb-up" value="up" checked><label for="fb-up"><b>&#8593;</b> Move them up</label>
<input type="radio" name="fb-move" id="fb-down" value="down"><label for="fb-down"><b>&#8595;</b> Move them down</label>
<input type="radio" name="fb-move" id="fb-missing" value="missing"><label for="fb-missing"><b>+</b> Someone's missing</label>
</div></fieldset>
<fieldset id="fb-pick"><label class="fblb" for="fb-find">Pick the artist</label><p class="fbhint">Every artist on our lists. Type to narrow it down. Known Headliners and OGs are in here too, labeled. They're Red Dirt through and through, they just don't rank on the KCRDC 20.</p>
<input type="search" id="fb-find" placeholder="Start typing a name" autocomplete="off">
<select id="fb-artist" size="8" aria-label="Artists" aria-describedby="fb-note"></select><p class="fbhint" id="fb-count" aria-live="polite">Loading the list...</p><p class="fbnote" id="fb-note" aria-live="polite" hidden></p></fieldset>
<fieldset id="fb-new" hidden><label class="fblb" for="fb-name">Who are we missing?</label><p class="fbhint">Not in the dropdown? Good. That's what this is for. Just the artist or band name.</p>
<input type="text" id="fb-name" maxlength="80" placeholder="Artist or band name"></fieldset>
<fieldset><label class="fblb" for="fb-email">Your email</label><p class="fbhint"><b>One vote per artist, per email.</b> Got opinions on more than one? Send another. Your email gets scrambled before it's saved, so we never see it and we can't email you.</p>
<input type="email" id="fb-email" maxlength="254" autocomplete="email" required placeholder="you@example.com"></fieldset>
<div class="vh" aria-hidden="true"><label for="fb-website">Leave this empty</label><input type="text" id="fb-website" tabindex="-1" autocomplete="off"></div>
<button type="submit" class="btn or" id="fb-send">Send it</button><p class="fberr" id="fb-err" role="alert"></p>
</form>
<div class="fbform fbdone" id="fb-done" hidden tabindex="-1"><h2>Got it.</h2><p id="fb-done-msg"></p><p>Every case gets read. Got another artist on your mind? Go again.</p>
<div class="row"><button type="button" class="btn" id="fb-again">Make another case</button><a class="btn o" href="#fb-board">See what everyone said</a></div></div>
</div>
<div class="prose fbwhy"><h2 class="h">So what is Red Dirt, anyway?</h2>
<p>Honest answer: nobody really knows. There's no rulebook, no committee, no official stamp. Ask ten people and you'll get eleven answers and at least one argument in a parking lot.</p>
<p>So here's where we draw our line.</p>
<h3>In the lane</h3><p>Red Dirt. Texas Country. Americana. Outlaw. Honky Tonk. Appalachian. Southern rock with real roots in it, the stuff we call Gruntry and Shred Dirt. The sound has to come from the roots. That matters more than the label.</p>
<h3>Not in the lane</h3><p>Pop country. A pop song in a cowboy hat is still a pop song.</p><p>Mainstream, too. They get plenty of love from people who don't know better music exists. Do we love Lainey Wilson and Chris Stapleton? Sure. But they're known all over the world, and corporate labels and the Nashville machine already butter their bread.</p>
<h3>Why you can't vote on some big names</h3><p>The KCRDC 20 is for artists who aren't already all over the radio. Known Headliners and the OGs who built this scene are in the dropdown so you can see they count. They have their own lists on <a href="/charts/#made-it">The Charts</a>, so they don't take a seat from the next ones coming up.</p>
<p class="fbpull">Most important: we want the bands that aren't on the radio every hour to get some love.</p>
<h3>How your vote counts</h3><p>It doesn't move the chart on its own. It tells us where to look. A good case gets our attention. Complaining about it won't.</p></div>
</div></section>
<section class="sec dark" id="fb-board"><div class="mono" style="color:var(--orange)">Live from the crowd</div><h2 class="h">What the crowd says</h2><p class="lede">Every vote and every suggestion, as they come in.</p>
<div class="fbcols"><div><h3 class="fbh">Up or down</h3><div id="fb-votes"><p class="fbempty">Loading...</p></div></div>
<div><h3 class="fbh">Who people say we're missing</h3><div id="fb-suggs"><p class="fbempty">Loading...</p></div></div></div></section>
</div><script src="/feedback.js" defer></script>`}));

/* ---------- pages ---------- */
const next=events.slice(0,6);
write('index.html',page({desc:'Kansas City Red Dirt Club: independent Red Dirt, Americana, outlaw country and roots shows, artist interviews and community.',p:'/',body:`
<section class="mast"><div><div class="mono">Kansas City / Red Dirt / Americana / Outlaw</div><h1>Good music. Questionable stories.</h1><p>For the people who plan their vacations around a tour schedule. Find the shows, meet the people behind the music, bring a friend.</p>
<div class="row"><a class="btn" href="/shows/">Find a show</a><a class="btn o" href="/shows/#subscribe">Subscribe to the calendar</a></div></div>
${featured?`<a class="tile" href="/outlaws-and-overshares/${featured.slug}/">${featured.thumb?'<img src="'+esc(featured.thumb)+'" alt="">':''}<div class="mono">Outlaws &amp; Overshares</div><h2>${esc(featured.title)}</h2></a>`:`<a class="tile" href="/outlaws-and-overshares/"><div class="mono">Outlaws &amp; Overshares</div><h2>Meet the personalities behind the music.</h2></a>`}</section>
${featured?`<section class="sec"><div class="feature"><div>${player(featured)}</div><div><div class="mono" style="color:var(--red)">Outlaws &amp; Overshares${featured.artist?' / '+esc(featured.artist):''}</div><h2 style="margin-top:10px">${esc(featured.title)}</h2>${featured.quote?'<div class="quote">&ldquo;'+esc(featured.quote)+'&rdquo;</div>':''}${featured.dek?'<p class="lede">'+esc(featured.dek)+'</p>':''}<div class="row"><a class="btn" href="/outlaws-and-overshares/${featured.slug}/">Read &amp; watch</a><a class="btn o" href="/outlaws-and-overshares/">All interviews</a></div></div></div></section>`:''}
<section class="sec" data-shows><h2>The Gig Board</h2><p class="lede">Curated, not comprehensive. Independent country, Red Dirt, Americana and roots in and around Kansas City.</p>
${next.length?'<div class="board">'+next.map(showRow).join('')+'</div><div class="row"><a class="btn" href="/shows/">See every show</a></div>':'<div class="empty">Nothing on the calendar right now. Subscribe and new shows will find you.</div>'}</section>
${K20&&K20.entries&&K20.entries.length?`<section class="sec"><div class="mono" style="color:var(--red)">The Charts / ${esc(K20.edition)}</div><h2>The KCRDC 20</h2><p class="lede">The artists to get to know. For now, they're climbing.</p><ol class="k20list">${k20Rows(K20.entries.slice(0,5))}</ol><div class="row"><a class="btn" href="/charts/">See all 20 and how we built it</a><a class="btn o" href="/charts/feedback/">Make the case</a></div></section>`:''}
<section class="sec">${subscribe()}</section>
<section class="split"><div><h2>Your next favorite artist probably isn't on the radio.</h2><div class="links row">${social()}</div></div><div class="olive">${merch[0]?'<a href="'+esc(L.bonfire)+'"><img class="mi" src="'+esc(merch[0].image)+'" alt="'+esc(merch[0].alt)+'" loading="lazy"></a>':''}<h2>Good shirts. Better cause.</h2><p style="font-weight:600">${esc(site.merchLine)}</p><div class="row"><a class="btn" href="${esc(L.bonfire)}">Shop the merch table</a></div></div></section>`}));

write('shows/index.html',page({title:'Find a Show',desc:'Independent country, Red Dirt, Americana and roots shows around Kansas City. Subscribe to the calendar.',p:'/shows/',
 ld:events.length?events.slice(0,50).map(e=>({'@context':'https://schema.org','@type':'Event',name:e.title,startDate:new Date(e.s).toISOString(),...(e.location?{location:{'@type':'Place',name:e.location}}:{}),...(e.url?{url:e.url}:{})})):null,
 body:`<section class="sec" data-shows><div class="mono" style="color:var(--red)">Find a show</div><h1 style="font-size:clamp(44px,8vw,104px);margin-top:10px">The Gig Board</h1><p class="lede">Every show we've dug up, in order. Times are Central.</p>
<div class="chips" role="group" aria-label="Filter shows"><button data-filter="all" aria-pressed="true">All upcoming</button><button data-filter="wk" aria-pressed="false">This weekend</button><button data-filter="30" aria-pressed="false">Next 30 days</button><input data-search type="search" placeholder="Search artist or venue" aria-label="Search artist or venue"></div>
${events.length?'<div class="board">'+events.map((e,i)=>(i===0||dt(e.s,{month:'long',year:'numeric'})!==dt(events[i-1].s,{month:'long',year:'numeric'})?'<h2 class="month" data-month>'+dt(e.s,{month:'long',year:'numeric'})+'</h2>':'')+showRow(e)).join('')+'</div>':'<div class="empty">Nothing on the calendar right now. Subscribe and new shows will find you.</div>'}
<div class="empty" data-nomatch hidden>No shows match that. Try a different filter, or <a href="${esc(L.calendarGoogle)}">open the full calendar</a>.</div>${subscribe()}
<p class="small" style="padding-left:0">Know about a show we missed? <a href="${esc(L.instagram)}">Tell us on Instagram.</a></p></section>`}));

write('outlaws-and-overshares/index.html',page({title:'Outlaws & Overshares',desc:'Original artist interviews from KCRDC. Funny, unconventional and a little inappropriate.',p:'/outlaws-and-overshares/',body:`
<section class="sec"><div class="mono" style="color:var(--red)">KCRDC original series</div><h1 style="font-size:clamp(44px,8vw,104px);margin-top:10px">Outlaws &amp; Overshares</h1><p class="lede">Good music. Questionable stories. Meet the personalities behind the music.</p>
${interviews.length?'<div class="cards">'+interviews.map(i=>`<a class="card" href="/outlaws-and-overshares/${i.slug}/">${i.thumb?'<img src="'+esc(i.thumb)+'" alt="" loading="lazy">':''}<div><div class="mono">${esc(i.artist||'')}</div><h3>${esc(i.title)}</h3></div></a>`).join('')+'</div>':`<div class="empty">The archive is filling up. Watch on <a href="${esc(L.youtube)}">YouTube</a> in the meantime.</div>`}</section>`}));
interviews.forEach(i=>write(`outlaws-and-overshares/${i.slug}/index.html`,page({title:i.title,desc:i.dek||i.title,p:`/outlaws-and-overshares/${i.slug}/`,og:i.thumb||undefined,
 ld:i.yt?{'@context':'https://schema.org','@type':'VideoObject',name:i.title,description:i.dek||i.title,thumbnailUrl:i.thumb,uploadDate:i.date,embedUrl:'https://www.youtube.com/embed/'+i.yt}:null,
 body:`<section class="sec"><div class="mono" style="color:var(--red)">Outlaws &amp; Overshares${i.artist?' / '+esc(i.artist):''}${i.date?' / '+esc(i.date):''}</div><h1 style="font-size:clamp(40px,7vw,96px);margin:10px 0 24px">${esc(i.title)}</h1>${player(i)}
${i.quote?'<div class="quote">&ldquo;'+esc(i.quote)+'&rdquo;</div>':''}${i.dek?'<p class="lede">'+esc(i.dek)+'</p>':''}<div class="prose" style="margin-top:20px">${paras(i.body)}${i.rawDesc?linkify(esc(i.rawDesc.slice(0,900))).split(/\n{2,}/).map(p=>'<p>'+p.replace(/\n/g,'<br>')+'</p>').join(''):''}</div>
${i.links.length?'<div class="links row">'+i.links.map(l=>`<a class="btn o" href="${esc(l.url)}">${esc(l.label)}</a>`).join('')+'</div>':''}<div class="row"><a class="btn" href="/outlaws-and-overshares/">More interviews</a></div></section>`})));

const HIRE_URL='https://backporchsoundcollective.com/#/artists';
const hireBand=`<section class="sec" style="background:var(--orange);color:var(--black)"><div class="mono">Book local</div><h2 style="margin-top:10px">Want to hire a local band that plays Red Dirt?</h2><p class="lede">Skip the guesswork. Browse the Backporch artist directory and find Kansas City artists ready to play your show, party or event.</p><div class="row"><a class="btn" href="${HIRE_URL}">Browse the artist directory</a></div></section>`;
write('about/index.html',page({title:'About',desc:'Meet Abby Murphy, the Kansas City founder behind Kansas City Red Dirt Club and Backporch Sound Collective.',p:'/about/',body:`
<section class="sec"><div class="mono" style="color:var(--red)">About</div><h1 style="font-size:clamp(44px,8vw,104px);margin-top:10px">Hi, I'm Abby.</h1><p class="lede">I run Kansas City Red Dirt Club and Backporch Sound Collective, the Kansas City nonprofit behind it. KCRDC is where we celebrate the music. Backporch is how we help keep it alive.</p><p class="prose">Your next favorite artist probably isn't on the radio. This site is here to help you find them, find a show and back the venues and people behind Kansas City independent music.</p></section>
<section class="sec"><div class="mono" style="color:var(--red)">Start here</div><h2 style="margin-top:10px">Find your way around.</h2>
<ul class="prose" style="margin-top:18px;line-height:1.9"><li><a href="/shows/"><b>Find a Show</b></a>: what's on in Kansas City</li><li><a href="/charts/"><b>The Charts</b></a>: what Red Dirt is playing and who's climbing</li><li><a href="/festivals/"><b>Festivals</b></a>: who's playing where</li><li><a href="/outlaws-and-overshares/"><b>Outlaws &amp; Overshares</b></a>: artist interviews</li><li><a href="/merch/"><b>The Merch Table</b></a>: good shirts, better cause</li><li><a href="/backporch/"><b>Backporch</b></a>: the nonprofit behind KCRDC</li></ul>
<div class="links row" style="margin-top:22px">${social()}</div></section>
${hireBand}`}));
write('merch/index.html',page({title:'The Merch Table',desc:site.merchLine,p:'/merch/',body:`
<section class="sec"><div class="mono" style="color:var(--red)">The merch table</div><h1 style="font-size:clamp(44px,8vw,104px);margin-top:10px">Good shirts. Better cause.</h1><p class="lede">${esc(site.merchLine)}</p><div class="row"><a class="btn" href="${esc(L.bonfire)}">Shop the merch table</a></div>
${merch.length?'<div class="merch">'+merch.map(m=>'<a href="'+esc(L.bonfire)+'"><img src="'+esc(m.image)+'" alt="'+esc(m.alt)+'" loading="lazy"><span class="mono">'+esc(m.caption)+'</span></a>').join('')+'</div>':''}
<p class="prose">Wear the scene. Support the people behind it. Buying a shirt is a purchase, not a donation.</p></section>`}));
write('backporch/index.html',page({title:'Backporch Sound Collective',desc:'Backporch Sound Collective is the Kansas City nonprofit behind KCRDC. We help independent artists on the road and the businesses that back independent music.',p:'/backporch/',body:`
<section class="sec" style="background:var(--red);color:var(--cream)"><div class="mono">The nonprofit behind KCRDC</div><h1 style="font-size:clamp(44px,8vw,104px);margin-top:10px">Backporch Sound Collective</h1><p class="lede">KCRDC is where we celebrate the music. Backporch Sound Collective is how we help keep it alive. A Kansas City nonprofit supporting independent artists, venues and festivals.</p>
<div class="row">${L.backporch?'<a class="btn o" style="color:var(--cream);border-color:var(--cream)" href="'+esc(L.backporch)+'">Visit Backporch</a>':''}</div></section>
<section class="sec"><div class="mono" style="color:var(--red)">Helping artists on the road</div><h2 style="margin-top:10px">Make Kansas City their favorite stop.</h2>
<div class="prose" style="margin-top:18px"><p class="lede">Touring independent is a grind. Long drives, small rooms, thin margins.</p><p>Backporch helps artists get seen in Kansas City. We amplify their shows, tell their stories and team up with the people who make a good night happen.</p><p>Our goal is simple. Make this city so good to visit that we're on every tour schedule, and our favorite venues are the first ones booked.</p></div></section>
${hireBand}
<section class="sec"><div class="mono" style="color:var(--red)">Businesses that keep independent music alive</div><h2 style="margin-top:10px">Feed an artist. Fuel the scene.</h2>
<div class="prose" style="margin-top:18px"><p class="lede">Venues and festivals can't do it alone. Neither can we.</p><p>We're looking for restaurants that feed artists before shows, and for businesses that offer discounts to musicians rolling through Kansas City.</p></div>
<div class="partner"><div class="mono">Our partner</div><h3>Westport IV</h3><p>Offering discounts to touring artists who need a boost after long drives and little downtime.</p></div>
<div class="row"><a class="btn" href="${esc(L.instagram)}">Partner with us</a></div><p class="small" style="padding-left:0">DM us on Instagram. Tell us who you are and what you can offer.</p></section>
<section class="sec" style="background:var(--orange)"><div class="mono">Stickers and magnets</div><h2 style="margin-top:10px">Donate. Get a sticker or a magnet. Your pick.</h2>
<p class="lede">Every donation gets one. Any amount. It's the fastest way to get your hands on one, and it helps keep the music alive.</p>
<p class="prose" style="margin-top:14px">Magnets come with a QR code. Scan it and show us where yours ended up.</p>
${L.donate?'<div class="row"><a class="btn" href="'+esc(L.donate)+'">Donate, pick your swag</a></div>':''}</section>`}));
/* ---------- festival hub ---------- */
// Data: data/festivals.json (hourly from Supabase public.kcrdc_festivals_page). Page: content/festivals.html + public/festivals.css/js.
// Awards (data/awards.json) only ship once wins are checked against official listings; without the file the trophy case stays hidden.
let festBody='';try{festBody=fs.readFileSync(path.join(ROOT,'content/festivals.html'),'utf8');}catch{}
if(festBody&&fs.existsSync(path.join(ROOT,'data/festivals.json'))){
  fs.mkdirSync(path.join(DIST,'festivals/data'),{recursive:true});
  fs.copyFileSync(path.join(ROOT,'data/festivals.json'),path.join(DIST,'festivals/data/festivals.json'));
  if(fs.existsSync(path.join(ROOT,'data/awards.json')))fs.copyFileSync(path.join(ROOT,'data/awards.json'),path.join(DIST,'festivals/data/awards.json'));
  const FV=crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT,'public/festivals.css'))+fs.readFileSync(path.join(ROOT,'public/festivals.js'))).digest('hex').slice(0,8);
  write('festivals/index.html',page({title:'Festivals',desc:'Find your festival. Abby\'s five favorites, lineups year by year, and every festival stub for the artists in Red Dirt, Texas Country, Americana and Outlaw.',p:'/festivals/',
    body:'<link rel="stylesheet" href="/festivals.css?v='+FV+'">'+festBody+'<script src="/festivals.js?v='+FV+'" defer></script>'}));
}

write('404.html',page({title:'Not found',desc:'Page not found.',p:'/404.html',body:`<section class="sec"><h1 style="font-size:clamp(44px,8vw,104px)">Wrong stage.</h1><p class="lede">That page isn't here.</p><div class="row"><a class="btn" href="/">Back to the front</a><a class="btn o" href="/shows/">Find a show</a></div></section>`}));

const urls=['/','/shows/','/charts/','/festivals/','/charts/top-50/','/charts/how-we-built-it/','/charts/feedback/','/outlaws-and-overshares/','/merch/','/backporch/','/about/',...interviews.map(i=>`/outlaws-and-overshares/${i.slug}/`)];
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>`<url><loc>${site.url}${u}</loc></url>`).join('')+'</urlset>');
console.log(`Built ${urls.length+1} pages, ${events.length} upcoming shows, ${interviews.length} interviews.`);
