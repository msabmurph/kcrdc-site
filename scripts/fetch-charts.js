// Pulls the public KCRDC charts feed from Supabase into data/charts.json.
// Uses the public (publishable) key. The feed only returns what the charts page shows.
// If anything goes wrong, the last good data stays in place.
const fs=require('fs'),path=require('path');const site=require('../site.json');
const out=path.join(__dirname,'..','data','charts.json');const sb=site.supabase||{};
(async()=>{
  if(!sb.url||!sb.key){console.log('No supabase settings in site.json. Skipping charts.');return;}
  const r=await fetch(sb.url+'/rest/v1/rpc/kcrdc_charts_page',{method:'POST',headers:{apikey:sb.key,'content-type':'application/json'},body:'{}'});
  if(!r.ok)throw new Error('Charts feed failed: HTTP '+r.status+' '+(await r.text()).slice(0,200));
  const d=await r.json();
  if(!d||!d.kcrdc20||!Array.isArray(d.kcrdc20.entries)||!d.kcrdc20.entries.length)throw new Error('Charts feed came back empty. Keeping the last good data.');
  let old={};try{old=JSON.parse(fs.readFileSync(out,'utf8'));}catch{}
  try{const r2=await fetch(sb.url+'/rest/v1/rpc/kcrdc_top50_public',{method:'POST',headers:{apikey:sb.key,'content-type':'application/json'},body:'{}'});
    const t=r2.ok?await r2.json():null;d.top50=(t&&Array.isArray(t.entries)&&t.entries.length)?t:old.top50;}catch{d.top50=old.top50;}
  const strip=o=>{const c={...o};delete c.generated_at;return JSON.stringify(c);};
  if(strip(d)===strip(old)){console.log('No chart changes.');return;}
  fs.writeFileSync(out,JSON.stringify(d,null,1));console.log('Saved charts: '+d.kcrdc20.edition);
})().catch(e=>{console.error(e.message);process.exit(1);});
