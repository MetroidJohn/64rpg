// Encounters, turn-based battle, dodging and creature attacks.
/* ---------- encounters & turn-based battle ---------- */
const B={state:'field',walked:0,next:rnd(18,34),ring:new V(),R:3.5,t:0,queue:[],turn:0,wins:0,zoom:0,shake:0};
P.hp=P.max=100;
const ringObj=mesh(new THREE.RingGeometry(3.3,3.55,40).rotateX(-Math.PI/2),basic(0xffcc4d,{transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}),0,.05,0);
ringObj.add(mesh(new THREE.CircleGeometry(3.3,40).rotateX(-Math.PI/2),basic(0xffcc4d,{transparent:true,opacity:.1,blending:THREE.AdditiveBlending,depthWrite:false}),0,-.01,0));
ringObj.visible=false;scene.add(ringObj);
const danger=new THREE.Group();danger.visible=false;scene.add(danger);
danger.add(mesh(new THREE.RingGeometry(.9,1,36).rotateX(-Math.PI/2),basic(0xff1a1a,{transparent:true,opacity:.95,depthWrite:false})));
const dFill=mesh(new THREE.CircleGeometry(1,36).rotateX(-Math.PI/2),basic(0xd01010,{transparent:true,opacity:.45,depthWrite:false}),0,-.01,0);danger.add(dFill);
const danger2=danger.clone();danger2.visible=false;scene.add(danger2);
const dRing=new THREE.Group();dRing.visible=false;scene.add(dRing);
const RIN=2.2,ROUT=5.4;
dRing.add(mesh(new THREE.RingGeometry(RIN,ROUT,48).rotateX(-Math.PI/2),basic(0xd01010,{transparent:true,opacity:.4,depthWrite:false})));
[RIN,ROUT].forEach(r=>dRing.add(mesh(new THREE.RingGeometry(r-.1,r,48).rotateX(-Math.PI/2),basic(0xff1a1a,{transparent:true,opacity:.95,depthWrite:false}),0,.01,0)));
/* wide wedge in front of Sledge for his arc swing; dArc.rotation.y = the way he faces */
const ARC_R=4.4,ARC_HALF=1.9;
const dArc=new THREE.Group();dArc.visible=false;scene.add(dArc);
const arcFill=mesh(new THREE.RingGeometry(.01,1,40,1,-Math.PI/2-ARC_HALF,2*ARC_HALF).rotateX(-Math.PI/2),basic(0xd01010,{transparent:true,opacity:.42,depthWrite:false}));dArc.add(arcFill);
dArc.add(mesh(new THREE.RingGeometry(ARC_R-.12,ARC_R,40,1,-Math.PI/2-ARC_HALF,2*ARC_HALF).rotateX(-Math.PI/2),basic(0xff1a1a,{transparent:true,opacity:.95,depthWrite:false}),0,.01,0));
[-1,1].forEach(sd=>dArc.add(mesh(new THREE.RingGeometry(.01,ARC_R,1,1,-Math.PI/2+sd*ARC_HALF-.014,.028).rotateX(-Math.PI/2),basic(0xff1a1a,{transparent:true,opacity:.95,depthWrite:false}),0,.01,0)));
const banner=h=>{const b=$('#turn');b.innerHTML=h;b.style.display=h?'block':'none'};
function wipe(fn){const w=$('#wipe');w.classList.add('on');setTimeout(()=>{fn();w.classList.remove('on')},450)}
function startBattle(){
  if(B.state!=='field')return;
  B.state='intro';sfx('encounter');
  wipe(()=>{
    clearGolems();flattenAt(P.pos.x,P.pos.z);
    const n=1+(Math.random()*3|0);B.count=n;const fwd=new V(Math.sin(P.face),0,Math.cos(P.face));
    for(let i=0;i<n;i++){const d=fwd.clone().applyAxisAngle(new V(0,1,0),(i-(n-1)/2)*.6);const pos=P.pos.clone().addScaledVector(d,rnd(6.5,8.5));collide(pos,1);if(CAVE.on)caveSpawn(pos,i);
      const ty=B.forceType||(CAVE.on?CAVE_TYPES:['moth','cat','sapling','orc'])[Math.random()*(CAVE.on?CAVE_TYPES.length:4)|0];const g=spawnGolem(ty,pos);g.face=Math.atan2(-d.x,-d.z);burst(pos.clone().setY(.6),0xc9b6ff,14,3)}
    cam.yaw=P.face+Math.PI;B.turn=0;
    toast(n===1?'A creature ambushes you!':n+' creatures ambush you!');
    later(1.2,playerTurn);
  });
}
const AGGRO=5.5;
const SL={...buildSledge(),t:0,mt:0,mode:null,walking:false,overworld:true,seed:0,face:0};
SL.o.position.copy(BOSS_AT);scene.add(SL.o);
const aggro=new THREE.Group();place(aggro,BOSS_AT.x,BOSS_AT.z,.06);
aggro.add(mesh(new THREE.CircleGeometry(AGGRO,40).rotateX(-Math.PI/2),basic(0x4da6ff,{transparent:true,opacity:.16,depthWrite:false})));
aggro.add(mesh(new THREE.RingGeometry(AGGRO-.12,AGGRO,48).rotateX(-Math.PI/2),basic(0x6fc0ff,{transparent:true,opacity:.6,depthWrite:false}),0,.01,0));
const trophy=makeHammer();trophy.rotation.set(Math.PI-.15,.6,.1);trophy.visible=false;place(trophy,BOSS_AT.x,BOSS_AT.z,1.45);
function bossVis(){const up=!P.bossDown&&B.state==='field';SL.o.visible=up;aggro.visible=up;trophy.visible=!!P.bossDown}
function startBoss(){
  if(B.state!=='field'||P.bossDown)return;
  B.state='intro';sfx('encounter');later(.25,()=>sfx('slam'));
  wipe(()=>{
    clearGolems();flattenAt(BOSS_AT.x,BOSS_AT.z);B.boss=true;B.count=1;
    const d=P.pos.clone().sub(BOSS_AT).setY(0);if(d.lengthSq()<.01)d.set(0,0,1);d.setLength(Math.max(d.length(),6.5));P.pos.copy(BOSS_AT).add(d);
    const g=spawnGolem('sledge',BOSS_AT);g.face=Math.atan2(d.x,d.z);SL.o.visible=false;aggro.visible=false;
    P.face=Math.atan2(-d.x,-d.z);cam.yaw=P.face+Math.PI;B.turn=0;
    toast('Sledge blocks your path!<small>Boss battle</small>');
    later(1.4,playerTurn);
  });
}
function playerTurn(){
  if(B.state==='field'||B.state==='over')return;
  if(!alive().length)return victory();
  B.turn++;B.state='player';B.ring.copy(P.pos);ringObj.position.copy(P.pos);ringObj.position.y=.07;ringObj.visible=true;
  if(B.turn>1)P.mana=Math.min(P.mmax,P.mana+20);
  banner('<b>Your turn</b> · move inside the ring, then attack once');
  $('#endb').style.display='flex';
}
function endPlayerTurn(waited){
  ringObj.visible=false;$('#endb').style.display='none';banner('');
  B.state='resolve';B.t=0;
  if(waited){P.mana=Math.min(P.mmax,P.mana+10);floatText('Rest +10 MP',P.pos,'#7fb0ff');B.t=.9}
}
function enemyPhase(){
  if(!alive().length)return victory();
  B.state='enemy';B.queue=alive().slice();nextEnemy();
}
function startDodge(c,R,wu,txt){B.dz={c,R,t:0,wu};B.dodge=true;B.ring.copy(P.pos);ringObj.position.set(P.pos.x,.07,P.pos.z);ringObj.visible=true;danger.position.set(c.x,.08,c.z);danger.scale.setScalar(R);danger.visible=true;banner(txt)}
function endDodge(){B.dodge=false;danger.visible=false;danger2.visible=false;dRing.visible=false;dArc.visible=false;ringObj.visible=false}
function hitPlayer(c,R,dmg){
  if(B.state!=='enemy')return;
  if(P.pos.distanceTo(c)<R+.35){const d=Math.round(rnd(dmg[0],dmg[1]));P.hp=Math.max(0,P.hp-d);P.hurt=.25;floatText(d,P.pos,'#ff5a5a');sfx('hit');burst(P.pos.clone().setY(1),0xff5a5a,8,3)}
  else{floatText('Dodged!',P.pos,'#9cffb0');sfx('pick')}
}
const okG=g=>!g.dead&&B.state==='enemy';
const ATTACK={
  moth(g){
    const c=P.pos.clone().setY(0),R=1.7,wu=.9,fl=.65;
    startDodge(c,R,wu+fl,`<b>${g.T.name}</b> gathers powder! Dodge out of the red circle`);
    setMode(g,'windup');sfx('windup');
    later(wu,()=>{
      if(!okG(g)){endDodge();return nextEnemy()}
      setMode(g,'cast');sfx('steam');
      const from=g.pos.clone().setY(g.rig.position.y);
      const ball=new THREE.Group();ball.add(mesh(flat(new THREE.IcosahedronGeometry(.28,0)),basic(0xc48aff,{transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false})));
      area({pos:from.clone(),r:0,life:fl,every:99,obj:ball,onUpdate:a=>{const k=Math.min(1,a.t/fl);a.pos.lerpVectors(from,c,k);a.pos.y=from.y*(1-k)+Math.sin(k*Math.PI)*1.6;ball.rotation.y+=.3;puff(a.pos,k>.5?0xfff0c0:0xd9a8ff,{n:2,spd:.5,life:.5,size:.1})}});
      later(fl,()=>{
        endDodge();B.shake=.2;sfx('slam');
        for(let i=0;i<34;i++){const a=rnd(0,TAU),r=rnd(0,R);puff(c.clone().add(new V(Math.cos(a)*r,.2,Math.sin(a)*r)),i%2?0xd9a8ff:0xfff0c0,{n:1,spd:.9,up:1.3,life:1,size:.18})}
        hitPlayer(c,R,g.T.dmg);setMode(g,null);later(.8,nextEnemy);
      });
    });
  },
  sap(g){
    /* 8 consecutive seed spits; each re-aims a small red circle at the player, dodge ring stays put */
    const R=.95,inhale=.6,aim=.18,fl=.16,N=8;
    let c=P.pos.clone().setY(0);
    startDodge(c,R,inhale+fl,`<b>${g.T.name}</b> fills every mouth with seeds… dodge 8 spits!`);
    setMode(g,'inhale');sfx('windup');
    const shot=i=>{
      if(!okG(g)){endDodge();return nextEnemy()}
      g.hi=i%g.heads.length;setMode(g,'spit');sfx('spit');banner(`<b>${g.T.name}</b> spits! Seed ${i+1} of ${N}`);
      const from=new V();g.heads[g.hi].head.getWorldPosition(from);from.y+=.05;const to=c.clone();
      const seed=new THREE.Group();const sm=mesh(flat(new THREE.IcosahedronGeometry(.12,0)),lam(0xa8743a));sm.scale.set(.75,.75,1.2);seed.add(sm);
      area({pos:from.clone(),r:0,life:fl,every:99,obj:seed,onUpdate:a=>{const k=Math.min(1,a.t/fl);a.pos.lerpVectors(from,to,k);a.pos.y=from.y*(1-k)+Math.sin(k*Math.PI)*.7;seed.rotation.x+=.5;if(Math.random()<.5)puff(a.pos,0xcff4ff,{n:1,spd:.2,g:5,life:.3,size:.04})}});
      for(let j=0;j<4;j++)puff(from,0xcff4ff,{n:1,spd:1.2,g:6,life:.4,size:.05});
      later(fl,()=>{
        danger.visible=false;B.shake=.06;
        burst(to.clone().setY(.15),0x8a5a2a,8,2.2,.08);
        hitPlayer(to,R,g.T.dmg);
        if(P.hp<=0){endDodge();setMode(g,null);return later(.5,nextEnemy)}
        if(i<N-1)later(.04,()=>{
          if(!okG(g)){endDodge();return nextEnemy()}
          c=P.pos.clone().setY(0);
          B.dz={c,R,t:0,wu:aim+fl};danger.position.set(c.x,.08,c.z);danger.scale.setScalar(R);danger.visible=true;
          later(aim,()=>shot(i+1));
        });
        else later(.6,()=>{endDodge();setMode(g,null);nextEnemy()});
      });
    };
    later(inhale,()=>shot(0));
  },
  cat(g){
    const R=1.4,lick=1.4,glim=.5,win=.7;
    let c=P.pos.clone().setY(0);
    startDodge(c,R,lick+glim,`<b>${g.T.name}</b> licks its paw… dodge out of the red circle!`);
    setMode(g,'lick');sfx('lick');later(.45,()=>sfx('lick'));later(.9,()=>sfx('lick'));
    later(lick,()=>{if(okG(g)){setMode(g,'glimmer');sfx('shine');banner(`<b>${g.T.name}</b>'s paw glimmers! Swipe 1 of 3`)}});
    const swipe=i=>{
      if(!okG(g)){endDodge();return nextEnemy()}
      danger.visible=false;setMode(g,'swipe');B.shake=.15;sfx('slash');
      const f=c.clone().sub(g.pos).setY(0).normalize(),sd=new V(f.z,0,-f.x);
      for(let j=0;j<9;j++){const q=(j/8-.5)*2;puff(c.clone().addScaledVector(sd,q*R*.7).add(new V(0,.6+q*(i%2?.4:-.4),0)),0xffffff,{n:1,spd:.3,life:.25,size:.09})}
      hitPlayer(c,R,g.T.dmg);
      if(i<2)later(.3,()=>{
        if(!okG(g)){endDodge();return nextEnemy()}
        c=P.pos.clone().setY(0);
        const back=g.pos.clone().sub(c).setY(0);if(back.lengthSq()<.01)back.set(0,0,1);back.normalize();
        g.from.copy(g.pos);g.to.copy(c).addScaledVector(back,g.r+.85);g.moveT=g.moveD=.22;
        B.dz={c,R,t:0,wu:win};danger.position.set(c.x,.08,c.z);danger.scale.setScalar(R);danger.visible=true;
        setMode(g,'glimmer');sfx('shine');banner(`<b>${g.T.name}</b> re-aims! Swipe ${i+2} of 3`);
        later(win,()=>swipe(i+1));
      });
      else later(.6,()=>{endDodge();setMode(g,null);nextEnemy()});
    };
    later(lick+glim,()=>swipe(0));
  }
};

function nextEnemy(){
  if(B.state!=='enemy')return;
  if(P.hp<=0)return defeat();
  const g=B.queue.shift();
  if(!g)return later(.3,playerTurn);
  if(g.dead)return nextEnemy();
  banner(`<b>${g.T.name}</b>'s turn`);
  if(g.T.boss){if(g.stun>0){g.stun=0;floatText('Shrugs off the stun!',g.pos,'#ffe14d')}return later(.3,()=>bossTurn(g))}
  if(g.stun>0){g.stun=0;floatText('Stunned!',g.pos,'#ffe14d');return later(.8,nextEnemy)}
  const to=P.pos.clone().sub(g.pos).setY(0),dist=to.length(),reach=g.r+.9,sf=g.slow>0?.5:1;
  if(g.slow>0)floatText('Slowed',g.pos,'#bff0ff');
  let move;
  if(g.T.ranged)move=dist>7?Math.min(dist-5.5,g.T.move*sf):dist<3.5?-Math.min(5.5-dist,g.T.move*sf):0;
  else move=Math.min(Math.max(0,dist-reach),g.T.move*sf);
  g.from.copy(g.pos);g.to.copy(g.pos).addScaledVector(to.normalize(),move);
  const dur=Math.abs(move)>.1?(g.T.ranged?.35+Math.abs(move)*.16:.25+Math.abs(move)*.05):0;g.moveT=dur;g.moveD=dur||1;
  later(dur+.15,()=>{
    if(!okG(g))return nextEnemy();
    const d=g.pos.distanceTo(P.pos);
    if(g.T.range?d<=g.T.range:g.T.ranged?d<=9:d<=reach+.5)ATTACK[g.T.atk||(g.T.ranged?'moth':'cat')](g);
    else later(.4,nextEnemy);
  });
}
