// Builds the whole site into /dist. No dependencies. Run: node build.js
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=__dirname,DIST=path.join(ROOT,'dist');
const site=JSON.parse(fs.readFileSync(path.join(ROOT,'site.json'),'utf8'));
const L=site.links,TZ=site.timezone,NOW=Date.now();
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const write=(p,c)=>{const f=path.join(DIST,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,c);};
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
  return`<article class="show" data-start="${e.s}" data-end="${e.en}" data-q="${esc(q)}"><div class="d"><small>${dt(e.s,{weekday:'short'})}</small>${dt(e.s,{day:'numeric'})}<small>${dt(e.s,{month:'short'})}</small></div>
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
const nav=[['/shows/','Find a Show'],['/outlaws-and-overshares/','Outlaws & Overshares'],['/community/','Community'],['/merch/','The Merch Table'],['/backporch/','Backporch']];
function page({title,desc,p,body,ld,og}){const url=site.url+p,t=title?title+' | KCRDC':'KCRDC | Kansas City Red Dirt Club';
  return`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t)}</title>
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="Kansas City Red Dirt Club"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${esc(og||site.url+'/logo.png')}"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600&family=Archivo+Black&family=IBM+Plex+Mono:wght@500;600&family=Reenie+Beanie&display=swap"><link rel="stylesheet" href="/styles.css">${ld?'<script type="application/ld+json">'+JSON.stringify(ld)+'</script>':''}</head><body>
<a class="skip" href="#main">Skip to content</a><header class="top"><a class="brand" href="/"><img src="/logo.png" alt="KCRDC, Kansas City Red Dirt Club" width="54" height="52"></a>
<nav aria-label="Main">${nav.map(([h,n])=>`<a href="${h}"${p===h?' aria-current="page"':''}>${esc(n)}</a>`).join('')}</nav><a class="btn or sub" href="/shows/#subscribe">Subscribe</a></header>
<main id="main">${body}</main>
<footer class="foot"><p>KCRDC is where we celebrate the music. Backporch Sound Collective is how we help keep it alive.</p><a class="btn" href="${esc(L.backporch||'/backporch/')}">Backporch Sound Collective</a></footer>
${site.legalLine?'<div class="small">'+esc(site.legalLine)+'</div>':''}<script src="/site.js" defer></script></body></html>`;}
const social=()=>[['Instagram',L.instagram],['YouTube',L.youtube],['Facebook group',L.facebook],['Spotify playlist',L.spotify]].filter(x=>x[1]).map(([n,u])=>`<a class="btn o" href="${esc(u)}">${n}</a>`).join('');
const subscribe=()=>`<section class="sub-box" id="subscribe"><h2>Stop finding out about concerts the day after they happened.</h2><p>We already did the digging. Subscribe once and upcoming independent country and roots shows land in your own calendar. Changes update on their own.</p>
<div class="row"><a class="btn" href="${esc(L.calendarGoogle)}">Google Calendar</a><a class="btn" href="${esc(L.calendarApple)}">Apple / iPhone</a></div>
<details><summary>How does this work?</summary><p><b>Google Calendar:</b> tap the button, then confirm the prompt to add the calendar. <b>iPhone or Mac:</b> tap the Apple button and choose Subscribe when Calendar opens. Either way you're following one live calendar, so new shows and changes show up automatically.</p></details></section>`;

/* ---------- pages ---------- */
const next=events.slice(0,6);
write('index.html',page({desc:'Kansas City Red Dirt Club: independent Red Dirt, Americana, outlaw country and roots shows, artist interviews and community.',p:'/',body:`
<section class="mast"><div><div class="mono">Kansas City / Red Dirt / Americana / Outlaw</div><h1>Good music. Questionable stories.</h1><p>For the people who plan their vacations around a tour schedule. Find the shows, meet the people behind the music, bring a friend.</p>
<div class="row"><a class="btn" href="/shows/">Find a show</a><a class="btn o" href="/shows/#subscribe">Subscribe to the calendar</a></div></div>
${featured?`<a class="tile" href="/outlaws-and-overshares/${featured.slug}/">${featured.thumb?'<img src="'+esc(featured.thumb)+'" alt="">':''}<div class="mono">Outlaws &amp; Overshares</div><h2>${esc(featured.title)}</h2></a>`:`<a class="tile" href="/outlaws-and-overshares/"><div class="mono">Outlaws &amp; Overshares</div><h2>Meet the personalities behind the music.</h2></a>`}</section>
${featured?`<section class="sec"><div class="feature"><div>${player(featured)}</div><div><div class="mono" style="color:var(--red)">Outlaws &amp; Overshares${featured.artist?' / '+esc(featured.artist):''}</div><h2 style="margin-top:10px">${esc(featured.title)}</h2>${featured.quote?'<div class="quote">&ldquo;'+esc(featured.quote)+'&rdquo;</div>':''}${featured.dek?'<p class="lede">'+esc(featured.dek)+'</p>':''}<div class="row"><a class="btn" href="/outlaws-and-overshares/${featured.slug}/">Read &amp; watch</a><a class="btn o" href="/outlaws-and-overshares/">All interviews</a></div></div></div></section>`:''}
<section class="sec" data-shows><h2>The Gig Board</h2><p class="lede">Curated, not comprehensive. Independent country, Red Dirt, Americana and roots in and around Kansas City.</p>
${next.length?'<div class="board">'+next.map(showRow).join('')+'</div><div class="row"><a class="btn" href="/shows/">See every show</a></div>':'<div class="empty">Nothing on the calendar right now. Subscribe and new shows will find you.</div>'}</section>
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

write('community/index.html',page({title:'Community',desc:'Find concert buddies, discover new music and support the venues and people behind Kansas City independent music.',p:'/community/',body:`
<section class="sec"><div class="mono" style="color:var(--red)">The community</div><h1 style="font-size:clamp(44px,8vw,104px);margin-top:10px">Come for the music. Stay for the people.</h1><p class="lede">Find a concert buddy, share a recommendation, back your local venues. Your next favorite artist probably isn't on the radio.</p><div class="links row">${social()}</div></section>`}));
write('merch/index.html',page({title:'The Merch Table',desc:site.merchLine,p:'/merch/',body:`
<section class="sec"><div class="mono" style="color:var(--red)">The merch table</div><h1 style="font-size:clamp(44px,8vw,104px);margin-top:10px">Good shirts. Better cause.</h1><p class="lede">${esc(site.merchLine)}</p><div class="row"><a class="btn" href="${esc(L.bonfire)}">Shop the merch table</a></div>
${merch.length?'<div class="merch">'+merch.map(m=>'<a href="'+esc(L.bonfire)+'"><img src="'+esc(m.image)+'" alt="'+esc(m.alt)+'" loading="lazy"><span class="mono">'+esc(m.caption)+'</span></a>').join('')+'</div>':''}
<p class="prose">Wear the scene. Support the people behind it. Buying a shirt is a purchase, not a donation.</p></section>`}));
write('backporch/index.html',page({title:'Backporch Sound Collective',desc:'Backporch Sound Collective is the Kansas City nonprofit behind KCRDC, supporting independent artists, venues and festivals.',p:'/backporch/',body:`
<section class="sec" style="background:var(--red);color:var(--cream)"><div class="mono">The nonprofit behind KCRDC</div><h1 style="font-size:clamp(44px,8vw,104px);margin-top:10px">Backporch Sound Collective</h1><p class="lede">KCRDC is where we celebrate the music. Backporch Sound Collective is how we help keep it alive. A Kansas City nonprofit supporting independent artists, venues and festivals.</p>
<div class="row">${L.backporch?'<a class="btn o" style="color:var(--cream);border-color:var(--cream)" href="'+esc(L.backporch)+'">Visit Backporch</a>':''}${L.donate?'<a class="btn or" href="'+esc(L.donate)+'">Donate</a>':''}</div></section>`}));
write('404.html',page({title:'Not found',desc:'Page not found.',p:'/404.html',body:`<section class="sec"><h1 style="font-size:clamp(44px,8vw,104px)">Wrong stage.</h1><p class="lede">That page isn't here.</p><div class="row"><a class="btn" href="/">Back to the front</a><a class="btn o" href="/shows/">Find a show</a></div></section>`}));

const urls=['/','/shows/','/outlaws-and-overshares/','/community/','/merch/','/backporch/',...interviews.map(i=>`/outlaws-and-overshares/${i.slug}/`)];
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>`<url><loc>${site.url}${u}</loc></url>`).join('')+'</urlset>');
console.log(`Built ${urls.length+1} pages, ${events.length} upcoming shows, ${interviews.length} interviews.`);
