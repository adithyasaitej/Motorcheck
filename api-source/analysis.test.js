import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze} from './analysis.js';
test('Swift demo scenarios',()=>{
 const car={model:'Swift VXi',year:2020,price:345000,km:55000};
 assert.deepEqual(analyze(car).range,[442500,467500]);
 assert.match(analyze(car).flags[0],/22%/);
 assert.equal(analyze({...car,price:455000}).flags.length,0);
 assert.equal(analyze({...car,km:8000}).range,null);
 assert.match(analyze({...car,km:8000}).flags[0],/mileage/);
 assert.throws(()=>analyze({...car,km:-1}));
});