// Token-protected one-shot outreach sender (Dec 2026 backlink batch).
// Token is stored only as a SHA-256 hash; recipients are allowlisted and each
// recipient can be emailed once per batch via a KV flag.
const TOKEN_HASH = '5f0d8629532bc5fba1abdaea21baa94b64e1c611af805ebc218d414a401902df';
// 17 Dec 2026 follow-up batch: same recipients minus Hoop Britain (replied),
// OriGym (never sent) and the test Gmail. One follow-up maximum per target.
const FOLLOWUP_EXCLUDE = new Set(["hello@hoopbritain.co.uk", "marketing@origym.co.uk", "soloesekhaigbe@gmail.com"]);
const ALLOWLIST = new Set(["admin@nottinghamathletic.com", "admin@nsg.northants.sch.uk", "charles.havill@parkour.uk", "enquiries@cobrockets.co.uk", "enquiries@moulton.ac.uk", "foundation@riders.basketball", "hello@hoopbritain.co.uk", "hello@westbrombasketball.co.uk", "info@bf3.sport", "info@hoodsbasketball.com", "info@mansfieldgiants.com", "info@move4physio.com", "info@nia.emat.uk", "info@northamptonshiresport.org", "info@schoolsportmag.co.uk", "marc@finneytraining.co.uk", "marketing@origym.co.uk", "membership@sported.org.uk", "office@ipswichbasketball.co.uk", "office@titansfoundation.org.uk", "registrations@mkbasketball.club", "nsb@nsb.northants.sch.uk", "sam@hoopsfix.com", "soloesekhaigbe@gmail.com", "team@athleticelite.uk", "trailblazersderby@gmail.com", "ukbasketballpodcast@gmail.com"]);
async function sha256(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
export async function onRequestPost(context){
 const {request,env}=context; let body={}; try{body=await request.json();}catch(e){}
 if(!body.token || await sha256(String(body.token))!==TOKEN_HASH) return Response.json({ok:false,error:'unauthorized'},{status:401});
 const to=String(body.to||'').trim().toLowerCase(), subject=String(body.subject||'').trim(), text=String(body.text||'').trim();
 const followup = body.batch==='followup-2026-12-17';
 if(!ALLOWLIST.has(to) || (followup && FOLLOWUP_EXCLUDE.has(to))) return Response.json({ok:false,error:'recipient_not_allowlisted'},{status:403});
 if(!subject||subject.length>160||!text||text.length>6000) return Response.json({ok:false,error:'invalid_message'},{status:400});
 if(/solomon|jammu/i.test(subject+' '+text)) return Response.json({ok:false,error:'personal_reference_rejected'},{status:400});
 if(!env.VERTLAB_KV||!env.RESEND_API_KEY) return Response.json({ok:false,error:'not_configured'},{status:500});
 const key=(followup?'outreach:followup-2026-12-17:':'outreach:2026-12-13:')+to;
 if(await env.VERTLAB_KV.get(key)) return Response.json({ok:false,error:'already_sent',to},{status:409});
 await env.VERTLAB_KV.put(key,JSON.stringify({claimedAt:new Date().toISOString(),subject}));
 const html=text.split(/\n\n+/).map(p=>'<p>'+esc(p).replace(/\n/g,'<br>').replace(/(https:\/\/vertlab\.co\.uk[^\s<]*|vertlab\.co\.uk\/[^\s<]*)/g,m=>'<a href="'+(m.startsWith('http')?m:'https://'+m)+'">'+m+'</a>')+'</p>').join('');
 const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:'VERT LAB Team <hello@vertlab.co.uk>',to,reply_to:'hello@vertlab.co.uk',subject,html,text})});
 const data=await res.json().catch(()=>({}));
 if(!res.ok){await env.VERTLAB_KV.delete(key);return Response.json({ok:false,error:'resend_'+res.status,detail:String(data.message||data.name||'').slice(0,200)},{status:502});}
 await env.VERTLAB_KV.put(key,JSON.stringify({sentAt:new Date().toISOString(),subject,id:data.id||null}));
 return Response.json({ok:true,to,id:data.id||null});
}
