// DATA. Everything stays in this browser, under the same keys as every earlier version:
// gymlog (workouts), gymlog-plan (your lists and settings), gymlog-draft (today, not saved yet), gymlog-at2 (sets counted and the running rest).
const KEY="gymlog",DRAFT="gymlog-draft",PLAN="gymlog-plan",AT="gymlog-at2",BACKUP="gymlog-backup",UI="gymlog-ui";
const SETS=3,TARGET=8,FLOOR=5;
// Lifts that work in a higher range than 5 to 8. top: all sets here means go up. low: where a new weight starts. floor: a first set under this was too heavy.
// retry: after a weight turns out too heavy, build to this many at the lighter one before trying it again.
const RANGE={lateral:{top:15,low:10,floor:8,retry:20},cablelat:{top:15,low:10,floor:8,retry:20}};
// A machine with big plates: 135 to 155 is too far from 8 reps, but 12 reps lands you around 6 at the new weight. slow: reps climb over several workouts.
const BIG={top:12,low:6,floor:5,retry:15,slow:true};
// At the machine's heaviest setting, reps are the only way up.
const MAXED={top:20,low:8,floor:5,retry:20,slow:true,max:true};
// The plates on your gym's machines, read off photos of the stacks. − and + move from plate to plate. Leg extension and hamstring curl are one machine.
const LEGSTACK=[10,25,40,55,70,85,100,115,135,155,175,195,215];
const STACK={legext:LEGSTACK,hamcurl:LEGSTACK};
const DAYS={w:{tab:"Weights",name:"Weights day",cardio:30},l:{tab:"Legs",name:"Leg day",cardio:30}};

/* ---------- Small helpers ---------- */
const $=i=>document.getElementById(i);
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return {}}};
const el=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.flat().filter(k=>k!=null&&k!==false&&k!==""));return e};
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today=()=>ymd(new Date());
const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return ymd(d)};
const FULL={weekday:"short",month:"short",day:"numeric"};
const nice=(d,o={month:"short",day:"numeric"})=>new Date(d+"T12:00").toLocaleDateString(undefined,o);
const num=v=>{const n=parseFloat(String(v).replace(",","."));return n>=0?n:null};
const round=n=>Math.round(n*100)/100;
const fmt=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
const many=(n,one,more=one+"s")=>n+" "+(n===1?one:more);
const listed=a=>a.length<3?a.join(" and "):a.slice(0,-1).join(", ")+" and "+a[a.length-1];

/* ---------- Your plan ---------- */
let sessions=read(KEY),drafts=read(DRAFT);
let plan={w:["chest","row","pulldown","shoulder","pushdown","curl","forearm"],l:["legext","hamcurl","legpress","calf","incline","lateral"],custom:{},rest:{},muscle:{},note:{},step:{},max:{},cardio:{},gone:{},added:{}};
{const p=read(PLAN);if(Array.isArray(p.w)&&Array.isArray(p.l))for(const k in plan)if(p[k]&&typeof p[k]==="object")plan[k]=p[k]}
const savePlan=()=>put(PLAN,plan);
// Phones with a saved list get a new lift once. Take it off the list and it stays off.
function addNew(){
  if(plan.added.lateral)return;
  if(!plan.l.includes("lateral"))plan.l.splice(plan.l.includes("incline")?plan.l.indexOf("incline")+1:plan.l.length,0,"lateral");
  plan.added.lateral=1;savePlan();
}
addNew();
// The shorter rests replace any set by hand before them, once. Rests changed after that stay.
function newRests(){if(plan.added.rests)return;plan.rest={};plan.added.rests=1;savePlan()}
newRests();
// Your machines, once: leg press and calf press stop at 280. Change it under ⋯.
function myMachines(){if(plan.added.machines)return;plan.max.legpress=plan.max.calf=280;plan.added.machines=1;savePlan()}
myMachines();
// Leg extension and hamstring curl used to go up 20 at a time. Now they follow STACK, once. A step picked after that stays.
function myStacks(){if(plan.added.stacks)return;for(const l of ["legext","hamcurl"])if(plan.step[l]===20)delete plan.step[l];plan.added.stacks=1;savePlan()}
myStacks();
// Leg day cardio went from 40 to 30 minutes, once. A time set after that stays.
function legCardio(){if(plan.added.legcardio)return;delete plan.cardio.l;plan.added.legcardio=1;savePlan()}
legCardio();
const ALL=Object.assign({},MINE,...Object.values(LIBRARY));
const info=l=>{const a=ALL[l]||plan.custom[l]||[l,"lb",90];return {name:a[0],unit:a[1],rest:plan.rest[l]||ALL[l]?.[2]||60,bench:FORM[l]?FORM[l].bench??null:a[3]??null,tip:a[4]}};
const benchWord=d=>d===0?"Flat bench":d<0?"Bench "+-d+"° decline":"Bench "+d+"°";
const muscles=l=>MUSCLES[l]||(plan.muscle[l]?[plan.muscle[l]]:[]);
const cardioFor=d=>plan.cardio[d]||DAYS[d].cardio;
const counted=o=>/^lb/.test(o.unit);   // Lifts with a weight get reps. Planks and push-ups are one number already.
const helped=o=>o.unit==="lb help";    // Assisted pull-ups: less is better.
// How much − and + move the weight. dir is 1 for up, -1 for down. A step you picked wins, then the machine's plates. Light dumbbells go up in 2.5s.
function stepFor(l,w,dir=1){
  const s=plan.step[l]?null:STACK[l];
  if(s)return round(dir<0?w-(s.filter(p=>p<w).pop()||0):(s.find(p=>p>w)||w+s[s.length-1]-s[s.length-2])-w);
  return plan.step[l]||(info(l).unit==="lb each"&&(dir<0?w<=20:w<20)?2.5:5);
}
// The machine's heaviest setting: yours, or the bottom plate.
const maxFor=l=>plan.max[l]||STACK[l]?.[STACK[l].length-1];

// The rep range for a lift at a weight, or null for the usual 5 to 8.
function rangeFor(l,w){
  const m=maxFor(l);if(w!=null&&m&&w>=m)return MAXED;
  const s=plan.step[l]||(STACK[l]?w?stepFor(l,w):20:0);return RANGE[l]||(s>=15&&(!w||s/w>.1)?BIG:null);
}
// + stops at the machine's heaviest setting.
const plus=(l,w,n)=>{const m=maxFor(l),v=round(Math.max(0,w+n));return n>0&&m&&v>m?Math.max(w,m):v};

/* ---------- Past workouts ----------
   A saved lift is {w, reps:[8,8,7]}. 0 is a set you skipped. If the weight changed between sets there is also ws:[50,55,55], and w is the best of them. Older saves have no reps, or full:true for "every set reached 8". */
let past=null;
function setSessions(all){if(!put(KEY,all))return false;sessions=all;past=null;return true}
// Several changes in one write, so moving a workout to another date can't leave two copies behind.
const commit=ch=>{const all={...sessions};for(const [k,s] of Object.entries(ch))if(s)all[k]=s;else delete all[k];return setSessions(all)};
// Every visit to one lift, oldest first: {d, k, w, r, ws}
function visits(l){
  if(!past){
    past={};
    for(const [k,s] of Object.entries(sessions).sort((a,b)=>a[1].date.localeCompare(b[1].date)||a[0].localeCompare(b[0])))
      for(const [x,v] of Object.entries(s.lifts||{})){const w=num(v?.w);if(w!=null)(past[x]=past[x]||[]).push({d:s.date,k,w,r:v.reps||(v.full?Array(SETS).fill(TARGET):null),ws:v.ws||null})}
  }
  return past[l]||[];
}
const prev=(l,date=today())=>visits(l).filter(p=>p.d<date).pop();
const total=r=>r?r.reduce((x,n)=>x+(n||0),0):null;
// Reps done at the visit's main weight, so an easier first set doesn't pad the total. And the first set at that weight.
const atMain=v=>v.ws&&v.r?total(v.r.map((n,i)=>v.ws[i]===v.w?n:0)):total(v.r);
const firstAt=v=>v.r?.[v.ws?Math.max(0,v.ws.indexOf(v.w)):0];
const isFull=(r,top)=>!!r&&r.length>=SETS&&r.every(n=>n>=top);
// Reps to reach on every set before going up from weight w. Counts visits before `date`, or up to and including it with `incl`.
function topFor(l,w,date=today(),incl=false){
  const g=rangeFor(l,w);if(!g)return TARGET;if(w==null)return g.top;
  const next=w+stepFor(l,w),v=visits(l).filter(v=>(incl?v.d<=date:v.d<date)&&v.w>w&&v.w<=next).pop();
  return v&&firstAt(v)&&firstAt(v)<g.floor?g.retry:g.top;
}
// The grey number for a set you haven't filled in. In a range that's last time's reps, so a save without reps never counts as progress.
function guess(l,w,i,date=today()){
  const g=rangeFor(l,w);if(!g)return TARGET;
  const p=prev(l,date);return p&&(p.ws?.[i]??p.w)===w&&p.r?.[i]||g.low;
}
const sayReps=a=>a.map(n=>n||"–").join(", ");
// "50 × 8, then 55 × 8, 7". Without reps: "50, 55, 55".
function saySets(ws,r){
  if(!r)return ws.join(", ");
  const out=[];ws.slice(0,r.length).forEach((w,i)=>{if(i&&w===ws[i-1])out[out.length-1]+=", "+(r[i]||"–");else out.push(w+" × "+(r[i]||"–"))});
  return out.map(s=>s.replace(/ /g,"\u00a0")).join(", then ");   // Wraps between weights, not inside one
}
const better=(l,a,b)=>helped(info(l))?a<b:a>b;

// WHAT TO TRY NEXT. Work between 5 and 8 reps, or the lift's own RANGE: all 8s means go up, under 5 on the first set or no progress in 3 visits means ease off.
function advice(l,p=prev(l)){
  const o=info(l);if(!p||!p.r||!counted(o))return null;
  const up=stepFor(l,p.w),down=stepFor(l,p.w,-1),harder=helped(o)?Math.max(0,p.w-up):plus(l,p.w,up),easier=helped(o)?p.w+down:p.w-down;
  const g=rangeFor(l,p.w),top=topFor(l,p.w,p.d,true),floor=g?.floor||FLOOR;
  if(!p.ws&&isFull(p.r,top))return harder===p.w?null:{to:harder,up:true,row:"All "+top+"s. Go "+(helped(o)?"down":"up")+" to "+harder,btn:"Go "+(helped(o)?"down":"up")+" to "+harder,why:g?"Expect about "+g.low+" reps at first. Build back to "+g.top+".":"Fewer reps at first is fine. Build back to 8."};
  if(easier<=0)return null;
  const first=firstAt(p);
  if(first&&first<floor)return {to:easier,row:"That was heavy. Try "+easier,btn:"Ease off to "+easier,why:"You got "+first+" on your first set"+(p.ws?" at "+p.w:"")+". "+(g&&!g.max?"Build to "+g.retry+"s there, then come back.":"Aim for at least 5.")};
  if(g&&(g.max||isFull(p.r,g.top)))return null;   // Building from 15 to 20 is slow. Don't call that stuck.
  const run=visits(l).filter(v=>v.d<=p.d).slice(-3);
  if(run.length===3&&run.every(v=>v.w===p.w&&v.r&&!v.ws)&&total(run[2].r)<=total(run[0].r))return {to:easier,row:"Stuck for 3 workouts. Try "+easier,btn:"Ease off to "+easier,why:"No extra reps in 3 workouts. Get all "+(g?.top||TARGET)+"s there, then come back."};
  return null;
}

/* ---------- Today ---------- */
const id=(d=day)=>today()+"_"+d;
// What the box for a lift holds: what you typed, else today's saved weight, else last time's.
function value(l,d=day){
  const dr=drafts[id(d)],s=sessions[id(d)];
  if(dr&&dr[l]!==undefined)return dr[l];
  return s?(s.lifts[l]?.w??""):prev(l)?.w??"";
}
function setValue(l,v,d=day){
  const k=id(d);drafts=Object.fromEntries(Object.entries(drafts).filter(([x])=>x.startsWith(today())));
  (drafts[k]=drafts[k]||{})[l]=v;put(DRAFT,drafts);
}
const repsOf=(l,d=day)=>{const dr=drafts[id(d)],a=dr&&dr["r:"+l]!==undefined?dr["r:"+l]:sessions[id(d)]?.lifts[l]?.reps;return a?.length?a:null};
const setReps=(l,a,d=day)=>setValue("r:"+l,a.some(n=>n!=null)?a:[],d);
// WEIGHT PER SET. The big number is every set's weight unless a set has its own: [null,55,55] means set 1 follows the big number.
const ownW=(l,d=day)=>{const dr=drafts[id(d)],s=sessions[id(d)]?.lifts[l],a=dr&&dr["s:"+l]!==undefined?dr["s:"+l]:s?.ws?.map(x=>x===s.w?null:x);return Array.from({length:SETS},(_,i)=>a?.[i]??null)};
const setW=(l,i,d=day)=>ownW(l,d)[i]??num(value(l,d));
// Every set's weight, or null when they're all the same.
const mixed=(l,d=day)=>{const a=ownW(l,d);return a.some(x=>x!=null)?a.map(x=>x??num(value(l,d))??0):null};
// Keeps the big number in use by at least one set, and drops a set's own weight once it matches.
function tidy(w,a){
  if(w==null)w=a.find(x=>x!=null)??null;
  if(a.every(x=>x!=null))w=a[0];
  return [w,a.map(x=>x===w?null:x)];
}
function setOwn(l,w,a,d=day){const [b,x]=tidy(w,a);setValue(l,b??"",d);setValue("s:"+l,x.some(n=>n!=null)?x:[],d);return b}
const bestOf=(l,ws)=>ws.reduce((m,w)=>better(l,w,m)?w:m);
const whichSets=a=>(a.length>1?"sets ":"set ")+listed(a.map(i=>i+1));
const entered=a=>a?a.filter(n=>n!=null).length:0;
const cardioOf=(d=day)=>{const dr=drafts[id(d)];return dr&&dr["c:"]!==undefined?dr["c:"]:sessions[id(d)]?.cardio||0};
const isSaved=(d=day)=>!!sessions[id(d)]&&!drafts[id(d)];
// Open on the day you're in the middle of, else the one you didn't do last.
function dueDay(){
  for(const d in DAYS)if(drafts[id(d)]||Object.values(at.date===today()&&at[d]?.c||{}).some(Boolean))return d;
  const s=Object.values(sessions).sort((a,b)=>b.date.localeCompare(a.date))[0];
  return !s?"w":s.date===today()?s.day:s.day==="w"?"l":"w";
}

/* ---------- Rest days ----------
   Nothing is stored. Rest days are worked out from the days you saved a workout, so working out on one or skipping a workout moves the rest by itself.
   The schedule is 3 on, 1 off, 2 on, 1 off. A day off that wasn't scheduled uses up the next rest day (2 at most), so you train through it.
   A full week off starts the schedule fresh. */
const BLOCKS=[3,2],MAX_OWED=2,FRESH=7;
const shift=(d,n)=>{const x=new Date(d+"T12:00");x.setDate(x.getDate()+n);return ymd(x)};
const trained=()=>new Set(Object.values(sessions).map(s=>s.date));
// done: workouts since the last rest. owed: days off taken early. off: days off in a row.
// Call once per day, in order. Returns true if the schedule says rest that day.
function step(s,worked){
  while(s.owed&&s.done>=BLOCKS[s.b]){s.owed--;s.done=0;s.b^=1}
  const due=s.done>=BLOCKS[s.b];
  if(worked){s.done++;s.off=0;return due}
  s.off++;
  if(due){s.done=0;s.b^=1}else s.owed=Math.min(MAX_OWED,s.owed+1);
  if(s.off>=FRESH)s.done=s.b=s.owed=0;
  return due;
}
// Every day from your first workout to yesterday: the scheduled rest days, the unscheduled days off, and where that leaves the schedule.
function daysOff(){
  const on=trained(),rest=new Set(),miss=new Set(),s={done:0,b:0,owed:0,off:0};
  for(let d=[...on].sort()[0];d&&d<today();d=shift(d,1)){const worked=on.has(d),due=step(s,worked);if(!worked)(due?rest:miss).add(d)}
  return {rest,miss,s};
}
// Working out now, but not saved yet: a set counted, reps entered or cardio ticked. Changing a weight ahead of time doesn't count.
const begun=()=>Object.keys(DAYS).find(d=>Object.values(at.date===today()&&at[d]?.c||{}).some(Boolean)||end&&at.day===d||Object.entries(drafts[id(d)]||{}).some(([k,v])=>k==="c:"?v>0:k.startsWith("r:")&&v.length));
// Today and the days after it: {d, kind:"w" or "l", or null for rest}. done: saved today. moved: you worked out on a rest day.
function ahead(n){
  const {s}=daysOff(),out=[];let kind=dueDay();
  for(let i=0;i<n;i++){
    const d=shift(today(),i),rest=step({...s},false),mine=i?[]:Object.keys(DAYS).filter(k=>sessions[d+"_"+k]),now=!i&&(mine.length||begun());
    if(now||!rest){
      if(mine.length)kind=mine.includes(kind)?kind:mine[0];
      out.push({d,kind,done:mine.length>0,moved:!!now&&rest});step(s,true);kind=kind==="w"?"l":"w";
    }else{out.push({d,kind:null});step(s,false)}
  }
  return out;
}

/* ---------- Backup: one file with everything. Restoring only adds what this phone doesn't have. ---------- */
const sinceBackup=()=>{const d=read(BACKUP).date;return Object.values(sessions).filter(s=>!d||s.date>d).length};
const bundle=()=>JSON.stringify({app:"gym-log",version:1,saved:today(),sessions,plan},null,1);
async function backup(){
  if(!Object.keys(sessions).length)return toast("Nothing to back up yet.");
  const name="gym-log-"+today()+".json",f=new File([bundle()],name,{type:"application/json"});
  try{
    if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});
    else{const a=el("a",{href:URL.createObjectURL(f),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
  }catch(e){if(e.name!=="AbortError")toast("Couldn't make the backup. Try again.");return}
  put(BACKUP,{date:today()});draw();toast("Backup made");
}
function restore(text){
  let b;try{b=JSON.parse(text)}catch(e){}
  if(!b||b.app!=="gym-log"||typeof b.sessions!=="object"||!b.sessions)return toast("That isn't a Gym log backup.");
  const was=sessions,wasPlan=JSON.stringify(plan),all={...sessions};let add=0,kept=0;
  for(const s of Object.values(b.sessions)){
    if(!s||!/^\d{4}-\d{2}-\d{2}$/.test(s.date)||!DAYS[s.day]||!s.lifts||typeof s.lifts!=="object")continue;
    const lifts={};for(const [l,v] of Object.entries(s.lifts)){const w=num(v?.w);if(w!=null&&/^[a-z0-9]{1,24}$/i.test(l)){lifts[l]={w};if(Array.isArray(v.reps)&&v.reps.length<=6&&v.reps.every(n=>Number.isInteger(n)&&n>=0&&n<=99))lifts[l].reps=v.reps;else if(v.full===true)lifts[l].full=true;if(Array.isArray(v.ws)&&v.ws.length>=2&&v.ws.length<=6&&v.ws.every(n=>typeof n==="number"&&n>=0&&n<=2000)&&v.ws.includes(w))lifts[l].ws=v.ws}}
    const k=s.date+"_"+s.day;if(!Object.keys(lifts).length)continue;
    if(all[k]){kept++;continue}
    all[k]={date:s.date,day:s.day,lifts,...(s.cardio>0&&s.cardio<=600?{cardio:+s.cardio}:{})};add++;
  }
  const fresh=!Object.keys(was).length,p=b.plan||{},of=k=>Object.entries(p[k]&&typeof p[k]==="object"?p[k]:{});
  if(!setSessions(all))return toast("Couldn't restore. This phone is out of space for the app.");
  for(const [l,c] of of("custom"))if(!plan.custom[l]&&Array.isArray(c)&&typeof c[0]==="string")plan.custom[l]=[c[0].slice(0,40),UNITS.includes(c[1])?c[1]:"lb",90];
  for(const [l,m] of of("muscle"))if(!plan.muscle[l]&&MUSCLE_ORDER.includes(m))plan.muscle[l]=m;
  for(const [l,t] of of("note"))if(!plan.note[l]&&typeof t==="string")plan.note[l]=t.slice(0,80);
  for(const [l,n] of of("step"))if(!plan.step[l]&&STEPS.includes(n)&&(p.added?.stacks||!STACK[l]))plan.step[l]=n;
  for(const [l,n] of of("max"))if(!plan.max[l]&&n>0&&n<=2000)plan.max[l]=+n;
  if(fresh){
    for(const d in DAYS)if(Array.isArray(p[d]))plan[d]=[...new Set(p[d].filter(l=>ALL[l]||plan.custom[l]))];
    for(const [l,x] of of("rest"))if(x>=15&&x<=600)plan.rest[l]=x;
    for(const [d,x] of of("cardio"))if(DAYS[d]&&x>=5&&x<=180)plan.cardio[d]=x;
    plan.added={...(p.added?.lateral?{lateral:1}:{}),...(p.added?.rests?{rests:1}:{}),...(p.added?.machines?{machines:1}:{}),...(p.added?.stacks?{stacks:1}:{}),...(p.added?.legcardio?{legcardio:1}:{})};addNew();newRests();myMachines();myStacks();legCardio();
  }
  savePlan();draw();
  toast(add?"Added "+many(add,"workout")+(kept?". Kept "+kept+" already here":""):"Everything in that backup is already here.",add?()=>{setSessions(was);plan=JSON.parse(wasPlan);savePlan();draw()}:null);
}
const UNITS=["lb","lb each"],STEPS=[2.5,5,10,15,20];
