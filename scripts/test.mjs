import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dayType,japanClock,optionsFor,departuresFor,hm,haversine} from '../logic.mjs';
const data=JSON.parse(readFileSync(new URL('../data/network.json',import.meta.url)));
const id=n=>data.stops.find(s=>s.name===n).id;
const hub=id('新発田駅'), castle=id('新発田城址公園');
test('All four published directions, and every timetable row links to a distinct known stop record',()=>{
 assert.equal(data.routes.length,4);
 assert.equal(new Set(data.stops.map(s=>s.id)).size,68);
 assert.equal(data.stops.filter(s=>s.point).length,44);
 for(const r of data.routes)for(const seq of Object.values(r.days))for(const row of seq){
  assert(data.stops.some(s=>s.id===row.stop));
  assert(row.times.every(([t])=>t>=0&&t<1440));
 }
});
test('Japan time and public holidays around UTC date change',()=>{
 assert.deepEqual(japanClock(new Date('2026-12-15T16:02:00Z')),{date:'2026-12-16',minute:62});
 assert.equal(dayType('2026-12-16',data),'weekday');
 assert.equal(dayType('2026-12-19',data),'holiday');
 assert.equal(dayType('2026-11-23',data),'holiday');
 assert.equal(dayType('2026-02-31',data),null);
 assert.equal(dayType('2028-05-01',data),null);
});
test('City center inner loop connects station to castle and does not jump across terminal',()=>{
 const seq=data.routes[0].days.weekday;
 const path=optionsFor(seq,hub,castle,hub)[0];
 assert.equal(path[1],id('新発田病院'));
 assert.equal(path.at(-1),castle);
 assert.deepEqual(optionsFor(seq,id('駅前通'),castle,hub),[]);
});
test('Boarding departures exclude final station arrival and display published sample times',()=>{
 const seq=data.routes[0].days.weekday;
 const departures=departuresFor(seq,hub);
 assert.equal(hm(departures[0][0]),'08:15');
 assert.equal(departures.length,11);
 assert.equal(hm(departuresFor(seq,castle)[0][0]),'08:30');
});
test('Zero and ordinary distances',()=>{
 const a=[37.94,139.33]; assert.equal(haversine(a,a),0);
 assert(haversine(a,[37.95,139.33])>1100);
});
