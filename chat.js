(()=>{
const URL_=PC.chat||'https://n8n.srv2239911.hstgr.cloud/webhook/petcare-book';
if(!PC.url||!PC.key)return;
const box=document.createElement('section');
box.innerHTML='<h3>احجز بالكلام</h3><div id="log"></div><input id="msg" placeholder="مثلاً: عايز كشف لمشمش بكرة العصر"><button id="send">إرسال</button><div id="card"></div>';
document.getElementById('app').after(box);
const history=[];
const say=(who,t)=>{const p=document.createElement('p');p.textContent=who+': '+t;$('log').appendChild(p)};
// المواعيد الفاضية لـ 7 أيام: {iso, label}
async function freeSlots(){
 const out=[];
 for(let i=0;i<7;i++){
  const noon=new Date(today()+'T12:00Z');noon.setUTCDate(noon.getUTCDate()+i);
  if(noon.getUTCDay()===5)continue;
  const d=noon.toISOString().slice(0,10);
  const busy=ok(await db.rpc('taken',{d})).map(x=>+new Date(x));
  const off=new Intl.DateTimeFormat('en',{timeZone:'Africa/Cairo',timeZoneName:'longOffset'}).formatToParts(noon).find(p=>p.type==='timeZoneName').value.slice(3);
  for(let m=600;m<=1170;m+=30){const t=String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),x=new Date(d+'T'+t+off);
   if(x>new Date()&&!busy.includes(+x))out.push({iso:x.toISOString(),label:noon.toLocaleDateString('ar-EG',{weekday:'long',timeZone:'UTC'})+' '+d+' '+t})}
 }
 return out;
}
$('send').onclick=async()=>{
 const message=$('msg').value.trim();if(!message)return;
 const {data:{session}}=await db.auth.getSession();
 if(!session)return say('المساعد','سجل دخول الأول.');
 $('send').disabled=true;$('card').textContent='';say('أنت',message);$('msg').value='';
 try{
  const pets=ok(await db.from('pets').select('id,name,species').eq('owner',session.user.id));
  const slots=await freeSlots();
  const r=await fetch(URL_,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:session.access_token,message,history:history.slice(-8),pets,slots,today:today()})});
  if(!r.ok)throw 0;
  const d=await r.json();
  say('المساعد',d.reply);history.push({user:message,assistant:d.reply});
  const b=d.booking,pet=b&&pets.find(p=>p.id===b.pet_id),slot=b&&slots.find(s=>s.iso===b.starts_at);
  if(pet&&slot){
   $('card').innerHTML=`<p><b>${esc(b.service)} - ${esc(pet.name)}<br>${esc(slot.label)}</b></p><input id="cph" type="tel" placeholder="رقم الموبايل"><button id="yes">تأكيد الحجز</button>`;
   $('cph').value=session.user.user_metadata.phone||'';
   $('yes').onclick=async()=>{
    if(!$('cph').value.trim())return alert('اكتب رقم الموبايل');
    $('yes').disabled=true;
    const {error}=await db.from('appointments').insert({pet_id:pet.id,service:b.service,starts_at:slot.iso,phone:$('cph').value.trim()});
    $('card').textContent='';
    if(error)return say('المساعد','الحجز متسجلش، ممكن الميعاد اتحجز. اختار ميعاد تاني.');
    say('المساعد','تم تسجيل الحجز، ومستني تأكيد العيادة.');start();
   };
  }
 }catch{say('المساعد','حصلت مشكلة، حاول تاني أو استخدم نموذج الحجز.')}
 $('send').disabled=false;
};
})();
