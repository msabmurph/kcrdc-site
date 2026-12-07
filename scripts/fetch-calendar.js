// Pulls the public KCRDC Google Calendar and saves data/events.json.
// Only writes when something actually changed. On any failure it keeps the last good data.
const fs=require('fs'),path=require('path');const {parse}=require('../lib/ical');
const site=require('../site.json');const out=path.join(__dirname,'..','data','events.json');
(async()=>{
  const r=await fetch(site.links.calendarIcal,{headers:{'user-agent':'kcrdc-site-sync'}});
  if(!r.ok)throw new Error('Calendar fetch failed: HTTP '+r.status);
  const txt=await r.text();if(!txt.includes('BEGIN:VCALENDAR'))throw new Error('Response was not a calendar feed');
  const {events,warn}=parse(txt,site.timezone);warn.forEach(w=>console.warn('WARN',w));
  let old={events:[]};try{old=JSON.parse(fs.readFileSync(out,'utf8'));}catch{}
  if(JSON.stringify(old.events)===JSON.stringify(events)){console.log('No calendar changes ('+events.length+' events).');return;}
  fs.writeFileSync(out,JSON.stringify({fetchedAt:new Date().toISOString(),events},null,1));console.log('Saved '+events.length+' events.');
})().catch(e=>{console.error(e.message);process.exit(1);});
