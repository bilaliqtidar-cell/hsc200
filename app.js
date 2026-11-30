{
const L=HSC.L, D=HSC.D||[], T=window.TOOLS||{};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const KEY='hsc200lab_v1';
let S={m:{},d:{},s:{},f:{},v:{},fsel:null,ford:'lecture',fdir:'td',theme:null};
try{const r=localStorage.getItem(KEY);if(r)S=Object.assign(S,JSON.parse(r))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
S.v=S.v||{};

const qid=(lec,i)=>lec+'.'+i;
const byId=id=>L.find(l=>l.id===id);
const mastered=l=>l.mcq.filter((_,i)=>(S.m[qid(l.id,i)]||{}).last===1).length;
const diagsOf=id=>D.filter(d=>d.lec===id);
const TEST=new Date('2026-12-01T15:00:00-05:00');
const daysLeft=()=>Math.max(0,Math.ceil((TEST-Date.now())/864e5));
let view={r:'home',mode:{},diag:{}}, run=null, timerId=null;

function header(){
  const tot=L.reduce((a,l)=>a+l.mcq.length,0), got=L.reduce((a,l)=>a+mastered(l),0);
  $('#ov').textContent=`${got}/${tot} MCQs mastered · ${daysLeft()} day${daysLeft()===1?'':'s'} to the test`;
  const items=[['home','Overview',null]].concat(L.map(l=>['l'+l.num,'L'+l.num+' '+l.title.split(' ')[0].replace(/,$/,''),l]),[['world','World',null],['cards','Flashcards',null],['mock','Mock test',null],['misses','Misses',null]]);
  $('#nav').innerHTML=items.map(([r,t,l])=>{const pc=l?Math.round(mastered(l)/l.mcq.length*100):null;
    return `<button data-r="${r}" class="${l?'':'alt'}" aria-current="${view.r===r}">${esc(t)}${l?`<span class="pc" aria-hidden="true"><b style="width:${pc}%"></b></span>`:''}</button>`}).join('');
  const cur=$('#nav [aria-current=true]'); if(cur) cur.scrollIntoView({block:'nearest',inline:'nearest'});
}
document.addEventListener('click',e=>{const b=e.target.closest('#nav button');if(b){location.hash=b.dataset.r}});

function route(){
  const h=(location.hash||'#home').slice(1);
  view.r=/^l(\d+)$/.test(h)&&byId('L'+h.slice(1))?h:(['mock','misses','cards','world'].includes(h)?h:'home');
  stopTimer(); run=null; deck=null; render(); window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);

function render(){
  header();
  if(view.r==='home') return home();
  if(view.r==='mock') return mockStart();
  if(view.r==='misses') return misses();
  if(view.r==='cards') return cards();
  if(view.r==='world') return world();
  lecture(byId('L'+view.r.slice(1)));
}


/* ---------- LECTURE METER ---------- */
const MET={
L2:{d:4,fun:'About as hard as building an IKEA nightstand: lots of small parts, one diagram, and at some point you will mix up left and right.'},
L3:{d:4,fun:'Like parallel parking on a quiet street: three moves (1, 2, 3 vanishing points), awkward once, automatic after.'},
L4:{d:3.5,fun:'Like learning a new card game at a family gathering: ten minutes of "wait, what is kerning?", then it clicks for good.'},
L5:{d:6,fun:'Like a 20-minute uphill bike ride: shutter, f-stop and ISO burn your legs until you find the rhythm (double one, halve the other).'},
L6:{d:4.5,fun:'Like picking paint for your bedroom: easy and pleasant, right up until someone says "split complementary".'},
L7:{d:6.5,fun:'Like doing your taxes: TIFF, PNG, LZW, 2 x lpi. Dry acronyms, but every one of them is a guaranteed mark.'},
L8:{d:6,fun:'Like your first week after a breakup: everything is about who shares a common ancestor, and parsimony means accepting the simplest explanation.'},
L9:{d:5.5,fun:'Like learning a new soccer formation: four positions (relief, intaglio, planographic, stencil) and the angles have to be exact. K 45, M 75, Y 90, C 105.'},
L10:{d:5,fun:'Like remembering every name at a big family wedding: Janssen, Leeuwenhoek, Hooke, Abbe, Zeiss, Ruska, Knoll, Burton, Binnig, Rohrer.'},
L11:{d:4.5,fun:'Like a steady 5 km jog: repetitive and predictable (2, 4, 8 ... 256), no hills once you know 2 to the power of n.'}
};
function plan(l){
  const f=.8+MET[l.id].d/20, tools=l.learn.filter(s=>s.tool).length, dd=diagsOf(l.id).length, fc=(HSC.FC[l.id]||[]).length;
  const raw=[l.learn.length*3+2, l.mcq.length*.5, fc*.6+l.sa.length*2, dd*4+tools*3, l.mcq.length*.35+8];
  return raw.map(m=>Math.max(4,Math.round(m*f)));
}
function levelOf(l){
  const mq=mastered(l)/l.mcq.length, dd=diagsOf(l.id), dg=dd.length?dd.reduce((a,d)=>a+(S.d[d.id]||0),0)/dd.length:1;
  const fcN=(HSC.FC[l.id]||[]).length, fcGot=(HSC.FC[l.id]||[]).filter((_,i)=>S.f[l.id+'.'+i]===1).length;
  const sa=l.sa.filter((_,i)=>S.s[qid(l.id,i)]===1).length/l.sa.length;
  const ok=[!!S.v[l.id], mq>=.6, fcGot/fcN>=.8&&sa>=.5, dg>=.9, mq>=.95&&dg>=1&&fcGot===fcN];
  let lv=0; while(lv<5&&ok[lv]) lv++; return lv;
}
function countdown(){const ms=TEST-Date.now();if(ms<=0)return 'Test time';const m=Math.floor(ms/6e4);return `${Math.floor(m/1440)}d ${Math.floor(m%1440/60)}h ${m%60}m`}
function meterHTML(l){
  const P=plan(l), tot=P.reduce((a,b)=>a+b,0), lv=levelOf(l), left=P.slice(lv).reduce((a,b)=>a+b,0), D=MET[l.id].d;
  const minsToTest=Math.max(0,Math.floor((TEST-Date.now())/6e4));
  const names=[['Seen it','Read the Learn notes and try every tool once'],['Recognize','Get 60% of the MCQs right'],['Recall','Clear 80% of the flashcards and half the short answers from memory'],['Label','Score 90%+ on every slide diagram'],['Test-ready','95% of MCQs, every diagram 100%, every flashcard "Got it"']];
  let cum=0;
  return `<div class="meter3">
   <div class="mcell"><span class="ml">Test in</span><b class="mbig" data-cd>${countdown()}</b><span class="ms">Tue Dec 1, 3:00 PM</span></div>
  </div>
  <ol class="ladder">${names.map(([n,t],i)=>{cum+=P[i];const st=i<lv?'done':i===lv?'now':'';return `<li class="${st}"><span class="lvn">${i+1}</span><span class="lvt"><b>${n}</b><span>${t}</span></span><span class="lvm">${P[i]} min<small>${cum} total</small></span></li>`}).join('')}</ol>
  <p class="ms" style="margin:6px 0 0">${lv===0?'You are at the start.':`You have reached level ${lv}: ${names[lv-1][0]}.`} Minutes are estimates based on this lecture's size.</p>`;
}
setInterval(()=>{document.querySelectorAll('[data-cd]').forEach(e=>e.textContent=countdown())},30000);

/* ---------- HOME ---------- */
function home(){
  const tot=L.reduce((a,l)=>a+l.mcq.length,0);
  $('#main').innerHTML=`<section class="plate"><div class="head"><div class="num">${daysLeft()}</div><div><h1>days to the HSC200 term test</h1>
  <p class="sub">Tuesday, December 1, 3 to 4 PM, last class session. 25 to 30 questions: multiple choice, short answer and labelled diagrams. Worth 25%.</p></div></div>
  <div class="stats"><div class="stat"><b>${tot}</b>MCQs</div><div class="stat"><b>${D.length}</b>slide diagrams to label</div><div class="stat"><b>${L.reduce((a,l)=>a+l.sa.length,0)}</b>short answers</div><div class="stat"><b>${Object.keys(TOOLS).length}</b>interactive tools</div></div>
  <div class="row" style="margin-top:16px"><button class="btn pri" data-go="l2">Start with Lecture 2</button><button class="btn" data-go="cards">Flashcards</button><button class="btn" data-go="mock">Take a timed mock test</button><button class="btn" data-go="misses">Review my misses</button></div></section>
  <section class="plate"><h2>How to use this</h2><ol class="mini"><li><b>Learn</b> a lecture: notes, the prof's figures, and a hands-on tool.</li><li><b>Diagrams:</b> label the actual slide figures from memory. Aim for 100% on every one.</li><li><b>MCQ:</b> drill until every question is mastered (the bar under each tab fills as you go).</li><li><b>Short answer:</b> write your answer, reveal the model, mark yourself honestly.</li><li>Finish with the <b>mock test</b> (28 mixed questions, 60 minutes), then clear your <b>Misses</b>.</li></ol>
  <p class="warn">Content follows the 2026 slides and the prof's review list. Where the slides simplify (2<sup>24</sup>, the cyan screen angle, the f/stop rule), the notes say how to answer. Progress saves in this browser only.</p></section>
  <div class="home">${L.map(l=>{const pc=Math.round(mastered(l)/l.mcq.length*100);const dd=diagsOf(l.id);const db=dd.length?Math.round(dd.reduce((a,d)=>a+(S.d[d.id]||0),0)/dd.length*100):0;
    return `<button class="card" data-go="l${l.num}"><div class="cn">L${l.num}</div><h3>${esc(l.title)}</h3><div class="note">${pc}% MCQs · ${db}% diagrams</div><div class="meter"><b style="width:${pc}%"></b></div></button>`}).join('')}</div>`;
}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){location.hash=g.dataset.go}});

/* ---------- LECTURE ---------- */
function lecture(l){
  const mode=view.mode[l.id]||'learn', dd=diagsOf(l.id);
  const saGot=l.sa.filter((_,i)=>S.s[qid(l.id,i)]===1).length;
  const db=dd.length?Math.round(dd.reduce((a,d)=>a+(S.d[d.id]||0),0)/dd.length*100):0;
  $('#main').innerHTML=`<section class="plate"><div class="head"><div class="num">${l.num}</div><div><h1>${esc(l.title)}</h1><p class="sub">${esc(l.sub)}</p></div></div>
  <div class="stats"><div class="stat"><b>${mastered(l)}/${l.mcq.length}</b>MCQs mastered</div><div class="stat"><b>${db}%</b>best diagram average</div><div class="stat"><b>${saGot}/${l.sa.length}</b>short answers solid</div></div>
  <div class="modes" role="group" aria-label="Mode">${[['learn','Learn'],['diag',`Diagrams (${dd.length})`],['mcq',`MCQ (${l.mcq.length})`],['sa',`Short answer (${l.sa.length})`]].map(([k,t])=>`<button data-mode="${k}" aria-pressed="${mode===k}">${t}</button>`).join('')}</div></section>
  <section class="plate" id="body"></section>`;
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{view.mode[l.id]=b.dataset.mode;run=null;lecture(l)});
  ({learn,diag:diagView,mcq:mcqStart,sa:saView})[mode](l);
}

function learn(l){
  if(!S.v[l.id]){S.v[l.id]=1;save()}
  const b=$('#body');
  b.innerHTML=l.learn.map((s,k)=>`<div class="sec"><h2>${s.h}</h2>${s.html.includes('<table')?s.html.replace(/<table/g,'<div class="scroll"><table').replace(/<\/table>/g,'</table></div>'):s.html}
  ${s.figs?`<div class="figs">${s.figs.map(f=>`<figure><img src="img/${f[0]}.jpg" alt="${esc(f[1])}" loading="lazy"><figcaption>${esc(f[1])}</figcaption></figure>`).join('')}</div>`:''}
  ${s.tool?s.tool.split(' ').filter(t=>T[t]).map(t=>`<div class="tool" data-tool="${t}"></div>`).join(''):''}
  ${s.diag?`<div class="gotodiag"><button class="btn" data-diag="${s.diag}">Label this slide diagram: ${esc((D.find(d=>d.id===s.diag)||{}).title||'')}</button></div>`:''}</div>`).join('')+
  `<div class="sec row"><button class="btn pri" id="toTest">Test myself on Lecture ${l.num}</button><button class="btn" id="toDiag">Label the diagrams</button></div>`;
  b.querySelectorAll('[data-tool]').forEach(el=>{try{T[el.dataset.tool].call(T,el)}catch(err){el.textContent='Tool failed to load.'}});
  b.querySelectorAll('[data-diag]').forEach(x=>x.onclick=()=>{view.diag[l.id]=x.dataset.diag;view.mode[l.id]='diag';lecture(l);$('#body').scrollIntoView()});
  $('#toTest').onclick=()=>{view.mode[l.id]='mcq';lecture(l);$('#body').scrollIntoView()};
  $('#toDiag').onclick=()=>{view.mode[l.id]='diag';lecture(l);$('#body').scrollIntoView()};
}
document.addEventListener('click',e=>{const im=e.target.closest('figure img');if(!im)return;const d=$('#lb');d.querySelector('img').src=im.src;d.querySelector('p').textContent=im.alt+' (click to close)';try{d.showModal()}catch(err){}});
$('#lb').addEventListener('click',()=>$('#lb').close());

/* ---------- DIAGRAMS ---------- */
function diagView(l){
  const dd=diagsOf(l.id), b=$('#body');
  if(!dd.length){b.innerHTML='<p>No slide diagrams for this lecture.</p>';return}
  const cur=dd.find(d=>d.id===view.diag[l.id])||dd[0];
  b.innerHTML=`<div class="dlist">${dd.map(d=>`<button data-d="${d.id}" aria-pressed="${d.id===cur.id}">${esc(d.title)} ${S.d[d.id]===1?'<span class="ck">&#10003;</span>':S.d[d.id]?`<span class="note">${Math.round(S.d[d.id]*100)}%</span>`:''}</button>`).join('')}</div><div id="dz"></div>`;
  b.querySelectorAll('[data-d]').forEach(x=>x.onclick=()=>{view.diag[l.id]=x.dataset.d;diagView(l)});
  labeler($('#dz'),cur,()=>{});
}
function labeler(el,d,onDone){
  const opts=[...new Set(d.labels.map(x=>x.a))].sort((a,b)=>a.localeCompare(b));
  const pick=d.labels.map(()=> '');
  el.innerHTML=`<h2>${esc(d.title)}</h2>${d.note?`<p class="note">${esc(d.note)}</p>`:''}<p class="note">Pick a label for each numbered blank (tap a blank to jump to its menu). Then press Check.</p>
  <div class="dwrap"><img src="${d.img}" alt="${esc(d.title)} with labels hidden">${d.labels.map((x,i)=>`<button class="blank" data-i="${i}" style="left:${x.x}%;top:${x.y}%;width:${x.w}%;height:${x.h}%" title="Blank ${i+1}"><span class="n">${i+1}</span></button>`).join('')}</div>
  <div class="dgrid">${d.labels.map((x,i)=>`<label><span class="n">${i+1}</span><select data-i="${i}" aria-label="Blank ${i+1}"><option value="">Choose...</option>${opts.map(o=>`<option>${esc(o)}</option>`).join('')}</select></label>`).join('')}</div>
  <div class="row" style="margin-top:14px"><button class="btn pri" data-a="check">Check</button><button class="btn" data-a="reveal">Reveal answers</button><button class="btn" data-a="reset">Reset</button><span class="out" data-a="res"></span></div>`;
  const blanks=[...el.querySelectorAll('.blank')], sels=[...el.querySelectorAll('select')];
  const paint=()=>blanks.forEach((b,i)=>{b.classList.toggle('filled',!!pick[i]);b.innerHTML=pick[i]?esc(pick[i]):`<span class="n">${i+1}</span>`;b.title=pick[i]||`Blank ${i+1}`});
  blanks.forEach((b,i)=>b.onclick=()=>{blanks.forEach(x=>x.classList.remove('sel'));b.classList.add('sel');sels[i].focus()});
  sels.forEach((s,i)=>s.onchange=()=>{pick[i]=s.value;s.classList.remove('ok','no');blanks[i].classList.remove('ok','no');paint();
    const nx=sels.findIndex((q,j)=>j>i&&!q.value); if(nx>=0){blanks.forEach(x=>x.classList.remove('sel'));blanks[nx].classList.add('sel')}});
  el.querySelector('[data-a=check]').onclick=()=>{let c=0;d.labels.forEach((x,i)=>{const ok=pick[i]===x.a;c+=ok;sels[i].classList.toggle('ok',ok);sels[i].classList.toggle('no',!ok);blanks[i].classList.toggle('ok',ok);blanks[i].classList.toggle('no',!ok)});
    const f=c/d.labels.length;el.querySelector('[data-a=res]').textContent=`${c}/${d.labels.length}`;S.d[d.id]=Math.max(S.d[d.id]||0,f);save();header();onDone(f)};
  el.querySelector('[data-a=reveal]').onclick=()=>{d.labels.forEach((x,i)=>{const lab=sels[i].parentElement;let a=lab.querySelector('.ans');if(!a){a=document.createElement('span');a.className='ans';lab.appendChild(a)}a.textContent=x.a;blanks[i].innerHTML=esc(x.a);blanks[i].classList.add('filled')})};
  el.querySelector('[data-a=reset]').onclick=()=>labeler(el,d,onDone);
}

/* ---------- MCQ ENGINE ---------- */
function mkRun(items,opts){return Object.assign({items,i:0,score:0,ans:[],exam:false,title:''},opts)}
function itemsFor(l,mode){
  let idx=l.mcq.map((_,i)=>i);
  if(mode==='missed') idx=idx.filter(i=>(S.m[qid(l.id,i)]||{}).last===0);
  if(mode==='new') idx=idx.filter(i=>!S.m[qid(l.id,i)]);
  if(mode==='weak') idx=idx.filter(i=>(S.m[qid(l.id,i)]||{}).last!==1);
  return shuf(idx).map(i=>({l,i}));
}
function mcqStart(l,mode){
  mode=mode||'all';
  const counts={all:l.mcq.length,weak:itemsFor(l,'weak').length,missed:itemsFor(l,'missed').length,new:itemsFor(l,'new').length};
  run=mkRun(itemsFor(l,mode),{title:'Lecture '+l.num,lec:l,mode});
  const b=$('#body');
  b.innerHTML=`<div class="row" style="margin-bottom:14px">${[['all','All, shuffled'],['weak','Not yet mastered'],['missed','Missed last time'],['new','Never seen']].map(([k,t])=>`<button class="btn ${k===mode?'c':''}" data-m="${k}">${t} (${counts[k]})</button>`).join('')}</div><div id="qz"></div>`;
  b.querySelectorAll('[data-m]').forEach(x=>x.onclick=()=>mcqStart(l,x.dataset.m));
  showQ();
}
function showQ(){
  const z=$('#qz')||$('#body'); if(!run) return;
  if(!run.items.length){z.innerHTML='<p>Nothing in this set. Pick another set above.</p>';return}
  if(run.i>=run.items.length) return finish();
  const it=run.items[run.i], q=it.l.mcq[it.i];
  if(!it.order) it.order=shuf([0,1,2,3]);
  run.locked=false;
  z.innerHTML=`<div class="qhead"><span>${esc(run.title)} · Question ${run.i+1} of ${run.items.length}${run.exam?'':` · L${it.l.num}`}</span><span>${run.exam?'':`Score ${run.score}/${run.i}`}</span></div>
  <div class="prog"><b style="width:${run.i/run.items.length*100}%"></b></div>
  <p class="q">${esc(q[0])}</p><div class="opts">${it.order.map((o,k)=>`<button class="opt" data-o="${o}"><span class="k">${'ABCD'[k]}</span><span>${esc(q[1+o])}</span></button>`).join('')}</div><div id="fb"></div>
  <p class="note" style="margin-top:14px">Keys: 1 to 4 or A to D to answer, Enter for next.</p>`;
  z.querySelectorAll('.opt').forEach(btn=>btn.onclick=()=>answer(+btn.dataset.o));
}
function answer(o){
  if(!run||run.locked) return; run.locked=true;
  const it=run.items[run.i], q=it.l.mcq[it.i], ok=o===0, id=qid(it.l.id,it.i);
  const rec=S.m[id]||{a:0,c:0}; rec.a++; if(ok) rec.c++; rec.last=ok?1:0; S.m[id]=rec; save();
  if(ok) run.score++; run.ans.push({it,o,ok});
  if(run.exam){run.i++; return showQ()}
  document.querySelectorAll('.opt').forEach(b=>{const v=+b.dataset.o;if(v===0)b.classList.add('ok');else if(v===o)b.classList.add('no');b.disabled=true});
  $('#fb').innerHTML=`<div class="exp"><div class="verdict ${ok?'ok':'no'}">${ok?'Correct.':'Not quite. The answer is: '+esc(q[1])}</div>${esc(q[5])}</div><div class="row" style="margin-top:12px"><button class="btn pri" id="nx">${run.i+1<run.items.length?'Next question':'See results'}</button></div>`;
  $('#nx').onclick=next; $('#nx').focus({preventScroll:true}); header();
}
function next(){ if(!run) return; run.i++; showQ(); const z=$('#qz')||$('#body'); if(z.getBoundingClientRect().top<0) z.scrollIntoView(); }
document.addEventListener('keydown',e=>{
  if(!run||!document.querySelector('.opt')) return; if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  const k=e.key.toLowerCase(), m={1:0,2:1,3:2,4:3,a:0,b:1,c:2,d:3}[k];
  if(m!==undefined&&!run.locked){const b=document.querySelectorAll('.opt')[m];if(b){e.preventDefault();b.click()}}
  else if((k==='enter'||k==='arrowright')&&run.locked&&!run.exam){e.preventDefault();next()}
});
function finishCore(){
  stopTimer(); if($('#tm')) $('#tm').textContent='Finished'; const z=$('#qz')||$('#body'), n=run.items.length, pct=Math.round(run.score/n*100);
  const wrong=run.ans.filter(a=>!a.ok);
  const per={}; run.ans.forEach(a=>{const k='L'+a.it.l.num;per[k]=per[k]||[0,0];per[k][1]++;if(a.ok)per[k][0]++});
  z.innerHTML=`<div class="score">${pct}%</div><p class="sub">${run.score} of ${n} correct${run.exam?` · time used ${fmt(run.used||0)}`:''}</p>
  ${run.exam?`<div class="scroll"><table class="t"><tr><th>Lecture</th><th>Score</th></tr>${Object.entries(per).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]).map(([k,v])=>`<tr><td>${k}</td><td>${v[0]}/${v[1]}</td></tr>`).join('')}</table></div>`:''}
  ${wrong.length?`<h3 style="margin-top:18px">Review what you missed</h3>${wrong.map(a=>{const q=a.it.l.mcq[a.it.i];return `<div class="exp"><b>L${a.it.l.num}:</b> ${esc(q[0])}<br><span class="verdict no">You chose:</span> ${esc(q[1+a.o])}<br><span class="verdict ok">Answer:</span> ${esc(q[1])}<br><span class="note">${esc(q[5])}</span></div>`}).join('')}`:'<p>Clean sheet.</p>'}
  <div class="row" style="margin-top:16px">${wrong.length?'<button class="btn pri" id="rw">Retry the ones I missed</button>':''}<button class="btn" id="ag">Start again</button></div>`;
  const items=wrong.map(a=>({l:a.it.l,i:a.it.i}));
  if($('#rw')) $('#rw').onclick=()=>{run=mkRun(shuf(items),{title:'Retry'});showQ()};
  $('#ag').onclick=()=>{if(view.r==='mock')mockStart();else if(view.r==='misses')misses();else mcqStart(run.lec||byId('L'+view.r.slice(1)),run.mode)};
  header();
}

/* ---------- SHORT ANSWER ---------- */
function saView(l){
  const b=$('#body');
  b.innerHTML=`<p class="note">Write your answer first (it stays on this page only), then reveal the model answer and mark yourself honestly. Model answers use the slide wording the marker expects.</p>`+
  l.sa.map((s,i)=>{const st=S.s[qid(l.id,i)];return `<div class="sa" data-i="${i}"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${i+1}. ${esc(s[0])}</h3><span class="tag ${st===1?'ok':st===0?'no':''}">${st===1?'Solid':st===0?'Not yet':'Unmarked'}</span></div>
  <textarea aria-label="Your answer" placeholder="Your answer..."></textarea><div class="row" style="margin-top:8px"><button class="btn" data-a="show">Show model answer</button><button class="btn" data-a="got">I had it</button><button class="btn" data-a="miss">Not yet</button></div>
  <div class="model">${esc(s[1])}</div></div>`}).join('');
  b.querySelectorAll('.sa').forEach(c=>{const i=+c.dataset.i,id=qid(l.id,i);
    c.querySelector('[data-a=show]').onclick=()=>c.classList.toggle('open');
    const mark=v=>{S.s[id]=v;save();c.classList.add('open');const t=c.querySelector('.tag');t.className='tag '+(v?'ok':'no');t.textContent=v?'Solid':'Not yet'};
    c.querySelector('[data-a=got]').onclick=()=>mark(1);c.querySelector('[data-a=miss]').onclick=()=>mark(0)});
}

/* ---------- MOCK TEST ---------- */
function fmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function stopTimer(){if(timerId){clearInterval(timerId);timerId=null}}
function mockStart(){
  $('#main').innerHTML=`<section class="plate"><div class="head"><div class="num">28</div><div><h1>Timed mock test</h1><p class="sub">28 multiple-choice questions drawn across Lectures 2 to 11 in proportion to the prof's review list, then 2 slide diagrams. 60 minutes, feedback at the end, like the real thing.</p></div></div>
  <div class="row" style="margin-top:16px"><button class="btn pri" id="go">Start the clock</button><button class="btn" id="go2">Weak-spot mock (favours questions I have not mastered)</button></div></section><section class="plate" id="body"></section>`;
  const start=weak=>{
    const per=[3,3,3,3,3,3,2,3,2,3]; let items=[];
    L.forEach((l,k)=>{let pool=l.mcq.map((_,i)=>i);if(weak){const w=pool.filter(i=>(S.m[qid(l.id,i)]||{}).last!==1);if(w.length>=per[k])pool=w}items=items.concat(shuf(pool).slice(0,per[k]).map(i=>({l,i})))});
    run=mkRun(shuf(items),{exam:true,title:'Mock test',t0:Date.now(),diags:shuf(D).slice(0,2)});
    const body=$('#body'); body.innerHTML='<div class="row" style="justify-content:space-between"><span class="ui note">Answers lock in as you go.</span><span class="timer" id="tm">60:00</span></div><div id="qz"></div>';
    timerId=setInterval(()=>{const left=3600-(Date.now()-run.t0)/1000;const tm=$('#tm');if(tm)tm.textContent=fmt(left);if(left<=0){run.used=3600;run.i=run.items.length;showQ()}},1000);
    showQ();
  };
  $('#go').onclick=()=>start(false); $('#go2').onclick=()=>start(true);
}
function finish(){
  if(run&&run.exam&&run.diags&&!run.diagDone){
    stopTimer(); run.used=Math.min(3600,(Date.now()-run.t0)/1000); run.diagDone=0; const z=$('#qz');
    const ds=run.diags; let k=0;
    const step=()=>{ if(k>=ds.length){run.diagDone=1;return finish()}
      z.innerHTML=`<div class="qhead"><span>Mock test · Diagram ${k+1} of ${ds.length}</span></div><div id="dz"></div><div class="row" style="margin-top:10px"><button class="btn pri" id="dn">${k+1<ds.length?'Next diagram':'See results'}</button></div>`;
      labeler($('#dz'),ds[k],f=>{run.dscore=(run.dscore||[]);run.dscore[k]=f}); $('#dn').onclick=()=>{k++;step()} };
    step(); return;
  }
  const r=run; finishCore();
  if(r&&r.exam&&r.diags){const z=$('#qz');const p=document.createElement('p');p.className='sub';p.textContent='Diagrams: '+r.diags.map((d,i)=>`${d.title} ${Math.round(((r.dscore||[])[i]||0)*100)}%`).join(' · ')+' (press Check on each diagram to score it)';z.insertBefore(p,z.children[2]||null)}
}


/* ---------- FLASHCARDS ---------- */
let deck=null;
const FC=HSC.FC||{};
function fcAll(lecs){const out=[];lecs.forEach(id=>(FC[id]||[]).forEach((c,i)=>out.push({id:id+'.'+i,lec:id,t:c[0],d:c[1]})));return out}
function cards(){
  const ids=L.map(l=>l.id).concat(FC.WHO?['WHO']:[]);
  if(!S.fsel) S.fsel=ids.slice();
  const sel=S.fsel.filter(x=>ids.includes(x));
  const pool=fcAll(sel);
  const st=c=>S.f[c.id]; // 1 known, 0 again, undefined new
  const cnt={n:pool.filter(c=>st(c)===undefined).length,a:pool.filter(c=>st(c)===0).length,k:pool.filter(c=>st(c)===1).length};
  $('#main').innerHTML=`<section class="plate"><div class="head"><div class="num">${pool.length}</div><div><h1>Flashcards</h1><p class="sub">Term on the front, definition on the back. Pick your lectures, press Start.</p></div></div>
  <div class="fcbox"><b>How it works (simple Anki):</b> look at the term and say the definition out loud. Tap the card to flip it. If you got it, press <b>Got it</b>: the card leaves the pile. If not, press <b>Again</b>: it goes back into the pile and returns in a few cards. The round ends when every card is a "Got it".</div>
  <h3 style="margin-top:18px">1. Choose lectures</h3>
  <div class="row" id="fl">${L.map(l=>`<button class="chipb" data-l="${l.id}" aria-pressed="${sel.includes(l.id)}">L${l.num} ${esc(l.title.split(' ')[0].replace(/,$/,''))}</button>`).join('')}${FC.WHO?`<button class="chipb" data-l="WHO" aria-pressed="${sel.includes('WHO')}">People: who made what</button>`:''}</div>
  <div class="row" style="margin-top:8px"><button class="btn mini" id="fa">Select all</button><button class="btn mini" id="fn">Clear</button></div>
  <h3 style="margin-top:18px">2. Choose cards and order</h3>
  <div class="ctl"><label>Which cards <select id="fw"><option value="all">All ${pool.length} cards</option><option value="again">Only ones I marked Again (${cnt.a})</option><option value="new">Only new ones (${cnt.n})</option><option value="notknown">Everything except Got it (${cnt.a+cnt.n})</option></select></label>
  <label>Order <select id="fo"><option value="lecture">By lecture, in order</option><option value="shuffle">Shuffled</option><option value="weak">Weakest first (Again, then new, then known)</option></select></label>
  <label>Show first <select id="fd"><option value="td">Term, then definition</option><option value="dt">Definition, then term</option></select></label></div>
  <div class="row"><button class="btn pri" id="fs" ${pool.length?'':'disabled'}>Start</button><span class="note">Your record: ${cnt.k} got it · ${cnt.a} again · ${cnt.n} new</span></div></section>
  <section class="plate" id="body"><p class="note">Pick lectures above and press Start. Or browse the list:</p>${browse(pool)}</section>`;
  $('#fo').value=S.ford; $('#fd').value=S.fdir;
  document.querySelectorAll('#fl [data-l]').forEach(b=>b.onclick=()=>{const id=b.dataset.l;S.fsel=sel.includes(id)?sel.filter(x=>x!==id):sel.concat(id).sort((a,b)=>ids.indexOf(a)-ids.indexOf(b));save();cards()});
  $('#fa').onclick=()=>{S.fsel=ids.slice();save();cards()}; $('#fn').onclick=()=>{S.fsel=[];save();cards()};
  $('#fo').onchange=()=>{S.ford=$('#fo').value;save()}; $('#fd').onchange=()=>{S.fdir=$('#fd').value;save()};
  $('#fs').onclick=()=>{
    const w=$('#fw').value; let list=pool.filter(c=>w==='all'||(w==='again'&&st(c)===0)||(w==='new'&&st(c)===undefined)||(w==='notknown'&&st(c)!==1));
    if(!list.length){$('#body').innerHTML='<p>No cards match that choice. Pick "All".</p>';return}
    if(S.ford==='shuffle') list=shuf(list);
    if(S.ford==='weak'){const r=c=>st(c)===0?0:st(c)===undefined?1:2;list=shuf(list).sort((a,b)=>r(a)-r(b))}
    deck={q:list,total:list.length,done:0,again:0,flipped:false,lecs:sel.map(x=>x==='WHO'?'People':'L'+x.slice(1)).join(', ')};
    drawCard(); $('#body').scrollIntoView();
  };
}
function browse(pool){
  if(!pool.length) return '<p>No lectures selected.</p>';
  return `<div class="scroll"><table class="t stack"><tr><th>Lecture</th><th>Term</th><th>Definition</th></tr>${pool.map(c=>`<tr><td>${c.lec==="WHO"?"People":"L"+c.lec.slice(1)}</td><td><b>${esc(c.t)}</b></td><td>${esc(c.d)}</td></tr>`).join('')}</table></div>`;
}
function drawCard(){
  const b=$('#body'); if(!deck) return;
  if(!deck.q.length){
    b.innerHTML=`<div class="score">Done</div><p class="sub">${deck.total} cards cleared (${deck.lecs}). You pressed Again ${deck.again} time${deck.again===1?'':'s'}.</p><div class="row"><button class="btn pri" id="fr">Go again</button><button class="btn" id="fb">Change lectures</button></div>`;
    $('#fr').onclick=()=>$('#fs').click(); $('#fb').onclick=()=>{deck=null;window.scrollTo(0,0)}; header(); return;
  }
  const c=deck.q[0], td=S.fdir!=='dt';
  const front=td?c.t:c.d, back=td?c.d:c.t;
  b.innerHTML=`<div class="qhead"><span>${esc(deck.lecs)} · ${deck.done} of ${deck.total} cleared · ${deck.q.length} left in pile</span><span>${c.lec==="WHO"?"People":"L"+c.lec.slice(1)}</span></div>
  <div class="prog"><b style="width:${deck.done/deck.total*100}%"></b></div>
  <button class="flash ${deck.flipped?'on':''}" id="fc" aria-label="Flashcard, tap to flip">
    <span class="side">${td?'Term':'Definition'}</span><span class="front">${esc(front)}</span>
    ${deck.flipped?`<span class="divider"></span><span class="side">${td?'Definition':'Term'}</span><span class="back">${esc(back)}</span>`:'<span class="hint">Tap to flip (or press Space)</span>'}
  </button>
  <div class="row fcbtns" style="margin-top:14px">${deck.flipped?'<button class="btn again" id="fag">Again <span class="note">(1)</span></button><button class="btn got" id="fgo">Got it <span class="note">(2)</span></button>':'<button class="btn pri" id="ffl">Show answer</button>'}<button class="btn" id="fq" style="margin-left:auto">End round</button></div>`;
  $('#fc').onclick=flip; if($('#ffl')) $('#ffl').onclick=flip;
  if($('#fag')) $('#fag').onclick=()=>rate(0); if($('#fgo')) $('#fgo').onclick=()=>rate(1);
  $('#fq').onclick=()=>{deck.q=[];drawCard()};
}
function flip(){if(!deck)return;deck.flipped=!deck.flipped;drawCard()}
function rate(v){
  if(!deck||!deck.flipped) return; const c=deck.q.shift(); S.f[c.id]=v; save();
  if(v===1) deck.done++; else {deck.again++; deck.q.splice(Math.min(3,deck.q.length),0,c)}
  deck.flipped=false; drawCard();
}
document.addEventListener('keydown',e=>{
  if(view.r!=='cards'||!deck||!deck.q.length) return; if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if(e.key===' '||e.key==='Enter'){e.preventDefault();flip()}
  else if(e.key==='1'){e.preventDefault();rate(0)} else if(e.key==='2'){e.preventDefault();rate(1)}
});

/* ---------- MISSES ---------- */
function misses(){
  const items=[]; L.forEach(l=>l.mcq.forEach((_,i)=>{if((S.m[qid(l.id,i)]||{}).last===0)items.push({l,i})}));
  const saMiss=[]; L.forEach(l=>l.sa.forEach((s,i)=>{if(S.s[qid(l.id,i)]===0)saMiss.push([l,s])}));
  const dMiss=D.filter(d=>S.d[d.id]!==undefined&&S.d[d.id]<1);
  $('#main').innerHTML=`<section class="plate"><div class="head"><div class="num">${items.length}</div><div><h1>Your misses</h1><p class="sub">MCQs you got wrong on your latest attempt, short answers marked "not yet", and diagrams below 100%. Clear this list before Tuesday.</p></div></div>
  <div class="row" style="margin-top:14px">${items.length?'<button class="btn pri" id="dr">Drill all missed MCQs</button>':''}<button class="btn" id="rs">Reset all progress</button></div></section>
  <section class="plate" id="body">${items.length?`<h2>Missed MCQs</h2>${items.map(({l,i})=>`<div class="exp"><b>L${l.num}:</b> ${esc(l.mcq[i][0])}<br><span class="verdict ok">Answer:</span> ${esc(l.mcq[i][1])}</div>`).join('')}`:'<p>No missed MCQs yet. Answer some questions first, or you are clean.</p>'}
  ${saMiss.length?`<h2 style="margin-top:20px">Short answers to redo</h2>${saMiss.map(([l,s])=>`<div class="exp"><b>L${l.num}:</b> ${esc(s[0])}<br><span class="note">${esc(s[1])}</span></div>`).join('')}`:''}
  ${dMiss.length?`<h2 style="margin-top:20px">Diagrams under 100%</h2><div class="row">${dMiss.map(d=>`<button class="btn" data-gd="${d.id}">${esc(d.title)} (${Math.round(S.d[d.id]*100)}%)</button>`).join('')}</div>`:''}</section>`;
  if($('#dr')) $('#dr').onclick=()=>{run=mkRun(shuf(items),{title:'Missed questions'});$('#body').innerHTML='<div id="qz"></div>';showQ()};
  $('#rs').onclick=()=>{const b=$('#rs');if(b.dataset.c){S={m:{},d:{},s:{},f:{},v:{},fsel:null,ford:'lecture',fdir:'td',theme:S.theme};save();misses()}else{b.dataset.c=1;b.textContent='Tap again to erase everything'}};
  document.querySelectorAll('[data-gd]').forEach(x=>x.onclick=()=>{const d=D.find(q=>q.id===x.dataset.gd);view.diag[d.lec]=d.id;view.mode[d.lec]='diag';location.hash='l'+d.lec.slice(1)});
}

route();
function world(){
  $('#main').innerHTML=`<section class="plate"><h1 style="margin-top:0">HSC200 World</h1><p class="sub">A third-person open world with every lecture as a district. Click inside to lock the mouse; WASD to move.</p><div id="wld"><p class="note">Loading the engine...</p></div></section>`;
  import('./world.js').then(m=>m.mount(document.getElementById('wld'))).catch(e=>{console.error(e);document.getElementById('wld').innerHTML='<p class="note">The world could not load in this browser (it needs WebGL 2).</p>'});
}
}
