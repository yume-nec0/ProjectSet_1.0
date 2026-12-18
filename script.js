const KEY="expo-compare-v1";
const $=id=>document.getElementById(id);
const uid=()=>Math.random().toString(36).slice(2,9);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const yen=n=>"¥"+Math.round(n).toLocaleString("ja-JP");
const sample=()=>[
 {id:uid(),name:"展示台(白)",cat:"備品",size:"W900×D450×H900mm",qty:4,offers:[
  {id:uid(),site:"Amazon",type:"購入",price:12800,url:"",note:"送料無料"},
  {id:uid(),site:"ホームセンター",type:"購入",price:11500,url:"",note:"店頭受取"},
  {id:uid(),site:"レンタルA",type:"レンタル",price:3000,url:"",note:"3日間"}]},
 {id:uid(),name:"プロジェクター",cat:"機材",size:"W300×D220×H90mm",qty:2,offers:[
  {id:uid(),site:"Amazon",type:"購入",price:42000,url:"",note:""},
  {id:uid(),site:"レンタルA",type:"レンタル",price:9800,url:"",note:"3日間"}]}];
let items=[];const readLocal=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||"null");return Array.isArray(v)?v:null}catch(e){return null}};



const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(items))}catch(e){}};
const days=3;
let trash=[],trashT=null;
let grp="all";const vis=(g=grp)=>g==="all"?items:items.filter(i=>i.g===g);
function showToast(){clearTimeout(trashT);if(!trash.length){$("toast").style.display="none";return}
 $("t-msg").textContent=trash[trash.length-1].label;$("toast").style.display="flex";
 trashT=setTimeout(()=>{trash=[];showToast()},30000)}
function pushTrash(label,fn){trash.push({label,fn});showToast()}
$("t-undo").onclick=()=>{const x=trash.pop();if(x){x.fn();render()}showToast()};
const closeM=()=>{$("modal").style.display="none"};
$("m-no").onclick=closeM;$("modal").onclick=e=>{if(e.target.id==="modal")closeM()};
function askDel(id){const it=items.find(i=>i.id===id);if(!it)return;
 $("m-msg").textContent=`「${it.name}」を削除しますか？登録したサイト・価格も一緒に削除されます。`;$("modal").style.display="flex";
 $("m-ok").onclick=()=>{const idx=items.indexOf(it);if(idx<0)return closeM();items.splice(idx,1);closeM();
  pushTrash(`「${it.name}」を削除しました`,()=>{items.splice(Math.min(idx,items.length),0,it)});render()}}
function delOffer(v){const[a,b]=v.split("|"),it=items.find(i=>i.id===a);if(!it)return;const idx=it.offers.findIndex(o=>o.id===b);if(idx<0)return;const o=it.offers[idx];it.offers.splice(idx,1);
 pushTrash(`「${o.site}」の価格を削除しました`,()=>{const t=items.find(i=>i.id===a);if(t)t.offers.splice(Math.min(idx,t.offers.length),0,o)});render()}
const sizeText=it=>(it.w||it.d||it.h)?`W${it.w||"-"}×D${it.d||"-"}×H${it.h||"-"}mm`:(it.size||"未入力");
const eff=o=>o.type==="レンタル"?o.price*days:o.price;
const cost=(o,it,m=scen)=>{const n=need(it,m);return n?eff(o)*n+(+o.ship||0):0};
const best=it=>it.offers.length?Math.min(...it.offers.map(o=>cost(o,it))):null;
let scen="A",editI=null,editO=null;
const itemForm=it=>`<div class="row" style="flex:1" data-ef="${it.id}"><label style="flex:2 1 160px">項目名<input class="e-name" value="${esc(it.name)}"></label><label style="flex:0 1 110px">区分<select class="e-g"><option value="E"${it.g!=="G"?" selected":""}>設営用品</option><option value="G"${it.g==="G"?" selected":""}>グッズ</option></select></label><label style="flex:0 1 80px">W(mm)<input class="e-w" type="number" min="0" value="${esc(it.w)}"></label><label style="flex:0 1 80px">D(mm)<input class="e-d" type="number" min="0" value="${esc(it.d)}"></label><label style="flex:0 1 80px">H(mm)<input class="e-h" type="number" min="0" value="${esc(it.h)}"></label><label style="flex:0 1 70px">必要数<input class="e-qty" type="number" min="1" value="${it.qty}"></label><button data-saveitem="${it.id}">保存</button><button class="ghost" data-cancel="1">キャンセル</button></div>`;
const offerRow=(it,o)=>`<tr><td colspan="8"><div class="row" data-eo="${o.id}"><label>サイト名<input class="x-site" list="sites" value="${esc(o.site)}"></label><label style="flex:0 1 100px">種別<select class="x-type">${["購入","レンタル"].map(c=>`<option${c===o.type?" selected":""}>${c}</option>`).join("")}</select></label><label style="flex:0 1 130px">価格(円)<input class="x-price" type="number" min="0" value="${o.price}"></label><label style="flex:0 1 110px">送料(円)<input class="x-ship" type="number" min="0" value="${o.ship||0}"></label><label>URL<input class="x-url" value="${esc(o.url)}"></label><label>メモ<input class="x-note" value="${esc(o.note)}"></label><button data-saveo="${it.id}|${o.id}">保存</button><button class="ghost" data-cancel="1">キャンセル</button></div></td></tr>`;
const need=(it,m=scen)=>m==="B"?Math.max(0,it.qty-(+it.sch||0)):it.qty;
function calc(m,g=grp){const items=vis(g);let tot=0,buy=0,rent=0,q=0,miss=0,ship=0;
 items.forEach(it=>{const n=need(it,m);q+=n;if(!n)return;if(!it.offers.length){miss++;return}
  const o=it.offers.reduce((a,c)=>cost(c,it,m)<cost(a,it,m)?c:a);const v=cost(o,it,m);tot+=v;ship+=(+o.ship||0);if(o.type==="レンタル")rent+=v;else buy+=v});return{tot,buy,rent,q,miss,ship}}
function renderGrand(){
 const {tot,buy,rent,q,miss,ship}=calc(scen);
 $("grand").innerHTML=`<div class="meta">${{all:"全項目",G:"グッズ",E:"設営用品"}[grp]}の合計(項目ごとに最安の選択肢を選んだ場合)</div><div style="font-size:1.8rem;font-weight:700">${yen(tot)}</div><div class="meta">購入 ${yen(buy)} ／ レンタル(${days}日分) ${yen(rent)} ／ うち送料 ${yen(ship)} ／ ${vis().length}項目・合計${q}個${miss?` ／ 価格未登録 ${miss}項目`:""}</div>${grp==="all"?`<div class="meta" style="margin-top:8px">グッズ <b>${yen(calc(scen,"G").tot)}</b> ／ 設営用品 <b>${yen(calc(scen,"E").tot)}</b></div>`:""}<div class="meta" style="margin-top:8px;border-top:1px solid var(--line);padding-top:8px">プランA(学校備品なし) <b>${yen(calc("A").tot)}</b> ／ プランB(学校備品使用) <b>${yen(calc("B").tot)}</b> ／ 差額 <b>${yen(calc("A").tot-calc("B").tot)}</b></div>`;
}

function renderMatrix(){const items=grp==="all"?[...vis()].sort((a,b)=>(a.g==="G")-(b.g==="G")):vis();
  const sites=[...new Set(items.flatMap(i=>i.offers.map(o=>o.site)))];
  if(!items.length||!sites.length){$("matrix").innerHTML='<div class="empty">項目とサイト別の価格を登録すると、ここに比較表が出ます。</div>';return}
  const cell=(it,s)=>{const p=it.offers.filter(o=>o.site===s).map(o=>cost(o,it));return p.length?Math.min(...p):null};
  const tot=sites.map(s=>{let sum=0,n=0;items.forEach(it=>{const p=cell(it,s);if(!need(it)){n++}else if(p!=null){sum+=p;n++}});return{sum,n}});
  const full=tot.map(t=>t.n===items.length);
  const fullMin=Math.min(...tot.filter((t,i)=>full[i]).map(t=>t.sum));
  let h='<table><thead><tr><th>項目</th><th class="num">数量</th>'+sites.map(s=>`<th class="num">${esc(s)}</th>`).join("")+"</tr></thead><tbody>";
  items.forEach((it,ix)=>{const b=best(it);if(grp==="all"&&(ix===0||items[ix-1].g!==it.g))h+=`<tr><td colspan="${sites.length+2}" style="background:var(--bg);font-weight:700">【${it.g==="G"?"グッズ":"設営用品"}】</td></tr>`;
    h+=`<tr><td>${esc(it.name)}</td><td class="num">${need(it)}</td>`+sites.map(s=>{const p=cell(it,s);
      return p==null?'<td class="num" style="color:var(--sub)">—</td>':`<td class="num"><span class="${p===b?"best":""}" style="padding:2px 6px">${yen(p)}</span></td>`}).join("")+"</tr>"});
  h+='<tr><th>合計(単価×数量)</th><th></th>'+tot.map((t,i)=>`<th class="num"><span class="${full[i]&&t.sum===fullMin?"best":""}" style="padding:2px 6px">${yen(t.sum)}</span></th>`).join("")+"</tr>";
  h+='<tr><th>登録項目数</th><th></th>'+tot.map(t=>`<th class="num">${t.n} / ${items.length}</th>`).join("")+"</tr></tbody></table>";
  const allBest=items.reduce((a,it)=>a+(best(it)||0),0);
  h+=`<p class="meta" style="margin:10px 0 0">緑色は項目ごとの最安値(数量分+送料)。合計の緑は、全項目をそろえられるサイトのうち最安のものです(未登録の項目は合計に含まれません)。<br>項目ごとに最安のサイトを選んだ場合の合計: <b>${yen(allBest)}</b></p>`;
  $("matrix").innerHTML=h;
}

function renderItems(){const items=vis();
  const sorted=grp==="all"?[...items].sort((a,b)=>(a.g==="G")-(b.g==="G")):items;
  const hd=it=>grp==="all"&&sorted.find(x=>x.g===it.g)===it?`<h2 style="font-size:1rem;margin:18px 0 8px">【${it.g==="G"?"グッズ":"設営用品"}】${items.filter(x=>x.g===it.g).length}件</h2>`:"";
  if(!items.length){$("items").innerHTML='<div class="empty">まだ項目がありません。上のフォームから追加してください。</div>';return}
  $("items").innerHTML=sorted.map(it=>{
    const b=best(it);
    const rows=[...it.offers].sort((a,c)=>cost(a,it)-cost(c,it)).map(o=>editO===o.id?offerRow(it,o):`<tr>
      <td>${o.url?`<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.site)}</a>`:esc(o.site)}</td>
      <td>${esc(o.type)}</td>
      <td class="num">${yen(o.price)}${o.type==="レンタル"?"/日":""}</td>
      <td class="num"><span style="padding:2px 6px">${yen(eff(o))}</span>${o.type==="レンタル"?`<span class="meta"> (${days}日)</span>`:""}</td>
      <td class="num">${o.ship?yen(o.ship):"—"}</td>
      <td class="num"><span class="${cost(o,it)===b?"best":""}" style="padding:2px 6px">${yen(cost(o,it))}</span></td>
      <td>${esc(o.note)}</td>
      <td><button class="ghost" data-eoo="${o.id}">編集</button> <button class="del" data-do="${it.id}|${o.id}">削除</button></td></tr>`).join("");
    return `${hd(it)}<div class="card">
    <div class="head">${editI===it.id?itemForm(it):`<div><b>${esc(it.name)}</b><span class="tag">${it.g==="G"?"グッズ":"設営用品"}</span>
      <div class="meta">サイズ: ${esc(sizeText(it))} ／ 必要数: ${it.qty}</div>
      <div class="meta">学校備品で使える数: <input data-sch="${it.id}" type="number" min="0" value="${it.sch||0}" style="width:70px;padding:3px 6px"> (プランBのみ反映)</div></div>`}<div></div>
      <span style="white-space:nowrap"><button class="ghost" data-up="${it.id}">▲</button> <button class="ghost" data-dn="${it.id}">▼</button> <button class="ghost" data-ei="${it.id}">編集</button> <button class="del" data-di="${it.id}">項目を削除</button></span></div>
    ${it.offers.length?`<div class="scroll"><table><thead><tr><th>サイト</th><th>種別</th><th class="num">入力価格</th><th class="num">費用/個</th><th class="num">送料</th><th class="num">合計(数量分+送料)</th><th>メモ</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<div class="empty">サイト別の価格がまだありません。</div>'}
    <details><summary>＋ サイト・価格を追加</summary>
      <div class="row" style="margin-top:8px" data-form="${it.id}">
        <label>サイト名<input class="o-site" list="sites" placeholder="例: Amazon"></label>
        <label style="flex:0 1 100px">種別<select class="o-type"><option>購入</option><option>レンタル</option></select></label>
        <label style="flex:0 1 150px">価格(円・レンタルは1日分)<input class="o-price" type="number" min="0"></label>
        <label style="flex:0 1 110px">送料(円)<input class="o-ship" type="number" min="0" placeholder="0"></label><label>URL<input class="o-url" placeholder="https://..."></label>
        <label>メモ<input class="o-note" placeholder="送料・期間など"></label>
        <button data-addo="${it.id}">追加</button>
      </div></details></div>`}).join("")+
    `<datalist id="sites">${[...new Set(items.flatMap(i=>i.offers.map(o=>o.site)))].map(s=>`<option value="${esc(s)}">`).join("")}</datalist>`;
}
const render=()=>{items.forEach(i=>{if(i.g!=="G")i.g="E"});if(grp!=="all")$("n-g").value=grp;
[["all","g0","すべて"],["G","g1","グッズ"],["E","g2","設営用品"]].forEach(([k,id,l])=>{$(id).className=grp===k?"":"ghost";$(id).textContent=`${l} (${vis(k).length})`});
$("tA").className=scen==="A"?"":"ghost";$("tB").className=scen==="B"?"":"ghost";renderGrand();renderMatrix();renderItems();save()};
$("tA").onclick=()=>{scen="A";render()};
$("g0").onclick=()=>{grp="all";render()};$("g1").onclick=()=>{grp="G";render()};$("g2").onclick=()=>{grp="E";render()};$("tB").onclick=()=>{scen="B";render()};
$("items").addEventListener("click",e=>{
  const t=e.target,d=t.dataset;
  if(d.up||d.dn){const id=d.up||d.dn,i=items.findIndex(x=>x.id===id),j=(()=>{let k=i;do{k+=d.up?-1:1}while(k>=0&&k<items.length&&items[k].g!==items[i].g);return k})();if(j>=0&&j<items.length){[items[i],items[j]]=[items[j],items[i]];render()}}
  else if(d.ei){editI=editI===d.ei?null:d.ei;editO=null;render()}
  else if(d.eoo){editO=d.eoo;editI=null;render()}
  else if(d.cancel){editI=editO=null;render()}
  else if(d.saveitem){const f=t.closest("[data-ef]"),it=items.find(i=>i.id===d.saveitem),nm=f.querySelector(".e-name").value.trim();if(!nm)return;
    it.name=nm;it.g=f.querySelector(".e-g").value;it.w=f.querySelector(".e-w").value;it.d=f.querySelector(".e-d").value;it.h=f.querySelector(".e-h").value;it.qty=Math.max(1,parseInt(f.querySelector(".e-qty").value)||1);editI=null;render()}
  else if(d.saveo){const[a,b]=d.saveo.split("|"),f=t.closest("[data-eo]"),o=items.find(i=>i.id===a).offers.find(x=>x.id===b);
    const site=f.querySelector(".x-site").value.trim(),price=parseFloat(f.querySelector(".x-price").value);if(!site||isNaN(price))return;
    let url=f.querySelector(".x-url").value.trim();if(url&&!/^https?:\/\//i.test(url))url="";
    o.site=site;o.type=f.querySelector(".x-type").value;o.price=price;o.ship=parseFloat(f.querySelector(".x-ship").value)||0;o.url=url;o.note=f.querySelector(".x-note").value.trim();editO=null;render()}
});
$("items").addEventListener("change",e=>{const t=e.target;if(t.dataset.sch){const it=items.find(i=>i.id===t.dataset.sch);it.sch=Math.max(0,parseInt(t.value)||0);render()}});

$("n-add").onclick=()=>{
  const name=$("n-name").value.trim();if(!name)return;
  items.push({id:uid(),name,g:$("n-g").value,w:$("n-w").value,d:$("n-d").value,h:$("n-h").value,qty:Math.max(1,+$("n-qty").value||1),offers:[]});
  if(grp!=="all")grp=$("n-g").value;$("n-name").value="";$("n-w").value="";$("n-d").value="";$("n-h").value="";$("n-qty").value=1;render();
};
$("items").addEventListener("click",e=>{
  const t=e.target;
  if(t.dataset.di){askDel(t.dataset.di)}
  else if(t.dataset.do){delOffer(t.dataset.do)}
  else if(t.dataset.addo){
    const f=t.closest("[data-form]"),it=items.find(i=>i.id===t.dataset.addo);
    const site=f.querySelector(".o-site").value.trim(),price=parseFloat(f.querySelector(".o-price").value);
    if(!site||isNaN(price))return;
    let url=f.querySelector(".o-url").value.trim();if(url&&!/^https?:\/\//i.test(url))url="";
    it.offers.push({id:uid(),site,type:f.querySelector(".o-type").value,price,ship:parseFloat(f.querySelector(".o-ship").value)||0,url,note:f.querySelector(".o-note").value.trim()});
    render();
  }
});
$("clr").onclick=()=>{if($("clr").dataset.s){const old=items;items=[];if(old.length)pushTrash("すべての項目を削除しました",()=>{items=old.concat(items)});$("clr").textContent="すべて削除";delete $("clr").dataset.s;render()}else{$("clr").dataset.s=1;$("clr").textContent="もう一度押すと全削除";setTimeout(()=>{delete $("clr").dataset.s;$("clr").textContent="すべて削除"},3000)}};
$("exp").onclick=()=>{$("io").style.display="block";$("io-t").value=JSON.stringify(items,null,1);$("io-m").textContent="バックアップとして控えておけます。"};
$("imp").onclick=()=>{$("io").style.display="block";$("io-t").value="";$("io-m").textContent="書き出したJSONを貼り付けてください。"};
$("io-go").onclick=()=>{try{const d=JSON.parse($("io-t").value);if(!Array.isArray(d))throw 0;items=d;render();$("io-m").textContent="読み込みました。"}catch(e){$("io-m").textContent="形式が正しくありません。"}};
items=readLocal()||sample();
render();
