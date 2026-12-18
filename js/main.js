// Main loop. Runs last.
/* ---------- main loop ---------- */
const clock=new THREE.Clock();
const tmp=new V();
function angLerp(a,b,t){let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return a+d*t}
function project(pos){tmp.copy(pos).project(camera);return{x:(tmp.x+1)/2*innerWidth,y:(1-tmp.y)/2*innerHeight,ok:tmp.z<1}}

function step(dt){
  const t=clock.elapsedTime;
  terrainStep(dt,B.state!=='field');landmarkStep(t,dt);caveGuardStep(t,dt);
  /* player */
  if(keys.KeyQ)cam.yaw+=dt*2.2;if(keys.KeyE)cam.yaw-=dt*2.2;
  let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x;
  let iz=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-stick.y;
  const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
  const fwd=new V(-Math.sin(cam.yaw),0,-Math.cos(cam.yaw)),right=new V(Math.cos(cam.yaw),0,-Math.sin(cam.yaw));
  const mv=fwd.multiplyScalar(iz).addScaledVector(right,ix);
  const canMove=B.state==='field'||B.state==='player'||(B.state==='enemy'&&B.dodge);
  const moving=canMove&&mv.lengthSq()>.01;
  if(moving){const sp=P.spd*(P.cast>0?.45:1);P.pos.addScaledVector(mv,sp*dt);if(P.cast<=0)P.face=angLerp(P.face,Math.atan2(mv.x,mv.z),Math.min(1,dt*12));P.walk+=dt*9*Math.min(1,mv.length());
    if(stick.id!==null)cam.yaw=angLerp(cam.yaw,P.face+Math.PI,dt*1.2)}
  collide(P.pos,.45);
  for(const g of alive()){const d=P.pos.clone().sub(g.pos).setY(0),m=g.r+.5;if(d.length()<m){d.setLength(m);P.pos.copy(g.pos).add(d)}}
  if(CAVE.on)caveCollide(P.pos,.45);else clampBound(P.pos,.9);
  if(B.state==='player'||(B.state==='enemy'&&B.dodge)){const d=P.pos.clone().sub(B.ring).setY(0);if(d.length()>B.R){d.setLength(B.R);P.pos.copy(B.ring).add(d)}}
  if(B.state==='field'){P.mana=Math.min(P.mmax,P.mana+dt*13);P.hp=Math.min(P.max,P.hp+dt*2);if(moving&&!P.choosing){B.walked+=P.spd*dt;if(!P.bossDown&&P.pos.distanceTo(BOSS_AT)<AGGRO+.3)startBoss();else if(B.walked>B.next&&P.pos.distanceTo(BOSS_AT)>AGGRO+3)startBattle()}}
  if(B.state==='resolve'){B.t+=dt;if(B.t>3.2||(B.t>1.1&&!projs.length&&!timers.length))enemyPhase()}
  if((B.state==='player'||B.state==='enemy'||B.state==='resolve')&&!alive().length)victory();
  P.hurt=Math.max(0,(P.hurt||0)-dt);robeM.color.setHex(P.hurt>0?0xff7070:0xffffff);
  ringObj.material.opacity=.6+Math.sin(t*5)*.25;
  if(danger2.visible)danger2.children[1].scale.copy(dFill.scale);
  if(dRing.visible){B.dz.t+=dt;const k=Math.min(1,B.dz.t/B.dz.wu);dRing.children[0].material.opacity=.15+.35*k+Math.sin(t*25)*.08;dRing.children[1].material.opacity=dRing.children[2].material.opacity=.65+Math.sin(t*25)*.35}
  if(dArc.visible){B.dz.t+=dt;const k=Math.max(.02,Math.min(1,B.dz.t/B.dz.wu));arcFill.scale.set(ARC_R*k,1,ARC_R*k);for(let i=1;i<dArc.children.length;i++)dArc.children[i].material.opacity=.65+Math.sin(t*25)*.35}
  if(danger.visible){B.dz.t+=dt;dFill.scale.setScalar(Math.max(.02,Math.min(1,B.dz.t/B.dz.wu)));danger.children[0].material.opacity=.65+Math.sin(t*25)*.35}P.cast=Math.max(0,P.cast-dt);
  wiz.position.copy(P.pos);wiz.rotation.y=P.face;
  const sw=moving?Math.sin(P.walk):0;
  wiz.position.y=gY(P.pos.x,P.pos.z)+(moving?Math.abs(Math.cos(P.walk))*.08:Math.sin(t*2)*.015);
  head.rotation.z=sw*.04;cape.rotation.x=moving?.16+Math.abs(sw)*.06:.03;hatTip.rotation.z=.75+sw*.08;
  armL.rotation.x=sw*.6;
  const c=P.cast>0?Math.sin(Math.min(1,(.45-P.cast)/.12)*Math.PI/2):0;
  armR.rotation.x=-sw*.5*(1-c)-1.5*c;armR.rotation.z=.18;
  staff.rotation.x=-armR.rotation.x+.12+.9*c;
  if(P.swing>0){P.swing=Math.max(0,P.swing-dt);const k=1-P.swing/.55;
    let ax,sx;
    if(k<.45){const q=k/.45;ax=-.3-2.6*q;sx=.12+(Math.PI*.82-.12)*Math.min(1,q*1.6)}
    else if(k<.65){const q=(k-.45)/.2;ax=-2.9+2.2*q*q;sx=Math.PI*.82}
    else{const q=(k-.65)/.35;ax=-.7+.4*q;sx=Math.PI*.82-(Math.PI*.82-.12)*q}
    armR.rotation.x=ax;armR.rotation.z=.18+(k>.45&&k<.7?-.25:0);staff.rotation.x=sx;
    wiz.rotation.y=P.face+(k<.45?-.25*k/.45:k<.65?-.25+.5*(k-.45)/.2:.25*(1-(k-.65)/.35));
    if(k>.45&&k<.7){gem.getWorldPosition(tmp);puff(tmp,0xfff0c0,{n:2,spd:.3,life:.25,size:.07})}}
  gem.rotation.y+=dt*3;gemGlow.rotation.y=-gem.rotation.y;gemGlow.scale.setScalar(.8+Math.sin(t*6)*.12+c*.3);
  if(mix.length&&Math.random()<dt*14){gem.getWorldPosition(tmp);puff(tmp,EL[mix[Math.random()*mix.length|0]].c,{n:1,spd:.4,up:1,life:.5,size:.06})}
  rune.rotation.y+=dt*.1;

  /* camera */
  const tgt=P.pos.clone().setY(1.2+gY(P.pos.x,P.pos.z));
  B.zoom+=((B.state==='field'?0:1)-B.zoom)*Math.min(1,dt*3);const cd=cam.dist+B.zoom*3,cp=cam.pitch+B.zoom*.2;
  camera.position.set(tgt.x+Math.sin(cam.yaw)*Math.cos(cp)*cd,tgt.y+Math.sin(cp)*cd,tgt.z+Math.cos(cam.yaw)*Math.cos(cp)*cd);
  camera.lookAt(tgt);
  if(B.shake>0){B.shake-=dt;camera.position.x+=rnd(-.15,.15);camera.position.y+=rnd(-.1,.1)}

  /* creatures */
  if(SL.o.visible){SL.t+=dt;const d=P.pos.clone().sub(BOSS_AT);if(d.length()<16&&!SL.lock)SL.face=angLerp(SL.face,Math.atan2(d.x,d.z),Math.min(1,dt*2));SL.o.rotation.y=SL.face;SL.o.position.y=gY(BOSS_AT.x,BOSS_AT.z);animSledge(SL,dt);
    aggro.children[1].material.opacity=.45+Math.sin(clock.elapsedTime*3)*.2;aggro.children[0].material.opacity=.12+Math.sin(clock.elapsedTime*3)*.05}
  for(const g of golems){
    if(g.dead){g.bar.style.display='none';continue}
    g.t+=dt;g.mt+=dt;g.stun=Math.max(0,g.stun-dt);g.slow=Math.max(0,g.slow-dt);g.flash=Math.max(0,g.flash-dt);
    if(g.burn>0){g.burn-=dt;g.burnAcc+=dt;if(Math.random()<dt*20)puff(gpos(g).add(new V(0,rnd(-.3,.4),0)),0xff7a2a,{n:1,spd:.5,up:2,life:.4,size:.1});if(g.burnAcc>=.5){g.burnAcc=0;hurt(g,2,'#ff9a40')}}
    if(g.dead)continue;
    if(g.stun>0&&Math.random()<dt*10)puff(g.pos.clone().setY(g.barY-.3),g.slow>0?0xbff0ff:0xffe14d,{n:1,spd:1.5,life:.3,size:.07});
    g.walking=false;
    if(g.moveT>0){g.moveT=Math.max(0,g.moveT-dt);g.pos.lerpVectors(g.from,g.to,1-g.moveT/g.moveD);const d=g.to.clone().sub(g.from);if(d.lengthSq()>.01&&!g.T.ranged)g.face=angLerp(g.face,Math.atan2(d.x,d.z),Math.min(1,dt*12));g.walking=true}
    if(g.T.ranged||!g.walking){const d=(B.dz&&g.mode?B.dz.c:P.pos).clone().sub(g.pos);g.face=angLerp(g.face,Math.atan2(d.x,d.z),Math.min(1,dt*5))}
    g.kb.set(0,0,0);
    collide(g.pos,g.r);if(CAVE.on)caveCollide(g.pos,Math.min(g.r,.9));else clampBound(g.pos,g.r+.3);
    g.o.position.copy(g.pos);g.o.position.y+=gY(g.pos.x,g.pos.z);g.o.rotation.y=g.face;
    g.T.anim(g,dt);
    if(g.stun>0)g.rig.rotation.z=Math.sin(g.t*30)*.06;
    const em=g.flash>0?0x777777:g.stun>0&&g.slow>0?0x1a3a66:g.slow>0?0x10284a:g.burn>0?0x4a1a00:0;
    g.mats.forEach((m,i)=>{if(!(g.glowing&&i===(g.T.ranged?0:2)))m.emissive.setHex(em)});
    const s=project(g.pos.clone().setY(g.barY+gY(g.pos.x,g.pos.z)));
    if(s.ok){g.bar.style.display='block';g.bar.style.left=s.x+'px';g.bar.style.top=s.y+'px';g.bar.firstChild.style.width=Math.max(0,g.hp/g.max*100)+'%'}else g.bar.style.display='none';
  }

  /* timers, projectiles, areas */
  for(let i=timers.length-1;i>=0;i--){if((timers[i].t-=dt)<=0){const f=timers[i].f;timers.splice(i,1);f()}}
  for(let i=projs.length-1;i>=0;i--){const p=projs[i];
    p.t+=dt;p.m.position.addScaledVector(p.vel,dt);if(!p.shard){p.m.rotation.x+=dt*5;p.m.rotation.y+=dt*7}
    if(p.trail)puff(p.m.position,p.trail,{n:p.trailN||1,spd:.5,life:.35,size:p.size*.8});
    p.update&&p.update(p,dt);
    if(!p.noHit)for(const g of alive()){if(p.hit.has(g))continue;
      if(p.m.position.clone().setY(0).distanceTo(g.pos)<p.size+g.r+.15&&p.m.position.y<1.6){p.hit.add(g);p.onHit(g,p);if(!p.pierce){endProj(p);break}}}
    if(!p.done&&(p.t>p.life||p.m.position.distanceTo(P.pos)>32))endProj(p);
    if(p.done)projs.splice(i,1);
  }
  for(let i=areas.length-1;i>=0;i--){const a=areas[i];a.t+=dt;if(a.follow)a.pos.copy(P.pos);if(a.obj)a.obj.position.copy(a.pos);
    a.onUpdate&&a.onUpdate(a,dt);a.acc+=dt;
    while(a.acc>=a.every){a.acc-=a.every;a.onPulse&&a.onPulse(a);if(a.onTick)for(const g of alive())if(g.pos.distanceTo(a.pos)<a.r+g.r)a.onTick(g,a)}
    if(a.t>=a.life){if(a.obj)scene.remove(a.obj);areas.splice(i,1)}}
  for(let i=zaps.length-1;i>=0;i--){const z=zaps[i];z.life-=dt;z.line.material.opacity=z.life/.2;if(z.life<=0){scene.remove(z.line);z.line.geometry.dispose();zaps.splice(i,1)}}
  for(const p of parts){if(!p.m.visible)continue;p.life-=dt;if(p.life<=0){p.m.visible=false;continue}
    p.m.position.addScaledVector(p.v,dt);p.v.y-=p.g*dt;const k=p.life/p.max;p.m.scale.setScalar(p.s*(.3+.7*k));p.m.material.opacity=k;p.m.rotation.y+=dt*4}
  flash.intensity=Math.max(0,flash.intensity-dt*12);

  /* html fx */
  for(let i=nums.length-1;i>=0;i--){const n=nums[i];n.life-=dt;n.pos.y+=dt*1.4;const s=project(n.pos);
    n.d.style.left=s.x+'px';n.d.style.top=s.y+'px';n.d.style.opacity=Math.min(1,n.life*2);n.d.style.display=s.ok?'block':'none';if(n.life<=0){n.d.remove();nums.splice(i,1)}}
  $('#manab').style.width=P.mana/P.mmax*100+'%';$('#mpt').textContent=Math.floor(P.mana);$('#hpb').style.width=P.hp/P.max*100+'%';$('#hpt').textContent=Math.ceil(P.hp);
  if(toastT>0&&(toastT-=dt)<=0)$('#toast').classList.remove('on');
}
function loop(){requestAnimationFrame(loop);const dt=Math.min(.05,clock.getDelta());if(GAL.on){galStep(dt);renderer.render(GAL.scene,camera)}else{step(dt);renderer.render(scene,camera)}}
hud();loop();
window.__game={CAVE,enterCave,exitCave,GUARD,forceBoss:k=>{G_FORCE=k},forceOrc:k=>{ORC_FORCE=k},SL,BOSS,bossTurn,startBoss,BOSS_AT,TYPES,B,SPELLS,mixKey,gainXP,pickReward,swingStaff,B,startBattle,endPlayerTurn,alive,P,golems,cast,load,known,CAST};
