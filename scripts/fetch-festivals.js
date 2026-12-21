// Pulls the public KCRDC festival hub feed from Supabase into data/festivals.json.
// Uses the public (publishable) key. The feed only returns what the festival page shows.
// If anything goes wrong, the last good data stays in place.
const fs=require('fs'),path=require('path');const site=require('../site.json');
const out=path.join(__dirname,'..','data','festivals.json');const sb=site.supabase||{};
(async()=>{
  if(!sb.url||!sb.key){console.log('No supabase settings in site.json. Skipping festivals.');return;}
  const r=await fetch(sb.url+'/rest/v1/rpc/kcrdc_festivals_page',{method:'POST',headers:{apikey:sb.key,'content-type':'application/json'},body:'{}'});
  if(!r.ok)throw new Error('Festival feed failed: HTTP '+r.status+' '+(await r.text()).slice(0,200));
  const d=await r.json();
  if(!d||!Array.isArray(d.festivals)||d.festivals.length<10||!Array.isArray(d.artists)||d.artists.length<100)throw new Error('Festival feed looks empty. Keeping the last good data.');
  let old={};try{old=JSON.parse(fs.readFileSync(out,'utf8'));}catch{}
  const strip=o=>{const c={...o};delete c.as_of;return JSON.stringify(c);};
  if(strip(d)===strip(old)){console.log('No festival changes.');return;}
  fs.writeFileSync(out,JSON.stringify(d));console.log('Saved festivals: '+d.festivals.length+' festivals, '+d.artists.length+' artists');
})().catch(e=>{console.error(e.message);process.exit(1);});
