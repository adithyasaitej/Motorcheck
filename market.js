if (document.querySelector("#app")) {
const criteria={scratches:'Minor scratches',accidents:'Accident history',dents:'Dents',internal:'Engine and mechanical issues',interior:'Cabin and electrical issues',exterior:'Exterior issues'};
const app=document.querySelector('#app');
const money=rupees;
const photo=c=>'<img src="assets/'+c.id+'.jpg" alt="'+c.name+'">';
const link=c=>'car.html?id='+c.id;
const price=c=>'<div class="price"><strong>'+money(c.price-c.discount)+'</strong><del>'+money(c.price)+'</del></div><span class="deal">Save '+money(c.discount)+'</span>';
const description=c=>c.km.toLocaleString('en-IN')+' km · Petrol · Manual';
const requestKey='motorcheck.requests.'+document.body.dataset.account;
const readRequests=()=>JSON.parse(localStorage.getItem(requestKey)||'[]');
function showroom(){
 app.innerHTML='<h2 id="inventory">Explore the showroom</h2><div class="bar"><input id="search" type="search" aria-label="Search make, model or city" placeholder="Search make, model or city"><select aria-label="Body style" id="body"><option value="">All body styles</option>'+['SUV','Sedan','Hatchback'].map(v=>'<option>'+v+'</option>').join('')+'</select><select aria-label="Inspection filter" id="condition"><option value="">All conditions</option><option value="clear">No reported issues</option>'+Object.entries(criteria).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></div><p id="count" aria-live="polite"></p><div class="grid" id="results"></div>';
 const selected=new Set();
 let comparisonKm=12000;
 const bar=app.querySelector('.bar');
 bar.insertAdjacentHTML('beforeend','<select id="city-filter" aria-label="Showroom city"><option value="">All cities</option>'+[...new Set(stock.map(c=>c.city))].sort().map(city=>'<option>'+city+'</option>').join('')+'</select><select id="budget" aria-label="Maximum asking price"><option value="">Any budget</option><option value="500000">Up to ₹5 lakh</option><option value="800000">Up to ₹8 lakh</option><option value="1200000">Up to ₹12 lakh</option></select>');
 app.querySelector('#results').insertAdjacentHTML('beforebegin','<details class="panel" id="compare"><summary>Compare cars</summary><p>Select two or three listings to compare ownership costs.</p><div class="table-scroll"></div></details>');
 const compare=app.querySelector('#compare');
 function updateComparison(){
  const cars=stock.filter(c=>selected.has(c.id));
  compare.querySelector('summary').textContent='Compare cars ('+cars.length+'/3)';
  const rows=[['Asking price',c=>money(c.price-c.discount)],['Inspection risk',c=>riskScore(c)+'/100'],['Inspection notes',c=>Object.values(c.notes).join('; ')||'No issues recorded'],['Estimated monthly EMI',c=>money(monthlyEMI((c.price-c.discount)*.8,10,48))],['Annual maintenance',c=>money(annualMaintenance(comparisonKm,serviceCost(c),1))]];
  compare.querySelector('.table-scroll').innerHTML=cars.length<2?'':'<table><caption>EMI assumes 20% down, 10% interest and 48 months. Maintenance assumes '+comparisonKm.toLocaleString('en-IN')+' km/year.</caption><thead><tr><th>Vehicle</th>'+cars.map(c=>'<th><a href="'+link(c)+'">'+c.name+'</a></th>').join('')+'</tr></thead><tbody>'+rows.map(([label,format])=>'<tr><th>'+label+'</th>'+cars.map(c=>'<td>'+format(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  app.querySelectorAll('[data-compare]').forEach(box=>{box.disabled=!box.checked&&selected.size>=3});
 }
 app.querySelector('#results').addEventListener('change',e=>{
  const box=e.target.closest('[data-compare]');if(!box)return;if(!selected.size)comparisonKm=12000;
  if(box.checked)selected.add(box.value);else selected.delete(box.value);
  updateComparison();if(selected.size===2)compare.open=true;
 });
 function filter(){
 const q=document.querySelector('#search').value.trim().toLowerCase(), body=document.querySelector('#body').value, condition=document.querySelector('#condition').value;
 const matches=stock.filter(c=>(!bar.querySelector('#city-filter').value||c.city===bar.querySelector('#city-filter').value)&&(!bar.querySelector('#budget').value||c.price-c.discount<=Number(bar.querySelector('#budget').value))&&(c.name+' '+c.city).toLowerCase().includes(q)&&(!body||body===c.body)&&(!condition||(condition==='clear'?!Object.keys(c.notes).length:c.notes[condition])));
 document.querySelector('#count').textContent=matches.length?matches.length+' cars available':'No matching cars. Try another model or condition.';
 document.querySelector('#results').innerHTML=matches.map(c=>'<article class="compare-card"><a class="card" href="'+link(c)+'">'+photo(c).replace('<img','<img loading="lazy" decoding="async"')+'<span class="city-tag">'+c.city+'</span><div class="pad"><small>'+c.body+'</small><h3>'+c.year+' '+c.name+'</h3><small>'+description(c)+'</small>'+price(c)+'<div class="card-foot"><span>'+ ('Risk score '+riskScore(c)+'/100')+'</span><b>View car &rarr;</b></div></div></a><label><input type="checkbox" data-compare value="'+c.id+'" '+(selected.has(c.id)?'checked':'')+'> Compare '+c.name+'</label></article>').join('');updateComparison();
 }
 const setFilter=(field,value)=>{
  bar.querySelectorAll('select,input').forEach(control=>control.value='');
  if(field)bar.querySelector(field).value=value;
  document.querySelector('.global-search input').value=bar.querySelector('#search').value;
  filter();document.querySelector('#inventory').scrollIntoView();
 };
 const collections=[
  ['City hatchbacks','Hatchback','#body','swift'],['Family SUVs','SUV','#body','seltos'],
  ['Comfort sedans','Sedan','#body','city'],['Under ₹5 lakh','500000','#budget','kwid']
 ];
 const collectionGrid=document.querySelector('#collection-grid');
 for(const [title,value,field,image] of collections){
  const button=document.createElement('button');
  const count=stock.filter(c=>field==='#budget'?c.price-c.discount<=Number(value):c.body===value).length;
  button.innerHTML='<img loading="lazy" decoding="async" alt="" src="assets/'+image+'.jpg"><span><strong>'+title+'</strong><small>'+count+' cars &nbsp; ↗</small></span>';
  button.onclick=()=>setFilter(field,value);collectionGrid.append(button);
 }
 for(const city of [...new Set(stock.map(c=>c.city))].sort()){
  const button=document.createElement('button');button.textContent=city+' · '+stock.filter(c=>c.city===city).length;
  button.onclick=()=>setFilter('#city-filter',city);document.querySelector('.city-links').append(button);
 }
 const featured=['fortuner','seltos','city'].map(id=>stock.find(c=>c.id===id));let slide=0;
 function showFeature(change){
  slide=(slide+change+featured.length)%featured.length;const c=featured[slide];
  const img=document.querySelector('#feature-img'),caption=document.querySelector('#feature-car');
  img.src='assets/'+c.id+'.jpg';img.alt=c.name;caption.href=link(c);caption.textContent=c.year+' '+c.name+' ↗';
 }
 showFeature(0);
 document.querySelector('#feature-prev').onclick=()=>showFeature(-1);
 document.querySelector('#feature-next').onclick=()=>showFeature(1);
 document.querySelector('.global-search').onsubmit=e=>{e.preventDefault();setFilter('#search',e.currentTarget.elements.query.value.trim())};
 document.querySelector('#compare-shortcut').onclick=()=>compare.open=true;
 const preferences=document.querySelector('#match-form');
 const result=document.querySelector('#match-result');
 function refreshMatch(){
  const {cap,style,km,priority}=preferences.elements;
  const budget=Number(cap.value);
  const ranked=stock.filter(c=>(!style.value||c.body===style.value)&&c.price-c.discount<=budget).map(car=>{
   const price=car.price-car.discount;
   const payment=monthlyEMI(price*.8,10,48);
   const upkeep=annualMaintenance(Number(km.value),serviceCost(car),1)/12;
   return {car,price,payment,upkeep,total:payment+upkeep,risk:riskScore(car)};
  });
  const byCost=priority.value==='cost';
  ranked.sort((a,b)=>byCost?a.total-b.total||a.risk-b.risk:a.risk-b.risk||a.total-b.total);
  if(!ranked.length){
   result.innerHTML='<h3>No '+(style.value||'car')+' within '+rupees(budget)+'</h3><p>Raise the purchase limit or choose another body style.</p>';
   return;
  }
  const [best,other]=ranked;
  const note=Object.values(best.car.notes).join('; ')||'No issues recorded in this demo inspection.';
  const reason=ranked.length===1?'Only listing within your filters.':byCost?'Lowest estimated monthly cost among '+ranked.length+' matching listings.':'Lowest inspection risk among '+ranked.length+' matching listings; monthly cost breaks ties.';
  result.innerHTML='<div class="match-heading"><img src="assets/'+best.car.id+'.jpg" alt="'+best.car.name+'"><div><small>Recommended test drive</small><h3>'+best.car.name+'</h3><p>'+reason+'</p></div></div><dl class="match-stats"><div><dt>Asking price</dt><dd>'+rupees(best.price)+'</dd></div><div><dt>EMI + upkeep / month</dt><dd>'+rupees(best.total)+'</dd></div><div><dt>Demo risk</dt><dd>'+best.risk+'/100</dd></div></dl><p><strong>Inspection notes</strong> · '+note+'</p><details><summary>How the budget works</summary><p>'+rupees(best.price*.2)+' down, then '+rupees(best.payment)+'/month at 10% for 48 months. Maintenance adds about '+rupees(best.upkeep)+'/month at your selected distance. Excludes fuel and insurance.</p></details><div class="match-actions"><a class="primary button" href="'+link(best.car)+'">View car &amp; test drive</a>'+(other?'<button type="button">Compare with '+other.car.name+'</button>':'')+'</div>';
  if(other)result.querySelector('button').onclick=()=>{
   comparisonKm=Number(km.value);selected.clear();selected.add(best.car.id);selected.add(other.car.id);
   filter();compare.open=true;compare.scrollIntoView();
  };
 }
 preferences.onchange=refreshMatch;preferences.onsubmit=e=>e.preventDefault();refreshMatch();
 bar.oninput=filter;filter();
}
const facts=rows=>'<dl>'+rows.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>';
function detail(c){
 if(!c){app.innerHTML='<h1>Car unavailable</h1><a href="index.html">Browse cars</a>';return}
 document.title=c.name+' | Motorcheck';
 app.innerHTML='<a class="back" href="index.html">← All cars</a><section class="detail">'+photo(c).replace('<img','<img class="detail-photo"')+'<div class="panel"><small>'+c.city+' · '+c.body+'</small><h1>'+c.year+' '+c.name+'</h1><p>'+description(c)+'</p>'+price(c)+'<div class="actions"><button class="primary" id="buy">Buy this car</button><button id="drive">Free test drive</button><a class="button" href="valuation.html?id='+c.id+'#listing-context">Buyer report</a></div></div></section><div class="grid"><section class="panel"><h2>Condition report</h2>'+facts(Object.entries(criteria).map(([k,v])=>[v,c.notes[k]||"None reported"]))+'</section><section class="panel"><h2>Specifications</h2>'+facts([["Engine",c.cc.toLocaleString("en-IN")+" cc petrol"],["Transmission","Manual"],["Seating",c.id==="fortuner"?"7 seats":"5 seats"],["Body style",c.body],["Registration year",c.year]])+'<h3>Features</h3><p>'+c.features+'</p></section></div><dialog id="booking"></dialog>';
 mountDashboard(c);
 const dialog=document.querySelector('#booking');
 function openRequest(test){
 if(document.body.dataset.role!=='customer'){location.href='access.html?next='+encodeURIComponent(location.pathname+location.search);return}
 const title=test?'Free test drive':'Purchase request';
 dialog.innerHTML='<form><small>'+c.city+'</small><h2>'+title+'</h2><p>'+c.year+' '+c.name+' · '+money(c.price-c.discount)+'</p>'+(test?'<label>Preferred date<input name="date" type="date" required></label>':'')+'<p class="muted">Sent to the Motorcheck showroom. '+(test?'Your preferred date is provisional.':'No payment is collected.')+'</p><div class="actions"><button class="primary">Send request</button><button type="button" class="cancel">Cancel</button></div><p role="status"></p></form>';
 const form=dialog.querySelector('form');
 if(test){const today=new Date();today.setMinutes(today.getMinutes()-today.getTimezoneOffset());form.elements.date.min=today.toISOString().slice(0,10)}
 form.querySelector('.cancel').onclick=()=>dialog.close();
 form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('.primary');button.disabled=true;
 try{await portalApi('requests',{car:c.id,type:title,date:form.elements.date?.value||''})}catch(error){button.disabled=false;form.querySelector('[role=status]').textContent=error.message;return}
 dialog.innerHTML='<h2>Request sent</h2><p>'+title+' for the '+c.name+' was sent to the showroom.</p><div class="actions"><a class="button primary" href="requests.html">View my requests</a><button>Close</button></div>';dialog.querySelector('button').onclick=()=>dialog.close()};
 dialog.showModal();
 }
 document.querySelector('#buy').onclick=()=>openRequest(false);document.querySelector('#drive').onclick=()=>openRequest(true);
}
async function requests(){
 document.title='My requests | Motorcheck';app.innerHTML='<h1>My requests</h1>';
 let items;try{items=(await portalApi('requests')).rows}catch(error){app.append(error.message);return}
 try{items.push(...readRequests().map(item=>({...item,kind:item.type,status:'Saved on this device only'})))}catch{}
 if(!items.length)app.insertAdjacentHTML('beforeend','<p>Your saved purchase and test-drive requests will appear here.</p><a class="button primary" href="index.html">Browse cars</a>');
 for(const item of items){const c=stock.find(c=>c.id===item.car);if(!c)continue;const card=document.createElement('article');card.className='panel';card.innerHTML='<h2><a href="'+link(c)+'">'+c.name+'</a></h2><p></p>';card.querySelector('p').textContent=[item.kind,item.day||item.date,item.status].filter(Boolean).join(' · ');app.append(card)}
}
if(location.pathname.endsWith('car.html'))detail(stock.find(c=>c.id===new URLSearchParams(location.search).get('id')));
else if(location.pathname.endsWith('valuation.html')) buyerReport();
else if(location.pathname.endsWith('requests.html'))requests();else showroom();

}
