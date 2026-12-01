import {cars} from './data.js';
function percentile(values,fraction){
  const sorted=[...values].sort((a,b)=>a-b);
  const p=(sorted.length-1)*fraction;
  return Math.round(sorted[Math.floor(p)]+(sorted[Math.ceil(p)]-sorted[Math.floor(p)])*(p%1));
}
export function analyze({model,year,km,price}={}){
  const now=new Date().getFullYear();
  if(!Object.hasOwn(cars,model)||![year,km,price].every(Number.isSafeInteger)||year<1990||year>now||km<0||price<=0) throw Error('Check the model, year, kilometres and price.');
  const peers=cars[model].filter(([y])=>Math.abs(y-year)<=1);
  const matches=peers.filter(([,k])=>Math.abs(k-km)<=20000);
  const prices=matches.map(row=>row[2]);
  const range=prices.length>=5?[.25,.75].map(q=>percentile(prices,q)):null;
  const flags=[];
  if(range && price<range[0]*.85) flags.push('Asking price is '+Math.round(100*(1-price/range[0]))+'% below the lower estimate. Ask for repair and service invoices.');
  const rates=peers.filter(([y])=>y<now).map(([y,k])=>k/(now-y));
  if(now>year && rates.length>=5 && km/(now-year)<percentile(rates,.1)) flags.push('Annual mileage is unusually low among similar cars. Compare dated service invoices with the odometer.');
  const swift=model==='Swift VXi';
  return {matches,range,flags,service:swift?[5000,8000]:[6000,9500],wear:now-year>=5||km>=50000?(swift?[4000,10000]:[5000,12000]):null};
}