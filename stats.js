// TRENDS AND HISTORY
const RANGES=[[28,"4 weeks"],[91,"3 months"],[0,"All time"]];
let range=read(UI).range??0,measure="w";
/* ---------- Trends ---------- */
// Estimated one-rep max from the best set (Epley). It rises when you add reps, even while the weight stays put.
const strength=v=>Math.max(...v.r.map((n,i)=>n?(v.ws?.[i]??v.w)*(1+n/30):0));
function inRange(l){
  const by={};for(const v of visits(l))by[v.d]=v;
  const all=Object.values(by).sort((a,b)=>a.d.localeCompare(b.d));if(!range)return all;
  const from=ago(range),i=all.findIndex(v=>v.d>=from);return i<0?[]:all.slice(Math.max(0,all.length-i<2?i-1:i));
}
function change(l,a){
  const z=a[a.length-1],diff=round(z.w-a[0].w),pv=a[a.length-2],u=info(l).unit.split(" ")[0];
  if(!pv)return {say:"Saved once, "+nice(z.d)};
  if(diff)return {say:(diff>0?"Up ":"Down ")+Math.abs(diff)+" "+u,good:better(l,z.w,a[0].w)};
  // Same weight can still be progress, so compare reps across the visits at this weight.
  const more=a[0].r&&z.r?atMain(z)-atMain(a[0]):0;return more>0?{say:"Same weight, "+many(more,"more rep"),good:true}:{say:"Same weight"};
}
function drawTrends(){
  const seen=new Set(),groups=[["Weights",plan.w],["Legs",plan.l],["Other lifts",[...new Set(Object.values(sessions).flatMap(s=>Object.keys(s.lifts)))]]].map(([g,ids])=>[g,ids.filter(l=>visits(l).length&&!seen.has(l)&&seen.add(l)).map(l=>[l,inRange(l)]).filter(([,a])=>a.length)]).filter(([,r])=>r.length);
  const rows=groups.flatMap(([,r])=>r),two=rows.filter(([,a])=>a.length>1),good=two.filter(([l,a])=>change(l,a).good).length;
  const dates=Object.values(sessions).map(s=>s.date).sort(),long=dates.length&&dates[0]<ago(28);
  title("Trends",two.length?good+" of "+many(two.length,"lift")+" improving":"");
  if(!dates.length)return $("view").replaceChildren(el("div",{className:"empty"},el("b",{textContent:"Your charts start here"}),"Save a lift on two different days and its chart appears."));
  $("view").replaceChildren(...[
    long&&el("div",{className:"seg",role:"group",ariaLabel:"Time range"},RANGES.map(([n,t])=>{const b=el("button",{id:"range-"+n,textContent:t,onclick:()=>{range=n;put(UI,{range});steady(draw)}});b.setAttribute("aria-pressed",range===n);return b})),
    !rows.length&&el("div",{className:"empty"},el("b",{textContent:"Nothing in this range"}),"Pick a longer one to see your lifts."),
    ...groups.flatMap(([g,r])=>[el("h2",{className:"month",textContent:g}),el("div",{className:"lifts"},r.map(([l,a])=>trendRow(l,a)))]),
    week()].filter(Boolean));
}
function trendRow(l,a){
  const o=info(l),z=a[a.length-1],c=change(l,a),shown=openTrend===l,box=el("div",{className:"lift"+(shown?" open":""),id:"trend-"+l});
  box.append(el("button",{className:"line",id:"tline-"+l,ariaExpanded:String(shown),onclick:()=>{openTrend=shown?null:l;measure="w";steady(draw);if(openTrend)show("trend-"+l)}},
    el("span",{className:"grow"},el("b",{textContent:o.name}),el("small",{className:c.good?"good":"",textContent:c.say})),
    !shown&&a.length>1&&spark(a),el("span",{className:"val"},String(z.w),el("small",{textContent:o.unit}))));
  if(shown)box.append(detail(l,a,o));
  return box;
}
function spark(a){
  const W=72,H=28,ws=a.map(v=>v.w),mid=(Math.max(...ws)+Math.min(...ws))/2,span=Math.max(10,Math.max(...ws)-Math.min(...ws)),t0=Date.parse(a[0].d),t1=Date.parse(a[a.length-1].d);
  const x=v=>4+(Date.parse(v.d)-t0)/(t1-t0)*(W-8),y=v=>H/2-(v.w-mid)/span*(H-8),z=a[a.length-1],s=svgEl({viewBox:"0 0 "+W+" "+H,class:"spark","aria-hidden":"true"});
  s.innerHTML=`<polyline points="${a.map(v=>x(v).toFixed(1)+","+y(v).toFixed(1)).join(" ")}" class="ln"/><circle cx="${x(z)}" cy="${y(z)}" r="3.5" class="pt"/>`;return s;
}
function detail(l,a,o){
  const lifted=/^lb( each)?$/.test(o.unit),withReps=a.filter(v=>v.r),can=lifted&&withReps.length>1,est=can&&measure==="e",pts=est?withReps:a;
  const best=a.reduce((m,v)=>better(l,v.w,m.w)||v.w===m.w&&(atMain(v)||0)>(atMain(m)||0)?v:m),ad=advice(l,visits(l).slice(-1)[0]),log=[...a].reverse();
  return el("div",{className:"card"},
    can&&el("div",{className:"seg"},[["w","Weight"],["e","Estimated max"]].map(([m,t])=>{const b=el("button",{id:"measure-"+m,textContent:t,onclick:()=>{measure=m;steady(draw)}});b.setAttribute("aria-pressed",(est?"e":"w")===m);return b})),
    pts.length>1&&chart(l,pts,est?v=>Math.round(strength(v)):v=>v.w,o),
    est&&el("p",{className:"mute",textContent:"The most you could likely lift once, worked out from your best set. It counts extra reps as progress."}),
    ad&&el("p",{},el("b",{textContent:"Next time: "}),ad.btn[0].toLowerCase()+ad.btn.slice(1)),
    el("p",{},el("b",{textContent:"Best: "}),best.w+" "+o.unit+(best.ws?" ("+saySets(best.ws,best.r)+")":best.r?" × "+sayReps(best.r):"")+", "+nice(best.d)),
    el("table",{},el("thead",{},el("tr",{},["Date",o.unit,counted(o)?"Reps":""].filter(Boolean).map(t=>el("th",{textContent:t})))),
      el("tbody",{},log.slice(0,8).map(v=>el("tr",{},el("td",{textContent:nice(v.d,v.d.slice(0,4)===today().slice(0,4)?undefined:{month:"short",day:"numeric",year:"2-digit"})}),el("td",{textContent:v.w}),counted(o)&&el("td",{textContent:v.ws?saySets(v.ws,v.r):v.r?sayReps(v.r):"–"}))))));
}
// Touch anywhere on a chart to read that day.
function chart(l,a,val,o){
  const W=334,H=168,X=36,R=10,T=10,B=24,vs=a.map(val),lo0=Math.min(...vs),hi0=Math.max(...vs),need=Math.max(10,hi0-lo0),step=[5,10,20,25,50,100,200].find(s=>need/s<=4)||500;
  let lo=Math.floor(lo0/step)*step,hi=Math.ceil(hi0/step)*step;while(hi-lo<2*step)lo>0&&lo0-lo<hi-hi0?lo-=step:hi+=step;
  const z=a[a.length-1],t0=Date.parse(a[0].d),t1=Date.parse(z.d),x=v=>X+(Date.parse(v.d)-t0)/(t1-t0)*(W-X-R),y=n=>H-B-(n-lo)/(hi-lo)*(H-B-T);
  let g="";for(let n=lo;n<=hi;n+=step)g+=`<line x1="${X}" x2="${W-R}" y1="${y(n)}" y2="${y(n)}" class="grid"/><text x="${X-8}" y="${y(n)+4.5}" text-anchor="end">${n}</text>`;
  const svg=svgEl({viewBox:"0 0 "+W+" "+H,role:"img",tabindex:"0",class:"chart",id:"chart","aria-label":o.name+", "+many(a.length,"workout")+". From "+val(a[0])+" to "+val(z)+". Use the arrow keys to read each day."});
  svg.innerHTML=g+`<text x="${X}" y="${H-4}">${nice(a[0].d)}</text><text x="${W-R}" y="${H-4}" text-anchor="end">${nice(z.d)}</text><polyline points="${a.map(v=>x(v).toFixed(1)+","+y(val(v)).toFixed(1)).join(" ")}" class="ln"/>`
    +(a.length<16?a.slice(0,-1).map(v=>`<circle cx="${x(v)}" cy="${y(val(v))}" r="4" class="pt ring"/>`).join(""):"")+`<line y1="${T-4}" y2="${H-B}" class="hair" visibility="hidden"/><circle r="6" class="pt ring dot"/>`;
  const hair=svg.querySelector(".hair"),dot=svg.querySelector(".dot"),say=el("p",{className:"read",ariaLive:"polite"});let i=a.length-1;
  const go=(n,on=true)=>{i=n;const v=a[i];dot.setAttribute("cx",x(v));dot.setAttribute("cy",y(val(v)));hair.setAttribute("x1",x(v));hair.setAttribute("x2",x(v));hair.setAttribute("visibility",on?"visible":"hidden");say.replaceChildren(el("b",{textContent:val(v)+" "+(val(v)===v.w?o.unit:"lb")}),(v.ws?" ("+saySets(v.ws,v.r)+")":v.r?" × "+sayReps(v.r):"")+", "+nice(v.d,FULL));
    if(val(v)!==v.w){const top=v.r.reduce((m,n,j)=>{const w=v.ws?.[j]??v.w,e=n?w*(1+n/30):0;return e>m.e?{e,w,n}:m},{e:-1});say.replaceChildren(el("b",{textContent:val(v)+" lb"})," from "+top.w+" × "+top.n+", "+nice(v.d,FULL))}};
  const rest=()=>go(a.length-1,false);
  svg.onpointerdown=svg.onpointermove=e=>{const b=svg.getBoundingClientRect(),px=(e.clientX-b.left)/b.width*W;go(a.reduce((m,v,n)=>Math.abs(x(v)-px)<Math.abs(x(a[m])-px)?n:m,0))};
  svg.onpointerleave=svg.onpointercancel=svg.onblur=rest;
  svg.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();go(Math.max(0,Math.min(a.length-1,i+d)))}};
  rest();return el("div",{},say,svg);
}
// Sets per muscle over the last 7 days. A lift saved without reps counts as 3 sets.
function week(){
  const from=ago(6),sets={};let any=false;
  for(const l of [...plan.w,...plan.l])for(const m of muscles(l))sets[m]=0;
  for(const s of Object.values(sessions))if(s.date>=from&&s.date<=today())for(const [l,v] of Object.entries(s.lifts)){any=true;muscles(l).forEach((m,i)=>{const n=v.reps?v.reps.filter(Boolean).length:SETS;sets[m]=(sets[m]||0)+(i?n/2:n)})}
  const head=el("h2",{className:"month",textContent:"Sets per muscle, last 7 days"});
  if(!any)return el("section",{id:"week"},head,el("p",{className:"mute",textContent:"Nothing saved in the last 7 days."}));
  const max=Math.max(12,...Object.values(sets));
  return el("section",{id:"week"},head,el("ul",{className:"bars",style:"--from:"+5/max*100+"%;--to:"+5/max*100+"%"},MUSCLE_ORDER.filter(m=>m in sets).map(m=>el("li",{},el("span",{textContent:m}),el("span",{className:"bar"},el("i",{style:"width:"+sets[m]/max*100+"%"})),el("b",{textContent:sets[m]})))),
    el("p",{className:"mute",textContent:"The shaded band is 5 to 10 sets, a good weekly range for growth. Muscles that only help count as half."}));
}

/* ---------- History ---------- */
function drawHistory(){
  const all=Object.entries(sessions).sort((a,b)=>b[0].localeCompare(a[0]));
  title("History",all.length?many(all.length,"workout"):"");
  if(!all.length)return $("view").replaceChildren(el("div",{className:"empty"},el("b",{textContent:"No workouts yet"}),"Save one and it shows up here. You can fix or delete it any time."),podsBox(),backupBox());
  const out=[calendar()],shown=allDays||openDay&&all.findIndex(([k])=>k===openDay)>=20?all:all.slice(0,20);let month="",list;
  for(const [k,s] of shown){
    const m=nice(s.date,{month:"long",year:"numeric"});
    if(m!==month){if(month||s.date.slice(0,7)!==(calMonth||today().slice(0,7)))out.push(el("h2",{className:"month",textContent:m}));month=m;list=el("div",{className:"lifts"});out.push(list)}
    list.append(pastDay(k,s));
  }
  if(shown.length<all.length)out.push(el("button",{className:"btn wide",id:"older",textContent:"Show all "+all.length,onclick:()=>{allDays=true;draw()}}));
  $("view").replaceChildren(...out,podsBox(),backupBox());
}
function pastDay(k,s){
  const shown=openDay===k,ids=order(s),ups=ids.filter(l=>{const p=prev(l,s.date);return p&&better(l,num(s.lifts[l].w),p.w)});
  return el("div",{className:"lift"+(shown?" open":""),id:"past-"+k},
    el("button",{className:"line",id:"pline-"+k,ariaExpanded:String(shown),onclick:()=>{openDay=shown?null:k;steady(draw);if(openDay)show("past-"+k)}},
      el("span",{className:"grow"},el("b",{textContent:nice(s.date,FULL)}),el("small",{},DAYS[s.day]?.name||"Workout", ups.length?", ":"",ups.length?el("span",{className:"good",textContent:"up on "+(ups.length>1?ups.length+" lifts":info(ups[0]).name.toLowerCase())}):", "+many(ids.length,"lift")))),
    shown&&el("div",{className:"card"},el("ul",{className:"nums"},s.cardio?el("li",{},el("span",{textContent:"Cardio"}),el("b",{textContent:s.cardio+" min"})):"",ids.map(l=>el("li",{},el("span",{textContent:info(l).name}),el("b",{className:ups.includes(l)?"good":""},s.lifts[l].ws?saySets(s.lifts[l].ws,s.lifts[l].reps):(s.lifts[l].w??"–")+" "+info(l).unit,s.lifts[l].reps&&!s.lifts[l].ws?el("small",{textContent:" × "+sayReps(s.lifts[l].reps)}):"")))),
      el("button",{className:"btn",id:"day-edit",textContent:"Edit or delete",onclick:()=>openLog(k,false)})));
}
function calendar(){
  const now=today().slice(0,7),m=calMonth||now,[y,mo]=m.split("-").map(Number),days=new Date(y,mo,0).getDate();
  let first=0;try{const L=new Intl.Locale(navigator.language);first=((L.getWeekInfo?L.getWeekInfo():L.weekInfo).firstDay)%7}catch(e){}
  const off=new Set(m<now?[]:ahead(63).filter(x=>!x.kind).map(x=>x.d)),next=shift(now+"-01",31).slice(0,7);   // Planned rest days, through the end of next month
  // Past days with nothing saved, from your first workout on: rest if the plan called for it, otherwise not logged.
  const on=trained(),start=[...on].sort()[0],miss=new Set();
  if(start)for(let i=1;i<=days;i++){const d=m+"-"+String(i).padStart(2,"0");if(d>start&&d<today()&&!on.has(d))(restDue(on,d)?off:miss).add(d)}
  const lead=(new Date(y,mo-1,1).getDay()-first+7)%7,by={};
  for(const [k,s] of Object.entries(sessions))if(s.date.startsWith(m))(by[s.date]=by[s.date]||[]).push(k);
  const move=n=>{calMonth=ymd(new Date(y,mo-1+n,1)).slice(0,7);steady(draw)};
  const cells=Array.from({length:days},(_,i)=>{
    const d=m+"-"+String(i+1).padStart(2,"0"),ks=by[d],kinds=ks?ks.map(k=>sessions[k].day):[];
    const cls="cell"+(kinds.includes("w")?" w":"")+(kinds.includes("l")?" l":"")+(d===today()?" today":"")+(off.has(d)?" rest":"")+(miss.has(d)?" miss":"");
    return ks?el("button",{className:cls,textContent:i+1,ariaLabel:nice(d,FULL)+", "+kinds.map(k=>DAYS[k]?.name||"workout").join(" and "),onclick:()=>{openDay=ks[0];draw();show("past-"+ks[0],"center")}}):el("span",{className:cls,textContent:i+1,...(off.has(d)||miss.has(d)?{role:"img",ariaLabel:nice(d,FULL)+(miss.has(d)?", nothing logged":d<today()?", rest day":", planned rest day")}:{})});
  });
  return el("section",{className:"cal"},
    el("div",{className:"row"},el("b",{className:"grow",textContent:nice(m+"-01",{month:"long",year:"numeric"})}),el("button",{id:"cal-prev",className:"arrow",textContent:"‹",ariaLabel:"Previous month",onclick:()=>move(-1)}),el("button",{id:"cal-next",className:"arrow",textContent:"›",ariaLabel:"Next month",disabled:m>=next,onclick:()=>move(1)})),
    el("div",{className:"cells"},Array.from({length:7},(_,i)=>el("span",{className:"dow",ariaHidden:"true",textContent:new Date(2023,0,1+first+i).toLocaleDateString(undefined,{weekday:"narrow"})})),Array.from({length:lead},()=>el("span")),cells),
    el("p",{className:"key"},el("span",{className:"dotw"}),"Weights",el("span",{className:"dotl"}),"Legs",off.size>0&&[el("span",{className:"dotr"}),"Rest"],miss.size>0&&[el("span",{className:"dotm"}),"Not logged"],el("span",{className:"grow"}),m<=now&&many(Object.keys(by).length,"day")));
}
function podsBox(){
  return el("section",{className:"backup"},el("h2",{className:"month",textContent:"AirPods timer"}),el("p",{className:"mute",textContent:"Hear your rest end while you're in another app."}),
    el("button",{className:"btn wide",id:"pods-setup",textContent:read(PODS).on?"See setup":"Set up",onclick:setupPods}));
}
function backupBox(){
  const d=read(BACKUP).date,due=sinceBackup()>=4;
  const file=el("input",{type:"file",accept:".json,application/json",hidden:true,id:"restore-file",onchange:()=>{if(file.files[0])file.files[0].text().then(restore).catch(()=>toast("Couldn't read that file."));file.value=""}});
  return el("section",{className:"backup"},el("h2",{className:"month",textContent:"Backup"}),el("p",{className:due?"":"mute",textContent:(d?"Last backed up "+nice(d)+". ":Object.keys(sessions).length?"Never backed up. ":"")+"Your workouts are only on this phone. Save a copy to Files or iCloud Drive."}),
    el("div",{className:"row"},el("button",{className:"btn grow"+(due?" main":""),id:"backup",textContent:"Back up",onclick:backup}),el("button",{className:"btn grow",id:"restore",textContent:"Restore",onclick:()=>file.click()})),file);
}
