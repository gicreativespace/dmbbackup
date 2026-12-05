const GROUPS={
 en:{uppercase:{te:"పెద్ద అక్షరాలు",en:"Uppercase",letters:"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")},lowercase:{te:"చిన్న అక్షరాలు",en:"Lowercase",letters:"abcdefghijklmnopqrstuvwxyz".split("")}},
 te:{vowels:{te:"అచ్చులు",en:"Vowels",letters:["అ","ఆ","ఇ","ఈ","ఉ","ఊ","ఋ","ౠ","ఎ","ఏ","ఐ","ఒ","ఓ","ఔ","అం","అః"]},consonants:{te:"హల్లులు",en:"Consonants",letters:["క","ఖ","గ","ఘ","ఙ","చ","ఛ","జ","ఝ","ఞ","ట","ఠ","డ","ఢ","ణ","త","థ","ద","ధ","న","ప","ఫ","బ","భ","మ","య","ర","ల","వ","శ","ష","స","హ","ళ","క్ష","ఱ"]}}
};
const WORDS={
 te:{back:"డాష్‌బోర్డ్‌కు వెనక్కి",title:"అక్షరాల అభ్యాసం",sub:"చూసి నేర్చుకోండి · గీసి ప్రాక్టీస్ చేయండి",en:"English",te:"తెలుగు",choose:"అక్షరాన్ని ఎంచుకోండి",guide:"ఈ అక్షరాన్ని గైడ్‌పై ట్రేస్ చేయండి",clear:"తుడిచివేయండి",prev:"మునుపటి",next:"తర్వాతి",done:"అభ్యాసం పూర్తయింది",tip:"అక్షర ఆకారాన్ని గమనించి, గైడ్‌పై నెమ్మదిగా రాయండి.",complete:"పూర్తయింది",practice:"రాయడం ప్రాక్టీస్",group:"విభాగం"},
 en:{back:"Back to dashboard",title:"Letters Practice",sub:"See it · Trace it · Learn it",en:"English",te:"తెలుగు",choose:"Choose a letter",guide:"Trace the letter along the guide",clear:"Clear",prev:"Previous",next:"Next",done:"Mark as practiced",tip:"Look at the letter shape and trace it slowly on the guide.",complete:"Completed",practice:"Writing practice",group:"Choose a group"}
};
function getSaved(){try{return JSON.parse(localStorage.getItem("dmb-letter-practice-v1")||"[]");}catch{return [];}}
function save(items){try{localStorage.setItem("dmb-letter-practice-v1",JSON.stringify(Array.from(items)));}catch{}}
export function mountLettersPractice({view,language="te",onBack=()=>{}}){
 const ui=language==="te"?"te":"en",w=WORDS[ui];let script=ui,group=script==="te"?"vowels":"uppercase",index=0,done=new Set(getSaved()),canvas,ctx,drawing=false,last=null;
 const groupMap=()=>GROUPS[script],letters=()=>groupMap()[group].letters,key=x=>script+":"+group+":"+x;
 function render(){
  const current=letters()[index],count=letters().filter(x=>done.has(key(x))).length;
  const chips=Object.keys(groupMap()).map(k=>'<button class="lp-chip '+(k===group?"is-active":"")+'" data-group="'+k+'">'+groupMap()[k][ui]+'</button>').join("");
  const grid=letters().map((x,i)=>'<button class="lp-letter '+(i===index?"is-selected ":"")+(done.has(key(x))?"is-done":"")+'" data-letter-index="'+i+'">'+x+'</button>').join("");
  view.innerHTML='<section class="lp-page"><div class="lp-topline"><button class="lp-back" id="lpBack">← '+w.back+'</button><span class="lp-kicker">DIGITAL MANA BADI</span></div>'+
   '<header class="lp-heading"><span class="lp-eyebrow">'+w.practice+'</span><h1>'+w.title+'</h1><p>'+w.sub+'</p></header>'+
   '<section class="lp-card"><div class="lp-script-switch"><button data-script="en" class="'+(script==="en"?"is-active":"")+'">'+w.en+'</button><button data-script="te" class="'+(script==="te"?"is-active":"")+'">'+w.te+'</button></div>'+
   '<div class="lp-section-label">'+w.group+'</div><div class="lp-group-list">'+chips+'</div><div class="lp-picker-head"><strong>'+w.choose+'</strong><span>'+count+' / '+letters().length+' '+w.complete+'</span></div><div class="lp-letter-grid">'+grid+'</div>'+
   '<div class="lp-progress-track"><span style="width:'+(count/letters().length*100)+'%"></span></div></section>'+
   '<section class="lp-practice-card"><div class="lp-practice-heading"><div><span class="lp-section-label">'+w.guide+'</span><h2>'+current+'</h2></div><span class="lp-current-index">'+(index+1)+' / '+letters().length+'</span></div>'+
   '<div class="lp-stage"><span class="lp-guide">'+current+'</span><canvas id="lpCanvas" class="lp-canvas"></canvas></div><p class="lp-tip">'+w.tip+'</p>'+
   '<div class="lp-controls"><button class="lp-control lp-clear" id="lpClear">↺ '+w.clear+'</button><button class="lp-control" id="lpPrev" '+(index===0?"disabled":"")+'">← '+w.prev+'</button><button class="lp-control lp-next" id="lpNext" '+(index===letters().length-1?"disabled":"")+'">'+w.next+' →</button></div>'+
   '<button class="lp-complete" id="lpDone">'+(done.has(key(current))?"✓ "+w.complete:w.done)+'</button></section></section>';
  view.querySelector("#lpBack").onclick=onBack;
  view.querySelectorAll("[data-script]").forEach(b=>b.onclick=()=>{script=b.dataset.script;group=script==="te"?"vowels":"uppercase";index=0;render();});
  view.querySelectorAll("[data-group]").forEach(b=>b.onclick=()=>{group=b.dataset.group;index=0;render();});
  view.querySelectorAll("[data-letter-index]").forEach(b=>b.onclick=()=>{index=Number(b.dataset.letterIndex);render();});
  canvas=view.querySelector("#lpCanvas");ctx=canvas.getContext("2d");resize();
  canvas.addEventListener("pointerdown",start);canvas.addEventListener("pointermove",move);canvas.addEventListener("pointerup",stop);canvas.addEventListener("pointercancel",stop);
  view.querySelector("#lpClear").onclick=()=>ctx.clearRect(0,0,canvas.width,canvas.height);
  view.querySelector("#lpPrev").onclick=()=>{if(index>0){index--;render();}};
  view.querySelector("#lpNext").onclick=()=>{if(index<letters().length-1){index++;render();}};
  view.querySelector("#lpDone").onclick=()=>{done.add(key(current));save(done);render();};
 }
 function resize(){if(!canvas||!ctx)return;const r=canvas.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);canvas.width=r.width*d;canvas.height=r.height*d;ctx.setTransform(d,0,0,d,0,0);ctx.lineWidth=9;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue("--green").trim()||"#34784e";}
 function point(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
 function start(e){e.preventDefault();drawing=true;last=point(e);canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(last.x,last.y);}
 function move(e){if(!drawing)return;e.preventDefault();const p=point(e);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();last=p;}
 function stop(){drawing=false;last=null;}
 render();window.addEventListener("resize",resize,{passive:true});
}
