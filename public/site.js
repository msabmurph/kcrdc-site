(()=>{
const $=(s,r=document)=>[...r.querySelectorAll(s)];
document.addEventListener('click',e=>{const b=e.target.closest('[data-yt]');if(!b)return;
  const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+b.dataset.yt+'?autoplay=1&rel=0';
  f.title=b.dataset.title||'Video';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;b.replaceWith(f);});
const list=document.querySelector('[data-shows]');if(!list)return;
const now=Date.now(),ch=(ms,o)=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',...o}).format(new Date(ms));
const rows=$('[data-start]',list),heads=$('[data-month]',list),st={f:'all',q:''};
const wk=ms=>{if(ms-now>7*864e5)return false;const d=ch(ms,{weekday:'short'}),h=+ch(ms,{hour:'numeric',hour12:false})%24;return d==='Sat'||d==='Sun'||(d==='Fri'&&h>=16);};
function apply(){let n=0;rows.forEach(r=>{const s=+r.dataset.start,e=+r.dataset.end;let ok=e>now;
  if(ok&&st.f==='wk')ok=wk(s);if(ok&&st.f==='30')ok=s-now<=30*864e5;if(ok&&st.q)ok=r.dataset.q.includes(st.q);r.hidden=!ok;if(ok)n++;});
  heads.forEach(h=>{let el=h.nextElementSibling,any=false;while(el&&!el.hasAttribute('data-month')){if(el.hasAttribute('data-start')&&!el.hidden)any=true;el=el.nextElementSibling;}h.hidden=!any;});
  const em=document.querySelector('[data-nomatch]');if(em)em.hidden=n>0||!rows.length;}
$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{st.f=b.dataset.filter;$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',x===b));apply();}));
const q=document.querySelector('[data-search]');if(q)q.addEventListener('input',()=>{st.q=q.value.trim().toLowerCase();apply();});
apply();
})();
document.querySelectorAll('.kcplay[data-end]').forEach(function(el){if(+el.dataset.end<Date.now())el.remove();});
