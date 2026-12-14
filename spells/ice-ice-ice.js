// Glacier Wall (Ice + Ice + Ice)
// The wizard stamps the staff and a long frost rune draws itself across the ground ahead, sideways
// to the aim, while snow is sucked into it. A rampart of hexagonal ice columns heaves up out of the
// rune and ploughs forward like a moving cliff, growing taller as it goes, spraying snow and rubble
// off its front face and leaving a cracked sheet of glassy ice behind it. Anything it rolls over is
// locked to the ground in a jagged glacier floe that thaws slowly while the creature stays slowed.
// At the end of its run the wall slams to a halt, rears up to full height, cracks white, and then
// calves: every column topples forward and smashes into tumbling blocks and cold mist.
// Gameplay is unchanged from the shared engine: 7 points 1.3 apart starting 1.8 ahead, each hits a
// creature once within 1.3 + half its radius, 13 x 1.6 damage, slow 5s, stun 0.8s (applyFX with ice 3).
// Timing tweak only: a 0.32s wind-up, and the points are reached 0.09s apart (was 0.07s).
(function(){
const ICE=0x8fe3ff,PALE=0xe8fbff,DEEP=0x3a82c4,SNOW=0xf4fcff,ROCK=0x6f7f95,CSS='#bff0ff';
const WIND=.32,STEP=.09,N=7,START=1.8,GAP=1.3,WIDTH=3.6,STAND=1.25;
const END=START+(N-1)*GAP;
let A=null;
function assets(){
  if(A)return A;
  // the wind-up rune: a row of hex glyphs joined by a bar
  const runeT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.strokeStyle='rgba(235,252,255,1)';x.fillStyle='rgba(180,235,255,1)';x.lineWidth=2;
    x.beginPath();x.moveTo(0,32);x.lineTo(64,32);x.stroke();
    for(const cx of [10,32,54]){x.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3+Math.PI/6;x[i?'lineTo':'moveTo'](cx+Math.cos(a)*9,32+Math.sin(a)*9)}x.stroke();
      x.fillRect(cx-2,30,4,4);x.beginPath();x.moveTo(cx,19);x.lineTo(cx,11);x.moveTo(cx,45);x.lineTo(cx,53);x.stroke()}});
  // glassy ice sheet with cracks, laid down behind the wall
  const sheetT=tex(64,(x,s)=>{const g=x.createLinearGradient(0,0,s,0);g.addColorStop(0,'rgba(170,225,250,0)');g.addColorStop(.18,'rgba(195,236,255,.85)');
    g.addColorStop(.5,'rgba(225,248,255,.95)');g.addColorStop(.82,'rgba(195,236,255,.85)');g.addColorStop(1,'rgba(170,225,250,0)');x.fillStyle=g;x.fillRect(0,0,s,s);
    x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=1;
    for(let i=0;i<7;i++){let px=rnd(14,50),py=rnd(0,64);x.beginPath();x.moveTo(px,py);for(let k=0;k<4;k++){px+=rnd(-7,7);py+=rnd(-9,9);x.lineTo(px,py)}x.stroke()}
    x.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<10;i++)x.fillRect(rnd(12,52),rnd(0,62),2,2)});
  const patchT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    const g=x.createRadialGradient(0,0,2,0,0,31);g.addColorStop(0,'rgba(225,248,255,.9)');g.addColorStop(.7,'rgba(140,205,245,.55)');g.addColorStop(1,'rgba(140,205,245,0)');
    x.fillStyle=g;x.beginPath();for(let i=0;i<=12;i++){const a=i*TAU/12,r=i%2?24:31;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}x.fill();
    x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=1;for(let i=0;i<6;i++){x.beginPath();x.moveTo(0,0);x.lineTo(rnd(-4,4),-12);x.lineTo(rnd(-6,6),-26);x.stroke();x.rotate(TAU/6)}});
  const mistT=tex(32,(x,s)=>{const g=x.createRadialGradient(16,16,1,16,16,15);g.addColorStop(0,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)});
  sheetT.wrapS=sheetT.wrapT=THREE.RepeatWrapping;
  const crystal=(o={})=>new THREE.MeshLambertMaterial({color:ICE,emissive:0x22598a,transparent:true,opacity:.94,...o});
  A={runeT,sheetT,patchT,mistT,crystal,
    colG:flat(new THREE.CylinderGeometry(.27,.31,1,6).translate(0,.5,0)),
    capG:flat(new THREE.ConeGeometry(.27,.42,6).translate(0,.21,0)),
    bevelG:flat(new THREE.CylinderGeometry(.06,.27,.3,6).translate(0,.15,0)),
    chunkG:flat(new THREE.BoxGeometry(.3,.3,.3)),
    shardG:flat(new THREE.TetrahedronGeometry(.17,0)),
    rubbleG:flat(new THREE.OctahedronGeometry(.08,0)),
    floeG:flat(new THREE.DodecahedronGeometry(.3,0)),
    ringG:new THREE.RingGeometry(.8,1,6).rotateX(-Math.PI/2),
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
  return A;
}
const glowMat=(c,op)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
function fx(obj,pos,life,upd){return area({pos:pos.clone(),obj,life,onUpdate:(a,dt)=>upd(a,dt,Math.min(1,a.t/a.life))})}
function mist(pos,o={}){
  const {life=1.6,size=1,drift=new V(rnd(-.3,.3),.12,rnd(-.3,.3)),op=.45}=o;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:assets().mistT,color:0xe2f6ff,transparent:true,depthWrite:false,opacity:0}));
  s.scale.setScalar(size*.5);
  return fx(s,pos,life*rnd(.8,1.2),(a,dt,k)=>{a.pos.addScaledVector(drift,dt);s.scale.setScalar(size*(.5+k));s.material.opacity=op*Math.min(1,k*5)*(1-k)});
}
function groundRing(pos,o={}){
  const {grow=2.5,life=.4,col=PALE,r=.5}=o;
  const m=new THREE.Mesh(assets().ringG,glowMat(col,.85));m.rotation.y=Math.random()*TAU;
  return fx(m,pos.clone().setY(.06),life,(a,dt,k)=>{m.scale.setScalar(r*(1+grow*k));m.material.opacity=.85*(1-k)});
}
// a tumbling block of ice or rubble that bounces, settles, then shrinks away
function chunk(pos,vel,o={}){
  const {life=rnd(1,1.5),geo=assets().chunkG,mat=assets().crystal(),scale=1,stretch=rnd(.8,1.6)}=o;
  const m=new THREE.Mesh(geo,mat);m.scale.set(scale,scale*stretch,scale);m.rotation.set(rnd(0,3),rnd(0,3),rnd(0,3));
  const v=vel.clone(),rs=new V(rnd(-10,10),rnd(-10,10),rnd(-10,10));let rest=false;
  return fx(m,pos,life,(a,dt,k)=>{
    if(!rest){a.pos.addScaledVector(v,dt);v.y-=13*dt;m.rotation.x+=rs.x*dt;m.rotation.y+=rs.y*dt;m.rotation.z+=rs.z*dt;
      if(a.pos.y<.08*scale){a.pos.y=.08*scale;if(v.y<-1.8){v.y*=-.28;v.x*=.5;v.z*=.5;rs.multiplyScalar(.4)}else rest=true}}
    if(k>.7){const q=Math.max(.01,1-(k-.7)/.3);m.scale.set(scale*q,scale*stretch*q,scale*q)}
  });
}

/* the rampart: a front row of tall hex columns and a shorter back row, each on its own pivot at
   the base so it can topple forward at the end. Local x runs along the wall, local +z is forward. */
function buildWall(){
  const R=assets(),g=new THREE.Group(),mat=R.crystal(),pale=R.crystal({color:PALE,emissive:0x3a78a6}),deep=R.crystal({color:0x6cc6f2,emissive:0x1b4a78});
  const cols=[],n=9;
  const add=(x,z,h,m,front)=>{
    const piv=new THREE.Group();piv.position.set(x,0,z);g.add(piv);
    const tilt=new THREE.Group();piv.add(tilt);
    const body=new THREE.Mesh(R.colG,m);body.scale.set(1,h,1);tilt.add(body);
    const cap=new THREE.Mesh(front&&Math.random()<.5?R.capG:R.bevelG,pale);cap.position.y=h;tilt.add(cap);
    const core=new THREE.Mesh(R.colG,glowMat(PALE,.28));core.scale.set(.45,h*1.02,.45);tilt.add(core);
    tilt.rotation.set(front?.12:.05,rnd(0,TAU),rnd(-.08,.08));
    const c={piv,tilt,h,x,z,front,lean:0,fallV:0,phase:rnd(0,TAU)};cols.push(c);return c;
  };
  for(let i=0;i<n;i++){const x=-WIDTH/2+.2+i*(WIDTH-.4)/(n-1),centre=1-Math.abs(x)/(WIDTH/2);
    add(x+rnd(-.05,.05),.1,(1.45+1.05*centre)*rnd(.88,1.12),i%3===1?deep:mat,true)}
  for(let i=0;i<n-1;i++){const x=-WIDTH/2+.42+i*(WIDTH-.84)/(n-2),centre=1-Math.abs(x)/(WIDTH/2);
    add(x,-.42,(.95+.7*centre)*rnd(.85,1.1),i%2?pale:mat,false)}
  return {g,cols,mats:[mat,pale,deep]};
}

CAST['ice+ice+ice']=function(o){
  const R=assets(),dir=o.dir.clone().setY(0).normalize(),side=new V(-dir.z,0,dir.x),base=P.pos.clone().setY(0);
  const yaw=Math.atan2(dir.x,dir.z),c=countsOf('ice+ice+ice'),M=1.6;
  const gemAt=()=>{const v=new V();if(typeof gem!=='undefined'){gem.getWorldPosition(v);return v}return o.at.clone()};
  const runeAt=base.clone().addScaledVector(dir,START-.35).setY(.045);
  sfx('windup');sfx('shine');

  /* 1. wind-up: the gem flares, a frost rune draws itself sideways across the ground, snow is pulled in */
  const rune=new THREE.Mesh(R.decalG,new THREE.MeshBasicMaterial({map:R.runeT,color:ICE,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  rune.rotation.y=yaw;
  fx(rune,runeAt,WIND+.25,(a,dt)=>{const t=a.t,k=Math.min(1,t/WIND);rune.scale.set(.05+WIDTH*1.05*(1-Math.pow(1-k,3)),1,.75);
    rune.material.opacity=t<WIND?.6+.4*Math.sin(t*40)*.5+.2:Math.max(0,1-(t-WIND)/.25)});
  const flare=new THREE.Sprite(new THREE.SpriteMaterial({map:R.mistT,color:ICE,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  fx(flare,gemAt(),WIND,(a,dt,k)=>{a.pos.copy(gemAt());flare.scale.setScalar(.3+k*1.1);flare.material.opacity=.6+.4*k;
    if(Math.random()<dt*70){const off=rnd(-1,1)*WIDTH*.6,from=runeAt.clone().addScaledVector(side,off).add(new V(rnd(-.8,.8),rnd(.6,1.6),rnd(-.8,.8)));
      const to=runeAt.clone().addScaledVector(side,off);puff(from,PALE,{n:1,spd:.2,life:.22,size:.06});puff(to.setY(.1),SNOW,{n:1,spd:.9,up:1.2,life:.3,size:.05})}
    if(k>.5)B.shake=Math.max(B.shake,.03)});
  later(WIND*.5,()=>sfx('ice'));

  /* 2. the wall heaves out of the rune and ploughs forward along the 7 old spike points */
  later(WIND,()=>{
    sfx('slam');sfx('crumble');B.shake=Math.max(B.shake,.16);lightAt(runeAt,ICE,2.5);
    for(let k=-2;k<=2;k++){const p=runeAt.clone().addScaledVector(side,k*.8);puff(p.setY(.2),SNOW,{n:5,spd:2.4,up:1.2,life:.45,size:.09,g:3})}
    surge(base,dir,side,yaw);
  });
  const hit=new Set();
  for(let i=0;i<N;i++)later(WIND+i*STEP,()=>{
    const pt=base.clone().addScaledVector(dir,START+i*GAP);pt.y=0;
    if(i%2===0)sfx('ice');
    for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pt)<1.3+g.r*.5){hit.add(g);applyFX(g,13*M,c,CSS);floe(g)}
  });
};

/* the moving rampart, the ice sheet it lays down, the halt, and the calving */
function surge(base,dir,side,yaw){
  const R=assets(),W=buildWall(),run=(N-1)*STEP,speed=GAP/STEP,from=START-.35;
  W.g.rotation.y=yaw;
  // the ice sheet behind the wall stretches to follow it
  const sheetMat=new THREE.MeshBasicMaterial({map:R.sheetT,transparent:true,depthWrite:false,color:0xffffff});
  const sheet=new THREE.Mesh(R.decalG,sheetMat);sheet.rotation.y=yaw;
  const sheetA=fx(sheet,base,run+STAND+3.4,(a,dt)=>{
    const d=Math.min(END,from+a.t*speed),len=Math.max(.05,d-from+.1);
    a.pos.copy(base).addScaledVector(dir,from+len/2-.1).setY(.025);
    sheet.scale.set(WIDTH*1.02,1,len);R.sheetT.repeat&&sheetMat.map.repeat.set(1,len/WIDTH);
    const fade=a.life-1.2;sheetMat.opacity=a.t>fade?Math.max(0,1-(a.t-fade)/1.2):.95;
  });
  let sprayAcc=0,halted=false,calved=false,haltT=0;
  const wallA=fx(W.g,base.clone().addScaledVector(dir,from),run+STAND+1.2,(a,dt)=>{
    const t=a.t,d=Math.min(END,from+t*speed);
    a.pos.copy(base).addScaledVector(dir,d);
    if(!halted){
      // rising out of the rune, then growing as it grinds forward; columns bob as they plough
      const rise=Math.min(1,t/.08),grow=.5+.45*Math.min(1,t/run);
      W.cols.forEach(c=>{c.piv.scale.y=Math.max(.01,rise*grow*(1+.07*Math.sin(t*38+c.phase)));c.piv.position.y=-.06*Math.abs(Math.sin(t*30+c.phase))});
      if((sprayAcc+=dt)>.02){sprayAcc=0;
        const fr=a.pos.clone().addScaledVector(dir,.45).addScaledVector(side,rnd(-1,1)*WIDTH*.5);
        puff(fr.clone().setY(rnd(.2,1.4)),SNOW,{n:2,spd:2.2,up:1.4,life:.4,size:.09,g:3});
        chunk(fr.clone().setY(.2),dir.clone().multiplyScalar(rnd(2.5,5)).add(new V(rnd(-1,1),rnd(2.5,4.5),rnd(-1,1))),{geo:R.rubbleG,mat:lam(Math.random()<.4?ROCK:0xd8ecf6),life:rnd(.6,.9),stretch:1,scale:rnd(.8,1.5)});
        if(Math.random()<.35)mist(a.pos.clone().addScaledVector(dir,-.6).addScaledVector(side,rnd(-1.5,1.5)).setY(.3),{life:1.4,size:1.4,op:.35});
        // loose shards left lying on the sheet
        if(Math.random()<.3){const s=new THREE.Mesh(R.shardG,R.crystal({color:PALE}));s.scale.set(1,rnd(1,2.2),1);s.rotation.set(rnd(-.5,.5),rnd(0,TAU),rnd(-.5,.5));
          const at=a.pos.clone().addScaledVector(dir,-.5).addScaledVector(side,rnd(-1.5,1.5)).setY(.06);
          fx(s,at,run+STAND+2.2-t,(b,dt,k)=>{const q=k>.8?Math.max(.01,1-(k-.8)/.2):1;s.scale.x=s.scale.z=q})}}
      if(t>=run){halted=true;haltT=t;halt(a.pos.clone(),dir,side)}
      return;
    }
    const h=t-haltT;
    if(!calved){
      // rear up to full height with an overshoot, then hold, then crack white and tremble
      const up=h<.12?1+.3*h/.12:h<.24?1.3-.3*(h-.12)/.12:1;
      W.cols.forEach(c=>{c.piv.scale.y=up*(c.front?1:.95);c.piv.position.y=0});
      if(h>STAND-.45){const q=Math.min(1,(h-STAND+.45)/.35);W.mats.forEach(m=>m.emissive.setRGB(.13+.55*q,.35+.45*q,.54+.36*q));
        W.g.position.x+=rnd(-.05,.05)*q;W.g.position.z+=rnd(-.05,.05)*q;
        if(Math.random()<dt*25*q)puff(a.pos.clone().addScaledVector(side,rnd(-1.6,1.6)).setY(rnd(.4,2)),PALE,{n:1,spd:1,life:.3,size:.06})}
      if(h>=STAND){calved=true;sfx('crumble');sfx('slash');W.cols.forEach(c=>{c.fallV=rnd(.5,1.5);c.delay=rnd(0,.18)})}
      return;
    }
    // calving: each column topples forward from its base and smashes when it hits the ground
    const ct=h-STAND;
    W.cols.forEach(c=>{if(c.broken||ct<c.delay)return;c.fallV+=dt*(c.front?9:7);c.lean+=c.fallV*dt;c.piv.rotation.x=c.lean;
      if(c.lean>=(c.front?1.45:1.25)){c.broken=true;c.piv.visible=false;smash(c,a.pos,dir,side)}});
    if(W.cols.every(c=>c.broken))a.life=a.t;
  });
}

function halt(at,dir,side){
  const R=assets();sfx('slam');sfx('boom');B.shake=Math.max(B.shake,.35);lightAt(at.clone().setY(1),ICE,4);
  groundRing(at,{grow:2.2,life:.5,r:1.2});
  for(let k=0;k<14;k++){const p=at.clone().addScaledVector(side,rnd(-1,1)*WIDTH*.5).addScaledVector(dir,.4);
    chunk(p.setY(.3),dir.clone().multiplyScalar(rnd(1.5,4)).add(new V(rnd(-1,1),rnd(3,6),rnd(-1,1))),{geo:R.shardG,mat:R.crystal({color:k%2?PALE:ICE}),scale:rnd(.7,1.3),life:rnd(.8,1.2)})}
  for(let k=-2;k<=2;k++){puff(at.clone().addScaledVector(side,k*.8).setY(1.2),SNOW,{n:6,spd:3.2,up:1,life:.5,size:.1,g:4});
    mist(at.clone().addScaledVector(side,k*.8).addScaledVector(dir,.6).setY(.3),{life:2,size:2,op:.45,drift:dir.clone().multiplyScalar(.5).setY(.08)})}
}

function smash(c,at,dir,side){
  const R=assets(),len=c.h*1.1;
  // where the fallen column lies: from its base out along the aim direction
  const root=at.clone().addScaledVector(side,c.x).addScaledVector(dir,c.z);
  const n=c.front?4:3;
  for(let k=0;k<n;k++){const p=root.clone().addScaledVector(dir,len*(k+.5)/n).setY(.25);
    chunk(p,new V(rnd(-1.6,1.6),rnd(1.2,3.2),rnd(-1.6,1.6)).addScaledVector(dir,rnd(.3,1.4)),{scale:rnd(.9,1.5),mat:R.crystal({color:k%2?PALE:ICE}),life:rnd(1,1.6)})}
  puff(root.clone().addScaledVector(dir,len*.6).setY(.3),SNOW,{n:6,spd:2.2,up:.6,life:.5,size:.09,g:3});
  if(Math.random()<.5)mist(root.clone().addScaledVector(dir,len*.6).setY(.25),{life:2.2,size:1.8,op:.4,drift:new V(rnd(-.2,.2),.05,rnd(-.2,.2))});
  if(Math.random()<.3)sfx('crumble');
  lightAt(root,PALE,1.6);
}

/* lingering: the creature is locked to the ground in a jagged floe on a glassy patch.
   Full height while stunned, it thaws down while slowed, then melts away. */
function floe(g){
  puff(gpos(g),PALE,{n:12,spd:2.6,life:.45,size:.09});
  if(g._glacierFloe)return;g._glacierFloe=true;
  const R=assets(),grp=new THREE.Group(),rad=(g.r||.6)*1.1+.15,boss=g.T&&g.T.boss;
  const hTop=boss?1:Math.min(1,(g.barY||1.7)*.5);
  const lumps=[],n=boss?9:7;
  for(let i=0;i<n;i++){const ang=i*TAU/n+rnd(-.2,.2),m=new THREE.Mesh(R.floeG,R.crystal({color:i%3?ICE:PALE,opacity:.86}));
    const s=rad*rnd(.8,1.05);m.userData={s,sy:hTop/(.3*2)*rnd(.75,1.15)*.9,d:i*.02};
    m.position.set(Math.cos(ang)*rad*.85,0,Math.sin(ang)*rad*.85);m.rotation.set(rnd(-.4,.4),rnd(0,TAU),rnd(-.4,.4));m.scale.setScalar(.01);
    grp.add(m);lumps.push(m)}
  // a few icicle spikes jutting out of the floe
  for(let i=0;i<4;i++){const ang=rnd(0,TAU),m=new THREE.Mesh(R.shardG,R.crystal({color:PALE}));m.position.set(Math.cos(ang)*rad,hTop*.4,Math.sin(ang)*rad);
    m.rotation.set(Math.sin(ang)*-.9,0,Math.cos(ang)*.9);m.userData={s:1,sy:2.4,d:.08};m.scale.setScalar(.01);grp.add(m);lumps.push(m)}
  const patch=new THREE.Mesh(R.decalG,new THREE.MeshBasicMaterial({map:R.patchT,transparent:true,depthWrite:false}));
  const patchA=fx(patch,g.pos.clone().setY(.035),30,(a,dt)=>{patch.scale.setScalar(rad*3.6*Math.min(1,a.t/.15))});
  let melt=-1;
  fx(grp,g.pos.clone().setY(0),30,(a,dt)=>{
    a.pos.copy(g.pos).setY(0);patchA.pos.copy(a.pos).setY(.035);
    const t=a.t;
    // the floe snaps shut, then thaws down to half while the creature is only slowed
    const thaw=g.stun>0?1:Math.max(.5,Math.min(1,g.slow/5+.45));
    if(melt<0&&(g.dead||g.slow<=0||t>12)){melt=0}
    let q=1;if(melt>=0){melt+=dt;q=Math.max(.01,1-melt/.6)}
    lumps.forEach(m=>{const u=m.userData,tt=Math.max(0,t-u.d),e=tt<.1?tt/.1*1.2:tt<.18?1.2-.2*(tt-.1)/.08:1;
      const s=Math.max(.01,u.s*e*q*(melt>=0?1:.6+.4*thaw));m.scale.set(s,Math.max(.01,s*u.sy*thaw),s)});
    patch.material.opacity=melt>=0?q:1;
    if(melt<0&&Math.random()<dt*(g.stun>0?6:3))puff(a.pos.clone().add(new V(rnd(-rad,rad),rnd(.1,hTop),rnd(-rad,rad))),PALE,{n:1,spd:.3,life:.5,size:.05});
    if(melt<0&&g.stun<=0&&Math.random()<dt*4)puff(a.pos.clone().add(new V(rnd(-rad,rad),hTop*.6,rnd(-rad,rad))),ICE,{n:1,spd:.2,life:.6,size:.05,g:3});
    if(melt>=.6){a.life=a.t;patchA.life=patchA.t;g._glacierFloe=false;mist(a.pos.clone().setY(.25),{life:1.2,size:1.4,op:.35})}
  });
}
})();
