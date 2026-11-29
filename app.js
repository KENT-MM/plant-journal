const KEY="plant-journal-v1";
const $=s=>document.querySelector(s);
const today=()=>new Date().toISOString().slice(0,10);
const addDays=(d,n)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
let state=load();
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{plants:[],logs:[]}}catch{return{plants:[],logs:[]}}}
function save(){localStorage.setItem(KEY,JSON.stringify(state));render()}
function escapeHTML(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(s){const t=$("#toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}
function plantById(id){return state.plants.find(p=>p.id===id)}
function dueText(p){if(!p.nextWater)return "水やり日未設定";const diff=Math.ceil((new Date(p.nextWater+"T00:00:00")-new Date(today()+"T00:00:00"))/86400000);return diff<0?`${Math.abs(diff)}日遅れ`:diff===0?"今日が目安":`${diff}日後が目安`}
function render(){
 $("#plantCount").textContent=state.plants.length;
 $("#careCount").textContent=state.logs.filter(l=>l.date===today()).length;
 $("#upcomingCount").textContent=state.plants.filter(p=>p.nextWater&&p.nextWater<=today()).length;
 const list=$("#plantList");
 if(!state.plants.length){list.innerHTML='<div class="empty"><strong>最初の植物を登録しましょう</strong>グラキリスや福建白鯨など、育てている植物を追加できます。</div>'}
 else list.innerHTML=state.plants.map(p=>`<article class="plant-card"><div class="plant-thumb">${p.photo?`<img src="${p.photo}" alt="">`:"♧"}</div><div class="plant-info"><h3>${escapeHTML(p.name)}</h3><p>${escapeHTML(p.species||"品種未登録")}</p><div class="plant-meta"><span class="pill ${p.nextWater&&p.nextWater<=today()?"warn":""}">💧 ${escapeHTML(dueText(p))}</span>${p.place?`<span class="pill">${escapeHTML(p.place)}</span>`:""}</div></div><button class="card-arrow" data-detail="${p.id}">›</button></article>`).join("");
 const due=state.plants.filter(p=>p.nextWater).sort((a,b)=>a.nextWater.localeCompare(b.nextWater));
 $("#schedule").innerHTML=due.length?due.map(p=>{const d=new Date(p.nextWater+"T12:00:00");return `<div class="schedule-row"><div class="schedule-date"><strong>${d.getDate()}</strong>${d.getMonth()+1}月</div><div class="schedule-text"><strong>${escapeHTML(p.name)}</strong><small>${escapeHTML(dueText(p))}</small></div><span class="schedule-type">水やり目安</span></div>`}).join(""):'<div class="empty">植物を登録すると、ここに管理予定が表示されます。</div>';
}
function openPlant(){ $("#plantForm").reset();$("#plantForm").elements.interval.value=14;$("#plantForm").elements.nextWater.value=addDays(today(),14);$("#plantDialog").showModal()}
$("#addTop").onclick=openPlant;$("#addButton").onclick=openPlant;
$("#plantForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget;const photo=await readFile(f.photo.files[0]);state.plants.push({id:crypto.randomUUID(),name:f.name.value.trim(),species:f.species.value.trim(),place:f.place.value.trim(),interval:Math.max(1,Number(f.interval.value)||14),nextWater:f.nextWater.value,photo,created:today()});f.closest("dialog").close();save();toast("植物を登録しました")});
function readFile(file){return new Promise(resolve=>{if(!file)return resolve("");const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(file)})}
function openCare(type){if(!state.plants.length){toast("先に植物を登録してください");return}const f=$("#careForm");f.reset();$("#careTitle").textContent=type+"を記録";$("#careDetail").value=type==="水やり"?"水やりを実施":type+"を実施";f.elements.date.value=today();$("#carePlant").innerHTML=state.plants.map(p=>`<option value="${p.id}">${escapeHTML(p.name)}</option>`).join("");$("#environmentLabel").classList.toggle("hidden",type!=="環境");$("#photoLabel").classList.toggle("hidden",type!=="成長");f.dataset.type=type;$("#careDialog").showModal()}
document.querySelectorAll("[data-care]").forEach(b=>b.onclick=()=>openCare(b.dataset.care));
$("#careForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,type=f.dataset.type,p=plantById(f.elements.plantId.value),photo=await readFile(f.elements.photo.files[0]);const log={id:crypto.randomUUID(),plantId:p.id,type,detail:f.elements.detail.value,date:f.elements.date.value,environment:f.elements.environment.value,photo};state.logs.unshift(log);if(type==="水やり"){p.nextWater=addDays(log.date,p.interval)}f.closest("dialog").close();save();toast("記録を保存しました")});
function showDetail(id){const p=plantById(id);if(!p)return;const logs=state.logs.filter(l=>l.plantId===id);$("#detailContent").innerHTML=`<div class="dialog-head"><div><div class="eyebrow">PLANT PROFILE</div><h2>${escapeHTML(p.name)}</h2><p>${escapeHTML(p.species)}</p></div><button class="close" data-close>×</button></div>${p.photo?`<img class="detail-photo" src="${p.photo}">`:""}<p>置き場所：${escapeHTML(p.place||"未登録")}<br>水やり間隔：${p.interval}日<br>次回水やり目安：${escapeHTML(p.nextWater||"未設定")}</p><h3>育成ログ</h3>${logs.length?logs.map(l=>`<div class="log-item"><b>${escapeHTML(l.date)} · ${escapeHTML(l.type)}</b><br>${escapeHTML(l.detail)} ${l.environment?`<br>${escapeHTML(l.environment)}`:""}${l.photo?`<br><img class="detail-photo" src="${l.photo}">`:""}</div>`).join(""):"<p>まだ記録はありません。</p>"}<button class="secondary full" id="deletePlant">この植物を削除</button>`;
 $("#detailDialog").showModal();$("#deletePlant").onclick=()=>{if(confirm(`${p.name}を削除しますか？関連する記録も削除されます。`)){state.plants=state.plants.filter(x=>x.id!==id);state.logs=state.logs.filter(x=>x.plantId!==id);$("#detailDialog").close();save();toast("植物を削除しました")}}}
document.addEventListener("click",e=>{const d=e.target.closest("[data-detail]");if(d)showDetail(d.dataset.detail);if(e.target.matches("[data-close]"))e.target.closest("dialog").close()});
document.querySelectorAll(".bottom-nav a").forEach(a=>a.addEventListener("click",()=>{document.querySelectorAll(".bottom-nav a").forEach(x=>x.classList.remove("active"));a.classList.add("active")}));
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();
