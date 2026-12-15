// 領収書（2026/12/15）：今日の予定で「領収書」と書いてあるお金の予定（安藝さんの利用料の受取など）に「🧾 領収書」ボタンを出す。
// 押すと宛名・金額・但し書き・担当を確認して、A4 1枚に印刷する（上＝お客様にお渡しする分、下＝控え）。印鑑欄はなし。
const RECEIPT_ISSUER={co:'株式会社イケイケカンパニー', name:'アロハハウス', zip:'〒194-0022', addr:'東京都町田市森野4-17-17', tel:'TEL 042-785-5023'};
function isShashokuSch(s){ return !s['利用者ID'] && /カイテク/.test(s['内容']||'') && /社食あり/.test(s['内容']||''); } // カイテク（単発バイト）で社食ありの人（2026/12/15）
const SHASHOKU_PRICE=200;
function isReceiptSch(s){ return (/お金|金銭/.test(s['種別']||'') && /領収書/.test(s['内容']||'')) || isShashokuSch(s); }
function receiptGuess(s){
  const c=String(s['内容']||'');
  if(isShashokuSch(s)){ const n=c.match(/カイテク出勤[：:]\s*([^（(]+?)さん/); return {amount:SHASHOKU_PRICE, tadashi:'社食代（昼食1食）', to:n?n[1].trim():''}; }
  const m=c.match(/([\d,]{3,})円/); const amount=m?+m[1].replace(/,/g,''):0;
  const p=c.match(/\d+月分[^｜（）・／\s]*/); const what=p?p[0]:'';
  return {amount, tadashi:'アロハハウス利用料'+(what?'（'+what+'）':'')};
}
function receiptNo(date,room){ const rm=String(room||'').replace(/\D/g,''); return 'R'+String(date).replace(/-/g,'')+'-'+(rm||'S'); }
function yen(n){ return '¥'+(+n||0).toLocaleString()+'-'; }
function jpDate(d){ const [y,m,dd]=String(d).split('-').map(Number); return `${y}年${m}月${dd}日`; }
function receiptHalf(v,copy){
  const big=+v.amount>=50000;
  return `<div class="rc-half">
  <div class="rc-top"><div class="rc-title">${copy?'領収書（控）':'領　収　書'}</div><div class="rc-meta">No. ${esc(v.no)}<br>発行日 ${esc(jpDate(v.date))}</div></div>
  <div class="rc-to"><span>${esc(v.to)}</span>　様</div>
  <div class="rc-amt"><span class="lb">金額</span><span class="v">${esc(yen(v.amount))}</span></div>
  <div class="rc-tadashi">但し　${esc(v.tadashi)}　として<br>上記の金額を正に領収いたしました。</div>
  <div class="rc-foot">
    <div class="rc-stamp">${!copy&&big?'収入<br>印紙':''}</div>
    <div class="rc-iss"><b>${esc(RECEIPT_ISSUER.co)}</b><br>${esc(RECEIPT_ISSUER.name)}<br>${esc(RECEIPT_ISSUER.zip)} ${esc(RECEIPT_ISSUER.addr)}<br>${esc(RECEIPT_ISSUER.tel)}<br>受領担当：${esc(v.staff||'')}</div>
  </div>
  ${copy?`<div class="rc-sign"><span>お客様受取確認（サイン）</span><span class="ln"></span></div>`:''}
</div>`;
}
function printReceipt(v){
  let area=document.getElementById('receiptPrint'); if(!area){ area=document.createElement('div'); area.id='receiptPrint'; document.body.appendChild(area); }
  area.innerHTML=receiptHalf(v,false)+'<div class="rc-cut">✂ - - - - - - - - - - - - きりとり - - - - - - - - - - - - ✂</div>'+receiptHalf(v,true);
  document.body.classList.add('print-receipt'); const pg=document.createElement('style'); pg.id='rcPage'; pg.textContent='@page{size:A4 portrait;margin:10mm}'; document.head.appendChild(pg); /* 領収書のときだけ縦（ほかの印刷は横のまま）2026/12/15 */ const off=()=>{ document.body.classList.remove('print-receipt'); const s=document.getElementById('rcPage'); if(s) s.remove(); };
  window.addEventListener('afterprint',off,{once:true}); setTimeout(()=>window.print(),80); setTimeout(off,60000);
}
function openReceipt(s,r){
  const g=receiptGuess(s); const date=s['日付']||D.date||todayStr();
  const v={no:receiptNo(date,r['部屋']), date, to:g.to||String(r['氏名']||''), amount:g.amount, tadashi:g.tadashi, staff:(document.querySelector('#staff')&&document.querySelector('#staff').value)||LS('hc_staff')||''};
  let ov=document.getElementById('rcModal'); if(ov) ov.remove();
  ov=document.createElement('div'); ov.id='rcModal';
  ov.innerHTML=`<div class="rc-box"><h3 style="margin:0 0 8px">🧾 領収書を発行</h3>
  <div class="muted" style="font-size:12px;margin-bottom:8px">${esc(s['内容']||'')}</div>
  <label>宛名<input id="rcTo" value="${esc(v.to)}"></label>
  <label>金額（円）<input id="rcAmt" inputmode="numeric" value="${v.amount||''}"></label>
  <label>但し書き<input id="rcTad" value="${esc(v.tadashi)}"></label>
  <label>受領日<input id="rcDate" type="date" value="${esc(v.date)}"></label>
  <label>受領担当<input id="rcStaff" list="rcStaffList" value="${esc(v.staff)}"><datalist id="rcStaffList">${(D.staff||[]).map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
  <div id="rcMsg" style="color:#c0392b;font-size:13px;min-height:18px"></div>
  <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" id="rcCancel" class="btn">やめる</button><button type="button" id="rcPrint" class="btn primary">A4で印刷（上：お渡し／下：控え）</button></div></div>`;
  document.body.appendChild(ov);
  ov.onclick=e=>{ if(e.target===ov) ov.remove(); };
  ov.querySelector('#rcCancel').onclick=()=>ov.remove();
  ov.querySelector('#rcPrint').onclick=()=>{
    const amt=+String(ov.querySelector('#rcAmt').value).replace(/[,，円\s]/g,''); const st=ov.querySelector('#rcStaff').value.trim(); const msg=ov.querySelector('#rcMsg');
    if(!(amt>0)){ msg.textContent='金額を入れてください'; return; } if(!st){ msg.textContent='受領担当を入れてください'; return; }
    const d=ov.querySelector('#rcDate').value||v.date;
    printReceipt({no:receiptNo(d,r['部屋']), date:d, to:ov.querySelector('#rcTo').value.trim(), amount:amt, tadashi:ov.querySelector('#rcTad').value.trim(), staff:st});
    ov.remove();
  };
}
(function(){ const st=document.createElement('style'); st.textContent=`
.rc-btn{margin-left:6px;padding:3px 10px;font-size:13px;font-weight:700;border:2px solid #b35c00;background:#fff3e0;color:#b35c00;border-radius:8px;cursor:pointer;white-space:nowrap}
#rcModal{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px}
#rcModal .rc-box{background:#fff;border-radius:12px;padding:16px;width:min(460px,100%);max-height:90vh;overflow:auto}
#rcModal label{display:block;font-size:13px;font-weight:700;margin-bottom:8px}
#rcModal input{display:block;width:100%;box-sizing:border-box;font-size:16px;padding:6px 8px;border:2px solid #999;border-radius:6px;margin-top:2px}
#receiptPrint{display:none}
@media print{
  body.print-receipt>*:not(#receiptPrint){display:none!important}
  body.print-receipt #receiptPrint{display:block;font-family:"Yu Mincho","Hiragino Mincho ProN",serif;color:#000}
  .rc-half{height:128mm;box-sizing:border-box;padding:6mm 10mm;border:1px solid #000;position:relative}
  .rc-cut{height:17mm;line-height:17mm;text-align:center;font-size:9pt;color:#555;font-family:sans-serif}
  .rc-top{display:flex;justify-content:space-between;align-items:flex-start}
  .rc-title{font-size:22pt;font-weight:700;letter-spacing:4px;border-bottom:2px double #000;padding:0 8mm}
  .rc-meta{font-size:10pt;text-align:right;line-height:1.6}
  .rc-to{margin-top:6mm;font-size:15pt;border-bottom:1px solid #000;width:110mm;padding-bottom:1mm}
  .rc-to span{font-size:17pt}
  .rc-amt{margin:7mm auto 0;width:130mm;border:2px solid #000;padding:3mm 6mm;display:flex;align-items:baseline;gap:6mm}
  .rc-amt .lb{font-size:12pt}.rc-amt .v{font-size:24pt;font-weight:700;flex:1;text-align:center}.rc-amt .tx{font-size:9pt}
  .rc-tadashi{margin-top:5mm;font-size:11.5pt;line-height:1.8}
  .rc-foot{position:absolute;left:10mm;right:10mm;bottom:6mm;display:flex;justify-content:space-between;align-items:flex-end}
  .rc-stamp{width:22mm;height:26mm;display:flex;align-items:center;justify-content:center;text-align:center;font-size:9pt;color:#666}
  .rc-stamp:not(:empty){border:1px dashed #666}
  .rc-iss{font-size:10pt;line-height:1.5;text-align:left}
  .rc-iss b{font-size:12pt}
  .rc-sign{position:absolute;left:10mm;bottom:8mm;font-size:10pt;display:flex;align-items:flex-end;gap:3mm}
  .rc-sign .ln{display:inline-block;width:60mm;border-bottom:1px solid #000;height:8mm}
}`; document.head.appendChild(st); })();
