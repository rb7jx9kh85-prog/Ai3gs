import {createHmac,randomBytes} from 'node:crypto'
const head="<!doctype html><html lang=\"fr\"><head><meta http-equiv=\"Content-Type\" content=\"text/html; charset=utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>IA</title><link rel=\"apple-touch-icon-precomposed\" href=\"/apple-touch-icon.png\"><link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"/ia-180.png\"><meta name=\"apple-mobile-web-app-title\" content=\"IA\">\n<style>body{margin:0;background:#d5dbe2;background-image:-webkit-gradient(linear,left top,right top,from(#d9dfe6),color-stop(.72,#d9dfe6),color-stop(.73,#cdd4dd),to(#cdd4dd));-webkit-background-size:6px 1px;background-size:6px 1px;color:#1b2c40;font:16px Helvetica,Arial,sans-serif}\nh1{margin:0;text-align:center;color:#fff9e7;font:bold 23px/44px Georgia;letter-spacing:2px;text-shadow:0 -1px 1px #162334;background:#405874;background:-webkit-gradient(linear,left top,left bottom,from(#8396ad),color-stop(.49,#536e8d),color-stop(.51,#374f6c),to(#243951));border-bottom:2px solid #b49960;-webkit-box-shadow:0 1px 3px #65727e}\n.content{max-width:380px;margin:18px auto;padding:0 10px}\nlabel{display:block;margin:0 6px 6px;font:bold 16px Helvetica,Arial;color:#354961;text-shadow:0 1px white}\ninput,textarea,select,p,.attach,.web{display:block;width:100%;-webkit-box-sizing:border-box;box-sizing:border-box;padding:10px;border:1px solid #929eac;-webkit-border-radius:9px;border-radius:9px;background:#fffefa;color:#17283c;font:17px Helvetica,Arial,sans-serif;margin:0 0 12px;-webkit-box-shadow:0 1px 0 white}\ntextarea{height:74px}\ninput[type=submit],.attach{-webkit-appearance:none;background:#20496f;background:-webkit-gradient(linear,left top,left bottom,from(#7092b6),color-stop(.49,#43688f),color-stop(.51,#254b73),to(#163658));border-color:#162d45;color:white;text-shadow:0 -1px #14273e;font:bold 17px/22px Helvetica,Arial;text-align:center;cursor:pointer}\ninput.reset,.attach{background:#eee9de;background:-webkit-gradient(linear,left top,left bottom,from(#fffef9),color-stop(.49,#f7f3e9),color-stop(.51,#eae4d6),to(#ded7c8));color:#263d50;text-shadow:0 1px white;border-color:#a29884;font-size:16px}\n.attach{position:relative;overflow:hidden;margin-bottom:6px}\n.attach input{position:absolute;top:0;left:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;font-size:40px}\n.attach:active,input[type=submit]:active{background:#315575;color:white;text-shadow:none}\nsmall{display:block;color:#394d64;font:14px/18px Helvetica,Arial;margin:5px 4px 12px;text-shadow:0 1px white}\n.web{font-weight:bold;font-size:16px}\n.web input{float:right;margin:2px}\np{white-space:pre-wrap;word-wrap:break-word;font:17px/1.4 Georgia}b{color:#795a28}a{color:#224d77}</style></head><body><h1>IA</h1><div class=\"content\">"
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
 const media="<div id=\"bylink\"><label class=\"attach\" for=\"photo\">＋ Ajouter une photo</label><input type=\"text\" id=\"photo\" name=\"photo\" autocorrect=\"off\" autocapitalize=\"off\" placeholder=\"https://…\"><small>Collez le lien HTTPS direct d’une image publique. La photothèque est indisponible sur cet ancien Safari.</small></div>\n<div id=\"media\" style=\"display:none\"><label class=\"attach\" for=\"file\">＋ Ajouter une photo ou vidéo<input type=\"file\" id=\"file\" accept=\"image/*,video/*\"></label><small id=\"status\">Vidéo : 6 images, sans son.</small><input type=\"hidden\" id=\"frames\" name=\"frames\"></div>\n<script>\n(function(){\n if(!window.URL||!URL.createObjectURL||!window.FileReader||!document.createElement('canvas').toDataURL)return;\n var file=document.getElementById('file'),out=document.getElementById('frames'),note=document.getElementById('status'),version=0;\n if(file.type!=='file'||file.disabled||!('files' in file))return;\n document.getElementById('bylink').style.display='none';\n document.getElementById('photo').disabled=true;\n document.getElementById('media').style.display='block';\n out.value='';\n file.form.onsubmit=function(){if(file.value&&!out.value){alert('Attendez la fin de la préparation ou retirez le fichier.');return false}};\n file.onchange=function(){\n var id=++version,f=file.files[0],pics=[];\n out.value='';note.textContent='';if(!f)return;\n var video=f.type.indexOf('video/')===0,m=document.createElement(video?'video':'img'),url=URL.createObjectURL(f),done=false;\n note.textContent='Préparation…';\n function end(ok){\n if(done)return;done=true;URL.revokeObjectURL(url);\n if(id!==version)return;\n if(ok)out.value=pics.join('|');\n note.textContent=ok?(video?'6 images prêtes, sans son.':'Photo prête.'):'Fichier illisible. Choisissez un autre fichier.';\n }\n function capture(){\n if(done||id!==version)return end(false);\n try{\n var w=m.videoWidth||m.naturalWidth,h=m.videoHeight||m.naturalHeight,c=document.createElement('canvas'),s=Math.min(1,(video?640:1280)/Math.max(w,h));\n c.width=Math.max(1,Math.round(w*s));c.height=Math.max(1,Math.round(h*s));\n c.getContext('2d').drawImage(m,0,0,c.width,c.height);\n var pic=c.toDataURL('image/jpeg',0.78);\n if(pic.length>350000)pic=c.toDataURL('image/jpeg',0.45);\n if(pic.length>350000||pic.indexOf('data:image/jpeg;base64,')!==0)return end(false);\n pics.push(pic);\n if(video&&pics.length<6)seek();else end(true);\n }catch(e){end(false)}\n }\n function seek(){m.currentTime=m.duration*(pics.length+0.5)/6}\n m.onerror=function(){end(false)};\n if(video){m.muted=true;m.playsInline=true;m.preload='auto';m.onloadedmetadata=function(){if(isFinite(m.duration)&&m.duration>0)seek();else end(false)};m.onseeked=capture}\n else m.onload=capture;\n m.src=url;setTimeout(function(){end(false)},30000)\n };\n})();\n</script>"
 const chat='<form method="post" action="/api/ask"><label for="model">Modèle</label><select id="model" name="model" style="width:100%;font-size:17px;margin-bottom:12px">'+options+'</select><label class="web"><input type="checkbox" name="web" value="1" style="display:inline;width:auto"'+(web?' checked':'')+'> Recherche web</label><label for="q">Votre question</label><textarea id="q" rows="3" name="question"></textarea>'+media+'<input type="submit" value="Envoyer"></form><form method="post" action="/api/ask"><input type="hidden" name="reset" value="1"><input class="reset" type="submit" value="Nouvelle conversation"></form>'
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
 const photo=typeof b.photo==='string'?b.photo.trim():''
 if(photo){
  let url
  try{url=new URL(photo)}catch{}
  if(!url||url.protocol!=='https:'||url.username||url.password||photo.length>2048||pics.length)return send('<p>Utilisez un lien HTTPS direct vers une seule image.</p>'+chat,400)
  pics.push(url.href)
 }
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
  if(!r.ok)return send('<p>'+(r.status===401?'Clé OpenAI refusée.':r.status===429?'Limite ou crédit OpenAI atteint.':r.status===400&&pics.length?'Image refusée. Vérifiez le format ou le lien direct.':'Erreur OpenAI '+r.status)+'</p>'+chat,502)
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