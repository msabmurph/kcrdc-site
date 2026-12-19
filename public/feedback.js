// KCRDC 20 fan feedback. Talks to the kcrdc-feedback edge function.
// GET  -> { artists:[{id,name}], votes:[{artist_id,up,down}], suggestions:[{name,count}] }
// POST -> { email, artist_id, vote: 1|-1 }  or  { email, suggestion }
(()=>{
const root=document.querySelector('[data-feedback]');if(!root)return;
const API=root.dataset.api;
const $=s=>root.querySelector(s);
const sortKey=n=>n.toLowerCase().replace(/^the\s+/,'');
let artists=[],byId={};
let extra={kh:[],og:[]};try{extra=JSON.parse(root.dataset.extra||'{}');}catch(_){}
const GROUPS=[['pool','In the running for the KCRDC 20'],['kh','Known Headliners (not ranked)'],['og','OG Trustees (not ranked)']];
const NOTE={kh:n=>`${n} is one of our Known Headliners. Red Dirt through and through, just already famous, so they don't rank on the KCRDC 20.`,og:n=>`${n} is an OG Trustee. They built this scene, so they sit out the KCRDC 20. Find them on The Charts.`};

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function renderList(){
  const q=$('#fb-find').value.trim().toLowerCase(),sel=$('#fb-artist'),keep=sel.value;
  const list=q?artists.filter(a=>a.name.toLowerCase().includes(q)):artists;
  sel.textContent='';
  for(const[g,label]of GROUPS){const items=list.filter(a=>a.group===g);if(!items.length)continue;
    const og=document.createElement('optgroup');og.label=label;
    for(const a of items){const o=document.createElement('option');o.value=a.id;o.textContent=a.name;og.appendChild(o);}
    sel.appendChild(og);}
  if(keep&&list.some(a=>String(a.id)===keep))sel.value=keep;
  const n=list.filter(a=>a.group==='pool').length;
  const k=list.length-n;
  $('#fb-count').textContent=list.length?(n?`${n} in the running${k?`, plus ${k} Known Headliners and OGs`:''}`:`${k} Known Headliners and OGs. Nobody in the running by that name.`):`Nobody by that name. Pick "Someone's missing" and add them.`;
  showNote();
}

function renderBoard(d){
  const v=(d.votes||[]).filter(x=>byId[x.artist_id]).map(x=>({...x,name:byId[x.artist_id]}))
    .sort((a,b)=>(b.up+b.down)-(a.up+a.down)||sortKey(a.name).localeCompare(sortKey(b.name)));
  $('#fb-votes').innerHTML=v.length?v.slice(0,50).map(x=>{const t=x.up+x.down,p=t?Math.round(x.up/t*100):0;
    return`<div class="fbv"><span class="n">${esc(x.name)}</span><span class="t"><span class="u">&#8593; ${x.up}</span><span class="d">&#8595; ${x.down}</span></span><span class="fbbar" aria-hidden="true"><i style="width:${p}%"></i></span></div>`;}).join('')
    :'<p class="fbempty">No votes yet. Go first.</p>';
  const s=d.suggestions||[];
  $('#fb-suggs').innerHTML=s.length?s.map(x=>`<div class="fbs">${esc(x.name)}<span>${x.count} ${x.count===1?'person':'people'}</span></div>`).join('')
    :'<p class="fbempty">Nobody\'s been suggested yet. Who are we missing?</p>';
}

async function load(){
  try{
    const r=await fetch(API,{headers:{accept:'application/json'}});if(!r.ok)throw 0;
    const d=await r.json();
    const pool=(d.artists||[]).map(a=>({id:String(a.id),name:a.name,group:'pool'}));
    byId=Object.fromEntries(pool.map(a=>[a.id,a.name]));
    const seen=new Set(pool.map(a=>a.name.toLowerCase()));
    const more=[];for(const g of['kh','og'])(extra[g]||[]).forEach((nm,i)=>{if(!seen.has(nm.toLowerCase())){seen.add(nm.toLowerCase());more.push({id:g+'-'+i,name:nm,group:g});}});
    artists=[...pool,...more].sort((a,b)=>sortKey(a.name).localeCompare(sortKey(b.name)));
    renderList();renderBoard(d);
  }catch(e){
    $('#fb-count').textContent='Couldn\'t load the list right now. Refresh in a minute.';
    $('#fb-votes').innerHTML=$('#fb-suggs').innerHTML='<p class="fbempty">Couldn\'t load the board right now.</p>';
  }
}

const picked=()=>artists.find(a=>a.id===$('#fb-artist').value);
function showNote(){const a=picked(),el=$('#fb-note');if(a&&a.group!=='pool'){el.textContent=NOTE[a.group](a.name);el.hidden=false;}else{el.hidden=true;el.textContent='';}}
$('#fb-artist').addEventListener('change',showNote);
const move=()=>root.querySelector('input[name=fb-move]:checked').value;
function setMove(){const m=move();$('#fb-pick').hidden=m==='missing';$('#fb-new').hidden=m!=='missing';$('#fb-err').textContent='';}
root.querySelectorAll('input[name=fb-move]').forEach(r=>r.addEventListener('change',setMove));
$('#fb-find').addEventListener('input',renderList);

$('#fb-form').addEventListener('submit',async e=>{
  e.preventDefault();
  const err=$('#fb-err'),btn=$('#fb-send'),m=move(),email=$('#fb-email').value.trim();
  err.textContent='';
  const body={email,website:$('#fb-website').value};
  if(m==='missing'){
    const n=$('#fb-name').value.trim();
    if(n.length<2){err.textContent='Tell us who we\'re missing.';$('#fb-name').focus();return;}
    body.suggestion=n;
  }else{
    const a=picked();
    if(!a){err.textContent='Pick an artist from the list.';$('#fb-find').focus();return;}
    if(a.group!=='pool'){err.textContent=`${a.name} doesn't rank on the KCRDC 20, so there's nothing to vote on. Pick someone in the running.`;return;}
    body.artist_id=Number(a.id);body.vote=m==='up'?1:-1;
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){err.textContent='Add a real email so we can keep it to one vote per artist.';$('#fb-email').focus();return;}
  btn.disabled=true;btn.textContent='Sending...';
  try{
    const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    let d={};try{d=await r.json();}catch(_){}
    if(!d.ok)throw new Error(d.message||'That didn\'t go through. Try again in a minute.');
    $('#fb-done-msg').textContent=d.message||'Got it.';
    $('#fb-form').hidden=true;$('#fb-done').hidden=false;$('#fb-done').focus();
    load();
  }catch(x){err.textContent=x.message;}
  finally{btn.disabled=false;btn.textContent='Send it';}
});

$('#fb-again').addEventListener('click',()=>{
  const email=$('#fb-email').value;$('#fb-form').reset();$('#fb-email').value=email;
  $('#fb-find').value='';renderList();setMove();
  $('#fb-done').hidden=true;$('#fb-form').hidden=false;$('#fb-up').focus();
});

setMove();load();
})();
