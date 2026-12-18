// Levels, EXP, level-up rewards, saving, victory and defeat.
P.lv=1;P.xp=0;P.need=10;P.mmax=100;P.hpPts=0;P.mpPts=0;P.el={fire:0,ice:0,lightning:0,wind:0};P.pending=0;P.choosing=false;
// Free starting points: a new game (and any older save that never got them) opens with START_PTS element points to place.
const START_PTS=2;P.startPts=START_PTS;
const SAVE='spellcrafting-progress-v2';
function save(){try{localStorage.setItem(SAVE,JSON.stringify({lv:P.lv,xp:P.xp,need:P.need,hpPts:P.hpPts,mpPts:P.mpPts,el:P.el,pending:P.pending,startPts:P.startPts,xpScale:2,known:[...known],bossDown:!!P.bossDown}))}catch(e){}}
try{const sv=JSON.parse(localStorage.getItem(SAVE)||'null');if(sv&&sv.lv>0){Object.assign(P,{lv:sv.lv,xp:sv.xp,need:sv.need,hpPts:sv.hpPts||0,mpPts:sv.mpPts||0,pending:sv.pending||0,startPts:sv.startPts==null?START_PTS:sv.startPts,bossDown:!!sv.bossDown});Object.assign(P.el,sv.el||{});if(sv.xpScale!==2){P.need=Math.max(10,Math.round(P.need*.2));P.xp=Math.min(P.need-1,Math.round(P.xp*.2))}(sv.known||[]).forEach(k=>known.add(k))}}catch(e){}
P.max=100+P.hpPts*10;P.hp=P.max;P.mmax=100+P.mpPts*10;P.mana=P.mmax;
let rStep=0;
function openReward(){
  P.choosing=true;const r=$('#reward');r.classList.add('on');$('#lvup').classList.remove('on');
  const start=P.startPts>0;if(start)rStep=1;
  if(start){$('#rtitle').textContent='Choose your magic';$('#rstep').textContent=`Free point ${START_PTS-P.startPts+1} of ${START_PTS} · Put it into any element (both in one unlocks its double)`}
  if(rStep===0){$('#rtitle').textContent=`Level ${P.lv - P.pending + 1} reward`;$('#rstep').textContent='Step 1 of 2 · Strengthen your body or your magic';
    $('#ropts').innerHTML=`<button type="button" data-r="0"><b>Health</b><small>+10 max HP (${P.max} → ${P.max+10})</small><kbd>1</kbd></button><button type="button" data-r="1"><b>Mana</b><small>+10 max MP (${P.mmax} → ${P.mmax+10})</small><kbd>2</kbd></button>`}
  else{if(!start)$('#rstep').textContent='Step 2 of 2 · Put a point into an element';
    $('#ropts').innerHTML=ORDER.map((e,i)=>{const n=P.el[e];const what=n<4?(n===0?'Learn ':'Unlock ')+SPELLS[Array(n+1).fill(e).join('+')].name+(n?' and more mixes':''):'Point saved for later';
      return `<button type="button" data-r="${i}" style="border-color:${EL[e].css}"><b><span class="dot" style="background:${EL[e].css}"></span>${EL[e].name}</b><small>${what}${n?` · ${n} pt${n>1?'s':''}`:''}</small><kbd>${i+1}</kbd></button>`}).join('')}
  setTimeout(()=>{const b=$('#ropts button');b&&b.focus()},50);
}
function pickReward(i){
  if(!P.choosing)return;
  if(rStep===0){if(i>1)return;if(i===0){P.hpPts++;P.max+=10;P.hp+=10;floatText('+10 max HP',P.pos,'#ff8a7a')}else{P.mpPts++;P.mmax+=10;P.mana+=10;floatText('+10 max MP',P.pos,'#7fb0ff')}sfx('pick');rStep=1;save();return openReward()}
  const e=ORDER[i];if(!e)return;P.el[e]++;sfx('shine');
  if(P.el[e]===1){known.add(e);toast(`You learned ${SPELLS[e].name}!<small>Press ${EL[e].k} to load ${EL[e].name}, then cast</small>`)}
  else if(P.el[e]<=4)toast(`${SPELLS[Array(P.el[e]).fill(e).join('+')].name} unlocked!<small>Load ${EL[e].name} ${P.el[e]} times, or mix it with others</small>`);
  else toast(`${EL[e].name} point saved<small>More uses for it are coming</small>`);
  burst(P.pos.clone().setY(1.2),EL[e].c,20,3,.12);
  if(P.startPts>0)P.startPts--;else P.pending--;rStep=0;save();hud();
  if(P.startPts>0||P.pending>0)return openReward();
  P.choosing=false;$('#reward').classList.remove('on');canvas.focus();
}
$('#ropts').addEventListener('click',e=>{const b=e.target.closest('button');if(b)pickReward(+b.dataset.r)});
function xpHud(){$('#lv').textContent=P.lv;$('#xpt').textContent=P.xp+'/'+P.need;$('#xpb').style.width=Math.min(100,P.xp/P.need*100)+'%'}
function gainXP(n){
  P.xp+=n;let ups=0;
  while(P.xp>=P.need){P.xp-=P.need;P.need=Math.round(P.need*1.25);P.lv++;ups++;P.pending++}
  floatText('+'+n+' EXP',P.pos,'#ffe68a');xpHud();
  save();
  if(ups){const el=$('#lvup');el.innerHTML=`Level up!<small>You are now level ${P.lv} · next level at ${P.need} EXP</small>`;el.classList.add('on');setTimeout(()=>el.classList.remove('on'),2600);
    sfx('discover');later(.25,()=>sfx('shine'));
    for(let i=0;i<40;i++){const a=i/40*TAU;puff(P.pos.clone().add(new V(Math.cos(a)*.8,.2,Math.sin(a)*.8)),i%2?0xffe68a:0xffffff,{n:1,spd:.6,up:4,life:1.1,size:.1})}
    lightAt(P.pos,0xffe68a,5);later(1.6,()=>{if(!P.choosing)openReward()})}
}
xpHud();hud();bossVis();if(P.pending>0||P.startPts>0){const go=$('#go');if(go)go.addEventListener('click',()=>later(.5,openReward));else later(1,openReward)}
function victory(){
  if(B.state==='over'||B.state==='field')return;
  B.state='over';B.wins++;banner('');ringObj.visible=false;$('#endb').style.display='none';$('#wins').textContent='Battles won: '+B.wins;
  const xp=B.boss?TYPES.sledge.xp:5*(B.count||1);
  if(B.boss){P.bossDown=true;save()}
  toast(`${B.boss?'Sledge is defeated!':'Victory!'}<small>+${xp} EXP · +20 HP · full mana</small>`);sfx('discover');
  P.hp=Math.min(P.max,P.hp+20);P.mana=P.mmax;
  later(.9,()=>gainXP(xp));
  later(2,()=>wipe(endBattle));
}
function defeat(){
  B.state='over';banner('');toast('You collapsed…<small>You wake up back at the stone circle</small>');sfx('fizz');
  later(2.2,()=>wipe(()=>{endBattle();if(CAVE.on)leaveCaveState();P.pos.set(0,0,3);P.hp=P.max;P.mana=P.mmax}));
}
function endBattle(){
  clearGolems();ringObj.visible=false;$('#endb').style.display='none';banner('');
  for(const a of areas)if(a.obj)scene.remove(a.obj);areas.length=0;
  B.state='field';B.dodge=false;danger.visible=false;danger2.visible=false;dRing.visible=false;dArc.visible=false;B.walked=0;B.next=rnd(22,40);B.boss=false;bossVis();
}
$('#endb').addEventListener('click',()=>{if(B.state==='player')endPlayerTurn(true);canvas.focus()});

