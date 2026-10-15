(function(){
const Q=window.QUESTIONS;
const CH={1:"Introduction",2:"Using the Manual",3:"Site",4:"Entrances & Exits",5:"Functional Areas",6:"Building Envelope",7:"Structural",8:"Utilities",9:"Building Systems",10:"Security Systems"};
const L="ABCD";
let filter="all", shuffled=false, pool=[], pos=0, ans={}, view="q", round=1;
const $=id=>document.getElementById(id);

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}
function build(){
  pool=Q.map((_,i)=>i).filter(i=>filter==="all"||String(Q[i].ch)===filter);
  if(shuffled) shuffle(pool);
  pos=0; ans={}; view="q"; round=1;
}
function stats(){let c=0,n=0;pool.forEach(i=>{if(i in ans){n++;if(ans[i]===Q[i].a)c++}});return{c,n}}

function chips(){
  const chs=[...new Set(Q.map(x=>x.ch))].sort((a,b)=>a-b);
  const box=$("chips");
  box.innerHTML=`<button class="chip" data-ch="all" aria-pressed="true">All (${Q.length})</button>`+
    chs.map(c=>`<button class="chip" data-ch="${c}" aria-pressed="false" title="${CH[c]||""}">Ch ${c} · ${CH[c]||""}</button>`).join("");
  box.querySelectorAll(".chip").forEach(b=>b.onclick=()=>{
    filter=b.dataset.ch; box.querySelectorAll(".chip").forEach(x=>x.setAttribute("aria-pressed",x===b)); build(); render();
  });
}

function render(){
  const {c,n}=stats();
  $("score").innerHTML=`<b>${c}</b> correct · <b>${n-c}</b> missed · ${pool.length-n} left`+(round>1?` · <span class="retake-tag">Retake round ${round}</span>`:"");
  $("bar").style.width=(pool.length?n/pool.length*100:0)+"%";
  const card=$("card");
  if(view==="done") return renderDone(card,c);
  const i=pool[pos], x=Q[i], picked=ans[i];
  let h=`<div class="meta"><span class="tag">Ch ${x.ch} · ${CH[x.ch]||""}</span><span>Question ${pos+1} of ${pool.length}</span><span>§ ${esc(x.s)}</span></div>`;
  h+=`<p class="q">${esc(x.q)}</p><div class="opts">`;
  x.o.forEach((t,k)=>{
    let cls="opt";
    if(picked!==undefined){ if(k===x.a)cls+=" right"; else if(k===picked)cls+=" wrong"; else cls+=" dim"; }
    h+=`<button class="${cls}" data-k="${k}" ${picked!==undefined?"disabled":""}><span class="k">${L[k]}</span><span>${esc(t)}</span></button>`;
  });
  h+=`</div>`;
  if(picked!==undefined){
    if(picked===x.a){
      h+=`<div class="fb"><h3>Correct!</h3><p>${esc(x.why)}</p><span class="ref">PSRDM § ${esc(x.s)}</span></div>`;
    }else{
      const note=(x.w&&x.w[picked])||"That option does not match what the manual requires.";
      h+=`<div class="fb bad"><h3>Why ${L[picked]} is wrong</h3><p>${esc(note)}</p><p class="ans-line">Correct answer: ${L[x.a]}. ${esc(x.o[x.a])}</p><p>${esc(x.why)}</p><span class="ref">PSRDM § ${esc(x.s)}</span></div>`;
    }
  }
  const last=pos===pool.length-1;
  h+=`<div class="nav"><button class="btn" id="prev" ${pos===0?"disabled":""}>← Back</button><button class="btn primary" id="next" ${picked===undefined?"disabled":""}>${last?"See results":"Next →"}</button></div>`;
  card.innerHTML=h;
  card.querySelectorAll(".opt").forEach(b=>b.onclick=()=>pick(+b.dataset.k));
  $("prev").onclick=back; $("next").onclick=next;
}

function renderDone(card,c){
  const miss=pool.filter(i=>ans[i]!==Q[i].a);
  const pct=pool.length?Math.round(c/pool.length*100):0;
  let h=`<div class="results"><div class="res-head"><div><h2>${round>1?"Retake results":"Results"}</h2><p>${c} of ${pool.length} correct${miss.length?` · ${miss.length} to review`:" · nothing missed"}</p></div><div class="big ${pct>=80?"good":pct>=60?"mid":"low"}">${pct}%</div></div>`;
  h+=`<div class="nav">${miss.length?`<button class="btn retake" id="retry">↻ Retake the ${miss.length} I missed</button>`:""}<button class="btn" id="restart">Start over</button></div>`;
  if(miss.length){
    h+=`<h3 class="miss-h">What you missed</h3><ul class="missed">`+miss.map(i=>{const x=Q[i];const p=ans[i];
      const note=p!==undefined&&x.w&&x.w[p]?`<span class="why-wrong">${esc(x.w[p])}</span>`:"";
      return `<li><span class="tag">Ch ${x.ch} · § ${esc(x.s)}</span><strong>${esc(x.q)}</strong><span class="yours">You chose: ${p===undefined?"no answer":L[p]+". "+esc(x.o[p])}</span>${note}<span class="ans">Answer: ${L[x.a]}. ${esc(x.o[x.a])}</span><span class="expl">${esc(x.why)}</span></li>`}).join("")+`</ul>`;
  }else{
    h+=`<p class="perfect">Perfect round. Try another chapter or shuffle and go again.</p>`;
  }
  h+=`</div>`;
  card.innerHTML=h;
  const r=$("retry"); if(r) r.onclick=()=>{pool=shuffled?shuffle(miss.slice()):miss.slice();ans={};pos=0;view="q";round++;render();window.scrollTo({top:0})};
  $("restart").onclick=()=>{build();render()};
}

function pick(k){const i=pool[pos];if(view!=="q"||ans[i]!==undefined||k>=Q[i].o.length)return;ans[i]=k;render();$("next").focus({preventScroll:true})}
function next(){const i=pool[pos];if(ans[i]===undefined)return;if(pos<pool.length-1){pos++;render()}else{view="done";render()}window.scrollTo({top:$("card").offsetTop-90,behavior:"smooth"})}
function back(){if(view==="done"){view="q";render();return}if(pos>0){pos--;render()}}

$("shuf").onclick=e=>{shuffled=!shuffled;e.currentTarget.setAttribute("aria-pressed",shuffled);build();render()};
document.addEventListener("keydown",e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(view==="q"){const n="ABCD".indexOf(e.key.toUpperCase()),d="1234".indexOf(e.key);if(n>=0)return pick(n);if(d>=0)return pick(d)}
  if(e.key==="ArrowRight")next(); else if(e.key==="ArrowLeft")back();
});
chips(); build(); render();
})();
