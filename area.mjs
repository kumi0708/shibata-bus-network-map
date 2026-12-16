const $=id=>document.getElementById(id);
const select=$('area');
let controller=null;
let loading=null;
let epoch=0;
const incoming=new URLSearchParams(location.search).get('area');
if(incoming&&Array.from(select.options).some(o=>o.value===incoming))select.value=incoming;
async function show(){
 const current=select.value,isAyame=current==='ayame', serial=++epoch;
 $('ayame-view').hidden=!isAyame;
 $('pref-view').hidden=isAyame;
 $('mast-area').textContent=isAyame?'新発田市':current==='all'?'新潟県全体':select.selectedOptions[0].textContent.replace('（県データ）','');
 $('mast-sub').textContent=isAyame?'あやめバス・発車予定':'路線・停留所 / 2022年度';
 $('area-note').textContent=isAyame?'県内30市町村の路線・停留所に切り替えできます。':'発車予定は新発田市のあやめバス画面で確認できます。';
 if(isAyame){requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));return;}
 try {
  $('pref-caution').textContent='この画面は2022年度版の路線・停留所です。現在の運行・時刻は公式案内でお確かめください。';
  if(!controller){
   loading??=import('./prefecture.mjs?v=niigata-2').then(mod=>mod.loadPrefecture()).catch(e=>{loading=null;throw e;});
   $('pref-summary').textContent='地図データを読み込み中…';
   controller=await loading;
  }
  if(serial===epoch)controller.selectArea(current);
 } catch(e){
  if(serial!==epoch)return;
  $('pref-summary').textContent='県データを読み込めませんでした。';
  $('pref-caution').textContent='再読み込みするか、下の公式案内をご利用ください。';
  const a=document.createElement('a');a.href='https://www.pref.niigata.lg.jp/sec/koutsuseisaku/1221760941146.html';a.textContent='新潟県のバス案内';$('pref-official').replaceChildren(a);
  console.error(e);
 }
}
select.addEventListener('change',show);
show();
