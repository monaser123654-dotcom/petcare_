(()=>{const f=window.fetch;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const link=document.createElement('a');link.href='#/booking';link.textContent='📅 احجز ميعاد';
link.style.cssText='position:fixed;left:12px;bottom:90px;z-index:9998;background:#0f766e;color:#fff;padding:10px 14px;border-radius:24px';document.body.appendChild(link);
const vis=()=>{link.style.display=location.hash.startsWith('#/booking')?'none':''};vis();addEventListener('hashchange',vis);
function show(d){const old=document.getElementById('pc-res');old&&old.remove();
 const urgent=d.urgency==='urgent',en=document.documentElement.lang==='en',T=(a,e)=>en?e:a;
 const items=[...(d.red_flags||[]),...(d.findings||[]),...(d.values||[]).filter(v=>v.status==='low'||v.status==='high').map(v=>`${v.name}: ${v.value} ${v.unit} (${v.status==='low'?T('واطي','low'):T('عالي','high')}) ${v.range}`),...(d.meanings||[]).map(m=>m.name+': '+m.note)];
 if(!urgent&&!items.length&&d.status!=='unusable')return;
 const b=document.createElement('div');b.id='pc-res';
 b.style.cssText=`position:fixed;inset:auto 8px 8px;max-height:55vh;overflow:auto;z-index:9999;background:#fff;color:#111;border:3px solid ${urgent?'#b91c1c':'#0f766e'};border-radius:14px;padding:14px`;
 b.innerHTML=`<button style="float:inline-end">✕</button><b>${urgent?T('⚠️ حالة مستعجلة، اعرضه على دكتور حالاً','⚠️ Urgent, see a vet now'):esc(d.summary)}</b><ul>${items.map(i=>'<li>• '+esc(i)+'</li>').join('')}</ul>${urgent&&window.PC?.phone?`<a href="tel:${esc(PC.phone)}">📞 ${T('اتصل بالعيادة','Call the clinic')}</a> · `:''}<a href="#/booking">${T('احجز ميعاد','Book')}</a>`;
 b.querySelector('button').onclick=()=>b.remove();b.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>b.remove()));document.body.appendChild(b)}
window.fetch=async(...a)=>{const r=await f(...a);
 if(String(a[0]).includes('/webhook/aleef-scan')&&r.ok)r.clone().json().then(d=>{d=Array.isArray(d)?d[0]:d;
  try{d.status==='ok'?localStorage.setItem('pc-last-scan',[d.summary,d.urgency,...(d.conditions||[]).map(c=>c.name+' '+c.probability+'%')].join('\n')):localStorage.removeItem('pc-last-scan')}catch{}
  show(d)}).catch(()=>{});
 return r}})();
