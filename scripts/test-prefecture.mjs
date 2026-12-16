import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ayameException} from '../logic.mjs';
const d=JSON.parse(gunzipSync(readFileSync(new URL('../data/prefecture.v1.json.gz',import.meta.url))));
test('Prefecture coverage reconciles to all 30 natively coded municipalities',()=>{
 assert.equal(d.cities.length,30);
 assert.equal(new Set(d.cities.map(x=>x.id)).size,30);
 assert.equal(d.cities.reduce((a,c)=>a+c.count,0),8653);
 assert(d.cities.some(c=>c.id==='15206'&&c.name==='新発田市'));
 assert.equal(d.cities.find(c=>c.id==='15100').count,1926);
 assert(d.cities.every(c=>d.stops[c.id].length===c.count));
 assert(d.cities.every(c=>c.count>0));
});
test('Stop and route geometries use known operators and Niigata bounds',()=>{
 let pieces=0;
 const point=([lat,lon])=>assert(lat>36.7&&lat<39&&lon>137.4&&lon<140.3,[lat,lon]);
 for(const s of Object.values(d.stops).flat()){
  point(s);assert(s[2]&&d.operators[s[3]]&&Array.isArray(s[4]));
 }
 for(const parts of Object.values(d.routes))for(const [op,lines] of parts){
  assert(d.operators[op]&&lines.length);
  for(const l of lines){pieces++;assert(l.length>=2);l.forEach(point);}
 }
 assert.equal(pieces,3395);
});
test('New Year departures not inferred, verified festival stops excluded',()=>{
 assert.equal(ayameException('2026-12-29','新発田駅'),'year-end');
 assert.equal(ayameException('2027-01-03','新発田駅'),'year-end');
 assert.equal(ayameException('2027-01-04','新発田駅'),null);
 assert.equal(ayameException('2027-01-10','新発田駅','中町'),'festival-stop');
 assert.equal(ayameException('2027-01-10','新発田市役所前'),'festival-stop');
 assert.equal(ayameException('2027-01-10','新発田駅'),null);
});
