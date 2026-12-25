// WORKOUT SCREEN, the save sheet, and the form guide.
let tab="workout",day="w",openLift=null,openTrend=null,openDay=null,calMonth=null,editing=false,allDays=false;

let toastT;
function toast(msg,undo){
  clearTimeout(toastT);
  $("toast").replaceChildren(el("span",{className:"grow",textContent:msg}),...(undo?[el("button",{textContent:"Undo",onclick:()=>{$("toast").hidden=true;undo()}})]:[]));
  $("toast").hidden=false;toastT=setTimeout(()=>{$("toast").hidden=true},undo?10000:5000);
}
// Redraw without losing which button was focused.
function steady(fn){const a=document.activeElement?.id;fn();if(a&&(!document.activeElement||document.activeElement===document.body))$(a)?.focus({preventScroll:true})}
const calm=matchMedia("(prefers-reduced-motion:reduce)").matches,ease=x=>x*x*(3-2*x);
const show=(i,block="nearest")=>$(i)?.scrollIntoView({block,behavior:calm?"auto":"smooth"});
const svgEl=(attrs)=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg");for(const [k,v] of Object.entries(attrs))s.setAttribute(k,v);return s};
// Tap once for one step, hold to keep going.
function hold(b,fn){
  let t,i,held=false;const stop=()=>{clearTimeout(t);clearInterval(i)};
  b.onpointerdown=()=>{held=false;t=setTimeout(()=>{held=true;fn();i=setInterval(()=>b.isConnected?fn():stop(),130)},450)};
  b.onpointerup=b.onpointerleave=b.onpointercancel=stop;
  b.onclick=()=>{if(held)held=false;else fn()};
  return b;
}

function draw(){
  document.querySelectorAll("[data-tab]").forEach(b=>b.dataset.tab===tab?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));
  ({workout:drawWorkout,history:drawHistory,trends:drawTrends})[tab]();
  drawTimer();
}
const title=(t,sub,right)=>{$("head").replaceChildren(typeof t==="string"?el("h1",{textContent:t}):t,...(right?[right]:[]));$("sub").replaceChildren(...[sub].flat().filter(Boolean));$("sub").hidden=!sub};

/* ---------- Set plates: a ring until you log it, blue for a set under the goal (8, or the lift's own top), green once you reach it ---------- */
function disc(n,o){
  const b=el("button",{className:"disc"+(n==null?(o.guess?" guess":""):n>=(o.top||TARGET)?" win":n?" on":" none")+(o.sel?" sel":""),id:o.id,textContent:n==null?(o.guess||""):n||"–",ariaLabel:o.label+", "+(n==null?(o.guess?o.guess+" reps unless you change it":"no reps yet"):n?n+" reps":"skipped"),onclick:o.onclick});
  b.setAttribute("aria-expanded",!!o.sel);return b;
}
// 1 to 12, or 2 to 20 for lifts with a higher range.
const keys=(sel,pick,g)=>el("div",{className:"keys"},(g?Array.from({length:19},(_,i)=>i+2):Array.from({length:12},(_,i)=>i+1)).concat(0).map(n=>{const b=el("button",{className:sel===n?"sel":"",textContent:n||"Skipped",onclick:()=>pick(n)});return b}));
const mini=(n,reps,top)=>el("span",{className:"minis",role:"img",ariaLabel:n+" of "+SETS+" sets done"},Array.from({length:SETS},(_,i)=>el("i",{className:i<n?(reps?.[i]>=top?"win":"on"):""})));

/* ---------- The list ---------- */
function savePill(){
  if(editing)return el("button",{className:"btn pill main",id:"edit-done",textContent:"Done",onclick:()=>{editing=false;draw()}});
  const s=isSaved();return el("button",{className:"btn pill"+(s?"":" main"),id:"save",textContent:s?"Saved":"Save",ariaLabel:s?"Saved. Open to change it":"Save workout",onclick:()=>openLog(id(),true)});
}
function subLine(){
  const done=cardioOf()>0,m=cardioOf()||cardioFor(day),before=Object.values(sessions).filter(s=>s.day===day&&s.date<today()).map(s=>s.date).sort().pop();
  if(editing)return [el("span",{className:"grow",textContent:"Cardio"}),el("div",{className:"small"},...[-5,0,5].map(n=>n?el("button",{id:"cardio"+n,textContent:n<0?"−":"+",ariaLabel:"5 minutes "+(n<0?"less":"more")+" cardio",onclick:()=>{plan.cardio[day]=Math.max(5,Math.min(180,cardioFor(day)+n));savePlan();steady(draw)}}):el("span",{textContent:cardioFor(day)+" min"})))];
  const b=el("button",{className:"tick"+(done?" on":""),id:"cardio",onclick:()=>{setValue("c:",done?0:m);steady(draw)}},el("i",{ariaHidden:"true"}),m+" min cardio");
  b.setAttribute("aria-pressed",done);
  return [el("span",{className:"grow",textContent:before?"Last done "+nice(before,FULL):"First time"}),b];
}
function drawWorkout(){
  title(el("div",{className:"days"},Object.keys(DAYS).map(d=>{const b=el("button",{id:"day-"+d,textContent:DAYS[d].tab,onclick:()=>{if(d===day)return;day=d;openLift=isSaved()?null:current(d);editing=false;if(!end)went=false;steady(draw)}});b.setAttribute("aria-pressed",d===day);return b})),subLine(),savePill());
  const dirty=!!drafts[id()],tappedAny=Object.values(dayState(day).c).some(Boolean);
  $("view").replaceChildren(...[
    !editing&&isSaved()&&recap(),
    !editing&&Object.keys(sessions).length>0&&aheadBox(),
    el("div",{className:"lifts"},plan[day].map(liftRow)),
    !plan[day].length&&el("p",{className:"mute",textContent:"No exercises here yet. Add your first one."}),
    el("div",{className:"row tools"},
      el("button",{className:"btn grow",id:"add",textContent:"Add exercise",onclick:()=>pick("Add to "+DAYS[day].name.toLowerCase(),plan[day],(l,own)=>{plan[day].push(l);savePlan();editing=false;openLift=l;draw();show("lift-"+l,"center");own?openOptions(l):toast(info(l).name+" added")})}),
      !editing&&plan[day].length>0&&el("button",{className:"btn grow",id:"edit",textContent:"Edit list",onclick:()=>{editing=true;openLift=null;draw();scrollTo(0,0)}})),
    !editing&&(dirty||tappedAny&&!sessions[id()])&&el("button",{className:"text wide",id:"discard",textContent:"Discard all changes",onclick:()=>{const k=id(),was=drafts[k],back=clearSets(day);delete drafts[k];put(DRAFT,drafts);draw();toast("All "+DAYS[day].tab.toLowerCase()+" changes discarded",()=>{if(was)drafts[k]=was;put(DRAFT,drafts);back();draw()})}})
  ].filter(Boolean));
}
// The next 7 days, with rest days. Tap it for the calendar.
function aheadBox(){
  const a=ahead(14),t=a[0],rest=a.slice(1).find(x=>!x.kind),go=a.slice(1).find(x=>x.kind),when=d=>d===a[1].d?"tomorrow":nice(d,{weekday:"long"});
  // Yesterday was meant to be a workout and wasn't, in the middle of a run of training.
  const on=trained(),y=ago(1),missed=!on.has(y)&&!restDue(on,y)&&(on.has(ago(2))||on.has(ago(3)));
  const say=!t.kind?["Rest day.",DAYS[go.kind].tab+" next, "+when(go.d)]:t.moved?["Rest moved.","Next rest day is "+when(rest.d)]:missed?["Yesterday was your rest.","Next is "+when(rest.d)]:["Next rest day:",when(rest.d)];
  return el("button",{className:"ahead"+(t.kind?"":" off"),id:"ahead",onclick:()=>{tab="history";openDay=calMonth=null;draw();scrollTo(0,0)}},
    el("span",{className:"say"},el("b",{textContent:say[0]})," "+say[1]),
    el("span",{className:"week"},a.slice(0,7).map((x,i)=>el("span",{className:x.done?"done":x.kind?"":"rest"},el("small",{textContent:i?nice(x.d,{weekday:"short"}):"Today"}),el("i",{textContent:x.kind?DAYS[x.kind].tab:"Rest"})))));
}
// What happened today, and what it means for next time.
function recap(){
  const s=sessions[id()],ups=[],more=[],next=[];
  for(const l of order(s)){
    const now=visits(l).filter(v=>v.k===id()).pop(),p=prev(l),a=now&&advice(l,now),n=info(l).name;if(!now)continue;
    if(p&&better(l,now.w,p.w))ups.push(n+" "+now.w);
    else if(p&&now.w===p.w&&p.r&&now.r&&atMain(now)>atMain(p))more.push(n);
    if(a?.up)next.push(n+" "+a.to);
  }
  const due=sinceBackup()>=4;
  return el("section",{className:"recap",id:"recap"},el("h2",{textContent:DAYS[day].name+" saved"}),
    ups.length>0&&el("p",{},el("b",{className:"good",textContent:"Up in weight: "}),listed(ups)),
    more.length>0&&el("p",{},el("b",{className:"good",textContent:"More reps: "}),listed(more)),
    !ups.length&&!more.length&&el("p",{textContent:"Same as last time across the board."}),
    next.length>0&&el("p",{},el("b",{textContent:"Go up next time: "}),listed(next)),
    due&&el("div",{className:"row"},el("span",{className:"grow mute",textContent:many(sinceBackup(),"workout")+" not backed up"}),el("button",{className:"btn",id:"backup",textContent:"Back up",onclick:backup})));
}
function liftRow(l,i){
  const o=info(l),p=prev(l),mx=mixed(l),w=mx?bestOf(l,mx):num(value(l)),n=count(day,l),shown=openLift===l&&!editing,box=el("div",{className:"lift"+(shown?" open":"")+(current(day)===l&&!editing&&!isSaved()?" now":""),id:"lift-"+l});
  if(editing){
    const move=n=>{const a=plan[day];[a[i],a[i+n]]=[a[i+n],a[i]];savePlan();steady(draw)};
    box.append(el("div",{className:"line"},el("b",{className:"grow",textContent:o.name}),
      el("div",{className:"small"},el("button",{id:"up-"+l,textContent:"↑",ariaLabel:"Move "+o.name+" up",disabled:!i,onclick:()=>move(-1)}),el("button",{id:"down-"+l,textContent:"↓",ariaLabel:"Move "+o.name+" down",disabled:i===plan[day].length-1,onclick:()=>move(1)})),
      el("button",{className:"x",textContent:"✕",ariaLabel:"Remove "+o.name,onclick:()=>removeLift(l)})));
    return box;
  }
  const diff=p&&w!=null?round(w-p.w):0,reps=repsOf(l),a=advice(l),hint=a&&w===p.w&&!mx&&!n&&!sessions[id()];
  const back=p&&(p.ws?saySets(p.ws,p.r)+" last time":p.r?(p.w!==w||shown?p.w+" × ":"")+sayReps(p.r)+" last time":(p.w!==w||shown?p.w+" on ":"Last on ")+nice(p.d));
  const say=mx&&!shown?saySets(mx,reps):reps&&!shown?sayReps(reps):diff&&!shown?(diff>0?"Up ":"Down ")+Math.abs(diff)+" from last time":hint&&!shown?a.row:back||"First time";
  box.append(el("div",{className:"top"},
    el("button",{className:"line",id:"line-"+l,ariaExpanded:String(shown),onclick:()=>{openLift=shown?null:l;if(!end&&openLift){point(day,l);went=false}steady(draw);if(openLift)show("lift-"+l)}},
      el("span",{className:"grow"},el("b",{textContent:o.name}),el("small",{className:shown||reps?"":diff&&better(l,w,p.w)?"good":hint?"try":""},n&&!shown?mini(n,reps,topFor(l,w)):"",say)),
      !shown&&(w==null?el("span",{className:"val none",textContent:p?"Skipped":"Add"}):el("span",{className:"val"},String(w),el("small",{textContent:o.unit})))),
    shown&&el("button",{className:"dots",id:"opt-"+l,textContent:"⋯",ariaLabel:o.name+" options",onclick:()=>openOptions(l)})));
  if(shown)box.append(card(l,o));
  return box;
}
function removeLift(l){const d=day,was=[...plan[d]];plan[d]=was.filter(x=>x!==l);if(openLift===l)openLift=null;savePlan();draw();toast(info(l).name+" removed. Its history is kept.",()=>{plan[d]=was;savePlan();draw()})}

/* ---------- The open lift ---------- */
let padAt=null;   // which set's number pad is open: "lift:set"
let bumped=null;  // the weight before you changed it part way through a lift, so finished sets can keep it
// Sets you've logged, tapped Rest after, or are resting from now.
const doneSets=l=>{const r=repsOf(l)||[],t=tapped(day,l),now=end&&at.day===day&&at.lift===l?at.set??-1:-1;return Array.from({length:SETS},(_,i)=>i).filter(i=>r[i]!=null||i<t||i<=now)};
// Changing one set's weight carries on to the later sets you haven't done, since that's usually what you mean.
const carries=(i,n,done)=>Array.from({length:n},(_,j)=>j).filter(j=>j===i||j>i&&!done(j));
function card(l,o){
  const input=el("input",{id:"w-"+l,inputMode:"decimal",value:value(l),placeholder:"0",ariaLabel:o.name+", "+o.unit,enterKeyHint:"done",autocomplete:"off"});
  // Refresh everything around the box, never the box itself, so the keyboard stays put.
  const mark=()=>steady(()=>{
    const box=$("lift-"+l);if(!box||openLift!==l)return;
    box.querySelector(".line").replaceWith(liftRow(l).querySelector(".line"));$("more-"+l).replaceWith(rest());
    label();$("save")?.replaceWith(savePill());$("ahead")?.replaceWith(aheadBox());drawTimer();
  });
  // Remember what finished sets were done at, before the big number moves.
  const note=()=>{const n=doneSets(l).length,k=id()+l;if(!bumped||bumped.k!==k||bumped.n!==n)bumped={k,n,from:num(value(l))}};
  input.oninput=()=>{note();setValue(l,input.value);mark()};
  input.onfocus=()=>input.select();
  input.onkeydown=e=>{if(e.key==="Enter")input.blur()};
  input.onblur=()=>{if(openLift===l&&!isSaved()&&count(day,l)<SETS)drawTimer()};
  const small=()=>stepFor(l,(num(input.value)||0)-.1),big=()=>stepFor(l,num(input.value)||0);
  const bump=n=>{note();input.value=plus(l,num(input.value)||0,n);setValue(l,input.value);mark()};
  const less=hold(el("button",{id:"less-"+l}),()=>bump(-small())),more=hold(el("button",{id:"more5-"+l}),()=>bump(big()));
  const label=()=>{less.textContent="−"+small();more.textContent="+"+big();less.ariaLabel=o.name+" minus "+small();more.ariaLabel=o.name+" plus "+big();
    const own=ownW(l),free=own.map((x,i)=>x==null?i:-1).filter(i=>i>=0);unit.textContent=o.unit+(free.length<SETS?", "+whichSets(free):"")};
  const unit=el("span");label();
  const plate=(i,reps,on)=>{const w=setW(l,i),mx=mixed(l);return el("span",{className:"plt",id:"plt-"+l+"-"+i},disc(reps[i]??null,{id:"set-"+l+"-"+i,label:"Set "+(i+1)+(mx?" at "+w:""),top:topFor(l,w),sel:on===i,onclick:()=>{padAt=on===i?null:l+":"+i;mark()}}),mx&&el("small",{textContent:w}))};
  // One set's own weight. Updates in place, so holding a button or typing isn't cut off.
  const setStep=(i,on)=>{
    const to=carries(i,SETS,j=>doneSets(l).includes(j)),inp=el("input",{id:"sw-"+l,inputMode:"decimal",value:setW(l,i)??"",placeholder:"0",ariaLabel:o.name+" set "+(i+1)+", "+o.unit,enterKeyHint:"done",autocomplete:"off"});
    const apply=v=>{
      const a=ownW(l);to.forEach(j=>a[j]=v);const b=setOwn(l,num(value(l)),a);
      steady(()=>{input.value=b??"";label();name();for(let j=0;j<SETS;j++)$("plt-"+l+"-"+j).replaceWith(plate(j,repsOf(l)||[],on));$("lift-"+l).querySelector(".line").replaceWith(liftRow(l).querySelector(".line"));$("keep-"+l)?.remove();$("save")?.replaceWith(savePill());drawTimer()});
    };
    const cur=()=>num(inp.value)||0,step=s=>stepFor(l,cur()+(s<0?-.1:0)),btn=s=>hold(el("button",{id:"sw"+(s<0?"-less-":"-more-")+l}),()=>{inp.value=plus(l,cur(),s*step(s));apply(num(inp.value))}),lo=btn(-1),hi=btn(1);
    const name=()=>{lo.textContent="−"+step(-1);hi.textContent="+"+step(1);lo.ariaLabel="Set "+(i+1)+" minus "+step(-1);hi.ariaLabel="Set "+(i+1)+" plus "+step(1)};name();
    inp.oninput=()=>{const v=num(inp.value);if(v!=null)apply(v)};inp.onfocus=()=>inp.select();inp.onkeydown=e=>{if(e.key==="Enter")inp.blur()};
    return el("div",{className:"step one"},lo,el("label",{},inp,el("span",{textContent:o.unit+", "+whichSets(to)})),hi);
  };
  const rest=()=>{
    const p=prev(l),a=advice(l),tryIt=a&&num(input.value)===p.w&&!mixed(l)&&!sessions[id()],reps=repsOf(l)||[],on=padAt?.startsWith(l+":")?+padAt.split(":")[1]:-1;
    const now=num(input.value),top=topFor(l,now),g=rangeFor(l,now);
    const set=(i,n)=>{
      const x=Array.from({length:SETS},(_,j)=>reps[j]??null);x[i]=n;setReps(l,x);
      const nx=x.indexOf(null);padAt=nx<0?null:l+":"+nx;
      if(!end&&count(day,l)>=SETS&&current(day)===l)point(day,undone(day,l)||null);
      mark();
    };
    const own=ownW(l),did=doneSets(l),mine=did.filter(i=>own[i]==null),from=bumped?.k===id()+l&&bumped.n===did.length?bumped.from:null;
    const keep=from!=null&&num(input.value)!=null&&from!==num(input.value)&&mine.length>0&&did.length<SETS;
    return el("div",{className:"more",id:"more-"+l},
      keep&&el("button",{className:"btn goup",id:"keep-"+l,onclick:()=>{mine.forEach(i=>own[i]=from);bumped=null;input.value=setOwn(l,num(input.value),own)??"";mark()}},el("b",{textContent:"Keep "+whichSets(mine)+" at "+from}),el("small",{textContent:"Only the sets you have left change to "+num(input.value)+"."})),
      plan.note[l]&&el("button",{className:"note",id:"note-"+l,textContent:plan.note[l],ariaLabel:"Your note: "+plan.note[l]+". Edit",onclick:()=>openOptions(l)}),
      tryIt&&el("button",{className:"btn goup",id:"goup",onclick:()=>{input.value=a.to;setValue(l,a.to);mark()}},el("b",{textContent:a.btn}),el("small",{textContent:a.why})),
      g&&!tryIt&&el("p",{className:"mute",id:"aim",textContent:g.max?(p?.w===now&&isFull(p.r,g.top)?"All "+g.top+"s at the machine's max. Try one side at a time, or lower it slower.":"That's this machine's max, so add reps instead, up to "+g.top+"."):g.slow&&now&&top===g.top?"The next weight is "+plus(l,now,stepFor(l,now))+", so get all "+g.top+"s first.":g.slow&&!now?"Aim for "+g.low+"–"+g.top+" reps.":!p?"Aim for "+g.low+"–"+g.top+" reps. Start around 5 lb.":top>g.top?"Get all "+top+"s before going up again.":"Aim for "+g.low+"–"+g.top+" reps. All "+g.top+"s means go up."}),
      el("div",{className:"sets"},
        counted(o)&&Array.from({length:SETS},(_,i)=>plate(i,reps,on)),
        counted(o)&&!entered(reps)&&el("button",{className:"text",id:"all8-"+l,textContent:"All "+top+"s",ariaLabel:"All sets "+top+" reps",onclick:()=>{padAt=null;setReps(l,Array(SETS).fill(top));if(!end&&current(day)===l)point(day,undone(day,l)||null);mark()}}),
        el("span",{className:"grow"}),el("button",{className:"btn",id:"form",textContent:FORM[l]?"Form":"Tip",onclick:()=>openForm(l)})),
      on>=0&&setStep(on,on),
      on>=0&&keys(reps[on],n=>set(on,n),rangeFor(l,setW(l,on))),
      resetOne(l,o));
  };
  return el("div",{className:"card"},el("div",{className:"step"},less,el("label",{},input,unit),more),rest());
}
// Puts one lift back to how it was: unsaved weight and reps, counted sets, and a rest running for it.
function resetOne(l,o){
  const k=id(),d=day,mine=[l,"r:"+l,"s:"+l],has=drafts[k]&&mine.some(x=>x in drafts[k]);
  if(!has&&!tapped(d,l)&&!(end&&at.day===d&&at.lift===l))return "";
  return el("button",{className:"text wide",id:"resetone",textContent:"Reset this exercise",onclick:()=>{
    const was=JSON.stringify(drafts[k]||null),n=tapped(d,l),s=dayState(d);
    if(drafts[k]){mine.forEach(x=>delete drafts[k][x]);if(!Object.keys(drafts[k]).length)delete drafts[k]}
    s.c[l]=0;s.l=l;went=false;padAt=null;
    if(end&&at.day===d&&at.lift===l){end=0;at.end=0;stayAwake(false)}
    put(DRAFT,drafts);put(AT,at);draw();
    toast(o.name+" reset",()=>{const b=JSON.parse(was);if(b){const now=drafts[k]||(drafts[k]={});mine.forEach(x=>{if(x in b)now[x]=b[x]})}dayState(d).c[l]=n;put(DRAFT,drafts);put(AT,at);draw()});
  }});
}

/* ---------- Sheets ---------- */
let onSheetClose=null;
function openSheet(name,body,foot=[],closed=null,close="Close"){
  $("s-title").textContent=name;$("s-close").textContent=close;$("s-body").replaceChildren(...[body].flat().filter(Boolean));$("s-foot").replaceChildren(...foot);$("s-foot").hidden=!foot.length;
  onSheetClose=closed;$("s-clock").textContent="";if(end)paint();
  if(!$("sheet").open)$("sheet").showModal();
  $("s-title").focus();$("s-body").scrollTop=0;
}
const closeSheet=()=>$("sheet").close();
$("sheet").onclose=()=>{const f=onSheetClose;onSheetClose=null;formLift=null;stop3d();$("sheet").className="";f?.();draw()};
$("s-close").onclick=closeSheet;$("p-close").onclick=()=>$("picker").close();
for(const d of [$("sheet"),$("picker")])d.onclick=e=>{if(e.target===d&&e.clientY&&e.clientY<d.getBoundingClientRect().top)d.close()};

/* ---------- Exercise options ---------- */
function openOptions(l){
  const own=plan.custom[l],o=info(l),save=()=>savePlan(),field=(t,c,sub)=>el("div",{className:"field"},el("span",{className:"grow"},el("b",{textContent:t}),sub&&el("small",{textContent:sub})),c);
  const pickOne=(id,opts,now,fn)=>{const s=el("select",{id,onchange:()=>{fn(s.value);save()}},opts.map(([v,t])=>el("option",{value:v,textContent:t})));s.value=now;return s};
  const restSay=el("span",{textContent:fmt(o.rest)}),setRest=n=>{plan.rest[l]=Math.max(15,Math.min(600,info(l).rest+n));save();restSay.textContent=fmt(info(l).rest)};
  const text=(id,v,max,ph,fn)=>{const i=el("input",{id,value:v,maxLength:max,placeholder:ph,autocomplete:"off",enterKeyHint:"done",oninput:()=>{fn(i.value.trim());save()},onkeydown:e=>{if(e.key==="Enter")i.blur()}});return i};
  openSheet(o.name,[
    own&&el("label",{className:"field tall"},el("b",{textContent:"Name"}),text("o-name",own[0],40,"Exercise name",v=>{if(v)own[0]=v})),
    el("label",{className:"field tall"},el("b",{textContent:"Note"}),text("o-note",plan.note[l]||"",80,"Seat 4, pin 3",v=>{if(v)plan.note[l]=v;else delete plan.note[l]})),
    field("Rest",el("div",{className:"small"},el("button",{textContent:"−",ariaLabel:"15 seconds less rest",onclick:()=>setRest(-15)}),restSay,el("button",{textContent:"+",ariaLabel:"15 seconds more rest",onclick:()=>setRest(15)}))),
    counted(o)&&field("Weight goes up by",pickOne("o-step",[["","Auto"],...STEPS.map(n=>[n,n+" lb"])],plan.step[l]||"",v=>{if(v)plan.step[l]=+v;else delete plan.step[l]})),
    counted(o)&&!helped(o)&&field("Heaviest setting",el("input",{id:"o-max",className:"short",inputMode:"decimal",value:plan.max[l]||"",placeholder:"None",ariaLabel:"Heaviest setting in lb",autocomplete:"off",enterKeyHint:"done",oninput:e=>{const n=num(e.target.value);if(n>0&&n<=2000)plan.max[l]=n;else delete plan.max[l];save()},onkeydown:e=>{if(e.key==="Enter")e.target.blur()}}),"If the machine runs out of weight"),
    own&&field("Weight is",pickOne("o-unit",[["lb","Total lb"],["lb each","lb in each hand"]],own[1],v=>{own[1]=v})),
    own&&field("Main muscle",pickOne("o-muscle",[["","Choose"],...MUSCLE_ORDER.map(m=>[m,m])],plan.muscle[l]||"",v=>{if(v)plan.muscle[l]=v;else delete plan.muscle[l]}),"Counts toward your weekly sets"),
    plan[day].includes(l)&&el("button",{className:"text bad wide",id:"o-remove",textContent:"Remove from "+DAYS[day].name.toLowerCase(),onclick:()=>{closeSheet();removeLift(l)}})
  ],[],null,"Done");
}

/* ---------- Save sheet: the whole workout on one screen. Also edits any past workout. ---------- */
const order=s=>Object.keys(s.lifts).sort((a,b)=>{const p=plan[s.day]||[],i=x=>p.includes(x)?p.indexOf(x):99;return i(a)-i(b)});
let L=null;
function openLog(k,live){
  const s=sessions[k],d=live?day:s.day,ids=live?[...plan[d],...(s?order(s).filter(l=>!plan[d].includes(l)):[])]:order(s);
  const row=(l,w,r,own)=>({l,w,own:own||[],on:w!=null,reps:counted(info(l))?Array.from({length:Math.max(SETS,r?.length||0)},(_,i)=>r?.[i]??null):null});
  const old=l=>s?.lifts[l],reps8=v=>v?.reps||(v?.full?Array(SETS).fill(TARGET):null);
  const c=live?cardioOf(d):s.cardio||0;
  L={k,live,day:d,date:live?today():s.date,sel:null,row,
    rows:[{cardio:true,w:c||cardioFor(d),on:c>0,reps:null},...ids.map(l=>live&&plan[d].includes(l)?row(l,num(value(l,d)),repsOf(l,d)||(num(value(l,d))===old(l)?.w?reps8(old(l)):null),ownW(l,d)):row(l,num(old(l).w),reps8(old(l)),old(l).ws?.map(x=>x===old(l).w?null:x)))]};
  openSheet(live?(s?"Change today's workout":"Save workout"):"Edit workout",[
    !live&&el("label",{className:"field"},el("b",{className:"grow",textContent:DAYS[d]?.name||"Workout"}),el("input",{id:"h-date",type:"date",value:L.date,max:today(),oninput:e=>{L.date=e.target.value}})),
    el("div",{id:"log"}),
    !live&&el("div",{className:"row"},el("button",{className:"btn grow",id:"log-add",textContent:"Add exercise",onclick:()=>pick("Add to this workout",L.rows.map(r=>r.l),l=>{const r=row(l,prev(l,L.date)?.w??0);L.rows.push(r);L.sel=[L.rows.length-1,"w"];paintLog();show("log-"+(L.rows.length-1))})}),
      el("button",{className:"btn bad grow",id:"log-delete",textContent:"Delete workout",onclick:deleteLog}))
  ],[el("div",{id:"dock"}),el("div",{className:"row",id:"log-foot"})],()=>{L=null},live?"Close":"Cancel");
  $("sheet").className="tall";paintLog();
}
const logName=r=>r.cardio?"Cardio":info(r.l).name,logUnit=r=>r.cardio?"min":info(r.l).unit;
// Changes to today's workout are kept as you make them, so closing the sheet loses nothing.
function keepRow(r){if(!L.live)return;if(r.cardio)setValue("c:",r.on?r.w:0,L.day);else{setValue(r.l,r.on?r.w:"",L.day);setValue("s:"+r.l,r.on&&r.own.some(x=>x!=null)?r.own:[],L.day);if(r.reps)setReps(r.l,r.reps,L.day)}}
const rowW=(r,j)=>r.own[j]??r.w,rowMixed=r=>!!r.reps&&r.own.some(x=>x!=null),rowSay=r=>rowMixed(r)?r.reps.map((_,j)=>rowW(r,j)).join(", "):r.w;
const logDisc=(r,i,j)=>disc(r.reps[j],{id:"p-"+i+"-"+j,label:logName(r)+" set "+(j+1)+(rowMixed(r)?" at "+rowW(r,j):""),top:topFor(r.l,rowW(r,j),L.date),guess:L.live?guess(r.l,rowW(r,j),j):0,sel:L.sel?.[0]===i&&L.sel[1]===j,onclick:()=>{L.sel=L.sel?.[0]===i&&L.sel[1]===j?null:[i,j];paintLog()}});
function paintLog(){steady(()=>{
  $("log").replaceChildren(...L.rows.map((r,i)=>{
    const check=el("button",{className:"check"+(r.on?" on":""),id:"on-"+i,ariaLabel:logName(r)+(r.on?", done":", skipped"),onclick:()=>{r.on=!r.on;if(r.on&&r.w==null)r.w=0;L.sel=r.on&&!r.w?[i,"w"]:null;keepRow(r);paintLog()}},el("i"));check.setAttribute("aria-pressed",r.on);
    const sel=L.sel?.[0]===i?L.sel[1]:null,name=el("button",{className:"what grow"+(sel==="w"?" sel":""),id:"what-"+i,ariaLabel:logName(r)+", "+(r.on?rowSay(r)+" "+logUnit(r)+". Change":"skipped. Add it"),onclick:()=>{if(!r.on){r.on=true;r.w=r.w??0;keepRow(r)}L.sel=sel==="w"?null:[i,"w"];paintLog()}},
      el("b",{textContent:logName(r)}),el("small",{},r.on?el("strong",{textContent:rowSay(r)}):r.cardio?"Tap to add "+r.w+" min":"Skipped",r.on?" "+logUnit(r):""));
    return el("div",{className:"logrow"+(r.on?"":" off"),id:"log-"+i},check,name,r.on&&r.reps&&el("div",{className:"sets"},r.reps.map((n,j)=>logDisc(r,i,j))));
  }));
  paintDock();
});if(L.sel)show("log-"+L.sel[0])}
function paintDock(){
  const r=L.sel&&L.rows[L.sel[0]],how=L.sel?.[1],dock=$("dock");
  const some=L.rows.some(r=>r.on&&r.reps?.some(n=>n!=null)),open=L.live&&L.rows.some(r=>r.on&&r.reps?.includes(null));
  if(!r)dock.replaceChildren(...(open?[el("p",{className:"mute",textContent:"Tap any set that was different. Grey numbers count too."})]:[]));
  else if(how==="w"){
    // Grey numbers and colours can depend on the weight, so they follow it as it changes.
    const i=L.sel[0],shown=()=>{$("what-"+i).querySelector("strong").textContent=rowSay(r);if(r.reps)r.reps.forEach((n,j)=>$("p-"+i+"-"+j)?.replaceWith(logDisc(r,i,j)))};
    const inp=el("input",{id:"dock-w",inputMode:"decimal",value:r.w,ariaLabel:logName(r)+", "+logUnit(r),enterKeyHint:"done",autocomplete:"off",onfocus:()=>inp.select(),onkeydown:e=>{if(e.key==="Enter")inp.blur()},oninput:()=>{const w=num(inp.value);if(w==null)return;r.w=w;keepRow(r);shown()}});
    const by=s=>r.cardio?5:stepFor(r.l,(r.w||0)+(s<0?-.1:0)),b=s=>{const x=hold(el("button",{id:"dock"+s}),()=>{r.w=r.cardio?Math.max(0,(r.w||0)+s*5):plus(r.l,r.w||0,s*by(s));inp.value=r.w;keepRow(r);shown();name()});return x},lo=b(-1),hi=b(1);
    const name=()=>{lo.textContent="−"+by(-1);hi.textContent="+"+by(1)};name();
    const free=rowMixed(r)?r.reps.map((_,j)=>j).filter(j=>r.own[j]==null):[];
    dock.replaceChildren(el("b",{textContent:logName(r)+(free.length?", "+whichSets(free):"")}),el("div",{className:"step"},lo,el("label",{},inp,el("span",{textContent:logUnit(r)})),hi));
  }else{
    const i=L.sel[0],to=carries(how,r.reps.length,j=>r.reps[j]!=null),inp=el("input",{id:"dock-sw",inputMode:"decimal",value:rowW(r,how),ariaLabel:logName(r)+" set "+(how+1)+", "+logUnit(r),enterKeyHint:"done",autocomplete:"off"});
    const apply=v=>{const a=r.reps.map((_,j)=>r.own[j]??null);to.forEach(j=>a[j]=v);[r.w,r.own]=tidy(r.w,a);keepRow(r);steady(()=>{$("what-"+i).querySelector("strong").textContent=rowSay(r);r.reps.forEach((n,j)=>$("p-"+i+"-"+j)?.replaceWith(logDisc(r,i,j)))});name()};
    const cur=()=>num(inp.value)||0,step=s=>stepFor(r.l,cur()+(s<0?-.1:0)),btn=s=>hold(el("button",{id:"docksw"+s}),()=>{inp.value=plus(r.l,cur(),s*step(s));apply(num(inp.value))}),lo=btn(-1),hi=btn(1),name=()=>{lo.textContent="−"+step(-1);hi.textContent="+"+step(1)};name();
    inp.oninput=()=>{const v=num(inp.value);if(v!=null)apply(v)};inp.onfocus=()=>inp.select();inp.onkeydown=e=>{if(e.key==="Enter")inp.blur()};
    dock.replaceChildren(el("b",{textContent:logName(r)+", set "+(how+1)}),el("div",{className:"step one"},lo,el("label",{},inp,el("span",{textContent:logUnit(r)+", "+whichSets(to)})),hi),keys(r.reps[how],n=>{
    r.reps[how]=n;keepRow(r);
    // On to the next set, then the next lift, so you can go straight down the list.
    const i=L.sel[0],nx=L.rows.findIndex((x,j)=>j>i&&x.on&&x.reps);L.sel=how+1<r.reps.length?[i,how+1]:nx>0?[nx,0]:null;paintLog();
  },rangeFor(r.l,rowW(r,how))));}
  $("log-foot").replaceChildren(...[
    open&&el("button",{className:"btn",id:"log-plain",textContent:some?"Skip grey sets":"Weights only",onclick:()=>saveLog(false)}),
    el("button",{className:"btn main grow",id:"log-save",textContent:L.live&&!sessions[L.k]?"Save workout":"Save changes",onclick:()=>saveLog(L.live)})].filter(Boolean));
}
function saveLog(fill){
  const lifts={},{k,live,date}=L,was=sessions[k],c=L.rows.find(r=>r.cardio);
  for(const r of L.rows){
    if(r.cardio||!r.on||r.w==null)continue;
    const v=lifts[r.l]={w:r.w};
    if(r.reps&&(fill||r.reps.some(n=>n!=null))){const a=r.reps.map((n,i)=>n??(fill?guess(r.l,rowW(r,i),i):0));if(a.some(Boolean))v.reps=a}
    // The main weight is the best one you did a set at. Skipped sets don't count toward it.
    if(rowMixed(r)){
      const ws=r.reps.map((_,i)=>rowW(r,i)),did=ws.filter((_,i)=>!v.reps||v.reps[i]);v.w=bestOf(r.l,did);
      if(did.some(w=>w!==v.w))v.ws=ws.map((w,i)=>!v.reps||v.reps[i]?w:v.w);
    }
  }
  if(!date)return toast("Pick a date");
  if(date>today())return toast("That date hasn't happened yet");
  if(!Object.keys(lifts).length)return toast(was?"Nothing left in this workout. Delete it in History instead.":"Tick at least one exercise first.");
  const k2=date+"_"+L.day;
  if(k2!==k&&sessions[k2])return toast("You already have a "+(DAYS[L.day]?.name||"workout").toLowerCase()+" on "+nice(date)+". Edit or delete that one first.");
  if(!commit({[k]:null,[k2]:{date,day:L.day,lifts,...(c.on&&c.w?{cardio:c.w}:{})}}))return toast("Couldn't save. Turn off Private Browsing and try again.");
  delete drafts[k2];if(live)delete drafts[k];put(DRAFT,drafts);
  if(live){openLift=null;went=false;tab="workout";if(end&&at.day===L.day){end=0;at.end=0;put(AT,at);stayAwake(false)}}else openDay=k2;
  closeSheet();draw();
  if(live)scrollTo(0,0);else toast("Workout updated",()=>{commit({[k2]:null,[k]:was});openDay=k;draw()});
}
function deleteLog(){
  const {k,day:d}=L,was=sessions[k];if(!commit({[k]:null}))return toast("Couldn't delete. Try again.");
  const dr=drafts[k];delete drafts[k];put(DRAFT,drafts);const back=k===id(d)?clearSets(d):()=>{};
  openDay=null;closeSheet();draw();toast("Workout deleted",()=>{commit({[k]:was});if(dr){drafts[k]=dr;put(DRAFT,drafts)}back();draw()});
}

/* ---------- Form guide ---------- */
let formLift=null,playing=!calm,clockT=0,lastT=0,looping=false;
const phase=ms=>{const c=ms%4000;return c<500?[0,0]:c<1500?[ease((c-500)/1000),0]:c<1900?[1,0]:[1-ease((c-1900)/2100),1]};
function frame(now){
  const f=FORM[formLift],svg=$("stage");looping=false;
  if(!f||!svg)return;
  if(playing)clockT+=Math.min(50,now-lastT);
  lastT=now;const [t,d]=phase(clockT);svg.innerHTML=picture(f,t);
  if($("move").textContent!==f.v[d])$("move").textContent=f.v[d];
  if(playing){looping=true;requestAnimationFrame(frame)}
}
const run=()=>{if(looping)return;looping=true;requestAnimationFrame(n=>{lastT=n;frame(n)})};
function openForm(l){
  const o=info(l),f=FORM[l],b=o.bench,out=[];let in3d=!!CLIPS[l],box=null,fail=null;formLift=l;clockT=calm?1600:0;playing=!calm;
  if(f){
    const pp=el("button",{className:"text",textContent:playing?"Pause":"Play",onclick:()=>{playing=!playing;pp.textContent=playing?"Pause":"Play";if(in3d)playing?player?.play():stop3d();else run()}});
    const drawing=()=>svgEl({id:"stage",viewBox:"0 0 200 150",role:"img","aria-label":o.name+" form, seen from the "+(f.front?"front":"side")});
    if(in3d){box=el("div",{className:"body3d",role:"img",ariaLabel:o.name+" form, shown on a 3D body"},el("small",{className:"wait",textContent:"Loading…"}));fail=()=>{in3d=false;box.replaceWith(drawing());run()}}
    out.push(el("div",{className:"stage"},box||drawing(),el("div",{className:"row"},el("b",{id:"move",className:"grow"}),pp)));
  }
  if(b!=null)out.push(el("div",{className:"angle"},el("b",{textContent:f?.angle||(b===0?"Flat bench, 0°":b<0?"Bench tilted "+-b+"° head-down":"Bench at about "+b+"°")}),el("p",{className:"mute",textContent:"To check, open the iPhone Measure app, tap Level and rest your phone's long edge on the pad."})));
  if(f)out.push(el("ol",{},f.cues.map(c=>el("li",{textContent:c}))),el("p",{},el("b",{textContent:"Avoid: "}),f.avoid),el("p",{className:"mute",textContent:"Works "+f.works.toLowerCase()+"."+(f.note?" "+f.note+(/[.!]$/.test(f.note)?"":"."):"")}));
  else out.push(el("p",{textContent:o.tip||"You added this one, so there's no tip for it. You can write your own note in its options."}));
  openSheet(o.name,out);
  if(in3d)show3d(l,box,fail);else if(f)run();
}

/* ---------- Exercise picker ---------- */
function pick(heading,taken,done){
  const list=$("p-list"),q=$("p-q");$("p-title").textContent=heading;q.value="";
  const choose=(l,own)=>{$("picker").close();done(l,own)};
  const fill=()=>{
    const t=q.value.trim().toLowerCase(),words=t.split(/\s+/);let n=0,exact=false;
    list.replaceChildren();
    for(const [g,ids] of [["Your lifts",[...Object.keys(MINE),...Object.keys(plan.custom).filter(l=>!plan.gone[l])]],...Object.entries(LIBRARY).map(([g,o])=>[g,Object.keys(o)])]){
      const hit=ids.filter(l=>{const nm=info(l).name.toLowerCase();if(nm===t)exact=true;return words.every(w=>(nm+" "+g+" "+muscles(l).join(" ")).toLowerCase().includes(w))});
      if(!hit.length)continue;n+=hit.length;
      list.append(el("h3",{textContent:g}),...hit.map(l=>{
        const o=info(l),on=taken.includes(l),b=el("button",{className:"item grow",disabled:on,onclick:()=>choose(l)},el("span",{className:"grow",textContent:o.name}),el("small",{textContent:on?"Added":o.bench!=null?benchWord(o.bench):muscles(l)[0]||""}));
        // Your own exercises can be deleted from the library. Past workouts keep the name.
        return plan.custom[l]&&!on?el("div",{className:"row own"},b,el("button",{className:"x",textContent:"✕",ariaLabel:"Delete "+o.name+" from the library",onclick:()=>{plan.gone[l]=1;savePlan();fill()}})):b;
      }));
    }
    const own=q.value.trim().slice(0,40);
    if(own&&!exact)list.append(el("button",{className:"item",onclick:()=>{const l="c"+Date.now().toString(36);plan.custom[l]=[own,"lb",90];savePlan();choose(l,true)}},(n?"Or add your own: ":"No match. Add your own: ")+own));
  };
  q.oninput=fill;fill();$("picker").showModal();$("p-title").focus();list.scrollTop=0;
}
