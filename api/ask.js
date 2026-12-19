import {createHmac,randomBytes} from 'node:crypto'
const head="<!doctype html><html lang=\"fr\"><head><meta http-equiv=\"Content-Type\" content=\"text/html; charset=utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>IA</title>\n<style>\nbody{margin:0;background:#eee9dc;color:#192e40;font:17px Georgia,serif}\nh1{text-align:center;margin:0;font: bold 26px/48px Georgia;letter-spacing:3px;color:#fff4d7;background:#173047;background:-webkit-gradient(linear,left top,left bottom,from(#516679),color-stop(.49,#2b455d),color-stop(.51,#172f45),to(#102537));border-bottom:3px double #bb9957;text-shadow:0 -1px #000}\n.content{max-width:360px;margin:26px auto;padding:0 14px}\nlabel{display:block;margin:0 0 8px 3px;font-weight:bold;text-shadow:0 1px white}\ninput,textarea,p{display:block;width:100%;-webkit-box-sizing:border-box;box-sizing:border-box;padding:11px;border:1px solid #b2a489;-webkit-border-radius:8px;border-radius:8px;background:#fffdf6;color:#192e40;font:17px Helvetica,Arial,sans-serif;margin:0 0 14px;-webkit-box-shadow:0 1px 1px white}\ninput[type=submit]{-webkit-appearance:none;background:#18354a;background:-webkit-gradient(linear,left top,left bottom,from(#607489),color-stop(.49,#354e64),color-stop(.51,#193248),to(#25455d));border-color:#102537;color:#fff6df;text-shadow:0 -1px #000;font:bold 18px Georgia;cursor:pointer}\ninput[type=submit]:active{background:#102537}\ninput.reset{background:#e3dbc8;color:#263d50;text-shadow:0 1px white;border-color:#afa083;font-size:16px}\np{white-space:pre-wrap;word-wrap:break-word;font:17px/1.4 Georgia}b{color:#805b24}\n</style></head><body><h1>IA</h1><div class=\"content\">"
const login="<form method=\"post\" action=\"/api/ask\" accept-charset=\"UTF-8\"><label for=\"p\">Mot de passe</label><input id=\"p\" name=\"password\" type=\"password\" autocapitalize=\"off\" autocorrect=\"off\"><input type=\"submit\" value=\"Entrer\"></form>"
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let windowEnd=0, attempts=0, calls=0
export default async function handler(req,res){
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Frame-Options','DENY')
 const send=(html,status=200)=>{res.statusCode=status;res.end(head+html+'</div></body></html>')}
 const pass=process.env.SITE_PASSWORD, key=process.env.OPENAI_API_KEY?.trim()
 if(!pass)return send('<p>Mot de passe serveur non configuré.</p>',503)
 if(req.method==='GET')return send(login)
 if(req.method!=='POST'||req.headers['sec-fetch-site']==='cross-site')return send(login,403)
 const raw=req.body
 const b=typeof raw==='string'||Buffer.isBuffer(raw)?Object.fromEntries(new URLSearchParams(String(raw))):raw||{}
 const now=Date.now()
 if(now>windowEnd){windowEnd=now+60000;attempts=calls=0}
 const sign=s=>createHmac('sha256',key||pass).update(pass+'|'+s).digest('hex')
 const chat='<form method="post" action="/api/ask"><label for="q">Votre question</label><textarea id="q" rows="3" name="question"></textarea><input type="submit" value="Envoyer"></form><form method="post" action="/api/ask"><input type="hidden" name="reset" value="1"><input class="reset" type="submit" value="Nouvelle conversation"></form>'
 let token=(req.headers.cookie||'').match(/(?:^|; *)ia3=([a-f0-9.]+)/)?.[1]||''
 if(typeof b.password==='string'){
  if(++attempts>15)return send('<p>Réessayez dans une minute.</p>'+login,429)
  if(b.password.normalize()!==pass.normalize())return send('<p>Mot de passe incorrect.</p>'+login,401)
  const id=(now+86400000)+'.'+randomBytes(16).toString('hex')
  token=id+'.'+sign(id)
  res.setHeader('Set-Cookie','ia3='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400')
  return send(chat)
 }
 const [exp,nonce,sig]=token.split('.')
 if(!(Number(exp)>now)||sig!==sign(exp+'.'+nonce))return send('<p>Session expirée. Activez les cookies dans Safari puis reconnectez-vous.</p>'+login,401)
 if(b.reset)return send(chat)
 const q=typeof b.question==='string'?b.question.trim():''
 if(!q||q.length>900)return send('<p>Écrivez entre 1 et 900 caractères.</p>'+chat,400)
 if(!key)return send('<p>Clé OpenAI absente sur Vercel.</p>'+chat,503)
 if(++calls>12)return send('<p>Réessayez dans une minute.</p>'+chat,429)
 let history=[]
 if(typeof b.history==='string'&&b.history.length<24000&&b.mac===sign(token+b.history))history=JSON.parse(Buffer.from(b.history,'base64url').toString())
 try{
  history.push({role:'user',content:q})
  const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',signal:AbortSignal.timeout(16000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4o-mini',messages:[{role:'system',content:'Réponds en français naturel, précis et concis. Donne la réponse directement, sans Markdown. Si tu ignores un fait, dis-le.'},...history],max_completion_tokens:300})})
  if(!r.ok)return send('<p>'+(r.status===401?'Clé OpenAI refusée.':r.status===429?'Limite ou crédit OpenAI atteint.':'Erreur OpenAI '+r.status)+'</p>'+chat,502)
  const answer=(await r.json()).choices[0].message.content.trim()
  if(!answer)throw Error()
  history.push({role:'assistant',content:answer})
  history=history.slice(-6)
  const data=Buffer.from(JSON.stringify(history)).toString('base64url')
  const hidden='<input type="hidden" name="history" value="'+data+'"><input type="hidden" name="mac" value="'+sign(token+data)+'">'
  return send('<p><b>IA</b><br>'+escape(answer)+'</p>'+chat.replace('<label',hidden+'<label')+history.slice(0,-1).reverse().map(m=>'<p><b>'+(m.role==='user'?'Vous':'IA')+'</b><br>'+escape(m.content)+'</p>').join(''))
 }catch{return send('<p>Réponse indisponible. Réessayez.</p>'+chat,502)}
}