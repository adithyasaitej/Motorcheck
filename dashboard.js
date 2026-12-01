const rupees = amount => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(amount);
const weights = {accidents:25,internal:25,exterior:8,interior:6,dents:5,scratches:3};
function riskScore(car) {
 const age = Math.max(0,new Date().getFullYear()-car.year);
 return Math.min(100,Math.min(25,age*2)+Math.min(25,Math.floor(car.km/4000))+Object.keys(car.notes).reduce((sum,key)=>sum+(weights[key]||0),0));
}
function buyerReport() {
 const app = document.querySelector('#app');
 const id = new URLSearchParams(location.search).get('id');
 const car = id ? stock.find(item=>item.id===id) : stock[0];
 document.title='Buyer report | Motorcheck';
 if(!car){app.innerHTML='<h1>Listing unavailable</h1><a href="valuation.html">Browse buyer reports</a>';return}
 app.innerHTML = '<section class="report-top"><div><small>Buyer report</small><h1>'+car.year+' '+car.name+'</h1><p>'+car.city+' · '+car.km.toLocaleString('en-IN')+' km · '+car.body+'</p><a class="hero-link" href="car.html?id='+car.id+'">Open car dashboard →</a></div><img src="assets/'+car.id+'.jpg" alt="'+car.name+'"></section><label class="report-picker">Choose a car<select>'+stock.map(item=>'<option value="'+item.id+'" '+(item===car?'selected':'')+'>'+item.year+' '+item.name+'</option>').join('')+'</select></label><section class="panel"><h2>Inspection notes</h2><p>'+ (Object.values(car.notes).join('. ') || 'No issues recorded in this demo listing.')+'</p><p>Listed price <del>'+rupees(car.price)+'</del> · Asking price <strong>'+rupees(car.price-car.discount)+'</strong></p></section>';
 app.querySelector('select').onchange = event=>location.assign('valuation.html?id='+event.target.value);
 mountDashboard(car);
 app.insertAdjacentHTML('beforeend','<a class="back" href="analysis.html?id='+car.id+'#listing-context">Explore sample market comparisons →</a>');
}
function serviceCost(car){return car.body==='SUV'?8500:car.body==='Sedan'?7000:5500}
function monthlyEMI(principal,annualRate,months){
 const rate=annualRate/1200;
 return rate?principal*rate/-Math.expm1(-months*Math.log1p(rate)):principal/months;
}
function annualMaintenance(km,service,wear){return Math.max(1,Math.ceil(km/10000))*service+km*wear}
function mountDashboard(car) {
 const price=car.price-car.discount;
 const service=serviceCost(car);
 const score=riskScore(car);
 const field=(label,name,value,max,step='1',min=0)=>'<label>'+label+'<input required type="number" name="'+name+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
 const section=document.createElement('section');
 section.className='ownership';
 section.innerHTML='<h2>Ownership dashboard</h2><article class="panel risk"><div><small>Inspection risk score</small><h2>'+score+' <small>/ 100</small></h2><meter min="0" max="100" value="'+score+'"></meter></div><div><strong>'+ (score>=55?'Higher':score>=30?'Moderate':'Lower')+' inspection priority</strong><p>Higher scores indicate more items to review. This demo score uses age, odometer reading and recorded condition issues.</p><small>'+Object.keys(car.notes).length+' recorded issues · '+car.km.toLocaleString('en-IN')+' km</small></div></article><div class="tools-grid"><form class="panel"><h2>EMI calculator</h2><p>Estimate monthly repayments on '+rupees(price)+'.</p>'+field('Down payment (₹)','down',Math.round(price*.2),price)+field('Annual interest (%)','rate',10,100,'.01')+field('Loan term (months)','months',48,120,'1',1)+'<output aria-live="polite"></output></form><form class="panel"><h2>Maintenance calculator</h2><p>Plan a yearly service and wear budget.</p>'+field('Annual driving distance (km)','distance',12000,200000)+field('Cost per service (₹)','service',service,200000)+field('Wear allowance per km (₹)','wear',1,50,'.01')+'<output aria-live="polite"></output><small>Assumes one service per 10,000 km, at least once a year. Excludes fuel and insurance.</small></form></div>';
 document.querySelector('#app').append(section);
 const [emi,maintenance]=section.querySelectorAll('form');
 emi.id='emi';maintenance.id='maintenance';
 if(['#emi','#maintenance'].includes(location.hash))requestAnimationFrame(()=>document.querySelector(location.hash)?.scrollIntoView());
 function update(form,calculate) {
  const refresh=()=>form.querySelector('output').textContent=form.checkValidity()?calculate(form.elements):'Enter values within the indicated limits.';
  form.oninput=refresh;form.onsubmit=e=>e.preventDefault();refresh();
 }
 update(emi,f=>{
  const principal=price-Number(f.down.value),rate=Number(f.rate.value),months=Number(f.months.value);
  return rupees(monthlyEMI(principal,rate,months))+' / month';
 });
 update(maintenance,f=>{
  const km=Number(f.distance.value);
  return rupees(annualMaintenance(km,Number(f.service.value),Number(f.wear.value)))+' / year';
 });
}
document.querySelector('.logout')?.addEventListener('click',async()=>{
 const response=await fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
 if(response.ok)location.replace('/access.html');
});
