// FORM GUIDE. Side view, facing right, on a 200 x 150 stage. Lifts with `front` are drawn facing you instead. Each lift has a start pose (a) and an end pose (b).
const BONES=[["shoulder","hip"],["head","shoulder"],["elbow","shoulder"],["hand","elbow"],["grip","hand"],["knee","hip"],["ankle","knee"],["toe","ankle"]];
const STAND={hip:[90,86],shoulder:[92,44],head:[95,27],knee:[93,112],ankle:[89,137],toe:[101,139]};
const ln=(x1,y1,x2,y2,c)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${c}"/>`;
const bell=p=>`<circle cx="${p.grip[0]}" cy="${p.grip[1]}" r="8" class="wt"/><circle cx="${p.grip[0]}" cy="${p.grip[1]}" r="2.5" class="hub"/>`;
const roll=(x,y)=>`<circle cx="${x}" cy="${y}" r="5.5" class="wt"/>`;
const cable=(p,x,y)=>ln(p.grip[0],p.grip[1],x,y,"cb")+`<circle cx="${x}" cy="${y}" r="5" class="pul"/>`+roll(p.grip[0],p.grip[1]);
function bench(hip,deg){
  const r=deg*Math.PI/180,u=[-Math.cos(r),-Math.sin(r)],h=[hip[0]-10*Math.sin(r),hip[1]+10*Math.cos(r)],sy=hip[1]+10,m=deg/2*Math.PI/180;
  const mark=deg?ln(h[0],h[1],h[0]-34,h[1],"ref")+`<path d="M${h[0]-26} ${h[1]}A26 26 0 0 1 ${h[0]+26*u[0]} ${h[1]+26*u[1]}" class="arc"/><text x="${h[0]-(deg<45?50:42)*Math.cos(m)}" y="${h[1]-(deg<45?-6:36*Math.sin(m))}" class="deg">${deg}°</text>`:"";
  return ln(h[0]+4,sy,h[0]+4,142,"eq")+(deg?"":ln(hip[0]-48,sy,hip[0]-48,142,"eq"))+mark+ln(h[0],h[1],h[0]+64*u[0],h[1]+64*u[1],"pad")+ln(hip[0]-4,sy,hip[0]+18,sy,"pad");
}
const seat=(x,y,back=true)=>ln(x+8,y+10,x+8,142,"eq")+ln(x-6,y+10,x+32,y+10,"pad")+(back?ln(x-11,y+4,x-21,y-46,"pad"):"");
const sled={hip:[74,118],shoulder:[40,91],head:[27,80],elbow:[52,106],hand:[72,122]};
const sledPad=ln(68,130,28,98,"pad")+ln(68,130,82,130,"pad");
const plate=(p,k)=>{const x=p.toe[0]+k*.766,y=p.toe[1]-k*.643;return ln(x+13,y+15,x-7,y-8,"plate")};
const FORM={
 chest:{works:"Chest, triceps, front shoulders",bench:0,angle:"Flat bench, 0°",v:["Press up","Lower slowly"],
  cues:["Pull your shoulder blades back and down, and keep them on the bench.","Lower until your elbows are about level with the bench, tucked roughly 45–60° from your sides.","Keep your wrists stacked over your elbows, feet flat."],avoid:"Flaring your elbows straight out to the sides.",
  a:{hip:[112,94],shoulder:[68,94],head:[50,91],elbow:[78,102],hand:[76,78],knee:[142,92],ankle:[143,136],toe:[155,139]},b:{elbow:[72,71],hand:[70,47]},w:bell},
 row:{works:"Mid-back, lats, biceps",note:"Seated cable row shown",v:["Pull to your belly","Let it out slowly"],
  cues:["Sit tall and keep your torso nearly still.","Squeeze your shoulder blades together, then drive your elbows back.","Reach forward for a full stretch without rounding your back."],avoid:"Rocking back to move the weight.",
  a:{hip:[64,110],shoulder:[66,67],head:[69,50],elbow:[88,76],hand:[110,81],knee:[96,93],ankle:[126,112],toe:[131,100]},b:{shoulder:[63,67],head:[66,50],elbow:[50,88],hand:[74,91]},
  eq:()=>ln(50,120,96,120,"pad")+ln(70,120,70,142,"eq")+ln(133,118,140,92,"plate"),w:p=>cable(p,186,84)},
 pulldown:{works:"Lats, upper back, biceps",v:["Pull down","Up slowly, 2–3 seconds"],
  cues:["Start by pulling your shoulders down, then drive your elbows toward your ribs.","Bring the bar to your upper chest with only a slight lean back.","Let your arms go nearly straight at the top for a full stretch."],avoid:"Pulling behind your neck or swinging your body.",
  a:{hip:[86,106],shoulder:[84,63],head:[86,46],elbow:[95,42],hand:[101,20],knee:[118,102],ankle:[118,136],toe:[130,139]},b:{shoulder:[79,64],head:[80,47],elbow:[83,88],hand:[101,69]},
  eq:()=>seat(86,106,false)+ln(140,142,140,92,"eq")+ln(140,92,122,92,"eq")+roll(116,91),w:p=>cable(p,104,5)},
 shoulder:{works:"Shoulders, triceps",bench:80,angle:"Bench at about 80°, one notch below straight up",note:"Dumbbells shown. On a machine, set the seat so the handles start near shoulder height.",v:["Press up","Lower slowly"],
  cues:["Keep your back against the pad and your ribs down.","Start with the weights near ear height, elbows slightly in front of you.","Press up until your arms are nearly straight."],avoid:"Arching your lower back off the pad.",
  a:{hip:[88,106],shoulder:[80,63],head:[82,46],elbow:[93,80],hand:[94,56],knee:[120,103],ankle:[120,136],toe:[132,139]},b:{elbow:[87,40],hand:[86,16]},w:bell},
 pushdown:{works:"Triceps",v:["Push down","Up slowly"],
  cues:["Pin your elbows to your sides and keep them there.","Push down until your arms are straight, then pause.","Come back up until your forearms are just above level."],avoid:"Leaning over and pushing with your shoulders.",
  a:{...STAND,elbow:[93,69],hand:[113,60]},b:{hand:[101,91]},eq:()=>ln(150,142,150,6,"eq")+ln(150,6,122,6,"eq"),w:p=>cable(p,122,8)},
 curl:{works:"Biceps",note:"Standing, no bench needed",v:["Curl up","Lower slowly"],
  cues:["Stand tall with your elbows by your sides.","Curl with palms facing up, without letting your elbows drift forward.","Lower all the way until your arms are nearly straight."],avoid:"Swinging your hips to start the rep.",
  a:{...STAND,elbow:[92,69],hand:[96,92]},b:{hand:[107,52]},w:bell},
 forearm:{works:"Forearms, grip",note:"High cable, straight bar. Also called Sulek curls.",v:["Tuck in, curl your wrists down","Let the bar rise slowly"],
  cues:["Face the high cable with your palms down and elbows bent to 90°, like T. rex arms. Lean in slightly.","Tuck your elbows into your sides so your forearms angle up, and curl the bar down toward your forearms.","Squeeze for a second, then let your wrists bend all the way back."],avoid:"Straightening your elbows to push the bar down. That's a tricep pushdown.",
  a:{...STAND,hip:[88,86],shoulder:[95,45],head:[100,29],elbow:[93,70],hand:[115,68],grip:[122,57]},b:{elbow:[89,70],hand:[106,56],grip:[111,68]},eq:()=>ln(160,142,160,6,"eq")+ln(160,6,134,6,"eq"),w:p=>cable(p,132,8)},
 legext:{works:"Quads (front of thighs)",v:["Straighten your legs","Lower slowly"],
  cues:["Line your knees up with the machine's pivot.","Set the pad just above your ankles, on your shins.","Pause at the top, then lower under control."],avoid:"Lifting your hips off the seat.",
  a:{hip:[76,90],shoulder:[67,48],head:[68,31],elbow:[70,72],hand:[84,88],knee:[112,88],ankle:[108,121],toe:[120,125]},b:{ankle:[144,81],toe:[146,69]},
  eq:()=>seat(76,90)+`<circle cx="112" cy="88" r="9" class="pul"/>`,w:p=>offPad(p,-7)},
 hamcurl:{works:"Hamstrings (back of thighs)",note:"Seated version shown. Lying down, it's the same bend at the knee.",v:["Pull your heels under","Let up slowly"],
  cues:["Line your knees up with the machine's pivot.","Set the pad behind your lower calves, just above your heels.","Pull all the way under, pause, then return slowly."],avoid:"Letting the weight snap your legs back up.",
  a:{hip:[76,90],shoulder:[67,48],head:[68,31],elbow:[70,72],hand:[84,88],knee:[112,88],ankle:[144,84],toe:[147,72]},b:{ankle:[104,120],toe:[115,125]},
  eq:()=>seat(76,90)+roll(100,78)+`<circle cx="112" cy="88" r="9" class="pul"/>`,w:p=>offPad(p,7)},
 legpress:{works:"Quads, glutes",note:"Seated machine with a weight stack shown",v:["Push away","Lower slowly"],ik:true,
  cues:["Put your feet shoulder-width apart, in the middle of the plate.","Lower until your knees bend to about 90°, with your hips staying down.","Push through your whole foot and stop just short of locking your knees."],avoid:"Letting your knees cave in or your lower back curl off the pad.",
  a:{...sled,knee:[75,82],ankle:[106,91],toe:[97.6,81]},b:{ankle:[124,76],toe:[115.6,66]},eq:()=>sledPad,w:p=>plate(p,7)},
 calf:{works:"Calves",note:"Shown on an angled leg press",v:["Push through your toes","Lower your heels slowly"],
  cues:["Put the balls of your feet on the bottom edge of the plate, heels hanging off.","Keep a slight bend in your knees and move only your ankles.","Get a full stretch, then pause at the top."],avoid:"Bouncing out of the bottom.",
  a:{...sled,knee:[103,96],ankle:[127,75],toe:[115,68]},b:{toe:[129,61]},eq:()=>sledPad,w:p=>{const x=p.toe[0]+5,y=p.toe[1]-4;return ln(x+3,y+4,x-15,y-18,"plate")}},
 incline:{works:"Upper chest, front shoulders, triceps",bench:30,angle:"Bench at 30°, usually 1–2 notches up from flat",v:["Press up","Lower slowly"],
  cues:["Pull your shoulder blades back and down against the pad.","Lower the weights to the sides of your upper chest.","Press straight up toward the ceiling, not out over your belly."],avoid:"Setting the bench much past 45°, which turns it into a shoulder press.",
  a:{hip:[110,106],shoulder:[72,84],head:[57,74],elbow:[83,94],hand:[82,70],knee:[140,102],ankle:[141,136],toe:[153,139]},b:{elbow:[77,61],hand:[75,37]},w:bell},
 lateral:{works:"Side shoulders",front:true,note:"Standing, no bench needed",v:["Raise out to the sides","Lower slowly"],
  cues:["Stand tall with a slight bend in your elbows, and keep that bend the whole way.","Raise your arms slightly forward of straight sideways, about 15–30°. Looking straight ahead, you should just see both dumbbells at the top.","Lead with your elbows and stop at shoulder height.","Take 2–3 seconds to lower. If you have to swing, go lighter."],avoid:"Shrugging your shoulders up toward your ears."}
};
// Lateral raise, facing you. t runs from arms down (0) to shoulder height (1).
function facing(t){
  const side=s=>{
    const at=(p,r,deg)=>[p[0]+s*r*Math.sin(deg*Math.PI/180),p[1]+r*Math.cos(deg*Math.PI/180)],up=10+78*t,sh=[100+s*14,48],el=at(sh,26,up),hand=at(el,24,up-10);
    return {leg:[[100+s*4,86],[100+s*8,112],[100+s*9,137],[100+s*15,139]],arm:[sh,el,hand],grip:hand};
  },two=[side(-1),side(1)];
  return ln(8,143,192,143,"floor")+two.map(p=>poly(p.leg,"leg")).join("")+ln(100,50,100,84,"torso")+ln(87,48,113,48,"leg")+`<circle cx="100" cy="27" r="9.5" class="head"/>`
    +two.map(p=>poly(p.arm,"arm")+bell(p)).join("");
}
function offPad(p,k){const dx=p.ankle[0]-p.knee[0],dy=p.ankle[1]-p.knee[1],d=Math.hypot(dx,dy);return roll(p.knee[0]+dx*.88-k*dy/d*-1,p.knee[1]+dy*.88+k*dx/d*1)}
function pose(f,t){
  const A=f.a,B={...f.a,...f.b},p={},mix=(a,b)=>a+(b-a)*t;
  A.grip=A.grip||null;
  p.hip=A.hip;
  for(const [c,par] of BONES){
    if(c==="grip"&&!A.grip){p.grip=p.hand;continue}
    if(f.ik&&(c==="knee"||c==="ankle"||c==="toe")){
      p.ankle=[mix(A.ankle[0],B.ankle[0]),mix(A.ankle[1],B.ankle[1])];p.toe=[mix(A.toe[0],B.toe[0]),mix(A.toe[1],B.toe[1])];
      const dx=p.ankle[0]-p.hip[0],dy=p.ankle[1]-p.hip[1],d=Math.min(67.9,Math.hypot(dx,dy)),g=Math.atan2(dy,dx)-Math.acos((1296+d*d-1024)/(72*d));
      p.knee=[p.hip[0]+36*Math.cos(g),p.hip[1]+36*Math.sin(g)];continue}
    const a=[A[c][0]-A[par][0],A[c][1]-A[par][1]],b=[B[c][0]-B[par][0],B[c][1]-B[par][1]];
    const ga=Math.atan2(a[1],a[0]);let dg=Math.atan2(b[1],b[0])-ga;dg=Math.atan2(Math.sin(dg),Math.cos(dg));
    const g=ga+dg*t,r=mix(Math.hypot(...a),Math.hypot(...b));
    p[c]=[p[par][0]+r*Math.cos(g),p[par][1]+r*Math.sin(g)];
  }
  return p;
}
const poly=(pts,c)=>`<polyline points="${pts.map(q=>q[0].toFixed(1)+","+q[1].toFixed(1)).join(" ")}" class="${c}"/>`;
function picture(f,t){
  if(f.front)return facing(t);
  const p=pose(f,t),arm=[p.shoulder,p.elbow,p.hand,p.grip];
  return ln(8,143,192,143,"floor")+(f.bench!=null?bench(f.a.hip,f.bench):"")+(f.eq?f.eq(p):"")
    +poly([p.hip,p.knee,p.ankle,p.toe],"leg")+poly([p.hip,p.shoulder],"torso")+`<circle cx="${p.head[0]}" cy="${p.head[1]}" r="9.5" class="head"/>`
    +poly(arm,"halo")+f.w(p)+poly(arm,"arm");
}
