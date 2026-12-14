// Frost Shard (ice)
// A hexagonal ice lance crystallises on the staff gem from three orbiting chips, drops to the
// casting point and is fired spinning, shedding snowflakes and leaving frost rings in the air.
// On impact it shatters into ice chips that skitter across the ground, frost spreads in a
// six-armed star, and a crown of ice spikes grips the target's feet for as long as it is slowed.
// Gameplay is unchanged: 9 damage, slow 3s, cost 8, single target projectile.
(function(){
const ICE=0x8fe3ff,PALE=0xe8fbff,DEEP=0x4aa8e6,CSS='#bff0ff';
const WIND=.34; // seconds the lance takes to form before it flies
let A=null;
function assets(){
  if(A)return A;
  const flakeT=tex(16,(x,s)=>{x.clearRect(0,0,s,s);x.strokeStyle='#ffffff';x.lineWidth=1.4;x.translate(s/2,s/2);
    for(let i=0;i<6;i++){x.beginPath();x.moveTo(0,0);x.lineTo(0,-7);x.moveTo(0,-4);x.lineTo(-2,-6);x.moveTo(0,-4);x.lineTo(2,-6);x.stroke();x.rotate(Math.PI/3)}});
  const frostT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    const g=x.createRadialGradient(0,0,2,0,0,30);g.addColorStop(0,'rgba(200,240,255,.9)');g.addColorStop(.6,'rgba(110,190,240,.5)');g.addColorStop(1,'rgba(150,220,255,0)');
    x.fillStyle=g;x.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3;x[i?'lineTo':'moveTo'](Math.cos(a)*30,Math.sin(a)*30)}x.fill();
    x.strokeStyle='rgba(240,252,255,.95)';x.lineWidth=2;
    for(let i=0;i<6;i++){x.beginPath();x.moveTo(0,0);x.lineTo(0,-29);for(const k of [9,16,23]){const w=(29-k)*.45;x.moveTo(0,-k);x.lineTo(-w,-k-w);x.moveTo(0,-k);x.lineTo(w,-k-w)}x.stroke();x.rotate(Math.PI/3)}});
  const crystal=(o={})=>new THREE.MeshLambertMaterial({color:ICE,emissive:0x1d5a86,transparent:true,opacity:.92,...o});
  A={flakeT,frostT,crystal,
    tipG:flat(new THREE.ConeGeometry(.1,.62,6).rotateX(Math.PI/2).translate(0,0,.31)),
    tailG:flat(new THREE.ConeGeometry(.1,.2,6).rotateX(-Math.PI/2).translate(0,0,-.1)),
    chipG:flat(new THREE.OctahedronGeometry(.045,0)),
    shardG:flat(new THREE.TetrahedronGeometry(.09,0)),
    spikeG:flat(new THREE.ConeGeometry(.13,.8,5).translate(0,.4,0)),
    ringG:new THREE.RingGeometry(.13,.19,6),
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
  return A;
}
const glowMat=(c,op)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false});
// a scene object driven by its own area (the area keeps obj at a.pos and removes it when a.life runs out)
function fx(obj,pos,life,upd){return area({pos:pos.clone(),obj,life,onUpdate:(a,dt)=>upd(a,dt,Math.min(1,a.t/a.life))})}
function flake(pos,vel,o={}){
  const {life=.9,size=.16,col=PALE,fall=1.2}=o;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:assets().flakeT,color:col,transparent:true,depthWrite:false}));
  s.scale.setScalar(size);const v=vel.clone(),spin=rnd(-6,6);
  return fx(s,pos,life*rnd(.8,1.2),(a,dt,k)=>{a.pos.addScaledVector(v,dt);v.multiplyScalar(1-dt*2.5);v.y-=fall*dt;
    s.material.rotation+=spin*dt;s.material.opacity=1-k*k;s.scale.setScalar(size*(1-k*.4))});
}
function hexRing(pos,dir,o={}){
  const {grow=5,life=.35,col=ICE,flatOnGround=false}=o;
  const m=new THREE.Mesh(assets().ringG,glowMat(col,.8));m.material.side=THREE.DoubleSide;
  if(flatOnGround)m.rotation.x=-Math.PI/2;else m.lookAt(dir);
  const r0=Math.random()*TAU;m.rotateZ(r0);
  return fx(m,pos,life,(a,dt,k)=>{m.scale.setScalar(1+grow*k);m.material.opacity=.8*(1-k);m.rotateZ(dt*3)});
}

/* the lance: two hex cones (long tip, short tail), a glow shell and three orbiting chips */
function buildLance(){
  const R=assets(),g=new THREE.Group(),spin=new THREE.Group();g.add(spin);
  const mat=R.crystal(),glow=glowMat(ICE,.35);
  spin.add(new THREE.Mesh(R.tipG,mat),new THREE.Mesh(R.tailG,mat));
  const shell=new THREE.Group();shell.add(new THREE.Mesh(R.tipG,glow),new THREE.Mesh(R.tailG,glow));shell.scale.setScalar(1.7);spin.add(shell);
  const core=new THREE.Mesh(R.tipG,basic(PALE));core.scale.set(.35,.35,.8);spin.add(core);
  const chips=[0,1,2].map(i=>{const c=new THREE.Mesh(R.chipG,R.crystal({color:PALE}));c.scale.set(.7,.7,2);g.add(c);return c});
  return {g,spin,chips,mat,glow};
}

CAST['ice']=function(o){
  const L=buildLance(),dir=o.dir.clone(),R=assets();
  const gemAt=()=>{const v=new V();if(typeof gem!=='undefined'){gem.getWorldPosition(v);return v}return o.at.clone()};
  L.g.lookAt(dir);L.g.scale.setScalar(.01);sfx('shine');

  /* 1. wind-up: chips spiral in to the gem, the lance grows out of them, then drops to the cast point */
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:R.flakeT,color:ICE,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  const wind=fx(new THREE.Group().add(L.g,halo),gemAt(),WIND,(a,dt,k)=>{
    const from=gemAt(),toCast=Math.max(0,(k-.7)/.3);
    a.pos.copy(from).lerp(o.at,toCast*toCast);
    const grow=Math.min(1,k/.7),ease=1-Math.pow(1-grow,3);
    L.g.scale.set(.4+.6*ease,.4+.6*ease,.05+ease*(1+.25*Math.sin(grow*Math.PI)));
    L.g.lookAt(a.pos.clone().add(dir));L.g.position.set(0,0,0);
    L.chips.forEach((c,i)=>{const ang=a.t*16+i*TAU/3,r=.55*(1-ease)+.13;c.position.set(Math.cos(ang)*r,Math.sin(ang)*r*.6+(1-ease)*.25,Math.sin(ang)*r*.5)});
    L.spin.rotation.z+=dt*(4+12*ease);
    halo.material.rotation-=dt*5;halo.scale.setScalar(.2+.9*ease);halo.material.opacity=.9*(1-toCast);
    if(Math.random()<dt*40){const off=new V(rnd(-1,1),rnd(-.6,1),rnd(-1,1)).setLength(.7);flake(a.pos.clone().add(off),off.clone().multiplyScalar(-2.2),{life:.3,size:.1,fall:0})}
  });
  // the chips leave the wind-up group so they can keep orbiting the lance in flight
  /* 2. flight */
  later(WIND,()=>{
    L.g.parent&&L.g.parent.remove(L.g);wind.life=0;
    L.g.scale.set(1,1,1);L.g.position.set(0,0,0);L.g.rotation.set(0,0,0);
    sfx('ice');hexRing(o.at,dir,{grow:3,life:.25,col:PALE});puff(o.at,PALE,{n:6,spd:2,life:.3,size:.08});
    let ringAcc=0,flakeAcc=0;
    const p=proj({pos:o.at,dir,speed:21,size:.14,shard:1,color:ICE,core:PALE,life:1.3,extra:L.g,
      update:(p,dt)=>{
        L.spin.rotation.z+=dt*18;
        L.chips.forEach((c,i)=>{const ang=p.t*22+i*TAU/3;c.position.set(Math.cos(ang)*.2,Math.sin(ang)*.2,-.15-.12*Math.sin(p.t*30+i));c.rotation.z=ang});
        if((flakeAcc+=dt)>.03){flakeAcc=0;flake(p.m.position.clone().addScaledVector(dir,-.2),new V(rnd(-.6,.6),rnd(.1,.6),rnd(-.6,.6)),{life:.8,size:.13,fall:.9})}
        if((ringAcc+=dt)>.13){ringAcc=0;hexRing(p.m.position,dir,{grow:2.2,life:.3})}
      },
      onHit:g=>{hurt(g,9,CSS);g.slow=Math.max(g.slow,3);frostCrown(g)},
      onEnd:pt=>shatter(pt,dir)});
    // the shared projectile code makes a plain shard and glow: hide them, the lance replaces them
    p.m.children[0].visible=p.m.children[1].visible=false;
  });
};

/* 3. impact: the lance bursts into chips that skitter and settle, frost blooms on the ground */
function shatter(pt,dir){
  const R=assets();sfx('slash');lightAt(pt,ICE,1.8);
  hexRing(pt,dir,{grow:6,life:.3,col:PALE});hexRing(pt,dir,{grow:9,life:.45});
  for(let i=0;i<9;i++){
    const m=new THREE.Mesh(R.shardG,R.crystal());m.scale.set(1,1,rnd(1.2,2.4));
    const v=dir.clone().multiplyScalar(rnd(.5,3)).add(new V(rnd(-3.2,3.2),rnd(1.5,4.5),rnd(-3.2,3.2))),rs=new V(rnd(-14,14),rnd(-14,14),rnd(-14,14));
    let rest=false;
    fx(m,pt,rnd(1.3,1.9),(a,dt,k)=>{
      if(!rest){a.pos.addScaledVector(v,dt);v.y-=11*dt;m.rotation.x+=rs.x*dt;m.rotation.y+=rs.y*dt;m.rotation.z+=rs.z*dt;
        if(a.pos.y<.06){a.pos.y=.06;if(v.y<-1.6){v.y*=-.35;v.x*=.55;v.z*=.55;rs.multiplyScalar(.5);if(Math.random()<.5)flake(a.pos,new V(0,.6,0),{life:.4,size:.08})}else rest=true}}
      if(k>.6){const s=1-(k-.6)/.4;m.scale.x=m.scale.y=Math.max(.01,s);m.material.opacity=.92*s}
    });
  }
  for(let i=0;i<14;i++)flake(pt,new V(rnd(-1,1),rnd(-.3,1),rnd(-1,1)).setLength(rnd(2,5)),{life:.9,size:rnd(.1,.2)});
  frostStar(pt.clone().setY(.03),1.1,1.2);
}
function frostStar(pos,size,hold){
  const m=new THREE.Mesh(assets().decalG,new THREE.MeshBasicMaterial({map:assets().frostT,transparent:true,depthWrite:false,color:0xffffff}));
  m.rotation.y=Math.random()*TAU;
  return fx(m,pos,hold+.6,(a,dt,k)=>{const t=a.t;m.scale.setScalar(size*Math.min(1,t/.18)*(1+.05*Math.sin(t*6)));m.material.opacity=t>hold?Math.max(0,1-(t-hold)/.6):1});
}

/* 4. lingering: a ring of ice spikes grips the creature's feet while it stays slowed, then melts */
function frostCrown(g){
  if(g._frostCrown)return;g._frostCrown=true;
  const R=assets(),grp=new THREE.Group(),spikes=[],n=6,rad=(g.r||.6)*1.05+.1;
  for(let i=0;i<n;i++){const a=i*TAU/n+rnd(-.15,.15),s=new THREE.Mesh(R.spikeG,R.crystal({color:i%2?ICE:PALE}));
    s.position.set(Math.cos(a)*rad,0,Math.sin(a)*rad);s.rotation.set(Math.sin(a)*-.4,0,Math.cos(a)*.4);
    s.userData={h:rnd(.95,1.5),d:i*.035};s.scale.set(1,.01,1);grp.add(s);spikes.push(s)}
  const star=frostStar(g.pos.clone().setY(.03),rad*3,9);
  let melt=-1;
  fx(grp,g.pos.clone().setY(0),12,(a,dt)=>{
    a.pos.copy(g.pos).setY(0);star.pos.copy(a.pos).setY(.03);
    if(melt<0&&(g.dead||g.slow<=0||a.t>10)){melt=0;a.life=a.t+.6;star.life=star.t+.6;star.t=Math.max(star.t,9)}
    if(melt>=0){melt+=dt;const s=Math.max(.01,1-melt/.6);spikes.forEach(sp=>{sp.scale.y=sp.userData.h*s;sp.material.opacity=.92*s});
      if(Math.random()<dt*20)puff(a.pos.clone().add(new V(rnd(-rad,rad),.1,rnd(-rad,rad))),PALE,{n:1,spd:.5,life:.4,size:.06,g:2});
      if(melt>=.6)g._frostCrown=false;return}
    spikes.forEach(sp=>{const t=Math.max(0,a.t-sp.userData.d),e=t<.12?t/.12*1.25:1+.25*Math.max(0,1-(t-.12)/.12);sp.scale.y=Math.max(.01,sp.userData.h*Math.min(1.25,e))});
    if(Math.random()<dt*3)flake(a.pos.clone().add(new V(rnd(-rad,rad),rnd(.4,1.2),rnd(-rad,rad))),new V(0,.2,0),{life:1,size:.1,fall:.3});
  });
}
})();
