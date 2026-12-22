// Pulls the "how each artist stacks up" bars for the logic page into data/nerd.json.
// Standings only (0 to 100 per signal). No raw follower, listener or view counts.
// Uses the public (publishable) key. If anything goes wrong, the last good data stays in place.
const fs=require('fs'),path=require('path');const site=require('../site.json');
const out=path.join(__dirname,'..','data','nerd.json');const sb=site.supabase||{};
(async()=>{
  if(!sb.url||!sb.key){console.log('No supabase settings in site.json. Skipping bars.');return;}
  const r=await fetch(sb.url+'/rest/v1/rpc/kcrdc_nerd_bars',{method:'POST',headers:{apikey:sb.key,'content-type':'application/json'},body:'{}'});
  if(!r.ok)throw new Error('Bars feed failed: HTTP '+r.status+' '+(await r.text()).slice(0,200));
  const d=await r.json();
  if(!d||!Array.isArray(d.artists)||!d.artists.length)throw new Error('Bars feed came back empty. Keeping the last good data.');
  let old={};try{old=JSON.parse(fs.readFileSync(out,'utf8'));}catch{}
  const strip=o=>{const c={...o};delete c.generated_at;return JSON.stringify(c);};
  if(strip(d)===strip(old)){console.log('No bar changes.');return;}
  const clean={...d};delete clean.generated_at;
  fs.writeFileSync(out,JSON.stringify(clean,null,1));console.log('Saved bars: '+d.artists.length+' artists');
})().catch(e=>{console.error(e.message);process.exit(1);});
