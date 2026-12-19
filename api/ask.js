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
 const models=['gpt-4.1-mini','gpt-4.1','gpt-4o-mini','gpt-4o']
 const model=models.includes(b.model)?b.model:models[0]
 const web=b.web==='1'
 const options=models.map(m=>'<option value="'+m+'"'+(model===m?' selected':'')+'>'+m.toUpperCase()+'</option>').join('')
 const media="<div id=\"media\" style=\"display:none\"><label for=\"file\">Photo ou vidéo</label><input type=\"file\" id=\"file\" accept=\"image/*,video/*\"><small id=\"status\">Vidéo : 6 images, sans son.</small><input type=\"hidden\" id=\"frames\" name=\"frames\"></div>\n<script>\n(function(){\n if(!window.URL||!URL.createObjectURL||!window.FileReader||!document.createElement('canvas').toDataURL)return;\n var file=document.getElementById('file'),out=document.getElementById('frames'),note=document.getElementById('status'),version=0;\n document.getElementById('media').style.display='block';\n out.value='';\n file.form.onsubmit=function(){if(file.value&&!out.value){alert('Attendez la fin de la préparation ou retirez le fichier.');return false}};\n file.onchange=function(){\n var id=++version,f=file.files[0],pics=[];\n out.value='';note.textContent='';if(!f)return;\n var video=f.type.indexOf('video/')===0,m=document.createElement(video?'video':'img'),url=URL.createObjectURL(f),done=false;\n note.textContent='Préparation…';\n function end(ok){\n if(done)return;done=true;URL.revokeObjectURL(url);\n if(id!==version)return;\n if(ok)out.value=pics.join('|');\n note.textContent=ok?(video?'6 images prêtes, sans son.':'Photo prête.'):'Fichier illisible. Choisissez un autre fichier.';\n }\n function capture(){\n if(done||id!==version)return end(false);\n try{\n var w=m.videoWidth||m.naturalWidth,h=m.videoHeight||m.naturalHeight,c=document.createElement('canvas'),s=Math.min(1,(video?640:1280)/Math.max(w,h));\n c.width=Math.max(1,Math.round(w*s));c.height=Math.max(1,Math.round(h*s));\n c.getContext('2d').drawImage(m,0,0,c.width,c.height);\n var pic=c.toDataURL('image/jpeg',0.78);\n if(pic.length>350000)pic=c.toDataURL('image/jpeg',0.45);\n if(pic.length>350000||pic.indexOf('data:image/jpeg;base64,')!==0)return end(false);\n pics.push(pic);\n if(video&&pics.length<6)seek();else end(true);\n }catch(e){end(false)}\n }\n function seek(){m.currentTime=m.duration*(pics.length+0.5)/6}\n m.onerror=function(){end(false)};\n if(video){m.muted=true;m.playsInline=true;m.preload='auto';m.onloadedmetadata=function(){if(isFinite(m.duration)&&m.duration>0)seek();else end(false)};m.onseeked=capture}\n else m.onload=capture;\n m.src=url;setTimeout(function(){end(false)},30000)\n };\n})();\n</script>"
 const chat='<form method="post" action="/api/ask"><label for="model">Modèle</label><select id="model" name="model" style="width:100%;font-size:17px;margin-bottom:12px">'+options+'</select><label><input type="checkbox" name="web" value="1" style="display:inline;width:auto"'+(web?' checked':'')+'> Recherche web</label><label for="q">Votre question</label><textarea id="q" rows="3" name="question"></textarea>'+media+'<input type="submit" value="Envoyer"></form><form method="post" action="/api/ask"><input type="hidden" name="reset" value="1"><input class="reset" type="submit" value="Nouvelle conversation"></form>'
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
 const pics=typeof b.frames==='string'&&b.frames?b.frames.split('|'):[]
 if(pics.length>6||pics.some(p=>p.length>350000||!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(p)))return send('<p>Image invalide.</p>'+chat,400)
 const q=(typeof b.question==='string'?b.question.trim():'')||(pics.length?'Décris ce contenu.':'')
 if(!q||q.length>900)return send('<p>Écrivez entre 1 et 900 caractères.</p>'+chat,400)
 if(!key)return send('<p>Clé OpenAI absente sur Vercel.</p>'+chat,503)
 if(++calls>12)return send('<p>Réessayez dans une minute.</p>'+chat,429)
 let history=[]
 if(typeof b.history==='string'&&b.history.length<24000&&b.mac===sign(token+b.history))history=JSON.parse(Buffer.from(b.history,'base64url').toString())
 try{
  const content=[{type:'input_text',text:(pics.length>1?'Images successives de la vidéo, sans son. ':'')+q},...pics.map(image_url=>({type:'input_image',image_url}))]
  const body={model,store:false,instructions:'Réponds en français, directement et brièvement. Cite les sources utilisées. Signale tes incertitudes.',input:[...history,{role:'user',content}],max_output_tokens:650}
  if(web){body.tools=[{type:'web_search'}];body.tool_choice='required'}
  const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',signal:AbortSignal.timeout(48000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body)})
  if(!r.ok)return send('<p>'+(r.status===401?'Clé OpenAI refusée.':r.status===429?'Limite ou crédit OpenAI atteint.':'Erreur OpenAI '+r.status)+'</p>'+chat,502)
  const output=(await r.json()).output
  const parts=output.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text')
  const answer=parts.map(x=>x.text).join('\n').trim()
  const links=parts.flatMap(x=>x.annotations||[]).filter(x=>x.type==='url_citation'&&/^https?:\/\//i.test(x.url)).slice(0,8).map(x=>'<br><a rel="noreferrer" href="'+escape(x.url).replaceAll('"','&quot;')+'">'+escape(x.title||x.url)+'</a>').join('')
  const status=web?(output.some(x=>x.type==='web_search_call'&&x.status==='completed')?'Recherche web effectuée':'Recherche web non confirmée'):''
  history.push({role:'user',content:q})
  if(!answer)throw Error()
  history.push({role:'assistant',content:answer})
  history=history.slice(-6)
  const data=Buffer.from(JSON.stringify(history)).toString('base64url')
  const hidden='<input type="hidden" name="history" value="'+data+'"><input type="hidden" name="mac" value="'+sign(token+data)+'">'
  return send('<p><b>IA</b><br>'+escape(answer)+(web?'<br><small>'+status+'</small>':'')+links+'</p>'+chat.replace('<label',hidden+'<label')+history.slice(0,-1).reverse().map(m=>'<p><b>'+(m.role==='user'?'Vous':'IA')+'</b><br>'+escape(m.content)+'</p>').join(''))
 }catch{return send('<p>Réponse indisponible. Réessayez.</p>'+chat,502)}
}