// Mixing state, HUD, staff swing and casting.
/* ---------- mixing state & HUD ---------- */
let mix=[];
const els=$('#els');
els.innerHTML=ORDER.map(e=>`<button type="button" data-e="${e}" id="eb-${e}"><span class="dot" style="background:${EL[e].css}"></span>${EL[e].name} <kbd>${EL[e].k}</kbd><span class="pts" id="pts-${e}"></span></button>`).join('')+'<button type="button" id="clr">Clear <kbd>X</kbd></button><button type="button" id="castb">Cast</button><button type="button" id="endb">End turn <kbd>F</kbd></button>';
els.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.e)load(b.dataset.e);else if(b.id==='clr')clearMix();else if(b.id==='castb')cast();canvas.focus()});
function lacking(m){const c={};m.forEach(e=>c[e]=(c[e]||0)+1);for(const e in c)if(c[e]>P.el[e])return {e,n:c[e]};return null}
function load(e){
  if(P.choosing)return;
  if(!P.el[e]){toast(`${EL[e].name} is locked<small>Put a level-up point into ${EL[e].name} to learn it</small>`);sfx('fizz');return}
  if(mix.length>=4)mix=[];mix.push(e);sfx('pick');hud()}
function clearMix(){mix=[];hud()}
function hud(){
  [0,1,2,3].forEach(i=>$('#s'+i).innerHTML=mix[i]?`<span class="dot" style="background:${EL[mix[i]].css}"></span>`:'');
  const k=mix.length?mixKey(mix):null;
  $('#sname').textContent=!k?'Pick an element':known.has(k)?SPELLS[k].name:'Unknown mix…';
  const col=mix[0]?EL[mix[0]].c:0xffffff;gemMat.color.setHex(col);gemGlow.material.color.setHex(mix.length>1?EL[mix[mix.length-1]].c:col);
  ORDER.forEach(e=>{const n=P.el[e];$('#eb-'+e).classList.toggle('locked',!n);$('#pts-'+e).textContent=n?' '+'●'.repeat(Math.min(n,5)):' locked'});
  {const need=lacking(mix);if(need)$('#sname').textContent=`Needs ${need.n} ${EL[need.e].name} points`}
  $('#gbtn').textContent=`Grimoire ${known.size}/${TOTAL}`;
  $('#glist').innerHTML=Object.keys(SPELLS).map(k=>{const on=known.has(k),es=k.split('+');
    return `<li class="${on?'':'no'}"><span>${on?SPELLS[k].name:'???'}${on&&SPELLS[k].form?`<small style="display:block;font-size:15px;opacity:.75">${describe(k)}</small>`:''}</span><span>${(on||es.length<2?es:es.map(()=>'?')).map(e=>`<span class="dot" style="background:${EL[e]?EL[e].css:'#555'}"></span>`).join(es.length<2?'':'')}</span></li>`}).join('');
}
$('#gbtn').addEventListener('click',()=>$('#grim').classList.toggle('on'));
$('#dbgxp').addEventListener('click',()=>{gainXP(40);canvas.focus()});
let rstArm=0;$('#dbgrst').addEventListener('click',()=>{const b=$('#dbgrst');
  if(performance.now()-rstArm>3000){rstArm=performance.now();b.textContent='Click again to reset';setTimeout(()=>{if(performance.now()-rstArm>=2900)b.textContent='Reset progress'},3000);return}
  try{localStorage.removeItem(SAVE)}catch(e){}location.reload()});
let toastT=0;function toast(h){const t=$('#toast');t.innerHTML=h;t.classList.add('on');toastT=2.6}

function nearestFoe(max){let best=null,bd=max;for(const g of alive()){const d=g.pos.distanceTo(P.pos);if(d<bd){bd=d;best=g}}return best}
function swingStaff(){
  if(P.choosing||(B.state!=='field'&&B.state!=='player')||P.swing>0||P.cast>.15)return;
  const f=nearestFoe(4.5);if(f){const d=toward(P.pos,f.pos);P.face=Math.atan2(d.x,d.z)}
  P.swing=.55;sfx('whoosh');
  later(.3,()=>{
    const dir=new V(Math.sin(P.face),0,Math.cos(P.face));let hit=0;
    for(const g of alive()){const v=g.pos.clone().sub(P.pos).setY(0),d=v.length();
      if(d<=1.9+g.r&&v.normalize().dot(dir)>.35){hit++;hurt(g,Math.round(rnd(8,12)),'#ffffff');burst(gpos(g),0xfff0c0,12,3.5,.12);B.shake=.12}}
    const tip=P.pos.clone().addScaledVector(dir,1.6).setY(.3);
    puff(tip,hit?0xffffff:0xc8b89a,{n:hit?6:10,spd:2,up:1,life:.4,size:.08});sfx(hit?'hit':'slash');
  });
  if(B.state==='player')endPlayerTurn(false);
}
function cast(){
  if(P.choosing)return;
  if(!mix.length)return swingStaff();
  if(B.state!=='field'&&B.state!=='player')return;
  if(P.cast>.15||P.swing>0)return;
  {const need=lacking(mix);if(need){toast(`This mix needs ${need.n} points in ${EL[need.e].name}`);sfx('fizz');return}}
  const k=mixKey(mix),sp=SPELLS[k];
  if(P.mana<sp.cost){toast('Not enough mana');sfx('fizz');return}
  P.mana-=sp.cost;
  let dir=new V(Math.sin(P.face),0,Math.cos(P.face));
  let g=aimTarget(P.pos,dir,22,B.state==='field'?.7:1.5);
  if(!g&&B.state==='player')g=alive().sort((a,b)=>a.pos.distanceTo(P.pos)-b.pos.distanceTo(P.pos))[0];if(g){dir=toward(P.pos,g.pos);P.face=Math.atan2(dir.x,dir.z)}
  P.cast=.45;wiz.rotation.y=P.face;wiz.updateMatrixWorld(true);
  const at=P.pos.clone().addScaledVector(dir,.7);at.y=1.3;
  (CAST[k]||((o)=>bigCast(k,o)))({at,dir});
  puff(at,EL[mix[0]].c,{n:10,spd:2.5,life:.4});lightAt(at,EL[mix[0]].c,2.5);
  [...new Set(mix)].forEach(e=>sfx(e));if(mix.length>2){sfx('boom');B.shake=.2}
  if(B.state==='player')endPlayerTurn(false);
  if(!known.has(k)){known.add(k);toast(`New spell: ${sp.name}<small>${known.size} of ${TOTAL} in your grimoire</small>`);sfx('discover');hud()}
}

