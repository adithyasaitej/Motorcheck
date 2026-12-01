async function portalApi(action,data){
 const response=await fetch('/api/'+action,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'});
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'Please try again.');
 return result;
}
function cell(parent,value,tag='td'){
 const element=document.createElement(tag);element.textContent=value;parent.append(element);return element;
}
const dealer=document.querySelector('#dealer');
if(dealer){
 dealer.innerHTML='<aside><a class="selected" href="#overview">Overview</a><a href="#inbox">Customer requests</a><a href="index.html#inventory">Vehicle inventory</a></aside><section><small>Showroom workspace</small><h1 id="overview">Dealer dashboard</h1><div class="metrics"></div><div class="dealer-highlights"><article class="panel"><h2>Request pipeline</h2><div class="pipeline"></div></article><article class="panel spotlight"><img src="assets/creta.jpg" alt="Hyundai Creta EX"><div><small>Inventory spotlight</small><h2>Hyundai Creta EX</h2><a href="car.html?id=creta">View dashboard →</a></div></article></div><article class="panel"><div class="inbox-head"><h2 id="inbox">Customer requests</h2><button id="refresh">Refresh</button></div><p role="status"></p><div class="table-scroll"><table><thead><tr><th>Vehicle</th><th>Customer</th><th>Request</th><th>Preferred date</th><th>Status</th></tr></thead><tbody></tbody></table></div></article></section>';
 async function refresh(){
 const message=dealer.querySelector('[role=status]');
 try{
 const {rows}=await portalApi('requests');
 const metrics=dealer.querySelector('.metrics');metrics.replaceChildren();
 for(const [label,value] of [['Total requests',rows.length],['New leads',rows.filter(x=>x.status==='New').length],['Test drives',rows.filter(x=>x.kind==='Free test drive').length],['Inventory',stock.length]]){
 const card=cell(metrics,'','article');cell(card,label,'small');cell(card,value,'strong');
 }
 const pipeline=dealer.querySelector('.pipeline');pipeline.replaceChildren();
 for(const state of ['New','Contacted','Closed']){
 const count=rows.filter(item=>item.status===state).length;
 const label=cell(pipeline,state+' · '+count,'label');
 const bar=document.createElement('progress');bar.max=Math.max(rows.length,1);bar.value=count;label.append(bar);
 }
 const body=dealer.querySelector('tbody');body.replaceChildren();
 for(const item of rows){
 const row=cell(body,'','tr');const car=stock.find(c=>c.id===item.car);
 const link=cell(cell(row,''),car?.name||item.car,'a');link.href='car.html?id='+encodeURIComponent(item.car);
 cell(row,item.email);cell(row,item.kind);cell(row,item.day||'—');
 const select=cell(cell(row,''),'','select');select.setAttribute('aria-label','Status for request '+item.id);
 for(const state of ['New','Contacted','Closed'])select.add(new Option(state,state,false,state===item.status));
 select.onchange=async()=>{select.disabled=true;try{await portalApi('status',{id:item.id,status:select.value});await refresh()}catch(error){message.textContent=error.message;select.value=item.status;select.disabled=false}};
 }
 message.textContent=rows.length?'':'Purchase and test-drive requests will appear here.';
 }catch(error){message.textContent=error.message}
 }
 dealer.querySelector('#refresh').onclick=refresh;refresh();
}
const launcher=document.createElement('button');launcher.className='advisor-launch';launcher.textContent='Ask Motorcheck';document.body.append(launcher);
const chat=document.createElement('dialog');chat.className='advisor';chat.innerHTML='<form method="dialog"><button aria-label="Close assistant">Close</button></form><h2>Inventory assistant</h2><p>Ask about a model, city or budget.</p><form id="ask"><label>Your question<input required maxlength="600" placeholder="SUVs under 10 lakh in Hyderabad"></label><button class="primary">Find cars</button></form><p role="status"></p><div class="matches"></div>';document.body.append(chat);
launcher.onclick=()=>chat.showModal();
chat.querySelector('#ask').onsubmit=async e=>{
 e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;
 const status=chat.querySelector('[role=status]'),links=chat.querySelector('.matches');links.replaceChildren();status.textContent='Checking inventory…';
 try{const result=await portalApi('assistant',{question:e.target.querySelector('input').value});status.textContent=result.answer;
 for(const id of result.ids){const car=stock.find(c=>c.id===id);if(car){const a=cell(links,car.name+' →','a');a.href='car.html?id='+id}}}
 catch(error){status.textContent=error.message}finally{button.disabled=false}
};
