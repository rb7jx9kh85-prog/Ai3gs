export default async function handler(req,res) {
  if (req.method !== 'POST') return res.status(405).json({error:'Méthode refusée'});
  let body={}; try { body=typeof req.body==='string'?JSON.parse(req.body):req.body||{}; } catch(e) { return res.status(400).json({error:'Requête invalide'}); }
  const password=process.env.SITE_PASSWORD||'Noé';
  const cookies=req.headers.cookie||'';
  const logged=cookies.indexOf('ia_auth=1')>=0;
  if (body.password !== undefined) {
    if (String(body.password) !== String(password)) return res.status(401).json({error:'Mot de passe incorrect'});
    // Cookie volontairement ancien-compatible : pas de SameSite/Secure moderne.
    res.setHeader('Set-Cookie','ia_auth=1; Path=/; Max-Age=86400');
    return res.status(200).json({ok:true});
  }
  if (!logged) return res.status(401).json({error:'Connexion requise. Recharge la page puis reconnecte-toi.'});
  const question=String(body.question||'').trim();
  if (!question) return res.status(400).json({error:'Question vide'});
  if (!process.env.OPENAI_API_KEY) return res.status(500).json({error:'Ajoute OPENAI_API_KEY dans Vercel.'});
  try {
    const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Authorization':'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4o-mini',messages:[{role:'system',content:'Réponds en français, brièvement et clairement.'},{role:'user',content:question}],max_tokens:250,temperature:0.5})});
    const d=await r.json(); if(!r.ok)return res.status(502).json({error:d.error&&d.error.message||'Erreur OpenAI'});
    return res.status(200).json({answer:d.choices[0].message.content});
  } catch(e) { return res.status(502).json({error:'Serveur OpenAI inaccessible.'}); }
}