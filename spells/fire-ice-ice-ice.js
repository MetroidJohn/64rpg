// Magma Glacier (Fire + Ice + Ice + Ice)
// Look: a glacier with a volcano under it. Above the staff a molten heart glows while six plates
// of glacier ice slam shut around it, and a crust of frost spreads round the wizard's feet. The
// heart cracks red and dives into the ground ahead, and a magma fissure tears open along the aim
// line. As it runs, the ground buckles into a pressure ridge: at every point two great slabs of
// glacier ice (deep blue at the root, snow-white at the brow) shove up out of the earth on either
// side of the fissure and tip outward like a book falling open, lit orange from below, while lava
// spatters out of the gap and ice chips and steam fly. The slabs grow taller toward the far end,
// where the glacier's snout heaves up: a leaning iceberg with a molten core glowing through it,
// which throbs, cracks and calves apart into tumbling ice blocks while its core bursts into a lava
// splash and a magma pool. A hit creature is pinned in a tent of three ice slabs that lean in over
// it with embers glowing at its feet, which fall away and melt when it breaks free. Afterwards the
// ridge slowly sinks back into the earth, the fissure cools from yellow to red to black obsidian,
// and steam drifts off the frost sheet left along the path.
// Gameplay matches the shared engine's spike line: 8 points 1.3 apart starting 1.8 ahead, each hits
// a creature once within 1.3 + half its radius, 13 x 2.2 damage, burn 2.5 s, slow 5 s, stun 0.8 s
// (applyFX with fire 1, ice 3). Timing tweak only: a 0.45 s wind-up and points 0.09 s apart (was 0.07 s).
(function(){
const KEY='fire+ice+ice+ice';
const ICE=0x8fe3ff,PALE=0xeafcff,DEEP=0x2f6fb8,ABYSS=0x1a3f7a,EMBER=0xff5a1e,HOT=0xffb347,GOLD=0xfff0a0,RED=0xb8200a,
  CRUST=0x2a2024,STEAM=0x6a7684;
const WIND=.45,DIVE=.12,STEP=.09,N=8,START=1.8,GAP=1.3,STAND=1.6,SINK=1.3;
const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
const UP=new V(0,1,0),clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-Math.pow(1-clamp(x),3);
const back=x=>{x=clamp(x);const s=2.2;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2)};

// box of unit size with its root at y=0, vertex-coloured: abyss blue root, pale brow, and the face
// at local x=0 (the side facing the fissure) tinted hot near the bottom
function slabGeo(w,h,t,side,hot){
  const g=flat(new THREE.BoxGeometry(t,h,w,1,2,1).translate(side*t/2,h/2,0)),p=g.attributes.position,col=[];
  const lo=new THREE.Color(ABYSS),mid=new THREE.Color(DEEP),hi=new THREE.Color(PALE),warm=new THREE.Color(hot),c=new THREE.Color();
  // jagged brow: push the top vertices about so every slab top is broken, not square
  for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>h*.99){const z=p.getZ(i);p.setY(i,y+(z>0?.22:-.12)*h*.5)}}
  for(let i=0;i<p.count;i++){const y=p.getY(i)/h,x=p.getX(i);
    c.copy(y<.5?lo.clone().lerp(mid,y*2):mid.clone().lerp(hi,(y-.5)*2));
    if(Math.abs(x)<1e-3)c.lerp(warm,clamp(1-y*1.6)*.85);
    col.push(c.r,c.g,c.b)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
  return g;
}
// faceted, leaning iceberg: a 5-sided frustum with jittered rings
function bergGeo(){
  const g=new THREE.CylinderGeometry(.55,1.05,3.2,5,3).translate(0,1.6,0),p=g.attributes.position;
  // jitter keyed on ring and corner, so the seam's duplicate vertices move together
  for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),z=p.getZ(i);if(y<3.15&&y>.05){const k=Math.round((Math.atan2(z,x)+Math.PI)/(TAU/5))%5,f=1+.14*Math.sin(k*2.3+y*3.1);p.setX(i,x*f);p.setZ(i,z*f)}
    if(y>3.15)p.setY(i,y+p.getX(i)*.45)}
  const f=flat(g),q=f.attributes.position,col=[],lo=new THREE.Color(ABYSS),hi=new THREE.Color(PALE),c=new THREE.Color();
  for(let i=0;i<q.count;i++){c.copy(lo).lerp(hi,clamp(q.getY(i)/3.4));col.push(c.r,c.g,c.b)}
  f.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  return f;
}
let A=null;
function assets(){
  if(A)return A;
  // fissure: a jagged lava crack, white-hot down the middle
  const crackT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);
    const edge=(k,w)=>{x.beginPath();for(let i=0;i<=8;i++){const y=i*s/8;x[i?'lineTo':'moveTo'](s/2-w-((i*5+k)%3)*1.6,y)}for(let i=8;i>=0;i--){const y=i*s/8;x.lineTo(s/2+w+((i*7+k)%3)*1.6,y)}x.closePath()};
    edge(0,9);x.fillStyle='rgba(150,25,10,1)';x.fill();edge(1,6);x.fillStyle='rgba(255,96,24,1)';x.fill();
    edge(2,3);x.fillStyle='rgba(255,200,90,1)';x.fill();edge(3,1);x.fillStyle='rgba(255,250,210,1)';x.fill();
    x.fillStyle='rgba(60,20,20,1)';for(let i=0;i<5;i++)x.fillRect(s/2-6+((i*11)%12),(i*7)%s,2,1)});
  // frost sheet: pale crusted ice with crystal scratches, ragged edges
  const frostT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);
    x.beginPath();for(let i=0;i<=8;i++){const y=i*s/8;x[i?'lineTo':'moveTo'](3+((i*3)%4),y)}for(let i=8;i>=0;i--){const y=i*s/8;x.lineTo(s-3-((i*5)%4),y)}x.closePath();
    const g=x.createLinearGradient(0,0,s,0);g.addColorStop(0,'rgba(200,240,255,.35)');g.addColorStop(.3,'rgba(225,250,255,.85)');g.addColorStop(.7,'rgba(225,250,255,.85)');g.addColorStop(1,'rgba(200,240,255,.35)');
    x.fillStyle=g;x.fill();x.strokeStyle='rgba(120,190,235,.9)';x.lineWidth=1;
    for(let i=0;i<7;i++){const a=rnd(4,s-4),b=rnd(0,s);x.beginPath();x.moveTo(a,b);x.lineTo(a+rnd(-5,5),b+rnd(3,7));x.stroke()}});
  // frost bloom round the feet: a six-armed crust of ice with a red crack running off one way
  const bloomT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    x.fillStyle='rgba(215,248,255,.8)';for(let i=0;i<6;i++){x.save();x.rotate(i*Math.PI/3);x.beginPath();x.moveTo(-5,0);x.lineTo(0,-29);x.lineTo(5,0);x.fill();
      x.beginPath();x.moveTo(0,-14);x.lineTo(-8,-22);x.lineTo(-1,-17);x.moveTo(0,-14);x.lineTo(8,-22);x.lineTo(1,-17);x.fill();x.restore()}
    x.beginPath();x.arc(0,0,11,0,TAU);x.fill();
    x.strokeStyle='rgba(255,90,30,1)';x.lineWidth=2;x.beginPath();x.moveTo(0,0);x.lineTo(2,-8);x.lineTo(-1,-16);x.lineTo(1,-24);x.lineTo(-1,-31);x.stroke()});
  // glow painted on a slab's inner face: hot at the root, gone by mid-height
  const glowT=tex(16,(x,s)=>{const g=x.createLinearGradient(0,s,0,0);g.addColorStop(0,'rgba(255,190,80,1)');g.addColorStop(.35,'rgba(255,80,20,.6)');g.addColorStop(1,'rgba(255,60,10,0)');x.fillStyle=g;x.fillRect(0,0,s,s)});
  // magma pool left by the snout: crusted rim, glowing heart
  const poolT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    x.beginPath();for(let i=0;i<=12;i++){const a=i*TAU/12,r=25+((i*7)%4)*1.6;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
    const g=x.createRadialGradient(0,0,1,0,0,29);g.addColorStop(0,'rgba(255,245,190,1)');g.addColorStop(.3,'rgba(255,140,40,1)');g.addColorStop(.7,'rgba(190,40,12,1)');g.addColorStop(1,'rgba(50,30,34,1)');
    x.fillStyle=g;x.fill();x.strokeStyle='rgba(40,25,30,1)';x.lineWidth=1.5;
    for(let i=0;i<7;i++){const a=i*TAU/7+.3;x.beginPath();x.moveTo(Math.cos(a)*8,Math.sin(a)*8);x.lineTo(Math.cos(a+.2)*16,Math.sin(a+.2)*16);x.lineTo(Math.cos(a)*24,Math.sin(a)*24);x.stroke()}});
  A={crackT,frostT,bloomT,glowT,poolT,
    slab:[-1,1].map(sd=>slabGeo(1.2,1.7,.34,sd,HOT)),
    tent:slabGeo(.75,1.25,.18,-1,EMBER),
    bergG:bergGeo(),
    coreG:new THREE.OctahedronGeometry(.42,0),heartG:new THREE.IcosahedronGeometry(.14,0),
    plateG:flat(new THREE.BoxGeometry(.24,.24,.05)),
    chunkG:[flat(new THREE.DodecahedronGeometry(.42,0)),flat(new THREE.OctahedronGeometry(.5,0)),flat(new THREE.TetrahedronGeometry(.55,0))],
    planeG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    glowG:new THREE.PlaneGeometry(1,1).translate(0,.5,0).rotateY(Math.PI/2),
    iceV:()=>new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,emissive:0x0c1e3a}),
    iceT:()=>new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,emissive:0x0c1e3a,transparent:true,opacity:.72}),
    decal:(map,o)=>basic(0xffffff,{map,transparent:true,depthWrite:false,...o}),
  };
  return A;
}
// a fire-and-forget animated object, cleaned up with the battle's other areas
const fx=(obj,pos,life,fn)=>area({pos,r:0,life,every:99,obj,onUpdate:fn});
const yawOf=d=>Math.atan2(d.x,d.z);

/* ---------- wind-up: the molten heart sealed in glacier plates ---------- */
function heart(o,first){
  const grp=new THREE.Group(),core=new THREE.Mesh(A.heartG,basic(HOT)),glow=new THREE.Mesh(A.heartG,basic(EMBER,{...add,opacity:.75}));
  glow.scale.setScalar(2);grp.add(core,glow);
  const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(a=>new V(...a));
  const plates=dirs.map((d,i)=>{const m=new THREE.Mesh(A.plateG,new THREE.MeshLambertMaterial({color:ICE,emissive:0x163a66}));
    m.lookAt(d);m.userData={d,delay:.04+i*.035};grp.add(m);return m});
  const from=P.pos.clone().addScaledVector(o.dir,.25).setY(2.75),to=first.clone().setY(.1);
  grp.scale.setScalar(.01);
  fx(grp,from.clone(),WIND+DIVE+.02,(a)=>{const t=a.t;
    grp.scale.setScalar(Math.min(1.5,.3+t*6));grp.rotation.y+=.12;grp.rotation.x+=.05;
    plates.forEach(m=>{const k=back((t-m.userData.delay)/.18);m.position.copy(m.userData.d).multiplyScalar(1.1-.92*k)});
    const crack=clamp((t-.3)/.12);plates.forEach(m=>m.material.emissive.setHex(crack>0?new THREE.Color(0x163a66).lerp(new THREE.Color(EMBER),crack*.8).getHex():0x163a66));
    glow.scale.setScalar(2+Math.sin(t*40)*.3+crack);
    if(Math.random()<.5)puff(a.pos,Math.random()<.5?EMBER:PALE,{n:1,spd:.6,life:.35,size:.05});
    if(t>WIND){const k=clamp((t-WIND)/DIVE);a.pos.lerpVectors(from,to,k*k);a.pos.y+=Math.sin(k*Math.PI)*.6}});
  // frost bloom spreading round the wizard's feet, its red crack pointing down the aim line
  const bl=new THREE.Mesh(A.planeG,A.decal(A.bloomT,{opacity:0}));bl.rotation.y=yawOf(o.dir)+Math.PI;
  fx(bl,P.pos.clone().setY(.035),WIND+1.4,(a)=>{const t=a.t;bl.scale.setScalar(.3+2.2*ease(t/.35));bl.material.opacity=Math.min(.9,t*4)*clamp((WIND+1.4-t)/.8)});
  sfx('fire');later(.16,()=>sfx('ice'));later(.28,()=>sfx('ice'));
}

/* ---------- the ridge: fissure, frost sheet and two slabs per point ---------- */
function fissure(pt,d,i){
  const yaw=yawOf(d),life=STAND+SINK+1.4-i*STEP*.5;
  const fr=new THREE.Mesh(A.planeG,A.decal(A.frostT,{opacity:.8}));fr.rotation.y=yaw;fr.scale.set(2.5,1,GAP*1.08);
  fx(fr,pt.clone().setY(.015),life+.6,(a)=>{fr.scale.x=2.5*ease(a.t/.2)+.01;fr.material.opacity=.8*clamp((life+.6-a.t)/1)});
  const cr=new THREE.Mesh(A.planeG,A.decal(A.crackT));cr.rotation.y=yaw;cr.scale.set(.01,1,GAP*1.1);
  const hot=new THREE.Color(0xffffff),warm=new THREE.Color(0xff7a50),cold=new THREE.Color(CRUST);
  fx(cr,pt.clone().setY(.028),life,(a)=>{const t=a.t;cr.scale.x=.01+.8*ease(t/.12);
    const k=clamp((t-.7)/2.2);cr.material.color.copy(k<.5?hot.clone().lerp(warm,k*2):warm.clone().lerp(cold,(k-.5)*2));
    cr.material.opacity=clamp((life-t)/.6);
    if(k>.35&&k<.95&&Math.random()<.04)puff(a.pos.clone().setY(.2),STEAM,{n:1,spd:.25,up:2.4,life:1,size:.2})});
}
function slabs(pt,d,i){
  const yaw=yawOf(d),perp=new V(Math.cos(yaw),0,-Math.sin(yaw)),scale=.5+i*.1;
  [-1,1].forEach(sd=>{
    const hold=new THREE.Group();hold.rotation.y=yaw+rnd(-.08,.08);
    const s=new THREE.Mesh(A.slab[sd<0?0:1],A.iceV());s.scale.set(1,scale*rnd(.9,1.12),rnd(.9,1.05));hold.add(s);
    const gl=new THREE.Mesh(A.glowG,A.decal(A.glowT,{side:THREE.DoubleSide,opacity:.9}));gl.position.x=-sd*.012;gl.scale.set(1,1,1.18);s.add(gl);
    const tilt=rnd(.55,.75),wob=rnd(-.08,.08),stand=STAND-i*STEP*.4+rnd(0,.15);
    s.position.y=-2.2;
    fx(hold,pt.clone().addScaledVector(perp,sd*.42),stand+SINK+.05,(a)=>{const t=a.t;
      const k=back(t/.22);s.position.y=-2.2*(1-k);s.rotation.z=-sd*tilt*ease(t/.3);s.rotation.x=wob;
      gl.material.opacity=.9*(1-clamp((t-.5)/1.8));
      if(t>stand){const q=clamp((t-stand)/SINK);s.position.y=-2.4*q*q;s.rotation.z=-sd*(tilt+.25*q);
        if(Math.random()<.12)puff(a.pos.clone().setY(.15),PALE,{n:1,spd:.6,up:.8,life:.4,size:.07})}});
  });
  // the gap spits lava, ice chips and steam
  const p0=pt.clone().setY(.12);
  puff(p0,EMBER,{n:7,spd:1.8,up:2.4,g:9,life:.7,size:.09});puff(p0,GOLD,{n:3,spd:1.2,up:3,g:9,life:.5,size:.07});
  burst(p0.clone().setY(.5),PALE,7,3.2,.12);puff(p0.clone().setY(.4),STEAM,{n:3,spd:.5,up:1.6,life:.9,size:.25});
  lightAt(pt,EMBER,3+i*.3);if(i%2===0)sfx('ice');if(i%3===1)sfx('crumble');
}

/* ---------- hit: a tent of ice slabs pinned over the creature ---------- */
function pin(g){
  if(g._magmaPin)return;g._magmaPin=1;
  const grp=new THREE.Group(),sz=Math.max(.85,g.r*1.45),lift=g.T.ranged?.35:0;
  const ss=[0,1,2].map(j=>{const h=new THREE.Group();h.rotation.y=j*TAU/3+rnd(-.2,.2);
    const s=new THREE.Mesh(A.tent,A.iceV());s.position.x=-g.r-.25;s.scale.setScalar(sz);h.add(s);grp.add(h);return s});
  const em=new THREE.Mesh(A.planeG,A.decal(A.poolT,{opacity:.85}));em.scale.setScalar(g.r*2.2);em.position.y=.03;grp.add(em);
  let free=-1;
  fx(grp,g.pos,5,(a)=>{const t=a.t;
    if(free<0&&(t>.5&&(g.dead||g.stun<=0)||t>3.5)){free=t;sfx('crumble');burst(gpos(g),PALE,12,3.5,.12);puff(g.pos.clone().setY(.4),STEAM,{n:5,spd:.5,up:1.4,life:1,size:.28})}
    const r=free<0?ease(t/.16):1,f=free<0?0:clamp((t-free)/.4);
    ss.forEach(s=>{s.position.y=-1.4*sz*(1-r)+lift-1.2*f*f;s.rotation.z=-(.42-.15*r)+.9*f});
    em.material.opacity=.85*(free<0?1:1-f);
    if(free<0&&Math.random()<.2)puff(g.pos.clone().setY(.15),EMBER,{n:1,spd:.4,up:1.5,life:.4,size:.07});
    if(free>=0&&t-free>.42){a.life=0;g._magmaPin=0}});
}

/* ---------- the snout: an iceberg with a molten core that calves apart ---------- */
function snout(at,d){
  const yaw=yawOf(d),grp=new THREE.Group();grp.rotation.y=yaw;grp.scale.setScalar(1.35);
  const lean=new THREE.Group();lean.rotation.x=-.22;grp.add(lean);
  const berg=new THREE.Mesh(A.bergG,A.iceT());lean.add(berg);
  const core=new THREE.Mesh(A.coreG,basic(HOT)),cglow=new THREE.Mesh(A.coreG,basic(EMBER,{...add,opacity:.6}));
  core.position.y=cglow.position.y=1.3;cglow.scale.setScalar(1.7);lean.add(core,cglow);
  lean.position.y=-3.6;
  const CALVE=.62;
  sfx('boom');B.shake=Math.max(B.shake,.3);
  fx(grp,at.clone(),CALVE+.02,(a)=>{const t=a.t;lean.position.y=-3.6*(1-back(t/.3));
    const throb=1+Math.sin(t*28)*.08+t*.35;core.scale.setScalar(throb);cglow.scale.setScalar(1.7*throb);
    berg.material.emissive.setHex(new THREE.Color(0x0c1e3a).lerp(new THREE.Color(RED),clamp((t-.25)/.37)*.45).getHex());
    if(t<.3&&Math.random()<.6)burst(a.pos.clone().setY(.2),PALE,2,3,.14);
    if(Math.random()<.25)puff(a.pos.clone().setY(rnd(.5,2.5)),STEAM,{n:1,spd:.3,up:1.2,life:.8,size:.22})});
  later(.3,()=>{burst(at.clone().setY(.3),PALE,16,4.5,.16);puff(at.clone().setY(.2),EMBER,{n:8,spd:2,up:2.5,g:9,life:.7,size:.1});lightAt(at,EMBER,6)});
  later(CALVE,()=>calve(at,yaw));
}
function calve(at,yaw){
  sfx('boom');sfx('crumble');B.shake=Math.max(B.shake,.4);lightAt(at,HOT,9);
  const c0=at.clone().setY(1.4);
  burst(c0,EMBER,26,6,.22);burst(c0,GOLD,12,4,.16);burst(c0,PALE,18,5,.18);
  puff(c0,STEAM,{n:8,spd:1.2,up:1.4,life:1.3,size:.35});
  // a lava splash crown
  for(let j=0;j<16;j++){const an=j/16*TAU;puff(at.clone().setY(.3),j%2?EMBER:HOT,{n:1,life:.8,size:.12,g:10});
    parts[(pIdx-1)%parts.length].v.set(Math.cos(an)*3.4,rnd(3.8,5),Math.sin(an)*3.4)}
  // ice blocks tumbling outward
  for(let j=0;j<6;j++){
    const an=yaw+Math.PI+(j-2.5)*.75+rnd(-.2,.2),m=new THREE.Mesh(A.chunkG[j%3],new THREE.MeshLambertMaterial({color:j%2?ICE:0xc6f2ff,emissive:0x0c1e3a}));
    m.scale.set(rnd(.8,1.3),rnd(.9,1.6),rnd(.8,1.2));
    const v=new V(Math.sin(an)*rnd(1.6,2.6),rnd(3,4.6),Math.cos(an)*rnd(1.6,2.6)),spin=new V(rnd(-6,6),rnd(-4,4),rnd(-6,6));
    let landed=-1;
    fx(m,at.clone().setY(rnd(.8,2.6)),2.6,(a,dt)=>{const t=a.t;
      if(landed<0){a.pos.addScaledVector(v,dt);v.y-=13*dt;m.rotation.x+=spin.x*dt;m.rotation.y+=spin.y*dt;m.rotation.z+=spin.z*dt;
        if(a.pos.y<.25&&v.y<0){a.pos.y=.25;landed=t;burst(a.pos,PALE,6,2.4,.1)}}
      else{const q=clamp((t-landed-.7)/1.2);a.pos.y=.25-.8*q;m.scale.multiplyScalar(1-.6*dt*q)}});
  }
  // the core leaves a magma pool that crusts over to obsidian
  const pool=new THREE.Mesh(A.planeG,A.decal(A.poolT));const hot=new THREE.Color(0xffffff),cold=new THREE.Color(0x3a3036);
  fx(pool,at.clone().setY(.04),3.6,(a)=>{const t=a.t;pool.scale.setScalar(.3+2.4*ease(t/.25));
    pool.material.color.copy(hot).lerp(cold,clamp((t-.8)/2));pool.material.opacity=clamp((3.6-t)/.7);
    if(t>.5&&Math.random()<.1)puff(a.pos.clone().add(new V(rnd(-.8,.8),.15,rnd(-.8,.8))),t<1.6?EMBER:STEAM,{n:1,spd:.3,up:1.8,life:.9,size:t<1.6?.08:.22})});
}

CAST[KEY]=function(o){
  assets();
  const C=countsOf(KEY),M=2.2,DMG=13*M,base=P.pos.clone().setY(0),d=o.dir.clone().setY(0).normalize(),hit=new Set();
  const pts=[];for(let i=0;i<N;i++)pts.push(base.clone().addScaledVector(d,START+i*GAP));
  heart(o,pts[0]);
  for(let i=0;i<N;i++)later(WIND+DIVE*.85+i*STEP,()=>{
    const pt=pts[i];
    if(i===0){B.shake=Math.max(B.shake,.2);sfx('fire');burst(pt.clone().setY(.2),EMBER,12,3.5,.14)}
    fissure(pt,d,i);slabs(pt,d,i);
    for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pt)<1.3+g.r*.5){hit.add(g);applyFX(g,DMG,C,EL.fire.css);pin(g)}
    if(i===N-1)later(.06,()=>snout(pt.clone().addScaledVector(d,1.5),d));
  });
};
})();
