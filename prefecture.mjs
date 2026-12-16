import {haversine} from './logic.mjs?v=niigata-2';

const $=id=>document.getElementById(id);
const num=new Intl.NumberFormat('ja-JP');
const PREF='https://www.pref.niigata.lg.jp/sec/koutsuseisaku/1221760941146.html';
const NIIGATA='https://www.city.niigata.lg.jp/kurashi/doro/kotsu/navigation/kotsu-info/bus.html';
const KOTSU='https://www.niigata-kotsu.co.jp/~noriai/route-bus/timetable/route/';
const SHIBATA='https://www.city.shibata.lg.jp/kurashi/kotsu/bus/1021977.html';
const PALETTE=['#92391c','#1e639b','#13735b','#6942a0','#9b386a','#857018','#126c76','#174296'];
const colors=[...PALETTE];
const color=i=>colors[i%colors.length];
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/\s/g,'').replace(/万/g,'萬');
const formatDistance=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km';
const make=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;};
const anchor=(text,href)=>{const e=make('a',text);e.href=href;return e;};
function button(text,func){const b=make('button',text);b.type='button';b.addEventListener('click',func);return b;}
async function dataset(){
 const resp=await fetch('./data/prefecture.v1.json.gz');
 if(!resp.ok)throw Error('Prefecture dataset: HTTP '+resp.status);
 const bytes=new Uint8Array(await resp.arrayBuffer());
 if(bytes[0]!==0x1f||bytes[1]!==0x8b)return JSON.parse(new TextDecoder().decode(bytes));
 if(typeof DecompressionStream!=='function')throw Error('Please use an up-to-date browser for the prefecture dataset');
 return await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
export async function loadPrefecture(){
 const data=await dataset();
 const cities=new Map(data.cities.map(x=>[x.id,x]));
 const map=L.map('pref-map',{scrollWheelZoom:false,maxZoom:18});
 const tiles=L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',{maxNativeZoom:18,attribution:'<a href="https://maps.gsi.go.jp/">地理院タイル</a>'}).addTo(map);
 L.control.scale({imperial:false}).addTo(map);
 tiles.on('tileerror',()=>{if(!$('pref-locstatus').textContent)$('pref-locstatus').textContent='背景地図の一部を取得できません。停留所と路線は確認できます。';});
 map.createPane('prefStops').style.zIndex=470;
 map.createPane('prefDevice').style.zIndex=620;
 const routeLayer=L.layerGroup().addTo(map);
 const stopLayer=L.layerGroup().addTo(map);
 const focusLayer=L.layerGroup().addTo(map);
 const gpsLayer=L.layerGroup().addTo(map);
 const routeRenderer=L.canvas({padding:.35});
 const stopRenderer=L.canvas({padding:.25,pane:'prefStops',tolerance:4});
 const stopsByArea=new Map();
 const all=[];
 for (const [id,rows] of Object.entries(data.stops)) {
  const list=rows.map(([a,b,name,op,lines], i)=>({id:id+'-'+i,area:id,point:[a,b],name,op,lines,key:norm(name+' '+lines.join(' '))}));
  stopsByArea.set(id,list); all.push(...list);
 }
 const whole=L.latLngBounds(data.cities.flatMap(c=>c.bounds));
 let current='all', position=null, filter=[], selected=null, max=70, pending=0, ready=false, muted=false;
 let allInArea=all;
 const cityName=id=>cities.get(id)?.name??'区域未判定';
 const fit=pts=>map.fitBounds(pts,{padding:[22,22],maxZoom:15,animate:false});
 const operator=()=>$('pref-operator').value===''?null:Number($('pref-operator').value);
 function officialLink(city){
  const el=$('pref-official');
  el.replaceChildren(anchor('県のバス事業者・公式情報 ↗',PREF));
  if(city==='15100')el.append(' ／ ',anchor('新潟市のバス ↗',NIIGATA),' ／ ',anchor('新潟交通の時刻表 ↗',KOTSU));
  if(city==='15206')el.append(' ／ ',anchor('新発田市の時刻表 ↗',SHIBATA));
 }
 function initOperators(){
  const keys=new Set([...allInArea.map(s=>s.op),...(current==='all'?Object.values(data.routes).flat():data.routes[current]??[]).map(p=>p[0])]);
  $('pref-operator').replaceChildren(new Option('すべての事業者',''));
  for(const i of [...keys].sort((a,b)=>data.operators[a].localeCompare(data.operators[b],'ja')))
   $('pref-operator').append(new Option(data.operators[i],String(i)));
 }
 function renderLines(){
  routeLayer.clearLayers();
  if(!$('pref-show-lines').checked)return;
  const op=operator();
  const segments=(current==='all'?Object.values(data.routes).flat():data.routes[current]??[]);
  const grouped=new Map();
  for(const [i,parts] of segments){
   if(op!==null&&op!==i)continue;
   if(!grouped.has(i))grouped.set(i,[]);
   grouped.get(i).push(...parts);
  }
  for(const [i,parts] of grouped)
   L.polyline(parts,{renderer:routeRenderer,color:color(i),weight:op!==null?3.2:current==='all'?2:2.5,opacity:op!==null?.92:.7,interactive:false}).addTo(routeLayer);
 }
 function detail(s, zoom){
  selected=s;focusLayer.clearLayers();
  const pane=$('pref-detail');
  pane.replaceChildren(make('h3',s.name),make('p',cityName(s.area)+' ｜ '+data.operators[s.op],'hint'));
  if(s.lines.length){
   const list=make('ul'); list.setAttribute('aria-label','停留所に掲載されている路線');
   for(const label of s.lines)list.append(make('li',label));
   pane.append(list);
  }else pane.append(make('p','停留所データに路線名の記載はありません。','hint'));
  pane.append(make('p','2022年度の掲載情報です。','hint'));
  if(s.area==='15206')pane.append(anchor('新発田市公式時刻表 ↗',SHIBATA));
  else if(s.area==='15100')pane.append(anchor('新潟市の公式バス案内 ↗',NIIGATA));
  else pane.append(anchor('県の事業者案内 ↗',PREF));
  if(zoom){map.setView(s.point,Math.max(map.getZoom(),15),{animate:false});}
  L.circleMarker(s.point,{radius:9,color:'#fff',fillColor:color(s.op),fillOpacity:1,pane:'prefDevice',weight:2,interactive:false}).addTo(focusLayer);
  const n=make('strong',s.name);
  L.popup({autoPan:false,closeButton:true,offset:[0,-7]}).setLatLng(s.point).setContent(n).openOn(map);
  renderList();
 }
 function renderPins(){
  if(!ready||muted)return;
  stopLayer.clearLayers();
  if(!$('pref-show-stops').checked)return;
  if(current==='all'&&map.getZoom()<11){
   const counts=new Map();for(const s of filter)counts.set(s.area,(counts.get(s.area)??0)+1);
   for(const [code,count] of counts){
    const city=cities.get(code);if(!city)continue;
    const badge=make('span',num.format(count),'pref-bubble');
    const pin=L.marker(city.center,{title:city.name+' '+num.format(count)+'件',alt:city.name,icon:L.divIcon({className:'pref-city-pin',html:badge,iconSize:[38,28],iconAnchor:[19,14]})}).addTo(stopLayer);
    pin.bindTooltip(make('b',city.name)).on('click',()=>{$('area').value=code;$('area').dispatchEvent(new Event('change'));});
   }
   return;
  }
  const view=map.getBounds().pad(.12);
  for(const s of filter){
   if(!view.contains(s.point))continue;
   const a=L.circleMarker(s.point,{renderer:stopRenderer,pane:'prefStops',radius:map.getZoom()>=14?5.5:3.4,color:'#fff',weight:1.3,fillColor:color(s.op),fillOpacity:.9}).addTo(stopLayer);
   a.bindTooltip(make('b',s.name)).on('click',()=>detail(s,false));
  }
 }
 function renderList(){
  const visible=filter.slice(0,max);
  $('pref-list').replaceChildren();
  const scope=current==='all'?'県全体':cityName(current);
  $('pref-results').textContent=scope+'：'+num.format(filter.length)+'件'+(position?'（現在地からの直線距離順）':'')+(visible.length<filter.length?' ／ '+visible.length+'件表示':'');
  $('pref-more').hidden=visible.length>=filter.length;
  for(const s of visible){
   const item=make('li');
   const b=button(s.name,()=>detail(s,true));
   b.dataset.place=s.name;
   if(s===selected)b.setAttribute('aria-current','true');
   b.append(make('small',position?formatDistance(s.distance):cityName(s.area)));
   item.append(b);$('pref-list').append(item);
  }
 }
 function filterView(){
  const q=norm($('pref-query').value), op=operator();
  filter=allInArea.filter(s=>(op===null||s.op===op)&&(!q||s.key.includes(q)));
  if(position){
   for(const s of filter)s.distance=haversine(position,s.point);
   filter.sort((a,b)=>a.distance-b.distance);
  }else if(q){
   const rank=s=>norm(s.name)===q?0:norm(s.name).includes(q)?1:2;
   filter.sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'ja'));
  }
  max=70;
  if(selected&&!filter.includes(selected)){selected=null;focusLayer.clearLayers();map.closePopup();$('pref-detail').replaceChildren(make('p','停留所を選ぶと掲載路線を表示します。','hint'));}
  renderList();renderPins();
 }
 function selectArea(code){
  current=code;
  allInArea=code==='all'?all:stopsByArea.get(code)??[];
  selected=null;focusLayer.clearLayers();map.closePopup();
  $('pref-heading').textContent=(code==='all'?'新潟県全体':cityName(code))+'の路線と停留所';
  $('pref-summary').textContent=code==='all'?data.cities.length+'市町村 / '+num.format(all.length)+'件':num.format(allInArea.length)+'件の停留所';
  $('pref-query').value='';
  $('pref-detail').replaceChildren(make('p','停留所を選ぶと掲載路線を表示します。','hint'));
  officialLink(code);initOperators();
  muted=true;
  map.invalidateSize({pan:false});
  fit(code==='all'?whole:cities.get(code).bounds);
  muted=false;ready=true;
  filterView();renderLines();
  if(position)$('pref-locstatus').textContent='掲載停留所を現在地からの直線距離順で表示中。';
 }
 map.on('moveend',renderPins);
 $('pref-home').addEventListener('click',()=>fit(current==='all'?whole:cities.get(current).bounds));
 $('pref-query').addEventListener('input',()=>{clearTimeout(pending);pending=setTimeout(filterView,85);});
 $('pref-operator').addEventListener('change',()=>{filterView();renderLines();});
 $('pref-show-lines').addEventListener('change',renderLines);
 $('pref-show-stops').addEventListener('change',renderPins);
 $('pref-more').addEventListener('click',()=>{max+=70;renderList();});
 $('pref-locate').addEventListener('click',()=>{
  const status=$('pref-locstatus'), btn=$('pref-locate');
  if(!navigator.geolocation){status.textContent='現在地を取得できないブラウザです。';return;}
  status.textContent='現在地を確認中…';btn.disabled=true;
  navigator.geolocation.getCurrentPosition(({coords})=>{
   btn.disabled=false;
   position=[coords.latitude,coords.longitude];gpsLayer.clearLayers();
   L.circle(position,{radius:coords.accuracy,color:'#185bd4',dashArray:'4 4',fillOpacity:.08,interactive:false}).addTo(gpsLayer);
   L.circleMarker(position,{radius:7,pane:'prefDevice',color:'#fff',weight:2,fillColor:'#1456cd',fillOpacity:1}).bindTooltip('現在地').addTo(gpsLayer);
   filterView();
   const near=filter[0];
   if(near&&near.distance<10000)fit([position,near.point]);
   status.textContent=near?'掲載停留所を距離順で表示（位置精度 約'+formatDistance(coords.accuracy)+'）'+(near.distance>=10000?'。現在地はこの表示エリアから離れています。':'。'):'絞り込み条件に該当する停留所がありません。';
  },err=>{btn.disabled=false;status.textContent=err.code===1?'位置情報の許可がありません。':'現在地を取得できませんでした。';},{timeout:9000,maximumAge:30000});
 });
 return {selectArea};
}
