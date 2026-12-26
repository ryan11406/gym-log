// REST TIMER. One tap after each set. It counts sets, asks for reps while you rest, and moves on to the next lift.
let at=read(AT),end=0,went=false,audio=null,awake=null;
if(at.date!==today())at={date:today()};
if(at.end)end=at.end;
function dayState(d){if(at.date!==today())at={date:today(),end:at.end,len:at.len,from:at.from,day:at.day,lift:at.lift,set:at.set};return at[d]=at[d]||{c:{}}}
const tapped=(d,l)=>dayState(d).c[l]||0;
const count=(d,l)=>Math.max(tapped(d,l),entered(repsOf(l,d)));
const undone=(d,from)=>{const a=plan[d],i=a.indexOf(from),ok=l=>l!==from&&count(d,l)<SETS;return a.slice(i+1).find(ok)||a.find(ok)};
function current(d){const s=dayState(d);if(!plan[d].includes(s.l))s.l=plan[d].find(l=>count(d,l)<SETS)||null;return s.l}
const point=(d,l)=>{const s=dayState(d);if(s.l!==l)delete s.pick;s.l=l;put(AT,at)};
// The set you're on, counting from 0. It follows the count, unless you picked a set that already has reps.
const setAt=(d,l)=>{const p=dayState(d).pick;return p?.l===l?p.i:count(d,l)};
// Put a day on one set of one lift: the sets before it are done, that one and the rest aren't. Reps you've entered stay.
function aim(d,l,i){const s=dayState(d);s.l=l;s.c[l]=Math.min(SETS,i);delete s.pick;if(count(d,l)!==i)s.pick={l,i}}
const allDone=d=>plan[d].length>0&&plan[d].every(l=>count(d,l)>=SETS);
const typing=()=>!!document.activeElement?.matches("#view input");
// Forget the sets counted for a day, and stop a rest that belongs to it. Returns a way to bring the count back.
function clearSets(d){
  const was=JSON.stringify(dayState(d));at[d]={c:{}};
  if(end&&at.day===d){end=0;at.end=0;stayAwake(false)}
  went=false;put(AT,at);
  return ()=>{at[d]=JSON.parse(was);put(AT,at)};
}
function advance(d,l,set){
  const s=dayState(d);delete s.pick;s.c[l]=Math.min(SETS,Math.max(tapped(d,l),set+1));
  if(count(d,l)>=SETS){s.l=undone(d,l)||null;if(openLift===l&&d===day&&!typing())openLift=s.l}
}
// After a lift's last set you're changing stations. If the next lift uses different muscles, 45 seconds is plenty.
// to: the lift you've picked to do next, when it isn't this one.
function restNow(d,l,set=setAt(d,l),to){
  const full=info(l).rest;if(!to&&set!==SETS-1)return full;
  const nx=to||undone(d,l);if(!nx)return 0;
  const a=muscles(l),b=muscles(nx);return a.length&&b.length&&!a.some(m=>b.includes(m))?Math.min(full,45):full;
}
// Says the weight only when it changes between sets.
const atW=(l,i,d)=>mixed(l,d)?" at "+setW(l,i,d):"";
// One tap to log the reps for the set you just did.
function repChips(d,l,set,named){
  const o=info(l),reps=repsOf(l,d)||[],w=setW(l,set,d),g=rangeFor(l,w),top=topFor(l,w);if(!counted(o)||set>=SETS)return "";
  // Where reps climb slowly, start the buttons just under last time's number.
  const from=!g?4:g.slow?Math.max(1,Math.min(top-5,guess(l,w,set)-2)):top-5;
  return el("div",{className:"chips",role:"group",ariaLabel:"Reps you got on "+o.name+" set "+(set+1)},el("span",{textContent:named?"Reps":"Set "+(set+1)+" reps"}),
    Array.from({length:6},(_,i)=>i+from).map(n=>{const b=el("button",{id:"chip-"+n,className:n>=top?"win":"",textContent:n,onclick:()=>{const a=Array.from({length:SETS},(_,i)=>reps[i]??null);if(end&&!at.rep)at.rep={was:a[set]};a[set]=a[set]===n?null:n;padAt=null;setReps(l,a,d);steady(draw)}});b.setAttribute("aria-pressed",reps[set]===n);return b}));
}
// What the timer is on. Tap it to pick another set or lift.
const where=(name,sub)=>el("button",{className:"grow",id:"where",ariaLabel:name+(sub?", "+sub:"")+". Change",onclick:openSets},el("span",{className:"grow"},el("b",{textContent:name}),sub&&el("small",{textContent:sub})),chev());
const chev=()=>{const s=document.createElement("span");s.className="chev";s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5-5 5 5M7 14l5 5 5-5"/></svg>';return s};
function drawTimer(){
  const on=!!end,d=on?at.day:day,l=on?at.lift:current(d),box=$("timer"),done=!on&&!l&&allDone(d);
  box.hidden=!on&&(tab!=="workout"||editing||!plan[d].length||!l&&!done||isSaved(d)&&(done||!openLift));
  box.className=went&&!on?"go":"";
  if(!on)box.style.setProperty("--p",0);
  if(box.hidden)return;
  if(on){
    const set=at.set??count(d,l),to=nextLift(),nx=to||undone(d,l);
    $("tin").replaceChildren(el("div",{className:"row"},
      el("span",{className:"grow"},el("span",{className:"clock",id:"clock"}),el("small",{textContent:!to&&set+1<SETS?"Then set "+(set+2)+(atW(l,set+1,d)||" of "+SETS):nx?"Then "+info(nx).name:"Last one"})),
      el("button",{className:"btn adj",id:"less",textContent:"−15",ariaLabel:"15 seconds less",onclick:()=>adjust(-15)}),el("button",{className:"btn adj",id:"more",textContent:"+15",ariaLabel:"15 seconds more",onclick:()=>adjust(15)}),
      el("button",{className:"btn",id:"stop",textContent:"Skip",onclick:skip})),
      where(info(l).name+", set "+(set+1)),
      repChips(d,l,set,true));
    paint();
  }else if(done)$("tin").replaceChildren(el("div",{className:"row"},where("All lifts done","Check your reps, then save"),el("button",{className:"btn main",id:"finish",textContent:"Save",onclick:()=>openLog(id(),true)})),at.last?.day===d&&plan[d].includes(at.last.l)?repChips(d,at.last.l,at.last.set):"");
  else{
    const n=setAt(d,l),r=restNow(d,l);
    $("tin").replaceChildren(el("div",{className:"row"},went&&el("span",{className:"clock",textContent:"Go"}),
      where(info(l).name,n>=SETS?"Extra set":"Set "+(n+1)+(atW(l,n,d)||" of "+SETS)),
      r>0&&el("button",{className:"btn pods",id:"pods",ariaLabel:"Rest "+fmt(r)+" with the AirPods timer",onclick:startPods},pic()),
      el("button",{className:"btn main",id:"rest",textContent:r?"Rest "+fmt(r):"Last set done",onclick:r?start:()=>{at.last={day:d,l,set:n};Object.assign(at,{day:d,lift:l,set:n});advance(d,l,n);went=false;put(AT,at);draw()}})));
  }
}
function start(){const l=current(day);if(l)rest(day,l,setAt(day,l))}
// Rest after a set. to: {l,i}, the set you picked to do next. Without it, the count decides.
function rest(d,l,set,to=null){
  Object.assign(at,{day:d,lift:l,set,to,from:Date.now(),pods:false,rep:null,sure:!!to});
  at.len=restNow(d,l,set,nextLift());at.end=end=at.from+at.len*1000;went=false;padAt=null;put(AT,at);
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch(e){}
  stayAwake(true);steady(draw);
}
// The lift you picked to do after this rest, if it's a different one.
const nextLift=()=>at.to&&at.to.l!==at.lift?at.to.l:undefined;
// AIRPODS TIMER. iPhones pause web apps in the background, so a Shortcut called "Gym rest" does the waiting there and says "Go".
// Speech follows your music's output. The Clock app's timer can also ring out of the phone's speaker, so it isn't used.
const PODS="gymlog-pods",SHORTCUT="Gym rest";
const pic=()=>{const s=document.createElement("span");s.className="podpic";s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="7" rx="2"/><rect x="16.5" y="14" width="4.5" height="7" rx="2"/></svg>';return s};
const runShortcut=s=>{location.href="shortcuts://run-shortcut?name="+encodeURIComponent(SHORTCUT)+"&input=text&text="+Math.max(1,Math.round(s))};
function startPods(){
  if(!read(PODS).on)return setupPods();
  start();if(end){at.pods=true;put(AT,at);runShortcut((end-Date.now())/1000)}
}
function setupPods(){
  const li=(...k)=>el("li",{},...k),b=t=>el("strong",{textContent:t});
  openSheet("AirPods timer",[
    el("p",{textContent:"Says \"Go\" in your AirPods when your rest is up, even while you're in another app. Set it up once in Apple's Shortcuts app."}),
    el("ol",{className:"steps"},
      li("Tap ",b("Open Shortcuts")," below. It starts a new shortcut."),
      li("Add the ",b("Wait")," action. Touch and hold its number, then pick ",b("Shortcut Input"),"."),
      li("Add the ",b("Speak Text")," action and type ",b("Go"),"."),
      li("Tap the name at the top and rename it to exactly ",b(SHORTCUT),"."),
      li("Come back here and tap ",b("Test 5 seconds"),". Switch to another app and listen.")),
    el("div",{className:"row"},el("button",{className:"btn grow",id:"pods-new",textContent:"Open Shortcuts",onclick:()=>{location.href="shortcuts://create-shortcut"}}),el("button",{className:"btn grow",id:"pods-test",textContent:"Test 5 seconds",onclick:()=>runShortcut(5)})),
    el("p",{className:"mute",textContent:"With no AirPods connected, it plays from your phone. Skip and ±15 can't change a countdown that Shortcuts has already started."})
  ],[el("button",{className:"btn main",id:"pods-on",textContent:"It works, use it",onclick:()=>{put(PODS,{on:true});closeSheet();toast("Tap the headphones to rest with it")}})]);
}
function adjust(s){end=Math.max(Date.now()+1000,end+s*1000);at.end=end;at.len=Math.max(at.len+s,(end-Date.now())/1000);put(AT,at);paint()}
function finish(rang,counts=true){
  const from=openLift;end=0;at.end=0;went=rang;const set=at.set??tapped(at.day,at.lift);if(counts){advance(at.day,at.lift,set);if(at.to&&plan[at.day].includes(at.to.l))aim(at.day,at.to.l,at.to.i)}else aim(at.day,at.lift,set);at.to=null;put(AT,at);stayAwake(false);
  // Never redraw under your thumbs while you're typing a weight.
  if(typing())drawTimer();else{draw();if(openLift&&openLift!==from&&tab==="workout")show("lift-"+openLift,"nearest")}
  document.querySelectorAll("[data-clock]").forEach(c=>c.textContent=rang?"Go":"");
  if($("sheet").open&&$("pickset"))openSets();   // It was asking about a rest that's over now
}
// For the first 10 seconds the button says Undo and takes back a mistaken tap. After that, or once you've picked a set yourself, it's Skip: ready for the next set.
const fresh=()=>!at.sure&&Date.now()-at.from<10000;
const skip=()=>finish(false,!fresh());

// PICK THE SET. For a tap you didn't mean, a tap you forgot, or a timer that has moved on to the next lift.
function openSets(){
  const on=!!end,d=on?at.day:day,l0=on?at.lift:current(d),i0=on?at.set:l0?setAt(d,l0):-1;
  openSheet(on?"Resting after":"Next set",[
    el("div",{id:"pickset"},plan[d].map(l=>{
      const n=Math.min(SETS,count(d,l));
      return el("div",{className:"setrow"},el("span",{className:"grow"},el("b",{textContent:info(l).name}),el("small",{textContent:n>=SETS?"Done":n?n+" of "+SETS+" done":"Not started"})),
        Array.from({length:SETS},(_,i)=>{const sel=l===l0&&i===i0,b=el("button",{id:"to-"+l+"-"+i,className:sel?"sel":i<n?"did":"",textContent:i+1,ariaLabel:info(l).name+", set "+(i+1)+(i<n?", done":""),onclick:()=>toSet(d,l,i)});b.setAttribute("aria-pressed",sel);return b}));
    })),
    on&&at.pods&&el("p",{className:"mute",textContent:"The countdown in your AirPods has already started, so it keeps its time."})
  ],on?[el("button",{className:"btn",id:"norest",textContent:"Stop, I haven't done this set",onclick:()=>{const l=at.lift;finish(false,false);goTo(d,l)}})]:[]);
}
function toSet(d,l,i){
  if(end&&!(l===at.lift&&i===at.set)){
    const was=restNow(d,at.lift,at.set,nextLift());
    moveReps(d,l,i);aim(d,l,i);delete dayState(d).pick;
    if(!nextLift()||at.to.l===l)at.to=null;
    at.lift=l;at.set=i;at.sure=true;
    // Lifts have different rests. Keep the time already rested and any ±15.
    const by=restNow(d,l,i,nextLift())-was;if(!at.pods&&was&&by!==-was)adjust(by);
  }else if(!end){
    // You've picked what's next, so rest from the set before it and ask for that one's reps. The first set of the day has nothing before it.
    const p=i?{l,i:i-1}:lastDone(d,l);aim(d,l,i);went=false;
    if(p){if(i)aim(d,l,i-1);delete dayState(d).pick;rest(d,p.l,p.i,{l,i})}
  }
  put(AT,at);goTo(d,l);
}
// The last set you did today on another lift.
const lastDone=(d,l)=>at.day===d&&at.lift&&at.lift!==l&&plan[d].includes(at.lift)&&at.set<SETS&&count(d,at.lift)>at.set?{l:at.lift,i:at.set}:null;
// Reps tapped during this rest were for the set you did, so they go with it. A set that already has reps keeps them.
function moveReps(d,l,i){
  if(!at.rep)return;
  const get=x=>{const r=repsOf(x,d)||[];return Array.from({length:Math.max(SETS,r.length)},(_,j)=>r[j]??null)},a=get(at.lift),n=a[at.set];
  a[at.set]=at.rep.was;setReps(at.lift,a,d);at.rep=null;
  const b=get(l);if(n!=null&&b[i]==null){b[i]=n;setReps(l,b,d);at.rep={was:null}}
}
function goTo(d,l){
  padAt=null;if(d===day&&!editing)openLift=l;
  if($("sheet").open){onSheetClose=()=>setTimeout(()=>show("lift-"+l));closeSheet()}else draw();
}
function paint(){
  const left=Math.max(0,end-Date.now()),t=fmt(Math.ceil(left/1000));
  if($("clock"))$("clock").textContent=t;
  if($("stop"))$("stop").textContent=fresh()?"Undo":"Skip";
  document.querySelectorAll("[data-clock]").forEach(c=>c.textContent=t);   // Shown on top of open sheets too
  $("timer").style.setProperty("--p",Math.min(1,left/(at.len*1000)));
}
function tick(){
  if(!end)return;
  if(end-Date.now()<=0){const late=Date.now()-end;finish(true);if(late<10000)chime();return}
  paint();
}
// "ambient" lets the chime play over other apps' music instead of pausing it.
try{navigator.audioSession.type="ambient"}catch(e){}
async function stayAwake(on){
  try{
    if(!on){const a=awake;awake=null;if(a)await a.release();return}
    if(!awake&&document.visibilityState==="visible"){const a=await navigator.wakeLock.request("screen");if(!end)return a.release();awake=a;a.addEventListener("release",()=>{if(awake===a)awake=null})}
  }catch(e){}
}
async function chime(){
  if(!audio)return;
  try{await audio.resume()}catch(e){}
  [[0,659],[.18,880],[.36,1319]].forEach(([t,hz])=>{const o=audio.createOscillator(),g=audio.createGain(),n=audio.currentTime+t;o.type="triangle";o.frequency.value=hz;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.55,n+.015);g.gain.exponentialRampToValueAtTime(.001,n+.9);o.connect(g);g.connect(audio.destination);o.start(n);o.stop(n+.95)});
}
