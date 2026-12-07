// Pulls your Outlaws & Overshares playlist feed into data/videos.json.
// YouTube feeds only show the latest ~15 videos, so new ones are ADDED to what's already saved.
const fs=require('fs'),path=require('path');const site=require('../site.json');const {parseFeed}=require('../lib/yt');
const out=path.join(__dirname,'..','data','videos.json');const pid=site.youtube&&site.youtube.playlistId;
(async()=>{
  if(!pid){console.log('No youtube.playlistId in site.json yet. Skipping.');return;}
  const r=await fetch('https://www.youtube.com/feeds/videos.xml?playlist_id='+pid,{headers:{'user-agent':'kcrdc-site-sync'}});
  if(!r.ok)throw new Error('YouTube feed failed: HTTP '+r.status);
  const fresh=parseFeed(await r.text());if(!fresh.length)throw new Error('YouTube feed had no videos');
  let old=[];try{old=JSON.parse(fs.readFileSync(out,'utf8')).videos||[];}catch{}
  const ids=new Set(fresh.map(v=>v.id));const videos=[...fresh,...old.filter(v=>!ids.has(v.id))];
  if(JSON.stringify(videos)===JSON.stringify(old)){console.log('No video changes.');return;}
  fs.writeFileSync(out,JSON.stringify({fetchedAt:new Date().toISOString(),videos},null,1));console.log('Saved '+videos.length+' videos.');
})().catch(e=>{console.error(e.message);process.exit(1);});
