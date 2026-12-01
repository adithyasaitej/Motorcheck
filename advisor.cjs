const stock = require('./inventory.js');
module.exports = async function advise(question) {
 const query = String(question || '').trim().slice(0,600);
 if (!query) return {answer:'Ask about a model, city, body style or budget.',ids:[]};
 const text=query.toLowerCase().replaceAll(',','');
 const prices=text.match(/(?:under|below|budget(?: of)?|up to|max)\s*(?:rs\.?|₹)?\s*([\d.]+)\s*(lakh|lac|l\b|k\b)?/);
 const limit=prices?Number(prices[1])*(prices[2]?.startsWith('l')?100000:prices[2]==='k'?1000:1):Infinity;
 const city=stock.find(c=>text.includes(c.city.toLowerCase()))?.city;
 const style=stock.find(c=>text.includes(c.body.toLowerCase()))?.body;
 const named=stock.filter(c=>text.includes(c.id));
 const matches=stock.filter(c=>(!named.length||named.includes(c))&&(!city||city===c.city)&&(!style||style===c.body)&&c.price-c.discount<=limit);
 const score=c=>Object.keys(c.notes).length;
 matches.sort((a,b)=> (/risk|condition|reliable/.test(text)?score(a)-score(b):0) || (a.price-a.discount)-(b.price-b.discount));
 const picks=matches.slice(0,3);
 const summary=picks.map(c=>c.name+' · ₹'+(c.price-c.discount).toLocaleString('en-IN')+' · '+c.city+' · '+(Object.values(c.notes).join('; ')||'no recorded issues')).join('\n');
 let answer=picks.length?'Matching inventory, ordered by '+(/risk|condition|reliable/.test(text)?'recorded issue count, then price':'asking price')+':\n'+summary:'No listing matches those filters. Try another city or increase your budget.';
 if(process.env.OPENAI_API_KEY && picks.length){
  try{
   const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.MOTORCHECK_AI_MODEL||'gpt-4o-mini',messages:[{role:'system',content:'You are the Motorcheck buyer assistant. Answer briefly using only the supplied fictional inventory. Do not claim to book or inspect cars.'},{role:'user',content:JSON.stringify({question:query,inventory:picks})}],max_tokens:300})});
   if(response.ok){const message=(await response.json()).choices?.[0]?.message?.content;if(message)answer=message}
  }catch{/* Local inventory search remains available offline. */}
 }
 return {answer,ids:picks.map(c=>c.id)};
};
