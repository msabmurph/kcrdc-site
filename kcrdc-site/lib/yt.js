// Reads a YouTube playlist/channel RSS feed. No API key needed.
const dec=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&amp;/g,'&');
function parseFeed(xml){return[...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m=>{const e=m[1],g=re=>{const x=e.match(re);return x?dec(x[1].trim()):'';};
  return{id:g(/<yt:videoId>([^<]+)</),title:g(/<media:title>([\s\S]*?)<\/media:title>/)||g(/<title>([\s\S]*?)<\/title>/),date:g(/<published>([^<]+)</).slice(0,10),description:g(/<media:description>([\s\S]*?)<\/media:description>/)};}).filter(v=>v.id&&v.title);}
module.exports={parseFeed};
