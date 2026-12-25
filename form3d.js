// 3D FORM. The body and machines in the form guide. Lifts not listed here, or a phone that can't load the files, get the drawing in form.js instead.
// clip: the file in 3d/clips. from: which of the lift's two moves in FORM (v) the clip starts with. turn: how far through the clip the other move starts. hit: how hard each muscle works, in the clip's order.
const CLIPS={
 chest:{clip:"dumbbell-bench-press",from:1,turn:.52,hit:[1,.6,.6]},
 row:{clip:"machine-seated-cable-row",from:0,turn:.53,hit:[1,.9,.6,.6,.5,.4]},
 pulldown:{clip:"lat-pulldown",from:0,turn:.54,hit:[1,.7,.6,.4,.4,.3]},
 shoulder:{clip:"dumbbell-seated-overhead-press",from:0,turn:.6,hit:[1,.7,.7,.3]},
 pushdown:{clip:"cable-bar-pushdown",from:0,turn:.55,hit:[1,.25]},
 curl:{clip:"dumbbell-curl",from:0,turn:.56,hit:[1,.5]},
 legext:{clip:"machine-leg-extension",from:0,turn:.54,hit:[1]},
 hamcurl:{clip:"seated-leg-curl",from:0,turn:.56,hit:[1,.3]},
 legpress:{clip:"machine-horizontal-leg-press",from:1,turn:.6,hit:[1,.75,.4,.3]},
 calf:{clip:"calf-press",from:0,turn:.58,hit:[1]},
 incline:{clip:"dumbbell-incline-bench-press",from:1,turn:.52,hit:[.9,.8,.6]},
 lateral:{clip:"dumbbell-lateral-raise",from:0,turn:.56,hit:[1,.4,.4]}
};
let player=null,shown3d=null,turned=false;
// Shows a lift in `box`. One player is kept and reused, because iPhones allow only a few 3D views at a time. Calls `fail` if it can't load.
async function show3d(l,box,fail){
  const c=CLIPS[l],mine=()=>formLift===l&&box.isConnected;
  try{
    const {ExercisePlayer}=await import("./3d/player.js");
    if(!mine())return;
    if(!player){
      const canvas=el("canvas");canvas.setAttribute("aria-hidden","true");
      player=new ExercisePlayer(canvas,{data:"3d",onFrame:n=>{
        const m=$("move"),s=CLIPS[shown3d],v=s&&FORM[shown3d].v[n<player.frames*s.turn?s.from:1-s.from];
        if(m&&v&&m.textContent!==v)m.textContent=v;
      }});
      // Sideways drags turn the body. Up and down still scrolls the sheet.
      canvas.style.touchAction="pan-y";player.controls.enableZoom=false;
      player.controls.addEventListener("start",()=>{turned=true;document.querySelector(".hint")?.remove()});
    }
    player.pause();player.canvas.style.visibility="hidden";box.append(player.canvas);
    player.setColors(getComputedStyle(document.documentElement).getPropertyValue("--acc").trim(),null);
    shown3d=l;
    if(!await player.load(c.clip,"male",c.hit)||!mine())return;
    player.controls.autoRotate=false;
    // Reduced motion: hold still in the middle of the rep, until Play.
    if(playing)player.play();else player.seek(player.frames*c.turn*.8);
    player.canvas.style.visibility="";box.querySelector(".wait")?.remove();
    if(!turned)$("move").after(el("small",{className:"hint mute",textContent:"Drag to turn"}));
  }catch(e){if(mine()&&e.name!=="AbortError"){player?.pause();fail()}}
}
const stop3d=()=>player?.pause();

// Saves the 3D files on the phone once, a few seconds after opening, so they work at the gym with no signal. sw.js uses the same name.
const KEEP3D="gym-log-3d-1";
async function keep3d(){
  if(!("caches" in window)||navigator.connection?.saveData)return;
  try{
    const c=await caches.open(KEEP3D),files=await (await fetch("3d/files.json")).json();
    for(const f of files)if(!await c.match("3d/"+f))await c.add("3d/"+f);
  }catch(e){}   // No signal. It picks up where it left off next time.
}
addEventListener("load",()=>setTimeout(keep3d,4000));
