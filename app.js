// START. Loads last, after exercises, form, data, workout, stats and timer.
let shownOn=today();
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;openDay=openTrend=null;editing=allDays=false;if(tab!=="workout"||isSaved())openLift=null;else openLift=openLift||current(day);if(!end)went=false;draw();scrollTo(0,0)});
// Keep the page's last line clear of the bar at the bottom, however tall the timer makes it.
new ResizeObserver(()=>document.body.style.setProperty("--foot",document.querySelector("footer").offsetHeight+"px")).observe(document.querySelector("footer"));
function begin(){day=end?at.day:dueDay();openLift=isSaved()?null:current(day)}
begin();draw();
if(end)stayAwake(true);
setInterval(tick,250);
document.addEventListener("visibilitychange",()=>{
  tick();if(end)stayAwake(true);
  // Reopened on a new day: show the workout that's due now, not yesterday's.
  if(!document.hidden&&shownOn!==today()&&!document.querySelector("dialog[open]")){shownOn=today();begin();draw()}
});
try{navigator.storage.persist()}catch(e){}
if("serviceWorker" in navigator){
  const had=navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").catch(()=>{});
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(had&&!end&&!document.querySelector("dialog[open]"))location.reload()});
}
