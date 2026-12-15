// Absolute Zero (Ice + Ice + Ice + Ice)
// Look: the coldest a thing can get, where everything stops. A tiny "cold star" condenses over the
// staff gem: a dark indigo faceted core inside a thin white halo ring. The world dims under a deep
// blue veil, a perfectly round rime circle spreads under the wizard, and warm orange heat motes are
// drained up out of the grass along the aim line and sucked into the star, turning blue as they go
// in (wind-up). The star drops and a razor-straight "zero line" rules itself across the ground with
// little tick marks, like the scale of a thermometer. Wherever it reaches a strike point, a lattice
// of glowing white cube edges snaps open and fills in with stepped, perfectly square crystals (salt
// or bismuth-like cubes, not spikes), and the falling snow around it stops dead in mid-air.
// A creature that is caught is sealed in a clear cube block with frozen snow hanging around it and
// a white zero ring at its feet; the block holds while it is stunned, then breaks down into small
// rime cubes that cling to it while it stays slowed.
// Climax: a beat of total stillness, every crystal flashes white, and with one clear ting the whole
// field shatters at once into cube shards that burst out and then freeze in mid-air for a moment
// before they drop and melt away. The veil lifts.
// Gameplay is unchanged from the shared engine: 8 points 1.3 apart starting 1.8 ahead on one line,
// each hits a creature once within 1.3 + half its radius, 13 x 2.2 damage, slow 6s, stun 0.8s
// (applyFX with ice 4). Timing: a 0.5s wind-up, then the points are reached 0.08s apart.
(function(){
const KEY='ice+ice+ice+ice';
const ICE=0x8fe3ff,PALE=0xe8fbff,DEEP=0x3a6fd0,INDIGO=0x1a1450,HEAT=0xff9a40,CSS='#cfeeff';
const WIND=.5,STEP=.08,N=8,START=1.8,GAP=1.3,M=2.2;
const SHATTER=WIND+N*STEP+.55;           // when the whole field shatters (well under the 3.2s turn cap)
let A=null;
function assets(){
  if(A)return A;
  const mistT=tex(32,(x,s)=>{const g=x.createRadialGradient(16,16,1,16,16,15);g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)});
  // perfect rime circle: concentric rings and fine radial frost
  const rimeT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    const g=x.createRadialGradient(0,0,4,0,0,31);g.addColorStop(0,'rgba(220,245,255,.15)');g.addColorStop(.8,'rgba(200,238,255,.55)');g.addColorStop(.95,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=g;x.beginPath();x.arc(0,0,31,0,TAU);x.fill();x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=1;
    for(const r of [10,18,25]){x.beginPath();x.arc(0,0,r,0,TAU);x.stroke()}
    for(let i=0;i<24;i++){const a=i*TAU/24;x.beginPath();x.moveTo(Math.cos(a)*25,Math.sin(a)*25);x.lineTo(Math.cos(a)*(i%2?29:31),Math.sin(a)*(i%2?29:31));x.stroke()}});
  // the zero ring under a sealed creature: a thick white "0" with tick marks round it
  const zeroT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);x.strokeStyle='rgba(255,255,255,1)';
    x.lineWidth=5;x.beginPath();x.ellipse(0,0,13,18,0,0,TAU);x.stroke();
    x.lineWidth=2;x.beginPath();x.arc(0,0,28,0,TAU);x.stroke();
    for(let i=0;i<12;i++){x.rotate(TAU/12);x.fillStyle='#fff';x.fillRect(-1,-28,2,i%3?4:7)}});
  // zero line: a bright rule with tick marks, a texture that repeats along the line
  const lineT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);x.fillStyle='rgba(255,255,255,1)';x.fillRect(14,0,4,s);
    x.fillStyle='rgba(200,240,255,.9)';x.fillRect(4,0,24,2);x.fillRect(9,16,14,1)});
  lineT.wrapS=lineT.wrapT=THREE.RepeatWrapping;
  const cubeG=new THREE.BoxGeometry(1,1,1);
  A={mistT,rimeT,zeroT,lineT,cubeG,
    cubeBaseG:cubeG.clone().translate(0,.5,0),
    edgeG:new THREE.EdgesGeometry(cubeG.clone().translate(0,.5,0)),
    edgeC:new THREE.EdgesGeometry(cubeG),
    shardG:new THREE.BoxGeometry(.11,.11,.11),
    flakeG:new THREE.OctahedronGeometry(.045,0),
    starG:flat(new THREE.IcosahedronGeometry(.24,0)),
    haloG:new THREE.TorusGeometry(.44,.025,4,24),
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
  return A;
}
const glowMat=(c,op)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const crystal=(c=ICE,e=0x1d4a86,op=.9)=>new THREE.MeshLambertMaterial({color:c,emissive:e,transparent:true,opacity:op});
function fx(obj,pos,life,upd){return area({pos:pos.clone(),obj,life,onUpdate:(a,dt)=>upd(a,dt,Math.min(1,a.t/a.life))})}
function decal(map,col,pos,life,upd,add=true){
  const m=new THREE.Mesh(assets().decalG,new THREE.MeshBasicMaterial({map,color:col,transparent:true,depthWrite:false,opacity:0,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));
  return fx(m,pos,life,(a,dt,k)=>upd(m,a,dt,k));
}
function mist(pos,o={}){
  const {life=1.4,size=1,op=.4,col=0xe2f6ff,drift=new V(rnd(-.2,.2),.1,rnd(-.2,.2))}=o;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:assets().mistT,color:col,transparent:true,depthWrite:false,opacity:0}));
  return fx(s,pos,life*rnd(.8,1.2),(a,dt,k)=>{a.pos.addScaledVector(drift,dt);s.scale.setScalar(size*(.5+k));s.material.opacity=op*Math.min(1,k*5)*(1-k)});
}
const gemAt=fallback=>{const v=new V();if(typeof gem!=='undefined'){gem.getWorldPosition(v);return v}return fallback.clone()};

/* ---- the shared "freeze-frame" clock: while it is set, shards and flakes hang still ---- */
let stillUntil=0,now=0;

/* the dark blue veil: a screen-filling quad kept just in front of the camera */
function veil(life){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(4,3),basic(0x1c3c96,{transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false}));
  m.renderOrder=999;m.frustumCulled=false;
  const fwd=new V();
  return fx(m,camera.position,life,(a,dt)=>{
    camera.getWorldDirection(fwd);a.pos.copy(camera.position).addScaledVector(fwd,.35);m.quaternion.copy(camera.quaternion);
    const t=a.t,up=Math.min(1,t/WIND),down=t>SHATTER?Math.max(0,1-(t-SHATTER)/.7):1;
    // deepens during the still beat right before the shatter
    const still=t>SHATTER-.3&&t<SHATTER?.12*(t-SHATTER+.3)/.3:0;
    m.material.opacity=(.34*up+still)*down;
  });
}

/* stepped cubic crystal cluster: a big cube with smaller ones stair-stepping off it */
function lattice(pt,yaw,i){
  const R=assets(),grp=new THREE.Group(),edges=new THREE.Group();grp.rotation.y=yaw+rnd(-.15,.15);
  const big=.85+.07*Math.min(i,5);
  const spec=[[0,0,0,big]];
  for(let k=0;k<5;k++){const s=big*rnd(.35,.65),ang=k*TAU/5+rnd(-.3,.3),r=big*.5+s*.35;
    spec.push([Math.cos(ang)*r,k%2?0:big*rnd(.2,.5),Math.sin(ang)*r,s])}
  spec.push([big*.1,big*.95,-big*.05,big*.45]);           // a cube stacked on top
  const mats=[crystal(ICE,0x1d4a86,.88),crystal(PALE,0x3d79a8,.88),crystal(0x6db7ee,0x16407a,.88)];
  const cubes=spec.map((s,k)=>{
    const c=new THREE.Mesh(R.cubeBaseG,mats[k%3]);c.position.set(s[0],s[1],s[2]);c.rotation.y=rnd(-.05,.05);c.userData={s:s[3],d:.06+k*.025};c.scale.setScalar(.001);grp.add(c);
    const e=new THREE.LineSegments(R.edgeG,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false}));
    e.position.copy(c.position);e.rotation.copy(c.rotation);e.userData={s:s[3],d:k*.025};e.scale.setScalar(.001);edges.add(e);
    return {c,e,s:s[3]};
  });
  grp.add(edges);
  // snow hanging motionless around it
  const flakes=[];for(let k=0;k<10;k++){const f=new THREE.Mesh(R.flakeG,glowMat(PALE,.9));f.position.set(rnd(-1.1,1.1),rnd(.3,2.2),rnd(-1.1,1.1));f.userData={v:rnd(.6,1.2)};grp.add(f);flakes.push(f)}
  const L={grp,cubes,flakes,mats,pt,broken:false};
  fx(grp,pt,SHATTER-(WIND+i*STEP)+.05,(a,dt)=>{
    const t=a.t;
    cubes.forEach(({c,e,s})=>{
      // white wire edges snap open first, then the solid crystal fills them
      const te=Math.max(0,t-e.userData.d),qe=te<.07?te/.07*1.15:te<.12?1.15-.15*(te-.07)/.05:1;e.scale.setScalar(Math.max(.001,s*qe));
      const tc=Math.max(0,t-c.userData.d),qc=Math.min(1,tc/.1);c.scale.setScalar(Math.max(.001,s*qc*.97));
      e.material.opacity=Math.max(.35,1-tc*2.2);
    });
    // flakes drift down for an instant, then stop dead
    flakes.forEach(f=>{if(t<.12)f.position.y-=f.userData.v*dt*2;f.rotation.y+=t<.12?dt*6:0});
    // the still beat: everything flashes white just before the shatter
    const w=SHATTER-(WIND+i*STEP)-t;if(w<.3){const q=1-Math.max(0,w)/.3;mats.forEach(m=>m.emissive.setRGB(.11+.8*q,.29+.65*q,.53+.45*q))}
  });
  return L;
}

/* a cube shard that bursts out, then hangs still during the freeze-frame, then falls and melts */
function shard(pos,vel,o={}){
  const {col=Math.random()<.5?ICE:PALE,scale=rnd(.8,2),life=rnd(1.3,1.8)}=o;
  const m=new THREE.Mesh(assets().shardG,crystal(col,0x2a5f96,.95));m.scale.setScalar(scale);m.rotation.set(rnd(0,3),rnd(0,3),rnd(0,3));
  const v=vel.clone(),spin=new V(rnd(-9,9),rnd(-9,9),rnd(-9,9));let rest=false;
  return fx(m,pos,life,(a,dt,k)=>{
    if(now<stillUntil)return;                       // frozen in mid-air
    if(!rest){a.pos.addScaledVector(v,dt);v.y-=12*dt;m.rotation.x+=spin.x*dt;m.rotation.y+=spin.y*dt;m.rotation.z+=spin.z*dt;
      if(a.pos.y<.06*scale){a.pos.y=.06*scale;if(v.y<-1.5){v.y*=-.3;v.x*=.5;v.z*=.5}else rest=true}}
    if(k>.65)m.scale.setScalar(Math.max(.01,scale*(1-(k-.65)/.35)));
  });
}

/* a sealed creature: a clear cube block, a zero ring underneath, frozen snow around it */
function seal(g){
  puff(gpos(g),PALE,{n:14,spd:2.4,life:.45,size:.09});
  if(g._absZero)return;g._absZero=true;
  const R=assets(),boss=g.T&&g.T.boss,w=(g.r||.6)*2+.35,h=boss?2.6:Math.max(1,(g.barY||1.6)*.9);
  const grp=new THREE.Group();
  const block=new THREE.Mesh(R.cubeBaseG,crystal(0xc8f0ff,0x24609a,.42));block.material.depthWrite=false;grp.add(block);
  const edge=new THREE.LineSegments(R.edgeG,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));grp.add(edge);
  const flakes=[];for(let k=0;k<12;k++){const f=new THREE.Mesh(R.flakeG,glowMat(PALE,.9));f.position.set(rnd(-.5,.5)*w*1.5,rnd(.2,1.2)*h,rnd(-.5,.5)*w*1.5);grp.add(f);flakes.push(f)}
  // little rime cubes left clinging after the block breaks
  const rime=[];for(let k=0;k<6;k++){const c=new THREE.Mesh(R.cubeG,crystal(PALE,0x3d79a8,.9));const an=k*TAU/6;c.position.set(Math.cos(an)*w*.42,rnd(.1,.6)*h,Math.sin(an)*w*.42);c.rotation.set(rnd(0,1),rnd(0,1),rnd(0,1));c.scale.setScalar(.001);grp.add(c);rime.push(c)}
  const ring=decal(R.zeroT,0xd8f4ff,g.pos.clone().setY(.04),30,(m,a,dt,k)=>{a.pos.copy(g.pos).setY(.04);m.scale.setScalar(w*1.5*Math.min(1,a.t/.12));m.rotation.y+=dt*.3;m.material.opacity=a.fade!=null?a.fade:.9});
  let broke=false,melt=-1;
  fx(grp,g.pos.clone().setY(0),30,(a,dt)=>{
    a.pos.copy(g.pos).setY(0);const t=a.t;
    if(!broke){
      const q=t<.08?t/.08*1.1:t<.14?1.1-.1*(t-.08)/.06:1;block.scale.set(w*q,h*q,w*q);edge.scale.copy(block.scale);
      edge.material.opacity=.6+.4*Math.sin(t*20);
      if((g.stun<=0&&t>.3)||g.dead||t>8){broke=true;block.visible=edge.visible=false;flakes.forEach(f=>f.visible=false);sfx('ice');
        for(let k=0;k<10;k++)shard(a.pos.clone().add(new V(rnd(-.5,.5)*w,rnd(.2,1)*h,rnd(-.5,.5)*w)),new V(rnd(-2,2),rnd(1,3),rnd(-2,2)),{scale:rnd(.8,1.6),life:rnd(.8,1.2)})}
      return;
    }
    if(melt<0&&(g.dead||g.slow<=0||t>14))melt=0;
    let q=1;if(melt>=0){melt+=dt;q=Math.max(.01,1-melt/.5)}
    rime.forEach((c,k)=>{c.scale.setScalar(Math.max(.001,.16*q*(boss?1.6:1)));c.position.y=Math.max(.06,c.position.y-dt*.05)});
    ring.fade=.6*q;
    if(melt<0&&Math.random()<dt*3)puff(a.pos.clone().add(new V(rnd(-.4,.4)*w,rnd(.2,.8)*h,rnd(-.4,.4)*w)),PALE,{n:1,spd:.2,life:.6,size:.05,g:2});
    if(melt>=.5){a.life=a.t;ring.life=ring.t;g._absZero=false}
  });
}

CAST[KEY]=function(o){
  const R=assets(),dir=o.dir.clone().setY(0).normalize(),side=new V(-dir.z,0,dir.x),base=P.pos.clone().setY(0);
  const yaw=Math.atan2(dir.x,dir.z),c=countsOf(KEY);
  const pts=[];for(let i=0;i<N;i++)pts.push(base.clone().addScaledVector(dir,START+i*GAP).setY(0));
  const END=START+(N-1)*GAP;
  now=0;stillUntil=0;
  // a private clock so the freeze-frame works even across several casts
  fx(new THREE.Group(),base,SHATTER+2.5,(a,dt)=>{now=a.t});
  sfx('windup');sfx('shine');
  veil(SHATTER+.8);

  /* 1. wind-up: cold star over the gem, rime circle at the feet, heat drained out of the ground */
  const star=new THREE.Group();
  const core=new THREE.Mesh(R.starG,new THREE.MeshLambertMaterial({color:INDIGO,emissive:0x0c0830}));star.add(core);
  const shell=new THREE.Mesh(R.starG,glowMat(0x9fd8ff,.35));shell.scale.setScalar(1.5);star.add(shell);
  const halo=new THREE.Mesh(R.haloG,glowMat(0xffffff,.95));star.add(halo);
  const halo2=new THREE.Mesh(R.haloG,glowMat(ICE,.7));halo2.rotation.x=Math.PI/2;star.add(halo2);
  const hold=gemAt(o.at).add(new V(0,.35,0));
  let dropFrom=null;
  fx(star,hold,WIND+.2,(a,dt)=>{
    const t=a.t;
    if(t<WIND){a.pos.copy(gemAt(o.at)).add(new V(0,.35,0));const k=t/WIND;star.scale.setScalar(.2+.9*k);core.rotation.y+=dt*9;core.rotation.x+=dt*5;
      halo.rotation.set(Math.PI/2+Math.sin(t*7)*.3,0,t*3);halo2.rotation.z=-t*5;shell.material.opacity=.25+.2*Math.sin(t*40);
      if(k>.6)B.shake=Math.max(B.shake,.02);return}
    // drop to the first strike point
    if(!dropFrom)dropFrom=a.pos.clone();const q=Math.min(1,(t-WIND)/.12);a.pos.lerpVectors(dropFrom,pts[0].clone().setY(.1),q*q);star.scale.setScalar(1.1*(1-q*.6));
  });
  decal(R.rimeT,0xffffff,base.clone().setY(.035),SHATTER+1.2,(m,a,dt,k)=>{const t=a.t;m.scale.setScalar(.2+3.2*Math.min(1,t/WIND));
    m.material.opacity=t>SHATTER?Math.max(0,1-(t-SHATTER)/1.2)*.85:.85},false);
  later(.18,()=>sfx('ice'));
  // heat motes: orange, pulled in arcs from the ground into the star, cooling to blue on the way
  for(let k=0;k<34;k++){
    const from=pts[k%N].clone().addScaledVector(side,rnd(-1.2,1.2)).setY(.1),dly=rnd(0,WIND*.55),lf=WIND-dly;
    const m=new THREE.Mesh(R.flakeG,glowMat(HEAT,1));m.scale.setScalar(2.8);
    const ctrl=from.clone().lerp(base,.5).setY(2.6+rnd(0,1));
    later(dly,()=>fx(m,from,lf,(a,dt,q)=>{const to=gemAt(o.at).add(new V(0,.35,0)),e=q*q;
      const p1=from.clone().lerp(ctrl,e),p2=ctrl.clone().lerp(to,e);a.pos.copy(p1.lerp(p2,e));
      m.material.color.setHex(HEAT).lerp(new THREE.Color(ICE),q);m.scale.setScalar(2.8*(1-q*.6))}));
  }
  later(WIND*.6,()=>sfx('ice'));

  /* 2. the zero line rules itself across the ground and the lattices bloom along it */
  later(WIND,()=>{
    sfx('slam');B.shake=Math.max(B.shake,.12);lightAt(pts[0],ICE,3);
    const lm=new THREE.MeshBasicMaterial({map:R.lineT,color:0xe8fbff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    lm.map=R.lineT.clone();lm.map.needsUpdate=true;
    const ln=new THREE.Mesh(R.decalG,lm);ln.rotation.y=yaw;
    const from=START-.6,speed=GAP/STEP;
    fx(ln,base,SHATTER-WIND+1,(a,dt)=>{const d=Math.min(END+.6,from+a.t*speed),len=Math.max(.05,d-from);
      a.pos.copy(base).addScaledVector(dir,from+len/2).setY(.05);ln.scale.set(.45,1,len);lm.map.repeat.set(1,len/.45);
      lm.opacity=a.t>SHATTER-WIND?Math.max(0,1-(a.t-(SHATTER-WIND))):1;
      if(d<END+.6&&Math.random()<dt*60)puff(base.clone().addScaledVector(dir,d).setY(.1),PALE,{n:1,spd:1.2,up:.6,life:.3,size:.06})});
  });
  const hit=new Set();
  for(let i=0;i<N;i++)later(WIND+i*STEP,()=>{
    const pt=pts[i];
    lattice(pt,yaw,i);
    if(i%2===0)sfx('ice');
    puff(pt.clone().setY(.3),PALE,{n:6,spd:2,up:1,life:.4,size:.08,g:2});
    if(i%3===0)mist(pt.clone().setY(.4),{life:1.6,size:1.6,op:.35});
    for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pt)<1.3+g.r*.5){hit.add(g);applyFX(g,13*M,c,CSS);seal(g)}
  });

  /* 3. the still beat, then everything shatters at once and hangs in the air */
  later(SHATTER-.3,()=>{sfx('shine')});
  later(SHATTER,()=>{
    sfx('ice');sfx('slash');sfx('crumble');B.shake=Math.max(B.shake,.3);lightAt(pts[(N/2)|0],0xffffff,6);
    stillUntil=now+.38;
    later(.38,()=>sfx('crumble'));
    pts.forEach((pt,i)=>{
      for(let k=0;k<10;k++){const v=new V(rnd(-1,1),rnd(.4,1.4),rnd(-1,1)).normalize().multiplyScalar(rnd(2.5,5));
        shard(pt.clone().add(new V(rnd(-.5,.5),rnd(.2,1.2),rnd(-.5,.5))),v)}
      if(i%2===0)mist(pt.clone().setY(.5),{life:1.8,size:2,op:.4});
    });
    // a white flash ring that races down the line
    for(let i=0;i<N;i++)later(i*.025,()=>{const r=new THREE.Mesh(new THREE.RingGeometry(.8,1,24).rotateX(-Math.PI/2),glowMat(0xffffff,.9));
      fx(r,pts[i].clone().setY(.07),.35,(a,dt,k)=>{r.scale.setScalar(.4+1.6*k);r.material.opacity=.9*(1-k)})});
  });
};
})();
