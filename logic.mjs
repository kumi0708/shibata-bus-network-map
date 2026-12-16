const jst = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function japanClock(now = new Date()) {
 const [date,hm] = jst.format(now).split(' ');
 const [h,m]=hm.split(':').map(Number);
 return {date,minute:h*60+m};
}
export const hm = minute => [Math.floor(minute/60),minute%60].map(n=>String(n).padStart(2,'0')).join(':');
export function dayType(date, data) {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date<data.effective || !data.holidayYears.includes(Number(date.slice(0,4)))) return null;
 const d=new Date(date+'T00:00:00Z'); if (!Number.isFinite(d.valueOf()) || d.toISOString().slice(0,10)!==date) return null;
 return [0,6].includes(d.getUTCDay()) || data.holidays.includes(date) ? 'holiday' : 'weekday';
}
export function optionsFor(seq, from, to, hub) {
 if (!from||!to||from===to) return [];
 const out=[];
 for(let i=0;i<seq.length-1;i++){
  if(seq[i].stop!==from)continue;
  for(let j=i+1;j<seq.length;j++){
   if(seq[j].stop===to){out.push(seq.slice(i,j+1).map(x=>x.stop));break;}
   if(seq[j].stop===hub)break; // Avoid implying through service across the hub.
  }
 }
 return out.sort((a,b)=>a.length-b.length);
}
export function departuresFor(seq, stop) {
 return seq.flatMap((row,i)=>i<seq.length-1 && row.stop===stop &&
   !(i===seq.length-2 && seq[i+1].stop===seq[0].stop)
   ? row.times : []).sort((a,b)=>a[0]-b[0]).filter((x,i,a)=>!i||String(x)!==String(a[i-1]));
}
export function haversine(a,b){
 const r=Math.PI/180, d=(b[0]-a[0])*r, e=(b[1]-a[1])*r;
 const v=Math.sin(d/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(e/2)**2;
 return 12742000*Math.asin(Math.sqrt(Math.min(1,v)));
}

const festivalStops=new Set(['新発田市役所前','中町','石川小路']);
export function ayameException(date, from='', to=''){
 const monthDay=date.slice(5);
 if(monthDay>='12-29'||monthDay<='01-03')return 'year-end';
 if(date==='2027-01-10' && (festivalStops.has(from)||festivalStops.has(to)))return 'festival-stop';
 return null;
}
