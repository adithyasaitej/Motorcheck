import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {cars} from './data.js';
import './style.css';
const money=n=>'₹'+n.toLocaleString('en-IN');
const budget=r=>r.map(money).join(' – ');
function App(){
 const [report,setReport]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function submit(e){
   e.preventDefault();
   const input=Object.fromEntries(new FormData(e.currentTarget));
   for(const key of ['year','km','price']) input[key]=Number(input[key]);
   setBusy(true);setError('');setReport(null);
   try{
     const response=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
     if(!response.ok) throw Error('Check your inputs and confirm the server is running.');
     setReport(await response.json());
   }catch(err){setError(err.message)}finally{setBusy(false)}
 }
 return <main><header><small>HYDERABAD / FICTIONAL DEMO DATA</small><h1>Used-Car Reality Check</h1><p>Compare the asking price and plan your first year of ownership.</p></header>
 <form onSubmit={submit} onChange={()=>{setReport(null);setError('')}}><fieldset disabled={busy}><legend>Listing details</legend><label>Petrol manual model<select name="model">{Object.keys(cars).map(m=><option key={m}>{m}</option>)}</select></label>
 {[['year','Model year',2020,1990],['km','Odometer (km)',55000,0],['price','Asking price (₹)',345000,1]].map(([name,label,value,min])=><label key={name}>{label}<input required type="number" name={name} min={min} max={name==='year'?new Date().getFullYear():undefined} defaultValue={value}/></label>)}<button>{busy?'Checking…':'Analyze car'}</button></fieldset></form>
 {error&&<p role="alert">{error}</p>}{report&&<section aria-live="polite"><h2>Buyer report</h2><article><h3>Typical asking price</h3><strong>{report.range?budget(report.range):'Too few comparable listings'}</strong><p>{report.matches.length} close matches · minimum 5 for an estimate</p></article>
 <article><h3>What to check</h3>{(report.flags.length?report.flags:['No warning triggered by the available comparisons.']).map(f=><p key={f}>{f}</p>)}</article>
 <article><h3>12-month maintenance budget</h3><p>Routine service: {budget(report.service)}</p>{report.wear&&<p>Possible additional wear costs: {budget(report.wear)}. Age ≥ 5 years or odometer ≥ 50,000 km triggered this allowance. Check tyres, brakes and battery.</p>}<small>Illustrative costs · actual condition requires inspection</small></article>
 <details><summary>Comparable demo listings ({report.matches.length})</summary><ul>{report.matches.map(([y,k,p])=><li key={k}>{y} · {k.toLocaleString('en-IN')} km · {money(p)}</li>)}</ul></details></section>}</main>
}
createRoot(document.getElementById('root')).render(<App/>);