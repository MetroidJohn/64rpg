// Avalanche (Ice + Ice + Ice + Wind)
// Look: a mountain comes down on the field. Above the staff a little snow-capped peak of grey rock
// heaves up out of a swirl of pale mint wind, the wind howls round it and loads its top with a
// heavy snow cornice that bulges out over the edge, cracks along its root and breaks away (wind-up).
// The cornice slab tumbles to the ground ahead of the wizard and bursts into three lumpy snowballs
// that roll off down three fanned lines, bounding and tumbling, growing bigger with every turn,
// throwing snow off their sides and dragging a billowing powder cloud behind them (travel).
// As each snowball rolls over a point, the ground buckles and a cluster of seracs (squared-off,
// leaning towers of blue glacier ice with snow on their shoulders) shoves up, tipped forward the
// way the slide is going, over a tongue of fresh avalanche snow. They grow taller down the line.
// A creature that is caught is buried in a heap of lumpy snow with broken ice blocks sticking out,
// snow pattering down on it, until it digs its way out and the heap bursts apart (impact).
// At the bottom of the run the three snowballs smash apart in a big powder blast: a ring of snow
// clouds billows outward and climbs, chunks of snow fly, and a fan of run-out snow is left on the
// ground. Then the seracs topple forward one after another, crumble into snow and sink, and the snow
// tongues slowly melt away (linger).
// Gameplay matches the shared engine's spike lines: 3 lines (±0.38 rad), 8 points 1.3 apart starting
// 1.8 ahead, each hits a creature once within 1.3 + half its radius, 13 x 2.2 damage, slow 5 s,
// stun 0.8 s (applyFX with ice 3, wind 1). Timing tweak only: a 0.45 s wind-up + 0.14 s cornice
// fall, and the points are reached 0.09 s apart (was 0.07 s).
(function(){
const KEY='ice+ice+ice+wind';
const SNOW=0xf4fbff,PALE=0xdff4ff,ICE=0x9fdcff,DEEP=0x3f7fc4,ABYSS=0x234f8e,ROCK=0x6b6a74,ROCK_DK=0x45444e,
  MINT=0xe2fff0,SHADE=0xb9cde0;
const WIND=.45,FALL=.14,LEAD=.07,STEP=.09,N=8,START=1.8,GAP=1.3,SPREAD=.38,STAND=1.5;
const UP=new V(0,1,0),clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-Math.pow(1-clamp(x),3);
const back=x=>{x=clamp(x);const s=2;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2)};
const yawOf=d=>Math.atan2(d.x,d.z);
// a fire-and-forget animated object, cleaned up with the battle's other areas
const fx=(obj,pos,life,fn)=>area({pos,r:0,life,every:99,obj,onUpdate:fn});

// paint vertex colours from a function of the (flat) geometry's positions
function paint(g,fn){const p=g.attributes.position,col=[],c=new THREE.Color();
  for(let i=0;i<p.count;i++){fn(c,p.getX(i),p.getY(i),p.getZ(i));col.push(c.r,c.g,c.b)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}
// lumpy snowball: a jittered icosphere, sunlit white on top, blue-grey in the shade
function ballGeo(){
  const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position,seen={};
  for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();
    const f=seen[k]||(seen[k]=rnd(.84,1.12));p.setXYZ(i,p.getX(i)*f,p.getY(i)*f,p.getZ(i)*f)}
  const s=new THREE.Color(SNOW),sh=new THREE.Color(SHADE);
  return paint(flat(g),(c,x,y)=>c.copy(sh).lerp(s,clamp(.45+y*.6)));
}
// serac: a squared ice tower with a broken, slanted top, deep blue at the root, pale at the brow,
// plus a snow cap sitting on its shoulder
function seracGeo(){
  const g=new THREE.BoxGeometry(.5,1,.5,1,3,1).translate(0,.5,0),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>.99)p.setY(i,y+p.getX(i)*.5+p.getZ(i)*.25);
    else if(y>.01){const f=1+Math.sin(y*9+p.getX(i)*3)*.08;p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)}}
  const lo=new THREE.Color(ABYSS),mid=new THREE.Color(DEEP),hi=new THREE.Color(PALE);
  return paint(flat(g),(c,x,y)=>c.copy(y<.5?lo.clone().lerp(mid,y*2):mid.clone().lerp(hi,clamp((y-.5)*1.6))));
}
function capGeo(){
  const g=new THREE.DodecahedronGeometry(.3,0).scale(1.15,.45,1.15);
  const s=new THREE.Color(SNOW),sh=new THREE.Color(SHADE);
  return paint(flat(g),(c,x,y)=>c.copy(sh).lerp(s,clamp(.5+y*3)));
}
// the little mountain: a 5-sided peak, grey rock below, snowfield above
function peakGeo(){
  const g=new THREE.ConeGeometry(.62,1,5,3).translate(0,.5,0),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>.05&&y<.95){const f=1+Math.sin(i*1.7)*.12;p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)}}
  const r=new THREE.Color(ROCK_DK),r2=new THREE.Color(ROCK),s=new THREE.Color(SNOW);
  return paint(flat(g),(c,x,y)=>c.copy(y>.5?s:r.clone().lerp(r2,y*2)));
}
// burial heap: a squashed, lumpy dome of snow
function moundGeo(){
  const g=new THREE.DodecahedronGeometry(1,1),p=g.attributes.position,seen={};
  for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();
    const f=seen[k]||(seen[k]=rnd(.85,1.1));let y=p.getY(i)*f;if(y<0)y*=.15;p.setXYZ(i,p.getX(i)*f,y,p.getZ(i)*f)}
  const s=new THREE.Color(SNOW),sh=new THREE.Color(SHADE);
  return paint(flat(g),(c,x,y)=>c.copy(sh).lerp(s,clamp(.35+y*.7)));
}
let A=null;
function assets(){
  if(A)return A;
  // soft powder cloud blob for sprites
  const cloudT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);
    for(const [cx,cy,r] of [[16,18,11],[10,15,7],[22,14,8],[16,11,7]]){const g=x.createRadialGradient(cx,cy,1,cx,cy,r);
      g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.6,'rgba(240,248,255,.55)');g.addColorStop(1,'rgba(230,242,255,0)');
      x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill()}});
  // tongue of fresh avalanche snow: lumpy edges, a few blue shadow lumps
  const tongueT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);
    x.beginPath();for(let i=0;i<=8;i++){const y=i*s/8;x[i?'lineTo':'moveTo'](3+((i*5)%4)*1.3,y)}for(let i=8;i>=0;i--){const y=i*s/8;x.lineTo(s-3-((i*3)%4)*1.3,y)}x.closePath();
    x.fillStyle='rgba(246,251,255,.95)';x.fill();
    x.fillStyle='rgba(170,200,230,.8)';for(let i=0;i<7;i++){const a=6+((i*9)%20),b=(i*11)%s;x.beginPath();x.arc(a,b,1.6,0,TAU);x.fill()}
    x.strokeStyle='rgba(185,210,235,.9)';x.lineWidth=1;for(let i=0;i<4;i++){x.beginPath();x.moveTo(8+i*5,2);x.lineTo(7+i*5,s-2);x.stroke()}});
  // run-out fan of snow at the bottom of the slide
  const fanT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    x.beginPath();for(let i=0;i<=16;i++){const a=i*TAU/16,r=24+((i*7)%5)*1.5;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
    const g=x.createRadialGradient(0,0,2,0,0,30);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.7,'rgba(235,246,255,.9)');g.addColorStop(1,'rgba(200,225,245,.5)');
    x.fillStyle=g;x.fill();x.fillStyle='rgba(170,200,230,.85)';
    for(let i=0;i<14;i++){const a=i*TAU/14,r=10+((i*5)%12);x.beginPath();x.arc(Math.cos(a)*r,Math.sin(a)*r,2,0,TAU);x.fill()}});
  A={cloudT,tongueT,fanT,ballG:ballGeo(),seracG:seracGeo(),capG:capGeo(),peakG:peakGeo(),moundG:moundGeo(),
    corniceG:paint(flat(new THREE.BoxGeometry(.9,.26,.55,2,1,1)),(c,x,y)=>c.setHex(SNOW).lerp(new THREE.Color(SHADE),clamp(.5-y*2))),
    chunkG:[flat(new THREE.DodecahedronGeometry(.2,0)),flat(new THREE.OctahedronGeometry(.22,0)),flat(new THREE.TetrahedronGeometry(.25,0))],
    blockG:paint(flat(new THREE.BoxGeometry(.32,.5,.28)),(c,x,y)=>c.setHex(DEEP).lerp(new THREE.Color(PALE),clamp(.5+y*1.6))),
    ringG:new THREE.TorusGeometry(1,.14,3,20).rotateX(Math.PI/2),
    planeG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    snowM:()=>new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,emissive:0x1a2633}),
    iceM:()=>new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,emissive:0x0e2240,transparent:true,opacity:.88}),
    decal:(map,o)=>basic(0xffffff,{map,transparent:true,depthWrite:false,...o}),
  };
  return A;
}
// a billowing powder cloud sprite that grows, rises and fades
function powder(pos,size,life,vel,col){
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:A.cloudT,color:col||0xffffff,transparent:true,depthWrite:false,opacity:0}));
  sp.scale.setScalar(size*.4);const v=vel||new V(0,.6,0),grow=rnd(1.8,2.6);
  fx(sp,pos.clone(),life,(a,dt)=>{const k=a.t/life;a.pos.addScaledVector(v,dt);v.multiplyScalar(1-1.6*dt);
    sp.scale.setScalar(size*(.4+grow*ease(k*1.4)));sp.material.opacity=.8*Math.min(1,k*8)*(1-k)});
}
// snow chunk thrown out on an arc, lands and melts
function chunk(pos,v,big){
  const m=new THREE.Mesh(big?A.blockG:A.chunkG[Math.random()*3|0],big?A.iceM():new THREE.MeshLambertMaterial({color:SNOW,emissive:0x1a2633}));
  const spin=new V(rnd(-7,7),rnd(-5,5),rnd(-7,7));let landed=-1;m.scale.setScalar(rnd(.8,1.3));
  fx(m,pos.clone(),2.2,(a,dt)=>{const t=a.t;
    if(landed<0){a.pos.addScaledVector(v,dt);v.y-=14*dt;m.rotation.x+=spin.x*dt;m.rotation.y+=spin.y*dt;m.rotation.z+=spin.z*dt;
      if(a.pos.y<.12&&v.y<0){a.pos.y=.12;landed=t;puff(a.pos,SNOW,{n:2,spd:.7,up:.6,life:.35,size:.07})}}
    else{const q=clamp((t-landed-.4)/1);m.scale.setScalar(Math.max(.01,(1-q)*1.1));a.pos.y=.12-.15*q}});
}

/* ---------- wind-up: the peak, its cornice, and the break ---------- */
function peak(o,land){
  const grp=new THREE.Group(),mt=new THREE.Mesh(A.peakG,A.snowM());mt.scale.set(1,1.15,1);grp.add(mt);
  const hinge=new THREE.Group();hinge.position.set(0,.98,.12);mt.add(hinge);
  const cor=new THREE.Mesh(A.corniceG,A.snowM());cor.position.set(0,.05,.25);cor.scale.setScalar(.01);hinge.add(cor);
  grp.rotation.y=yawOf(o.dir);
  const at=P.pos.clone().addScaledVector(o.dir,.45).setY(2.9);
  grp.scale.setScalar(.01);
  const corW=new V(),drop=new V(),from=new V(),to=land.clone().setY(.25);let fell=0;
  fx(grp,at,WIND+FALL+.5,(a)=>{const t=a.t;
    const k=back(t/.2);grp.scale.setScalar(Math.max(.01,1.15*k*(t>WIND+.1?1-clamp((t-WIND-.1)/.35):1)));
    a.pos.y=at.y+(1-k)*-.6;grp.rotation.y=yawOf(o.dir)+Math.sin(t*3)*.15;
    // wind loads the cornice: it grows out over the edge, then sags as it cracks
    if(t<WIND){cor.scale.setScalar(.01+ease((t-.08)/.25));cor.position.z=.25+ .18*ease((t-.08)/.25);
      hinge.rotation.x=t>.3?clamp((t-.3)/.15)*.35+Math.sin(t*90)*.04:0;
      if(t>.3&&Math.random()<.5)puff(cor.getWorldPosition(new V()),SNOW,{n:1,spd:.5,life:.3,size:.05,g:5})}
    else if(!fell){fell=1;cor.getWorldPosition(from);hinge.remove(cor);sfx('crumble');B.shake=Math.max(B.shake,.12);
      puff(from,SNOW,{n:10,spd:1.4,life:.5,size:.09,g:6});
      // the slab tumbles down to the ground ahead
      const sl=new THREE.Mesh(A.corniceG,A.snowM());sl.scale.setScalar(1.2);
      fx(sl,from.clone(),FALL+.02,(b)=>{const q=clamp(b.t/FALL);b.pos.lerpVectors(from,to,q*q);b.pos.y+=Math.sin(q*Math.PI)*.35;sl.rotation.x+=.3;sl.rotation.z+=.12})}
    // the swirl of mint wind round the peak
    for(let j=0;j<2;j++){const an=t*14+j*Math.PI,r=.75*grp.scale.x+.15;
      puff(a.pos.clone().add(new V(Math.cos(an)*r,.25+j*.4+Math.sin(t*6)*.1,Math.sin(an)*r)),j?MINT:SNOW,{n:1,spd:.12,life:.25,size:.06})}
    if(t>WIND+.1&&Math.random()<.6)puff(a.pos.clone().add(new V(rnd(-.4,.4),rnd(0,.6),rnd(-.4,.4))),ROCK,{n:1,spd:.4,g:6,life:.4,size:.06})});
  sfx('wind');later(.12,()=>sfx('crumble'));later(.3,()=>sfx('ice'));
}

/* ---------- travel: a growing snowball down each line ---------- */
function snowball(base,d,L,t0){
  const perp=new V(d.z,0,-d.x),ball=new THREE.Mesh(A.ballG,A.snowM()),hold=new THREE.Group();hold.add(ball);
  const end=START+(N-1)*GAP+.7,life=LEAD+(N-1)*STEP+.7*STEP/GAP+.02;let ang=0,last=START-LEAD*GAP/STEP,puffAcc=0;
  const radius=s=>.24+.4*clamp((s-START+1)/((N-1)*GAP));
  ball.scale.setScalar(radius(last));
  fx(hold,base.clone().addScaledVector(d,last).setY(.3),life,(a,dt)=>{
    const s=Math.min(end,START+(a.t-LEAD)/STEP*GAP),r=radius(s);
    ang+=(s-last)/r;last=s;ball.scale.setScalar(r);
    ball.setRotationFromAxisAngle(perp,ang);
    a.pos.copy(base).addScaledVector(d,s);a.pos.y=r*.85+Math.abs(Math.sin(a.t*17+L))*.18*r/.4;
    puffAcc+=dt;if(puffAcc>.05){puffAcc=0;
      const side=Math.random()<.5?-1:1;
      puff(a.pos.clone().addScaledVector(perp,side*r*.8).setY(.15),SNOW,{n:2,spd:1,up:1.6,g:7,life:.45,size:.08});
      powder(a.pos.clone().addScaledVector(d,-r*1.2).setY(r*.5),r*1.5,.8,d.clone().multiplyScalar(-.4).add(new V(rnd(-.3,.3),.9,rnd(-.3,.3))))}
  });
  return life;
}

/* ---------- each point: snow tongue and a serac cluster ---------- */
function point(pt,d,i,L){
  const yaw=yawOf(d),perp=new V(d.z,0,-d.x),h=.5+i*.11,life=STAND+i*STEP*.4+L*.1+1.1;
  const tg=new THREE.Mesh(A.planeG,A.decal(A.tongueT,{opacity:0}));tg.rotation.y=yaw;tg.scale.set(1.5,1,GAP*1.15);
  fx(tg,pt.clone().setY(.02+L*.002),life+1.6,(a)=>{tg.scale.x=.2+1.4*ease(a.t/.15);tg.material.opacity=.92*clamp(a.t/.06)*clamp((life+1.6-a.t)/1.2)});
  // two or three seracs, pushed up and tipped forward down the slide
  const n=i%2?2:3,grp=new THREE.Group();grp.rotation.y=yaw;
  const towers=[];for(let j=0;j<n;j++){const tw=new THREE.Group(),s=new THREE.Mesh(A.seracG,A.iceM()),cap=new THREE.Mesh(A.capG,A.snowM());
    const sx=rnd(.8,1.15),sy=h*rnd(.8,1.15)*(j===0?1.15:.85);s.scale.set(sx,sy,sx);cap.position.y=sy*.92;cap.rotation.y=rnd(0,3);cap.scale.setScalar(sx*rnd(.9,1.2));
    tw.add(s,cap);tw.position.set((j-(n-1)/2)*.42+rnd(-.08,.08),0,rnd(-.2,.2));tw.rotation.y=rnd(-.5,.5);
    tw.userData={lean:rnd(.18,.32),side:rnd(-.15,.15),del:j*.03,topple:STAND+i*STEP*.4+L*.1+rnd(0,.25)};grp.add(tw);towers.push(tw)}
  fx(grp,pt.clone(),life,(a)=>{const t=a.t;
    towers.forEach(tw=>{const u=tw.userData,k=back((t-u.del)/.2);
      tw.position.y=-h*1.6*(1-k);tw.rotation.x=u.lean*ease((t-u.del)/.25);tw.rotation.z=u.side;
      if(t>u.topple){const q=clamp((t-u.topple)/.7);tw.rotation.x=u.lean+1.2*q*q;tw.position.y=-h*1.2*q*q;
        tw.scale.setScalar(1-.5*q);if(!u.done){u.done=1;sfx('crumble')}
        if(Math.random()<.35)puff(a.pos.clone().add(new V(rnd(-.5,.5),rnd(.1,.6),rnd(-.5,.5))),SNOW,{n:1,spd:.6,up:.8,g:4,life:.45,size:.08})}})});
  // the ground buckles: snow and ice chips fly
  const p0=pt.clone().setY(.15);
  puff(p0,SNOW,{n:6,spd:1.6,up:2.2,g:9,life:.6,size:.1});burst(p0.clone().setY(.4),ICE,6,3,.1);
  powder(p0.clone().setY(.35),.9+i*.08,1.1,perp.clone().multiplyScalar(rnd(-.6,.6)).add(new V(0,.5,0)));
  if(i%2===0&&L===1)sfx('ice');if(i%3===1&&L===0)sfx('crumble');
}

/* ---------- hit: buried in a snow heap ---------- */
function bury(g){
  if(g._avBury)return;g._avBury=1;
  const grp=new THREE.Group(),sz=Math.max(.65,g.r*1.25),tall=(g.hy||.7)+.15;
  const heap=new THREE.Mesh(A.moundG,A.snowM());heap.scale.set(sz,tall,sz);grp.add(heap);
  const blocks=[0,1,2].map(j=>{const b=new THREE.Mesh(A.blockG,A.iceM()),an=j*TAU/3+rnd(-.3,.3);
    b.position.set(Math.cos(an)*sz*.7,tall*.55,Math.sin(an)*sz*.7);b.rotation.set(rnd(-.6,.6),rnd(0,3),Math.cos(an)*.7);b.scale.setScalar(sz*1.1);grp.add(b);return b});
  let free=-1;sfx('crumble');
  fx(grp,g.pos.clone(),5,(a)=>{const t=a.t;a.pos.copy(g.pos).setY(0);
    if(free<0&&(t>.5&&(g.dead||g.stun<=0)||t>3.5)){free=t;sfx('crumble');
      burst(gpos(g),SNOW,16,3.6,.12);powder(g.pos.clone().setY(.5),1.4,.9);
      for(let j=0;j<5;j++){const an=j*TAU/5+rnd(-.3,.3);chunk(g.pos.clone().setY(.5),new V(Math.cos(an)*rnd(1.5,2.5),rnd(3,4.5),Math.sin(an)*rnd(1.5,2.5)),j<2)}}
    const r=free<0?back(t/.18):1;
    if(free<0){heap.scale.set(sz*r,tall*r,sz*r);blocks.forEach(b=>b.visible=r>.6);
      if(Math.random()<.25)puff(gpos(g).add(new V(rnd(-.4,.4),.8,rnd(-.4,.4))),SNOW,{n:1,spd:.2,g:2,life:.6,size:.05})}
    else{grp.visible=false;a.life=0;g._avBury=0}});
}

/* ---------- finale: the powder blast at the bottom of the run ---------- */
function blast(at,d){
  sfx('boom');sfx('wind');B.shake=Math.max(B.shake,.45);lightAt(at,PALE,6);
  const c0=at.clone().setY(.6);
  burst(c0,SNOW,26,6,.16);burst(c0,ICE,12,4.5,.12);
  for(let j=0;j<10;j++){const an=j/10*TAU;
    powder(at.clone().setY(.4),1.6,1.8,new V(Math.cos(an)*3.2,rnd(.6,1.4),Math.sin(an)*3.2),j%3?0xffffff:0xe6f2ff)}
  powder(at.clone().setY(1),2.6,2,new V(0,1.6,0));
  for(let j=0;j<7;j++){const an=yawOf(d)+(j-3)*.5;chunk(c0.clone(),new V(Math.sin(an)*rnd(1.8,3),rnd(3.5,5.5),Math.cos(an)*rnd(1.8,3)),j%3===0)}
  const ring=new THREE.Mesh(A.ringG,basic(PALE,{transparent:true,depthWrite:false}));
  fx(ring,at.clone().setY(.15),.6,(a)=>{const s=.4+a.t/.6*3.6;ring.scale.set(s,1,s);ring.material.opacity=.8*(1-a.t/.6)});
  const fan=new THREE.Mesh(A.planeG,A.decal(A.fanT,{opacity:0}));fan.rotation.y=rnd(0,3);
  fx(fan,at.clone().setY(.03),4,(a)=>{fan.scale.setScalar(.5+3.4*ease(a.t/.3));fan.material.opacity=.92*clamp(a.t/.05)*clamp((4-a.t)/1.3)});
}

CAST[KEY]=function(o){
  assets();
  const C=countsOf(KEY),M=2.2,DMG=13*M,base=P.pos.clone().setY(0),hit=new Set();
  const dirs=[0,1,2].map(L=>o.dir.clone().setY(0).normalize().applyAxisAngle(UP,(L-1)*SPREAD));
  const land=base.clone().addScaledVector(dirs[1],START-LEAD*GAP/STEP);
  peak(o,land);
  const T0=WIND+FALL;
  later(T0,()=>{B.shake=Math.max(B.shake,.22);sfx('boom');burst(land.clone().setY(.3),SNOW,18,4,.14);powder(land.clone().setY(.4),1.6,1);
    dirs.forEach((d,L)=>snowball(base,d,L,0))});
  for(let L=0;L<3;L++)for(let i=0;i<N;i++)later(T0+LEAD+i*STEP,()=>{
    const pt=base.clone().addScaledVector(dirs[L],START+i*GAP);
    point(pt,dirs[L],i,L);
    for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pt)<1.3+g.r*.5){hit.add(g);applyFX(g,DMG,C,EL.ice.css);bury(g)}
  });
  later(T0+LEAD+(N-1)*STEP+.07,()=>{const end=base.clone().addScaledVector(dirs[1],START+(N-1)*GAP+.9);blast(end,dirs[1]);
    [0,2].forEach(L=>{const e=base.clone().addScaledVector(dirs[L],START+(N-1)*GAP+.7);burst(e.clone().setY(.5),SNOW,14,4,.14);powder(e.clone().setY(.5),1.8,1.5,new V(0,1,0))})});
};
})();
