// Data stays in this browser, under the same keys as every earlier version: gymlog (workouts), gymlog-plan, gymlog-draft.
const KEY="gymlog",DRAFT="gymlog-draft",PLAN="gymlog-plan",AT="gymlog-at2",SETS=3;
const DAYS={w:{tab:"Weights",name:"Weights day",cardio:"30 min cardio, then 3 sets of 8"},l:{tab:"Legs",name:"Leg day",cardio:"40 min cardio, then 3 sets of 8"}};
const $=i=>document.getElementById(i);
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return {}}};
const el=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.flat().filter(k=>k!=null&&k!==false));return e};
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today=()=>ymd(new Date());
const nice=(d,o={month:"short",day:"numeric"})=>new Date(d+"T12:00").toLocaleDateString(undefined,o);
const num=v=>{const n=parseFloat(String(v).replace(",","."));return n>=0?n:null};
const fmt=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");

let sessions=read(KEY),drafts=read(DRAFT);
let plan={w:["chest","row","pulldown","shoulder","pushdown","curl","forearm"],l:["legext","hamcurl","legpress","calf","incline"],custom:{},rest:{}};
{const p=read(PLAN);if(Array.isArray(p.w)&&Array.isArray(p.l))plan={w:p.w,l:p.l,custom:p.custom||{},rest:p.rest||{}}}
const savePlan=()=>put(PLAN,plan);
const ALL=Object.assign({},MINE,...Object.values(LIBRARY));
const info=l=>{const a=ALL[l]||plan.custom[l]||[l,"lb",90];return {name:a[0],unit:a[1],rest:plan.rest[l]||a[2],bench:FORM[l]?FORM[l].bench??null:a[3]??null,tip:a[4]}};
const benchWord=d=>d===0?"Flat bench":d<0?"Bench "+-d+"° decline":"Bench "+d+"°";

let tab="workout",day="w",openLift=null,formOn=false,editing=false,openDay=null,edit=null;
const id=(d=day)=>today()+"_"+d;
const has=(s,l)=>s&&s.lifts&&s.lifts[l]&&s.lifts[l].w!==""&&s.lifts[l].w!=null;
const last=l=>Object.values(sessions).filter(s=>s.date<today()&&has(s,l)).sort((a,b)=>b.date.localeCompare(a.date))[0];
// What the box for a lift holds: what you typed, else today's saved weight, else last time's.
function value(l){
  const d=drafts[id()],s=sessions[id()],p=last(l);
  if(d&&d[l]!==undefined)return d[l];
  return s?(has(s,l)?s.lifts[l].w:""):p?p.lifts[l].w:"";
}
function setValue(l,v){
  const k=id();drafts=Object.fromEntries(Object.entries(drafts).filter(([x])=>x.startsWith(today())));
  (drafts[k]=drafts[k]||{})[l]=v;put(DRAFT,drafts);
}
function persist(k,s){const all={...sessions};if(s)all[k]=s;else delete all[k];if(!put(KEY,all))return false;sessions=all;return true}
let toastT;
function toast(msg,undo){
  clearTimeout(toastT);
  $("toast").replaceChildren(el("span",{className:"grow",textContent:msg}),...(undo?[el("button",{textContent:"Undo",onclick:()=>{$("toast").hidden=true;undo()}})]:[]));
  $("toast").hidden=false;toastT=setTimeout(()=>{$("toast").hidden=true},undo?10000:5000);
}

/* ---------- Screens ---------- */
function draw(){
  document.querySelectorAll("[data-tab]").forEach(b=>b.dataset.tab===tab?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));
  ({workout:drawWorkout,history:drawHistory,trends:drawTrends})[tab]();
  drawTimer();
}
const title=(t,sub,...right)=>{$("head").replaceChildren(typeof t==="string"?el("h1",{textContent:t}):t,...right);$("sub").textContent=sub;$("sub").hidden=!sub};

function drawWorkout(){
  title(el("div",{className:"days"},Object.keys(DAYS).map(d=>{const b=el("button",{textContent:DAYS[d].tab,onclick:()=>{day=d;openLift=null;editing=false;if(!end)went=false;draw()}});b.setAttribute("aria-pressed",d===day);return b})),
    DAYS[day].cardio,el("button",{className:"text",id:"edit",textContent:editing?"Done":"Edit",onclick:()=>{editing=!editing;openLift=null;draw()}}));
  const dirty=!!drafts[id()],saved=!!sessions[id()];
  $("view").replaceChildren(
    el("div",{className:"list"},plan[day].map(liftRow)),
    el("div",{className:"tools"},el("button",{className:"btn grow",id:"add",textContent:"+ Add exercise",onclick:()=>pick("Add to "+DAYS[day].name.toLowerCase(),plan[day],l=>{plan[day].push(l);savePlan();openLift=l;draw();toast(info(l).name+" added");$("lift-"+l).scrollIntoView({block:"center"})})})),
    editing?"":el("div",{id:"savebox"},
      saved&&!dirty?el("p",{textContent:"Today's workout is saved."}):el("button",{className:"btn main",id:"save",textContent:saved?"Save changes":"Save workout",onclick:saveToday}),
      dirty&&el("button",{className:"text",id:"discard",textContent:"Discard changes",onclick:()=>{const k=id(),was=drafts[k];delete drafts[k];put(DRAFT,drafts);draw();toast("Changes discarded",()=>{drafts[k]=was;put(DRAFT,drafts);draw()})}}),
      !(saved&&!dirty)&&el("p",{textContent:"Skipped a lift? Clear its weight first."})));
}
const plates=n=>el("span",{className:"plates",role:"img",ariaLabel:n+" of "+SETS+" sets done"},Array.from({length:SETS},(_,i)=>el("i",{className:i<n?"on":""})));
function liftRow(l,i){
  const o=info(l),p=last(l),v=value(l),t=at[day],n=t?.c?.[l]||0,now=current(day)===l,shown=openLift===l&&!editing;
  const box=el("div",{className:"lift"+(now&&!editing?" now":""),id:"lift-"+l});
  if(editing){
    const move=n=>{const a=plan[day];[a[i],a[i+n]]=[a[i+n],a[i]];savePlan();draw()};
    box.append(el("div",{className:"line"},el("b",{className:"grow",textContent:o.name}),
      el("div",{className:"small"},el("button",{textContent:"↑",ariaLabel:"Move "+o.name+" up",disabled:!i,onclick:()=>move(-1)}),el("button",{textContent:"↓",ariaLabel:"Move "+o.name+" down",disabled:i===plan[day].length-1,onclick:()=>move(1)})),
      el("button",{className:"x",textContent:"✕",ariaLabel:"Remove "+o.name,onclick:()=>{const d=day,was=[...plan[d]];plan[d]=was.filter(x=>x!==l);savePlan();draw();toast(o.name+" removed. Its history is kept.",()=>{plan[d]=was;savePlan();draw()})}})));
    return box;
  }
  const w=num(v),up=p&&w!=null&&w>p.lifts[l].w,unit=o.unit;
  const val=()=>w==null?el("span",{className:"val none",textContent:p?"Skipped":"Add"}):el("span",{className:"val"},String(w),el("small",{textContent:unit}));
  box.append(el("button",{className:"line",id:"line-"+l,ariaExpanded:String(shown),onclick:()=>{openLift=shown?null:l;formOn=false;if(!end&&openLift){point(day,l);went=false}draw();$("line-"+l).focus({preventScroll:true})}},
    el("span",{className:"grow"},el("b",{textContent:o.name}),el("small",{className:up?"up":""},n?plates(n):"",up?"Up "+Math.round((w-p.lifts[l].w)*100)/100+" from "+nice(p.date):p?"Last "+p.lifts[l].w+" on "+nice(p.date):"First time")),
    shown?"":val()));
  if(shown)box.append(details(l,o,v));
  return box;
}
function details(l,o,v){
  const input=el("input",{id:"w-"+l,inputMode:"decimal",value:v,placeholder:o.unit,ariaLabel:o.name+", "+o.unit,enterKeyHint:"done"});
  const mark=()=>{if(!$("discard")){const y=scrollY,f=document.activeElement===input;draw();scrollTo(0,y);if(f){const n=$("w-"+l);n.focus();n.setSelectionRange(n.value.length,n.value.length)}}};
  input.oninput=()=>{setValue(l,input.value);mark()};
  input.onkeydown=e=>{if(e.key==="Enter")input.blur()};
  const bump=n=>{input.value=Math.max(0,(num(input.value)||0)+n);setValue(l,input.value);mark()};
  const setRest=n=>{plan.rest[l]=Math.max(15,Math.min(600,o.rest+n));savePlan();draw()};
  return el("div",{className:"open"},
    el("div",{className:"step"},el("button",{textContent:"−5",ariaLabel:o.name+" minus 5",onclick:()=>bump(-5)}),input,el("button",{textContent:"+5",ariaLabel:o.name+" plus 5",onclick:()=>bump(5)})),
    el("div",{className:"opts"},
      el("div",{className:"small"},el("button",{textContent:"−",ariaLabel:"15 seconds less rest",onclick:()=>setRest(-15)}),el("span",{textContent:"Rest "+fmt(o.rest)}),el("button",{textContent:"+",ariaLabel:"15 seconds more rest",onclick:()=>setRest(15)})),
      el("button",{className:"btn grow",id:"form",ariaExpanded:String(formOn),textContent:formOn?"Hide":FORM[l]?"Form":"Tip",onclick:()=>{formOn=!formOn;clockT=calm?1600:0;playing=!calm;draw();$("form").focus({preventScroll:true})}})),
    formOn&&formPanel(l,o));
}
function saveToday(){
  const k=id(),s={date:today(),day,lifts:{}},ups=[];
  for(const [l,v] of Object.entries(sessions[k]?.lifts||{}))if(!plan[day].includes(l))s.lifts[l]=v;
  for(const l of plan[day]){const w=num(value(l));if(w==null)continue;s.lifts[l]={w};const p=last(l);if(p&&w>p.lifts[l].w)ups.push(info(l).name)}
  const n=Object.keys(s.lifts).length;
  if(!n){toast(sessions[k]?"To clear the whole workout, delete it in History.":"Add at least one weight first. Tap a lift to start.");return}
  if(!persist(k,s)){toast("Couldn't save. Turn off Private Browsing and try again.");return}
  delete drafts[k];put(DRAFT,drafts);openLift=null;went=false;draw();
  toast("Saved "+n+(n===1?" lift":" lifts")+(ups.length?". Up on "+(ups.length>2?ups.length+" of them":ups.join(" and ")):""));
}

/* ---------- Form guide ---------- */
const calm=matchMedia("(prefers-reduced-motion:reduce)").matches,ease=x=>x*x*(3-2*x);
let playing=!calm,clockT=0,lastT=0,looping=false;
const phase=ms=>{const c=ms%4000;return c<500?[0,0]:c<1500?[ease((c-500)/1000),0]:c<1900?[1,0]:[1-ease((c-1900)/2100),1]};
function frame(now){
  const f=FORM[openLift],svg=$("stage");looping=false;
  if(!f||!svg)return;
  if(playing)clockT+=Math.min(50,now-lastT);
  lastT=now;const [t,d]=phase(clockT);svg.innerHTML=picture(f,t);
  if($("move").textContent!==f.v[d])$("move").textContent=f.v[d];
  if(playing){looping=true;requestAnimationFrame(frame)}
}
const run=()=>{if(looping)return;looping=true;requestAnimationFrame(n=>{lastT=n;frame(n)})};
function formPanel(l,o){
  const f=FORM[l],b=o.bench,box=el("div",{className:"form"});
  if(f){
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.id="stage";svg.setAttribute("viewBox","0 0 200 150");svg.setAttribute("role","img");svg.setAttribute("aria-label",o.name+" form, seen from the side");
    const pp=el("button",{className:"text",textContent:playing?"Pause":"Play",onclick:()=>{playing=!playing;pp.textContent=playing?"Pause":"Play";run()}});
    box.append(svg,el("div",{className:"row"},el("b",{id:"move",className:"grow"}),pp));run();
  }
  if(b!=null)box.append(el("div",{className:"angle"},el("b",{textContent:f?.angle||(b===0?"Flat bench, 0°":b<0?"Bench tilted "+-b+"° head-down":"Bench at about "+b+"°")}),el("p",{className:"mute",textContent:"To check, open the iPhone Measure app, tap Level and rest your phone's long edge on the pad."})));
  if(f)box.append(el("ol",{},f.cues.map(c=>el("li",{textContent:c}))),el("p",{},el("b",{textContent:"Avoid: "}),f.avoid),el("p",{className:"mute",textContent:"Works "+f.works.toLowerCase()+"."+(f.note?" "+f.note+(/[.!]$/.test(f.note)?"":"."):"")}));
  else box.append(el("p",{textContent:o.tip||"You added this one, so there's no tip for it."}));
  return box;
}

/* ---------- History ---------- */
const FULL={weekday:"short",month:"short",day:"numeric"};
const order=s=>Object.keys(s.lifts).sort((a,b)=>{const p=plan[s.day]||[],i=x=>p.includes(x)?p.indexOf(x):99;return i(a)-i(b)});
function drawHistory(){
  const all=Object.entries(sessions).sort((a,b)=>b[0].localeCompare(a[0]));
  title("History",all.length?all.length+(all.length===1?" workout":" workouts")+", saved on this phone":"");
  if(!all.length){$("view").replaceChildren(el("div",{className:"empty"},el("b",{textContent:"No workouts yet"}),"Save one and it shows up here. You can fix or delete it any time."));return}
  const out=[];let month="",list;
  for(const [k,s] of all){
    const m=nice(s.date,{month:"long",year:"numeric"});
    if(m!==month){month=m;list=el("div",{className:"list"});out.push(el("h2",{className:"month",textContent:m}),list)}
    list.append(edit?.k===k?editor():past(k,s));
  }
  $("view").replaceChildren(...out);
}
function past(k,s){
  const shown=openDay===k,n=Object.keys(s.lifts).length;
  return el("div",{className:"lift"},
    el("button",{className:"line",ariaExpanded:String(shown),onclick:()=>{openDay=shown?null:k;edit=null;draw()}},el("span",{className:"grow"},el("b",{textContent:nice(s.date,FULL)}),el("small",{textContent:(DAYS[s.day]?.name||"Workout")+", "+n+(n===1?" lift":" lifts")})),el("span",{className:"mute",textContent:shown?"▴":"▾",ariaHidden:"true"})),
    shown&&el("div",{className:"open"},el("ul",{className:"nums"},order(s).map(l=>el("li",{},el("span",{textContent:info(l).name}),el("b",{textContent:(s.lifts[l].w??"–")+" "+info(l).unit})))),
      el("button",{className:"btn",textContent:"Edit or delete",onclick:()=>{edit={k,date:s.date,day:s.day,lifts:Object.fromEntries(order(s).map(l=>[l,s.lifts[l].w??""]))};draw()}})));
}
function editor(){
  const o=edit,was=sessions[o.k],date=el("input",{id:"h-date",type:"date",value:o.date,max:today(),oninput:()=>{o.date=date.value}});
  const close=k=>{edit=null;openDay=k;draw()};
  const save=()=>{
    const lifts={};for(const [l,v] of Object.entries(o.lifts)){const w=num(v);if(w!=null)lifts[l]={w}}
    if(!o.date)return toast("Pick a date");
    if(o.date>today())return toast("That date hasn't happened yet");
    if(!Object.keys(lifts).length)return toast("Nothing left in this workout. Use Delete instead.");
    const k2=o.date+"_"+o.day,name=(DAYS[o.day]?.name||"workout").toLowerCase();
    if(k2!==o.k&&sessions[k2])return toast("You already have a "+name+" on "+nice(o.date)+". Edit or delete that one first.");
    if(!persist(k2,{date:o.date,day:o.day,lifts}))return toast("Couldn't save. Try again.");
    if(k2!==o.k)persist(o.k,null);
    delete drafts[k2];put(DRAFT,drafts);close(k2);toast("Workout updated",()=>{if(k2!==o.k)persist(k2,null);persist(o.k,was);draw()});
  };
  const del=()=>{if(!persist(o.k,null))return toast("Couldn't delete. Try again.");delete drafts[o.k];put(DRAFT,drafts);close(null);toast("Workout deleted",()=>{persist(o.k,was);draw()})};
  return el("div",{className:"lift"},el("div",{className:"open",style:"padding-top:16px"},
    el("label",{className:"edit",htmlFor:"h-date"},el("b",{textContent:DAYS[o.day]?.name||"Workout"}),date),
    Object.keys(o.lifts).map(l=>{const {name,unit}=info(l),inp=el("input",{id:"h-"+l,inputMode:"decimal",value:o.lifts[l],placeholder:unit.split(" ")[0],ariaLabel:name+", "+unit,oninput:()=>{o.lifts[l]=inp.value}});
      return el("div",{className:"edit"},el("span",{className:"grow",textContent:name}),inp,el("button",{className:"x",textContent:"✕",ariaLabel:"Delete "+name+" from this workout",onclick:()=>{delete o.lifts[l];draw()}}))}),
    el("button",{className:"text",textContent:"+ Add a lift",onclick:()=>pick("Add to this workout",Object.keys(o.lifts),l=>{o.lifts[l]="";draw();$("h-"+l).focus()})}),
    el("div",{className:"row"},el("button",{className:"btn grow",textContent:"Cancel",onclick:()=>close(o.k)}),el("button",{className:"btn main grow",textContent:"Save changes",onclick:save})),
    el("button",{className:"btn bad",textContent:"Delete workout",onclick:del})));
}

/* ---------- Trends ---------- */
function series(l){const by={};for(const s of Object.values(sessions))if(has(s,l))by[s.date]=+s.lifts[l].w;return Object.keys(by).sort().map(d=>({d,w:by[d]}))}
function drawTrends(){
  const ids=[...new Set([...plan.w,...plan.l,...Object.values(sessions).flatMap(s=>Object.keys(s.lifts))])].map(l=>[l,series(l)]).filter(([,a])=>a.length);
  const many=ids.filter(([,a])=>a.length>1),once=ids.filter(([,a])=>a.length===1);
  title("Trends",many.length?"Touch a chart to see any day":"");
  $("view").replaceChildren(el("div",{className:"trends"},many.map(([l,a])=>trend(l,a)),
    (!many.length||once.length)&&el("div",{className:"empty"},el("b",{textContent:many.length?"Saved once so far":"Your charts start here"}),many.length?once.map(([l])=>info(l).name).join(", "):"Save a lift on two different days and its chart appears.")));
}
function trend(l,a){
  const {name,unit}=info(l),z=a[a.length-1],diff=Math.round((z.w-a[0].w)*100)/100,far=nice(a[0].d,a[0].d.slice(0,4)===z.d.slice(0,4)?undefined:{month:"short",day:"numeric",year:"numeric"});
  const sum=diff?(diff>0?"Up ":"Down ")+Math.abs(diff)+" "+unit.split(" ")[0]+" since "+far:"Same as "+far;
  const W=334,H=116,L=38,R=10,T=10,B=24,ws=a.map(p=>p.w),lo=Math.min(...ws),hi=Math.max(...ws),t0=Date.parse(a[0].d),t1=Date.parse(z.d);
  const x=p=>L+(Date.parse(p.d)-t0)/(t1-t0)*(W-L-R),y=p=>hi===lo?(T+H-B)/2:H-B-(p.w-lo)/(hi-lo)*(H-B-T);
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  for(const [k,v] of Object.entries({viewBox:"0 0 "+W+" "+H,role:"img",tabindex:"0",class:"chart","aria-label":name+", "+a.length+" workouts. Now "+z.w+" "+unit+". "+sum+"."}))svg.setAttribute(k,v);
  svg.innerHTML=(hi===lo?[hi]:[hi,lo]).map(w=>{const yy=y({w});return `<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" class="grid"/><text x="${L-8}" y="${yy+4.5}" text-anchor="end">${w}</text>`}).join("")
    +`<text x="${L}" y="${H-4}">${nice(a[0].d)}</text><text x="${W-R}" y="${H-4}" text-anchor="end">${nice(z.d)}</text><polyline points="${a.map(p=>x(p).toFixed(1)+","+y(p).toFixed(1)).join(" ")}" class="ln"/>`
    +(a.length<13?a.slice(0,-1).map(p=>`<circle cx="${x(p)}" cy="${y(p)}" r="3" class="pt"/>`).join(""):"")
    +`<line y1="${T-6}" y2="${H-B}" class="hair" visibility="hidden"/><circle cx="${x(z)}" cy="${y(z)}" r="5" class="nowpt"/>`;
  const hair=svg.querySelector(".hair"),dot=svg.querySelector(".nowpt"),val=el("span",{className:"val"}),note=el("p");
  let i=a.length-1;
  const say=(w,t)=>{val.replaceChildren(String(w)," ",el("small",{style:"display:inline",textContent:unit}));note.textContent=t};
  const go=n=>{i=n;const p=a[i];dot.setAttribute("cx",x(p));dot.setAttribute("cy",y(p));hair.setAttribute("x1",x(p));hair.setAttribute("x2",x(p));hair.setAttribute("visibility","visible");say(p.w,nice(p.d,{...FULL,year:"numeric"}))};
  const rest=()=>{go(a.length-1);hair.setAttribute("visibility","hidden");say(z.w,sum)};
  svg.onpointerdown=svg.onpointermove=e=>{const b=svg.getBoundingClientRect(),px=(e.clientX-b.left)/b.width*W;go(a.reduce((m,p,n)=>Math.abs(x(p)-px)<Math.abs(x(a[m])-px)?n:m,0))};
  svg.onpointerleave=svg.onpointercancel=svg.onblur=rest;
  svg.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();go(Math.max(0,Math.min(a.length-1,i+d)))}};
  rest();
  return el("section",{className:"trend"},el("div",{className:"thead"},el("b",{textContent:name}),val,note),svg);
}

/* ---------- Exercise picker ---------- */
function pick(heading,taken,done){
  const list=$("p-list"),q=$("p-q");$("p-title").textContent=heading;q.value="";
  const choose=l=>{$("picker").close();done(l)};
  const fill=()=>{
    const t=q.value.trim().toLowerCase(),words=t.split(/\s+/);let n=0,exact=false;
    list.replaceChildren();
    for(const [g,ids] of [["Your lifts",[...Object.keys(MINE),...Object.keys(plan.custom)]],...Object.entries(LIBRARY).map(([g,o])=>[g,Object.keys(o)])]){
      const hit=ids.filter(l=>{const nm=info(l).name.toLowerCase();if(nm===t)exact=true;return words.every(w=>(nm+" "+g.toLowerCase()).includes(w))});
      if(!hit.length)continue;n+=hit.length;
      list.append(el("h3",{textContent:g}),...hit.map(l=>{const o=info(l),on=taken.includes(l);return el("button",{className:"item",disabled:on,onclick:()=>choose(l)},el("span",{className:"grow",textContent:o.name}),el("small",{textContent:on?"Added":o.bench!=null?benchWord(o.bench):""}))}));
    }
    const own=q.value.trim().slice(0,40);
    if(own&&!exact)list.append(el("button",{className:"item",onclick:()=>{const l="c"+Date.now().toString(36);plan.custom[l]=[own,"lb",90];savePlan();choose(l)}},(n?"Or add your own: ":"No match. Add your own: ")+own));
  };
  q.oninput=fill;fill();$("picker").showModal();$("p-title").focus();list.scrollTop=0;
}
$("p-close").onclick=()=>$("picker").close();

/* ---------- Rest timer: one tap after each set. It counts sets and moves to the next lift. ---------- */
let at=read(AT),end=0,went=false,audio=null,awake=null;
if(at.date!==today())at={date:today()};
if(at.end)end=at.end;
function dayState(d){if(at.date!==today())at={date:today(),end:at.end,len:at.len,from:at.from,day:at.day,lift:at.lift};return at[d]=at[d]||{c:{}}}
const count=(d,l)=>dayState(d).c[l]||0;
const undone=(d,from)=>{const a=plan[d],i=a.indexOf(from),ok=l=>l!==from&&count(d,l)<SETS;return a.slice(i+1).find(ok)||a.find(ok)};
function current(d){const s=dayState(d);if(!plan[d].includes(s.l))s.l=plan[d].find(l=>count(d,l)<SETS)||null;return s.l}
const point=(d,l)=>{dayState(d).l=l;put(AT,at)};
function advance(d,l){const s=dayState(d);s.c[l]=Math.min(SETS,count(d,l)+1);if(s.c[l]>=SETS)s.l=undone(d,l)||null}
const allDone=d=>plan[d].length>0&&plan[d].every(l=>count(d,l)>=SETS);
function drawTimer(){
  const on=!!end,d=on?at.day:day,l=on?at.lift:current(d),box=$("timer"),unsaved=!sessions[id(d)]||!!drafts[id(d)],done=!on&&allDone(d)&&!l;
  box.hidden=!on&&(tab!=="workout"||editing||!plan[d].length||done&&!unsaved);
  document.body.classList.toggle("timing",!box.hidden);
  box.className=went&&!on?"go":"";
  if(!on)box.style.setProperty("--p",0);
  if(box.hidden)return;
  const n=l?count(d,l):0,o=l&&info(l);
  if(on){
    const nx=n+1<SETS?"Then set "+(n+2):undone(d,l)?"Then "+info(undone(d,l)).name:"Last one";
    $("tin").replaceChildren(el("span",{className:"grow"},el("span",{className:"clock",id:"clock"}),el("small",{className:"next",textContent:nx})),
      el("button",{className:"btn adj",textContent:"−15",ariaLabel:"15 seconds less",onclick:()=>adjust(-15)}),el("button",{className:"btn adj",textContent:"+15",ariaLabel:"15 seconds more",onclick:()=>adjust(15)}),
      el("button",{className:"btn",id:"stop",textContent:"Skip",onclick:skip}));
    paint();
  }else if(done)$("tin").replaceChildren(el("span",{className:"grow"},el("b",{textContent:"All lifts done"}),el("small",{textContent:"Check your weights, then save"})),el("button",{className:"btn main",id:"finish",textContent:"Save workout",onclick:saveToday}));
  else $("tin").replaceChildren(...(went?[el("span",{className:"clock",textContent:"Go"})]:[]),el("span",{className:"grow"},el("b",{textContent:o.name}),el("small",{textContent:n>=SETS?"Extra set":"Set "+(n+1)+" of "+SETS})),
    el("button",{className:"btn main",id:"rest",textContent:"Rest "+fmt(o.rest),onclick:start}));
}
function start(){
  const l=current(day);if(!l)return;
  Object.assign(at,{day,lift:l,len:info(l).rest,from:Date.now()});at.end=end=at.from+at.len*1000;went=false;put(AT,at);
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch(e){}
  stayAwake(true);draw();
}
function adjust(s){end=Math.max(Date.now()+1000,end+s*1000);at.end=end;at.len=Math.max(at.len+s,(end-Date.now())/1000);put(AT,at);paint()}
function finish(rang,counts=true){end=0;at.end=0;went=rang;if(counts)advance(at.day,at.lift);put(AT,at);stayAwake(false);draw()}
// Skip within 5 seconds undoes a mistaken tap. Later, it means you're ready for the next set.
const skip=()=>finish(false,Date.now()-at.from>=5000);
function paint(){const left=Math.max(0,end-Date.now());$("clock").textContent=fmt(Math.ceil(left/1000));$("timer").style.setProperty("--p",Math.min(1,left/(at.len*1000)))}
function tick(){
  if(!end)return;
  if(end-Date.now()<=0){const late=Date.now()-end;finish(true);if(late<10000)chime();return}
  paint();
}
setInterval(tick,250);
document.addEventListener("visibilitychange",()=>{tick();if(end)stayAwake(true)});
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

document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;openLift=openDay=edit=null;editing=false;if(!end)went=false;draw();scrollTo(0,0)});
draw();
if(end)stayAwake(true);
try{navigator.storage.persist()}catch(e){}
if("serviceWorker" in navigator){
  const had=navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").catch(()=>{});
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(had&&!end&&!edit&&!$("picker").open)location.reload()});
}
