(function(){
  var KEY="psrdm-theme", root=document.documentElement;
  try{var saved=localStorage.getItem(KEY); if(saved==="dark"||saved==="light") root.setAttribute("data-theme",saved);}catch(e){}
  function current(){
    var t=root.getAttribute("data-theme");
    if(t) return t;
    return window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
  }
  function paint(btn){
    var dark=current()==="dark";
    btn.setAttribute("aria-pressed",dark);
    btn.setAttribute("aria-label",dark?"Switch to light mode":"Switch to dark mode");
    btn.innerHTML=dark?'<span aria-hidden="true">☀</span> Light':'<span aria-hidden="true">☾</span> Dark';
  }
  document.addEventListener("DOMContentLoaded",function(){
    var btn=document.getElementById("theme-toggle"); if(!btn) return;
    paint(btn);
    btn.addEventListener("click",function(){
      var next=current()==="dark"?"light":"dark";
      root.setAttribute("data-theme",next);
      try{localStorage.setItem(KEY,next);}catch(e){}
      paint(btn);
    });
    if(window.matchMedia){
      var mq=window.matchMedia("(prefers-color-scheme: dark)");
      var on=function(){ if(!root.getAttribute("data-theme")) paint(btn); };
      mq.addEventListener?mq.addEventListener("change",on):mq.addListener(on);
    }
  });
})();
