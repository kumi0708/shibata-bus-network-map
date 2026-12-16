import {dayType,japanClock,optionsFor,departuresFor,haversine,hm,ayameException} from './logic.mjs?v=niigata-2';

function node(tag, text='', cls='') {
 const n=document.createElement(tag); n.textContent=text; if(cls)n.className=cls; return n;
}
function link(text,url){const n=node('a',text);n.href=url;return n;}
function button(text,fn){const n=node('button',text);n.type='button';n.addEventListener('click',fn);return n;}
const $=id=>document.getElementById(id);
const fmtM=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km';
const normalized=s=>s.normalize('NFKC').toLowerCase().replace(/[\sヶ]/g,'');
const notes={'*':'運行後は営業所行き','#':'運行後は上荒沢方面への便','$':'川東コミュニティバス（循環後は営業所行き）'};
async function main() {
 const response=await fetch('./data/network.json');
 if(!response.ok)throw Error('data');
 const data=await response.json();
 const stops=new Map(data.stops.map(s=>[s.id,s]));
 const routes=data.routes;
 const allPoints=data.stops.filter(s=>s.point).map(s=>s.point);
 const hub=data.stops.find(s=>s.name==='新発田駅').id;
 let from=hub,to='',active='',position=null, userDot=null;
 const date=$('date');
 date.value=japanClock().date;
 date.min=data.effective;
 date.max=Math.max(...data.holidayYears)+'-12-31';
 let map=null,tileError=false;
 let lines=null,pins=null,loc=null;
 if(window.L){
  map=L.map('map',{scrollWheelZoom:false,tap:false,maxZoom:18});
  const tile=L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',{maxNativeZoom:18,attribution:'<a href="https://maps.gsi.go.jp/">地理院タイル</a>'}).addTo(map);
  tile.on('tileerror',()=>{if(!tileError){tileError=true; $('loc-status').textContent='背景地図の一部を取得できません。停留所と時刻は表示できます。';}});
  map.createPane('devicePosition').style.zIndex=640;
  lines=L.layerGroup().addTo(map); pins=L.layerGroup().addTo(map);loc=L.layerGroup().addTo(map);
  L.control.scale({imperial:false}).addTo(map);
 }else{
  $('map').textContent='地図を読み込めません。停留所検索と時刻表をご利用ください。';
 }
 const fit=(points,maxZoom=16)=>{if(!map || !points.length)return;map.fitBounds(points,{padding:[28,28],maxZoom,animate:false});};
 function recenter(){fit(allPoints);}
 function mapFocus(id){
  const s=stops.get(id);if(!map||!s?.point)return;
  map.setView(s.point,Math.max(map.getZoom(),15),{animate:false});
 }
 function setStop(id, pan=true){from=id;$('from').value=id;render(true);if(pan)mapFocus(id);}
 for(const id of ['from','to']) {
  const select=$(id);if(id==='to')select.append(new Option('指定しない',''));
  for(const s of data.stops.slice().sort((a,b)=>a.name.localeCompare(b.name,'ja'))) select.append(new Option(s.name,s.id));
 }
 $('from').value=from;
 function seq(r){return r.days[dayType(date.value,data)??'weekday'];}
 function directions(r){return ayameException(date.value,stops.get(from)?.name,stops.get(to)?.name)==='festival-stop'?[]:optionsFor(seq(r),from,to,hub);}
 function choose(r,shouldFit=true){
  active=r?.id??'';render(true);
  if(shouldFit){const selected=r?(directions(r)[0]??seq(r).map(x=>x.stop)).map(id=>stops.get(id).point).filter(Boolean):allPoints;fit(selected);}
 }
 function renderRoutes(){
  if($('routebar').children.length){for(const b of $('routebar').children)b.setAttribute('aria-pressed',String(b.dataset.route===active));return;}
  for(const r of [null,...routes]){
   const b=button(r?r.title:'全路線',()=>choose(r));b.dataset.route=r?.id??'';
   b.setAttribute('aria-pressed',String((r?.id??'')===active));
   if(r){const sw=node('span','','sw');sw.style.setProperty('--sw',r.color);sw.setAttribute('aria-hidden','true');b.prepend(sw);}
   $('routebar').append(b);
  }
 }
 function renderList(){
  const q=normalized($('query').value.trim());
  const selected=routes.find(r=>r.id===active);
  let list=data.stops.filter(s=>(!selected||seq(selected).some(x=>x.stop===s.id))&&(!q||normalized(s.name).includes(q)));
  if(position)list=list.slice().sort((a,b)=>(a.point?haversine(position,a.point):Infinity)-(b.point?haversine(position,b.point):Infinity));
  $('list-title').textContent=(position?'近い停留所順':'停留所一覧')+' · '+list.length+'件';
  $('stoplist').replaceChildren();
  if(!list.length)$('stoplist').append(node('li','一致する停留所がありません。','hint'));
  for(const s of list){
   const li=node('li'), b=button(s.name,()=>setStop(s.id));
   b.dataset.stop=s.id;
   if(s.id===from)b.setAttribute('aria-current','true');
   b.append(node('small',!s.point?'地図未掲載':position?fmtM(haversine(position,s.point))+'（直線）':'地図'));
   li.append(b);$('stoplist').append(li);
  }
 }
 function renderMap(){
  if(!map)return;
  lines.clearLayers();pins.clearLayers();
  const subset=active?routes.filter(r=>r.id===active):routes;
  const passing=new Set(subset.flatMap(r=>seq(r).map(x=>x.stop)));
  const draw=(ids,color,weight,opacity)=>{
   let piece=[];
   const flush=()=>{if(piece.length>1)L.polyline(piece,{color,weight,opacity,dashArray:'7 5',interactive:false}).addTo(lines);piece=[];};
   for(const id of ids){const p=stops.get(id).point;if(p)piece.push(p);else flush();}
   flush();
  };
  const chosen=subset.flatMap(r=>directions(r).slice(0,1).map(path=>[r,path]));
  // Coincident loops are drawn once in the network overview; each direction is highlighted on selection.
  const display=active?subset:[routes[0],routes[2]];
  for(const r of display){draw(seq(r).map(x=>x.stop),active?r.color:'#6b5868',active?4:2.5,active?.95:.68);}
  for(const [r,path] of chosen)draw(path,r.color,6,1);
  for(const s of data.stops){
   if(!s.point||(!passing.has(s.id)&&s.id!==from&&s.id!==to))continue;
   const role=s.id===from?'乗車':s.id===to?'降車':s.id===hub?'駅':'';
   const icon=L.divIcon({className:'station-pin'+(s.id===from?' active':s.id===to?' terminal':s.id===hub?' hub':''),html:role?role.slice(0,1):'·',iconSize:[21,21],iconAnchor:[10,10]});
   const marker=L.marker(s.point,{icon,title:s.name,alt:s.name,riseOnHover:true,zIndexOffset:role?300:0}).addTo(pins);
   marker.bindTooltip(node('strong',s.name+(role?' · '+role:'')),{direction:'top',offset:[0,-8]});
   marker.on('click',()=>{setStop(s.id,false);});
  }
 }
 function renderJourney(){
  const out=$('journey');out.replaceChildren();
  if(!to){out.append(node('p','降りる停留所を選ぶと、通る路線と停留所の順番を確認できます。','hint'));return;}
  if(from===to){out.append(node('p','乗る停留所と降りる停留所を別に選んでください。','hint'));return;}
  if(ayameException(date.value,stops.get(from).name,stops.get(to).name)==='festival-stop'){
   out.append(node('p','2027年1月10日は選んだ停留所が終日休止です。別の停留所を選んでください。','hint'));return;
  }
  const hits=routes.flatMap(r=>directions(r).slice(0,1).map(path=>({r,path}))).sort((a,b)=>a.path.length-b.path.length);
  if(!hits.length){out.append(node('p','駅をまたがずに結ぶ路線は見つかりません。乗り継ぎや別経路は公式案内をご確認ください。','hint'));return;}
  for(const {r,path} of hits){
   const item=node('article','','journey-item');item.style.setProperty('--sw',r.color);
   const b=button(r.title+' · '+r.nick,()=>choose(r));b.setAttribute('aria-pressed',String(r.id===active));
   item.append(b,node('p',stops.get(from).name+' → '+stops.get(to).name+' ／ 途中 '+(path.length-2)+' 停留所'));
   const details=node('details');details.append(node('summary','停留所を順番に見る'));
   const list=node('ol','','path-list');for(const id of path)list.append(node('li',stops.get(id).name+(stops.get(id).point?'':' · 地図未掲載')));
   details.append(list);item.append(details);out.append(item);
  }
  out.append(node('p','路線の候補です。一部の便は停留所を通過します。次の発車一覧は選んだ乗車停留所の予定で、行き先への到着を保証するものではありません。','hint'));
 }
 function renderTimes(){
  const out=$('departures'); out.replaceChildren();
  const mode=dayType(date.value,data);
  if(!mode){out.append(node('p','この日付の運行日区分は確認できません。下の市公式案内をご確認ください。'),link('公式時刻表',data.sources.timetable));return;}
  const special=ayameException(date.value,stops.get(from).name);
  if(special){
   const message=special==='festival-stop'
    ? '2027年1月10日：'+stops.get(from).name+'は終日休止です。'
    : '年末年始は便ごとに変更があるため、発車予定を表示していません。公式時刻表の欄外をご確認ください。';
   out.append(node('p',message),link(special==='festival-stop'?'公式の運行変更案内 ↗':'公式時刻表・利用ガイド ↗',special==='festival-stop'?'https://bus.shibata.jp/map/ayame/':data.sources.guide));return;
  }
  const now=japanClock();const today=date.value===now.date;
  const before=date.value<now.date;
  const candidates=active?routes.filter(r=>r.id===active):routes;
  out.append(node('p',stops.get(from).name+' ｜ '+(mode==='weekday'?'平日':'土・日・祝')+'ダイヤ'+(today?'（日本時間）':'')));
  let count=0, upcoming=0;
  for(const r of candidates){
   const times=departuresFor(seq(r),from);
   if(!times.length)continue;
   count++;
   const row=node('div','','time-row');row.style.setProperty('--sw',r.color);
   const title=node('div');title.append(node('b',r.title),link('公式時刻表 ↗',r.source[mode]));
   const group=node('div','','time-group');let nextSet=false;
   for(const [t,mark] of times){
    const next=!before&&(!today||t>=now.minute)&&!nextSet;
    if(next){nextSet=true;upcoming++;}
    const chip=node('span',(next?'次 ':'')+hm(t),'time'+(next?' next':''));
    if(mark){chip.title=notes[mark];chip.append(node('small',' '+mark));chip.setAttribute('aria-label',chip.textContent+' '+notes[mark]);}
    group.append(chip);
   }
   row.append(title,group);out.append(row);
  }
  if(!count)out.append(node('p','選んだ路線・日付に、この停留所からの発車時刻はありません。','hint'));
  else if(today&&!upcoming)out.append(node('p','今日の掲載便は終了しました。別の日は日付を変更してください。','hint'));
 }
 function render(refreshRoutes=false){if(refreshRoutes)renderRoutes();renderList();renderMap();renderJourney();renderTimes();}
 $('query').addEventListener('input',()=>{if(!$('listbox').open)$('listbox').open=true;renderList();});
 $('from').addEventListener('change',e=>setStop(e.target.value));
 $('to').addEventListener('change',e=>{to=e.target.value; const hit=routes.filter(r=>directions(r).length).sort((a,b)=>directions(a)[0].length-directions(b)[0].length)[0];if(hit)choose(hit);else render(true);});
 $('clear').addEventListener('click',()=>{to='';$('to').value='';choose(null);});
 $('castle').addEventListener('click',()=>{
  from=hub;to=data.stops.find(s=>s.name==='新発田城址公園').id;$('from').value=from;$('to').value=to;choose(routes[0]);
 });
 $('home').addEventListener('click',()=>choose(null));
 date.addEventListener('change',()=>{render();});
 $('locate').addEventListener('click',()=>{
  const msg=$('loc-status');
  if(!navigator.geolocation){msg.textContent='このブラウザでは現在地を取得できません。';return;}
  $('locate').disabled=true;msg.textContent='現在地を確認中…';
  navigator.geolocation.getCurrentPosition(({coords})=>{
   $('locate').disabled=false;position=[coords.latitude,coords.longitude];
   const accuracy=coords.accuracy;
   if(map){
    loc.clearLayers();userDot=L.circleMarker(position,{radius:7,color:'#fff',fillColor:'#1456cd',fillOpacity:1,weight:2,pane:'devicePosition'}).addTo(loc);
    userDot.bindTooltip('現在地');
    L.circle(position,{radius:accuracy,color:'#1456cd',dashArray:'4 5',fillOpacity:.08,interactive:false}).addTo(loc);
    const near=data.stops.filter(s=>s.point).sort((a,b)=>haversine(position,a.point)-haversine(position,b.point))[0];
    if(haversine(position,near.point)<12000)fit([position,near.point],15);else recenter();
   }
   const nearest=Math.min(...allPoints.map(p=>haversine(position,p)));
   msg.textContent='掲載停留所を現在地からの距離順で表示（位置精度 約'+fmtM(accuracy)+'）'+(nearest>12000?'。現在地は地図の表示範囲外です。':'。');
   if(active)choose(null,false);else renderList();
   $('listbox').open=true;
  },err=>{$('locate').disabled=false;msg.textContent=err.code===1?'位置情報の許可がありません。ブラウザの設定をご確認ください。':'現在地を取得できませんでした。電波の届く場所でお試しください。';},{enableHighAccuracy:false,timeout:9000,maximumAge:30000});
 });
 $('summary').textContent=routes.length+'方面 / '+data.stops.length+'停留所';
 render(true);recenter();
 setInterval(renderTimes,30000);
}
main().catch(error=>{console.error(error);$('departures').textContent='データの読み込みに失敗しました。再読み込みするか、市の公式案内をご利用ください。';});
