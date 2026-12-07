// Tiny, dependency-free iCal reader. Handles single events, all-day events,
// UTC and TZID times, cancelled events. Does NOT expand repeating (RRULE) events.
function splitLine(l){let q=false;for(let i=0;i<l.length;i++){const c=l[i];if(c==='"')q=!q;else if(c===':'&&!q)return[l.slice(0,i),l.slice(i+1)];}return[l,''];}
function prop(l){const[left,val]=splitLine(l);const p=left.split(';');const params={};for(const x of p.slice(1)){const[k,v]=x.split('=');params[k.toUpperCase()]=(v||'').replace(/"/g,'');}return{name:p[0].toUpperCase(),params,val};}
const unesc=s=>s.replace(/\\n/gi,'\n').replace(/\\([,;\\])/g,'$1');
function offsetMs(ms,tz){const f=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});const p={};for(const x of f.formatToParts(new Date(ms)))p[x.type]=x.value;return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second)-ms;}
function zoned(y,mo,d,h,mi,s,tz){const g=Date.UTC(y,mo-1,d,h,mi,s);let u=g-offsetMs(g,tz);u=g-offsetMs(u,tz);return u;}
function date(p,def){const m=p.val.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?$/);if(!m)return null;const[y,mo,d]=[+m[1],+m[2],+m[3]];
  if(m[4]===undefined)return{allDay:true,ms:zoned(y,mo,d,0,0,0,def)};
  const[h,mi,s]=[+m[4],+m[5],+m[6]];if(m[7])return{allDay:false,ms:Date.UTC(y,mo-1,d,h,mi,s)};
  let tz=p.params.TZID||def;try{return{allDay:false,ms:zoned(y,mo,d,h,mi,s,tz)};}catch{return{allDay:false,ms:zoned(y,mo,d,h,mi,s,def)};}}
function firstUrl(t){if(!t)return'';const h=t.match(/href=["'](https?:\/\/[^"']+)["']/i);if(h)return h[1];const b=t.match(/https?:\/\/[^\s<>"')]+/);return b?b[0].replace(/[.,;]+$/,''):'';}
function clean(t){return(t||'').replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,' ').replace(/https?:\/\/[^\s]+/g,'').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n').trim();}
function parse(text,tz='America/Chicago'){
  const lines=text.replace(/\r?\n[ \t]/g,'').split(/\r?\n/);const out=[];let ev=null,alarm=0,warn=[];
  for(const l of lines){if(!l)continue;
    if(l==='BEGIN:VEVENT'){ev={};continue;}
    if(l==='BEGIN:VALARM'){alarm++;continue;} if(l==='END:VALARM'){alarm--;continue;}
    if(l==='END:VEVENT'){if(ev)out.push(ev);ev=null;continue;}
    if(!ev||alarm)continue;const p=prop(l);
    if(p.name==='DTSTART')ev.s=date(p,tz);else if(p.name==='DTEND')ev.e=date(p,tz);
    else if(p.name==='SUMMARY')ev.title=unesc(p.val);else if(p.name==='LOCATION')ev.location=unesc(p.val);
    else if(p.name==='DESCRIPTION')ev.desc=unesc(p.val);else if(p.name==='UID')ev.uid=p.val;
    else if(p.name==='STATUS')ev.status=p.val.toUpperCase();else if(p.name==='URL')ev.urlProp=p.val;
    else if(p.name==='RRULE')ev.rrule=true;}
  const events=[];
  for(const e of out){if(!e.s||!e.title||e.status==='CANCELLED')continue;if(e.rrule)warn.push(`Repeating event not expanded: ${e.title}`);
    const url=e.urlProp||firstUrl(e.desc);
    events.push({uid:e.uid||e.title+e.s.ms,title:e.title.trim(),start:new Date(e.s.ms).toISOString(),end:e.e?new Date(e.e.ms).toISOString():null,
      allDay:e.s.allDay,location:(e.location||'').trim(),description:clean(e.desc),url});}
  events.sort((a,b)=>a.start.localeCompare(b.start));return{events,warn};}
module.exports={parse};
