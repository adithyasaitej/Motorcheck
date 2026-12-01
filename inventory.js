const stock = [
 // Photo, model, body, year, odometer, asking price, discount, engine cc, city, features, inspection notes
 ['creta','Hyundai Creta EX','SUV',2021,42300,1040000,45000,1497,'Hyderabad','Touchscreen audio · Rear AC vents',{scratches:'Light marks on left rear door'}],
 ['swift','Maruti Suzuki Swift VXi','Hatchback',2020,38400,525000,25000,1197,'Pune','Steering audio controls · Power windows',{dents:'Small dent on tailgate'}],
 ['city','Honda City V','Sedan',2021,51600,950000,38000,1498,'Chennai','Cruise control · Rear AC vents',{interior:'Worn driver seat bolster'}],
 ['nexon','Tata Nexon XM','SUV',2020,47800,689000,30000,1199,'Hyderabad','Drive modes · Bluetooth audio',{exterior:'Fogged left headlamp'}],
 ['baleno','Maruti Suzuki Baleno Delta','Hatchback',2021,31200,595000,26000,1197,'Mumbai','Automatic climate control · Power mirrors',{}],
 ['i20','Hyundai i20 Sportz','Hatchback',2021,36400,690000,29000,1197,'Pune','Rear camera · Touchscreen audio',{scratches:'Scuff on front bumper'}],
 ['dzire','Maruti Suzuki Dzire VXi','Sedan',2020,63500,535000,35000,1197,'Chennai','Bluetooth audio · Rear AC vents',{accidents:'Rear bumper replaced after a low-speed collision'}],
 ['kwid','Renault Kwid RXT','Hatchback',2020,29800,335000,18000,999,'Hyderabad','Touchscreen audio · Digital instruments',{interior:'Passenger window switch intermittent'}],
 ['seltos','Kia Seltos HTK','SUV',2021,46100,1035000,50000,1497,'Mumbai','Rear AC vents · Steering audio controls',{}],
 ['tiago','Tata Tiago XT','Hatchback',2021,35000,465000,22000,1199,'Chennai','Bluetooth audio · Power windows',{dents:'Shallow dent on right front door'}],
 ['fortuner','Toyota Fortuner 4×2','SUV',2019,78400,2240000,85000,2694,'Hyderabad','Three-row seating · Rear camera',{exterior:'Rear tyres nearing replacement'}],
 ['jazz','Honda Jazz V','Hatchback',2019,49000,570000,32000,1199,'Mumbai','Automatic climate control · Rear camera',{scratches:'Fine scratches near door handles'}],
 ['polo','Volkswagen Polo Comfortline','Hatchback',2020,54000,595000,36000,999,'Pune','Power windows · Bluetooth audio',{internal:'Engine mount vibration at idle'}],
 ['rapid','Škoda Rapid Ambition','Sedan',2020,58200,745000,41000,999,'Chennai','Automatic climate control · Rear AC vents',{accidents:'Front fender repaired after a parking collision',dents:'Small dent on boot lid'}]
 ,['duster','Renault Duster RXE','SUV',2019,62400,645000,42000,1498,'Pune','Power steering · Front power windows',{scratches:'Light scratches on passenger door'}]
 ,['ecosport','Ford EcoSport Titanium','SUV',2020,46200,795000,48000,1497,'Chennai','Alloy wheels · Rear camera',{exterior:'Small chip on left mirror cover'}]
 ,['ciaz','Maruti Suzuki Ciaz Zeta','Sedan',2021,38900,810000,36000,1462,'Mumbai','Cruise control · Automatic climate control',{}]
 ,['xuv300','Mahindra XUV300 W6','SUV',2021,41700,780000,40000,1197,'Hyderabad','Steering audio controls · Power mirrors',{dents:'Shallow ding on rear passenger door'}]
].map(([id,name,body,year,km,price,discount,cc,city,features,notes])=>({id,name,body,year,km,price,discount,cc,city,features,notes}));

if (typeof module !== 'undefined') module.exports = stock;
