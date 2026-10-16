(function(){
const Q=window.QUESTIONS;
const CH={1:"Introduction",2:"Using the Manual",3:"Site",4:"Entrances & Exits",5:"Functional Areas",6:"Building Envelope",7:"Structural",8:"Utilities",9:"Building Systems",10:"Security Systems"};
const L="ABCD";
let filter="all", shuffled=false, pool=[], pos=0, ans={}, view="q", round=1;
const $=id=>document.getElementById(id);

/* Pause and resume. 160 questions is a lot for one sitting, so your place is
   saved on this device after every answer, and Pause stops on a screen that
   sends you to the study guide chapter you were on. Coming back to this page
   offers to pick up exactly where you stopped. The save is tied to this
   question bank (KEY plus a fingerprint of the questions), so an edited bank
   never resumes onto the wrong questions. */
const KEY="psrdm-testbank-progress-v1";
const PRINT=(function(){let h=5381;Q.forEach(x=>{const t=x.q+"|"+x.a;for(let k=0;k<t.length;k++)h=((h<<5)+h+t.charCodeAt(k))>>>0});return Q.length+":"+h})();
let held=null;   /* the view to return to from the paused screen ("q" or "done") */
function save(){
  if(view==="paused"||view==="resume")return;
  try{localStorage.setItem(KEY,JSON.stringify({p:PRINT,filter,shuffled,pool,pos,ans,view,round,at:Date.now()}))}catch(e){}
}
function load(){
  let d=null;try{d=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){d=null}
  if(!d||d.p!==PRINT||!Array.isArray(d.pool)||!d.pool.length||d.pool.some(i=>!Number.isInteger(i)||i<0||i>=Q.length))return null;
  if(!Number.isInteger(d.pos)||d.pos<0||d.pos>=d.pool.length)return null;
  return d;
}
function forget(){try{localStorage.removeItem(KEY)}catch(e){}}
function answered(){return Object.keys(ans).length}
function scope(){return (filter==="all"?"All chapters":"Chapter "+filter+" · "+(CH[filter]||""))+(shuffled?", shuffled":"")}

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
    if(b.dataset.ch===filter&&view!=="resume"&&view!=="paused")return;
    if(!okToRestart())return;
    filter=b.dataset.ch; held=null; box.querySelectorAll(".chip").forEach(x=>x.setAttribute("aria-pressed",x===b)); build(); render();
  });
}

function render(){
  const {c,n}=stats();
  $("score").innerHTML=`<b>${c}</b> correct · <b>${n-c}</b> missed · ${pool.length-n} left`+(round>1?` · <span class="retake-tag">Retake round ${round}</span>`:"");
  $("bar").style.width=(pool.length?n/pool.length*100:0)+"%";
  const card=$("card");
  $("pause").hidden=view!=="q";
  if(view==="paused") return renderPaused(card,c,n);
  if(view==="resume") return renderResume(card,c,n);
  save();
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

/* the paused screen: where you are, the study guide chapter for the question you stopped on, and Resume */
function renderPaused(card,c,n){
  const x=Q[pool[pos]], ch=x.ch;
  card.innerHTML=`<div class="pause-panel"><h2 class="pause-h" tabindex="-1" id="pause-h"><span aria-hidden="true">⏸</span> Paused</h2>
    <p class="pause-where">Your place is saved on this device: ${held==="done"?"the results of this round":`question ${pos+1} of ${pool.length}`} · ${c} correct · ${n-c} missed · ${pool.length-n} left${round>1?` · retake round ${round}`:""}.</p>
    <p>Go over the study guide, then come back to the Test Bank any time to pick up exactly where you stopped.</p>
    <div class="pause-acts"><button class="btn primary" id="resume" type="button"><span aria-hidden="true">▶</span> Resume</button>
    <a class="btn" id="guide-ch" href="study-guide.html#ch${ch}">Review Chapter ${ch} · ${esc(CH[ch]||"")} in the study guide</a>
    <a class="btn" id="guide" href="study-guide.html">Whole study guide</a></div></div>`;
  $("resume").onclick=()=>{view=held||"q";held=null;render();const f=card.querySelector(".opt:not(:disabled), #next, #retry, #restart");if(f)f.focus({preventScroll:true})};
  $("pause-h").focus({preventScroll:true});
}
/* back on the page with a quiz saved: resume it, or start over (asked twice, so one tap never wipes a long session) */
function renderResume(card,c,n){
  const done=held==="done";
  card.innerHTML=`<div class="pause-panel"><h2 class="pause-h" tabindex="-1" id="pause-h">Welcome back</h2>
    <p class="pause-where">You have a quiz saved on this device (${esc(scope())}): ${done?"you finished this round":`question ${pos+1} of ${pool.length}`} · ${c} correct · ${n-c} missed · ${pool.length-n} left${round>1?` · retake round ${round}`:""}.</p>
    <div class="pause-acts"><button class="btn primary" id="resume" type="button"><span aria-hidden="true">▶</span> ${done?"See my results":"Resume where I left off"}</button>
    <button class="btn" id="fresh" type="button">Start over</button></div>
    <p class="pause-confirm" id="fresh-q" hidden>Starting over clears the ${n} answer${n===1?"":"s"} saved on this device. <button class="btn retake" id="fresh-yes" type="button">Yes, clear them and start over</button></p></div>`;
  $("resume").onclick=()=>{view=held||"q";held=null;render();const f=card.querySelector(".opt:not(:disabled), #next, #retry, #restart");if(f)f.focus({preventScroll:true})};
  $("fresh").onclick=()=>{$("fresh-q").hidden=false;$("fresh-yes").focus()};
  $("fresh-yes").onclick=()=>{held=null;forget();build();render()};
}
function pause(){if(view!=="q")return;save();held=view;view="paused";render();window.scrollTo({top:$("card").offsetTop-90})}
/* a chapter chip or Shuffle starts a new quiz: with answers saved, say so first */
function okToRestart(){const n=answered();return !n||window.confirm("That starts a new quiz and clears the "+n+" answer"+(n===1?"":"s")+" saved on this device. Start a new quiz?")}

function pick(k){const i=pool[pos];if(view!=="q"||ans[i]!==undefined||k>=Q[i].o.length)return;ans[i]=k;render();$("next").focus({preventScroll:true})}
function next(){if(view!=="q")return;const i=pool[pos];if(ans[i]===undefined)return;if(pos<pool.length-1){pos++;render()}else{view="done";render()}window.scrollTo({top:$("card").offsetTop-90,behavior:"smooth"})}
function back(){if(view==="done"){view="q";render();return}if(view!=="q")return;if(pos>0){pos--;render()}}

$("shuf").onclick=e=>{if(!okToRestart())return;shuffled=!shuffled;held=null;e.currentTarget.setAttribute("aria-pressed",shuffled);build();render()};
$("pause").onclick=pause;
document.addEventListener("keydown",e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.target.closest&&e.target.closest("button,a,input")&&(e.key===" "||e.key==="Enter"))return;
  if(view==="paused"||view==="resume")return;   /* paused: no key answers or moves anything */
  if(view==="q"){const n="ABCD".indexOf(e.key.toUpperCase()),d="1234".indexOf(e.key);if(n>=0)return pick(n);if(d>=0)return pick(d)}
  if(e.key==="ArrowRight")next(); else if(e.key==="ArrowLeft")back();
});
chips(); build();
/* a quiz saved on this device: offer to pick it up */
(function(){const d=load();if(!d)return;if(!Object.keys(d.ans||{}).length&&d.pos===0&&d.view!=="done")return;
  filter=String(d.filter||"all");shuffled=!!d.shuffled;pool=d.pool;pos=d.pos;ans={};Object.keys(d.ans||{}).forEach(k=>{const i=+k,v=d.ans[k];if(pool.indexOf(i)>=0&&Number.isInteger(v)&&v>=0&&v<Q[i].o.length)ans[i]=v});
  round=Number.isInteger(d.round)&&d.round>0?d.round:1;held=d.view==="done"?"done":"q";view="resume";
  $("chips").querySelectorAll(".chip").forEach(x=>x.setAttribute("aria-pressed",x.dataset.ch===filter));$("shuf").setAttribute("aria-pressed",shuffled);
})();
render();
})();
