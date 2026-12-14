// Frozen Current (Ice + Ice + Lightning)
// Ice water swirls up the staff in a crackling helix of droplets, sparks jumping between them,
// then the wizard flings it down and a river of electrified meltwater bursts out across the
// ground. It races forward in a gentle S-curve, led by a curling wave crest with foam on its lip,
// and freezes solid a step behind the crest into a glassy ribbon of ice with lightning trapped
// inside it: jagged yellow-white veins that keep crackling under the surface. A creature the
// crest reaches is caught as the wave breaks over it: the wave freezes mid-curl into a shell of
// ice around it, with the trapped current arcing inside while it is stunned. When the stun ends
// the curl cracks off and falls apart, leaving an icy cuff round its feet that sparks while it is
// slowed. At the end of its run the crest crashes into a spray of frozen spikes, then the trapped
// current discharges: a ball of light runs back along the frozen river, the veins blaze white,
// and the whole ribbon shatters into tumbling plates of ice and cold mist.
// Gameplay is unchanged from the shared engine: 7 points 1.3 apart starting 1.8 ahead, each hits a
// creature once within 1.3 + half its radius, 13 x 1.6 damage, slow 4s, stun 0.8s (applyFX with
// ice 2, lightning 1). Timing tweak only: a 0.38s wind-up, and the points are reached 0.1s apart
// (was 0.07s).
(function(){
const KEY='ice+ice+lightning';
const ICE=0x8fe3ff,PALE=0xe8fbff,WATER=0x3fb8ff,DEEP=0x2a6fb8,VOLT=0xfff27a,WHITE=0xffffff,CSS='#c8f4ff';
const WIND=.38,STEP=.1,N=7,START=1.8,GAP=1.3;
const END=START+(N-1)*GAP,S0=.9,S1=END+.9,DS=.1,SEG=Math.round((S1-S0)/DS);
const SPEED=GAP/STEP,LAG=.75;               // how far behind the crest the water freezes
const tAt=s=>WIND+(s-START)/SPEED;          // when the crest passes distance s
const T_END=tAt(S1);
const UP=new V(0,1,0);
let A=null;
function assets(){
  if(A)return A;
  // frozen river: pale blue ice with streaks running along the flow and a frosted rim
  const iceT=tex(32,(x,s)=>{const g=x.createLinearGradient(0,0,s,0);g.addColorStop(0,'#eafbff');g.addColorStop(.14,'#86cdf2');g.addColorStop(.5,'#3f93d6');
    g.addColorStop(.86,'#86cdf2');g.addColorStop(1,'#eafbff');x.fillStyle=g;x.fillRect(0,0,s,s);
    x.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<14;i++)x.fillRect(rnd(5,27)|0,rnd(0,32)|0,1,rnd(3,8)|0);
    x.fillStyle='rgba(60,140,210,.45)';for(let i=0;i<8;i++)x.fillRect(rnd(7,25)|0,rnd(0,32)|0,1,rnd(4,10)|0)},);
  iceT.wrapS=iceT.wrapT=THREE.RepeatWrapping;
  // rushing water: bright streaks on a transparent ground, scrolled forward
  const waterT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);const g=x.createLinearGradient(0,0,s,0);g.addColorStop(0,'rgba(120,210,255,0)');g.addColorStop(.25,'rgba(80,180,255,.7)');
    g.addColorStop(.75,'rgba(80,180,255,.7)');g.addColorStop(1,'rgba(120,210,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s);
    x.fillStyle='rgba(235,250,255,1)';for(let i=0;i<10;i++){const px=rnd(6,26)|0,py=rnd(0,30)|0;x.fillRect(px,py,1,rnd(4,10)|0)}
    x.fillStyle='rgba(255,245,150,1)';for(let i=0;i<3;i++)x.fillRect(rnd(8,24)|0,rnd(0,30)|0,1,2)});
  waterT.wrapS=waterT.wrapT=THREE.RepeatWrapping;
  const mistT=tex(32,(x,s)=>{const g=x.createRadialGradient(16,16,1,16,16,15);g.addColorStop(0,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)});
  const crystal=(o={})=>new THREE.MeshLambertMaterial({color:ICE,emissive:0x1f5a8c,transparent:true,opacity:.9,...o});
  A={iceT,waterT,mistT,crystal,
    dropG:new THREE.OctahedronGeometry(.07,0),
    plateG:flat(new THREE.CylinderGeometry(.22,.22,.06,6)),
    shardG:flat(new THREE.TetrahedronGeometry(.16,0)),
    spikeG:flat(new THREE.ConeGeometry(.12,.7,4).translate(0,.35,0)),
    cuffG:flat(new THREE.ConeGeometry(.16,.5,5).translate(0,.25,0))};
  return A;
}
const glow=(c,op=1)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
function fx(obj,pos,life,upd){return area({pos:pos.clone(),obj,life,every:99,onUpdate:(a,dt)=>upd(a,dt,Math.min(1,a.t/a.life))})}
function mist(pos,o={}){
  const {life=1.6,size=1,drift=new V(rnd(-.3,.3),.12,rnd(-.3,.3)),op=.45,col=0xe2f6ff}=o;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:assets().mistT,color:col,transparent:true,depthWrite:false,opacity:0}));
  s.scale.setScalar(size*.5);
  return fx(s,pos,life*rnd(.8,1.2),(a,dt,k)=>{a.pos.addScaledVector(drift,dt);s.scale.setScalar(size*(.5+k));s.material.opacity=op*Math.min(1,k*5)*(1-k)});
}
function chunk(pos,vel,o={}){
  const {life=rnd(.9,1.4),geo=assets().plateG,mat=assets().crystal(),scale=1}=o;
  const m=new THREE.Mesh(geo,mat);m.scale.setScalar(scale);m.rotation.set(rnd(0,3),rnd(0,3),rnd(0,3));
  const v=vel.clone(),rs=new V(rnd(-12,12),rnd(-12,12),rnd(-12,12));let rest=false;
  return fx(m,pos,life,(a,dt,k)=>{
    if(!rest){a.pos.addScaledVector(v,dt);v.y-=13*dt;m.rotation.x+=rs.x*dt;m.rotation.y+=rs.y*dt;m.rotation.z+=rs.z*dt;
      if(a.pos.y<.05){a.pos.y=.05;if(v.y<-1.8){v.y*=-.3;v.x*=.5;v.z*=.5;rs.multiplyScalar(.4)}else rest=true}}
    if(k>.7)m.scale.setScalar(scale*Math.max(.01,1-(k-.7)/.3));
  });
}
// a flat jagged lightning ribbon (crossed quads) between two points, used for trapped arcs
function arcGeo(pts,w){
  const pos=[],d=new V(),s=new V();
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a).normalize();
    for(const ax of [UP,new V(1,0,0)]){s.crossVectors(d,ax);if(s.length()<.3)continue;s.normalize().multiplyScalar(w/2);
      pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
               a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
}
function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}

/* the river's course: an S-curve along the aim, offsets kept well inside the 1.3 hit radius */
function course(base,dir,side){
  const ph=rnd(0,TAU),pts=[],wid=[];
  for(let i=0;i<=SEG;i++){const s=S0+i*DS,ease=Math.min(1,(s-S0)/1.6);
    pts.push(base.clone().addScaledVector(dir,s).addScaledVector(side,.32*Math.sin(s*1.2+ph)*ease));
    wid.push((.45+.55*Math.min(1,(s-S0)/.8))*(1+.14*Math.sin(s*3.3+ph)))}
  return {pts,wid,side};
}
// a ground strip along the course; each segment is 6 vertices so drawRange can reveal it
function strip(C,y,wmul,jit,vScale){
  const pos=[],uv=[],L=[],Rr=[];
  for(let i=0;i<=SEG;i++){const w=C.wid[i]*wmul;
    L.push(C.pts[i].clone().addScaledVector(C.side,-(w/2)*(1+rnd(-jit,jit))).setY(y));
    Rr.push(C.pts[i].clone().addScaledVector(C.side,(w/2)*(1+rnd(-jit,jit))).setY(y))}
  for(let i=0;i<SEG;i++){const v0=i*DS*vScale,v1=(i+1)*DS*vScale,a=L[i],b=Rr[i],c=Rr[i+1],d=L[i+1];
    pos.push(a.x,a.y,a.z, b.x,b.y,b.z, c.x,c.y,c.z, a.x,a.y,a.z, c.x,c.y,c.z, d.x,d.y,d.z);
    uv.push(0,v0, 1,v0, 1,v1, 0,v0, 1,v1, 0,v1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();return g;
}
// trapped lightning veins: jagged flat ribbons lying in the ice, one segment per course segment
function veinGeo(C,lane,w){
  const pos=[];let off=lane;const q=[];
  for(let i=0;i<=SEG;i++){off+=rnd(-.09,.09);off=Math.max(-.3,Math.min(.3,off*.92+lane*.08));q.push(C.pts[i].clone().addScaledVector(C.side,off*C.wid[i]).setY(.055))}
  for(let i=0;i<SEG;i++){const a=q[i],b=q[i+1],s=C.side.clone().multiplyScalar(w/2);
    pos.push(a.x-s.x,a.y,a.z-s.z, a.x+s.x,a.y,a.z+s.z, b.x+s.x,b.y,b.z+s.z, a.x-s.x,a.y,a.z-s.z, b.x+s.x,b.y,b.z+s.z, b.x-s.x,b.y,b.z-s.z)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return {g,q};
}
/* the wave crest: a curl swept across the river's width. Local +z is forward, +x across.
   Profile starts at the ground, climbs the back, rolls over the top and hooks forward and down. */
function curlGeo(width,r0,turn,cols=12,rows=6){
  const pos=[];const P=(u,v)=>{const al=turn*u,r=r0*(1-.38*u),edge=Math.sin(Math.PI*(.06+.88*v)),rr=r*(.45+.55*edge);
    return new V((v-.5)*width,rr*(1-Math.cos(al))*1.05,-rr*Math.sin(al))};
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const a=P(i/cols,j/rows),b=P((i+1)/cols,j/rows),c=P((i+1)/cols,(j+1)/rows),d=P(i/cols,(j+1)/rows);
    pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,a.x,a.y,a.z,c.x,c.y,c.z,d.x,d.y,d.z)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;
}
const gemAt=fb=>{if(typeof gem!=='undefined')return gem.getWorldPosition(new V());return fb.clone()};

CAST[KEY]=function(o){
  const R=assets(),dir=o.dir.clone().setY(0).normalize(),side=new V(-dir.z,0,dir.x),base=P.pos.clone().setY(0);
  const yaw=Math.atan2(dir.x,dir.z),c=countsOf(KEY),M=1.6;
  const C=course(base,dir,side);
  sfx('windup');sfx('fizz');

  /* 1. wind-up: droplets spiral up round the staff to the gem, sparks hop between them, they frost over */
  const helix=new THREE.Group(),drops=[];
  for(let i=0;i<11;i++){const m=new THREE.Mesh(R.dropG,glow(WATER,.95));m.userData={ph:i/11*TAU,d:i*.012};helix.add(m);drops.push(m)}
  const core=new THREE.Sprite(new THREE.SpriteMaterial({map:R.mistT,color:WATER,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));helix.add(core);
  let sparkT=0;
  fx(helix,new V(),WIND,(a,dt,k)=>{
    const g=gemAt(o.at),foot=P.pos.clone().setY(.15);
    drops.forEach((m,i)=>{const u=Math.max(0,Math.min(1,(a.t-m.userData.d)/(WIND*.8))),e=1-Math.pow(1-u,2);
      const r=.55*(1-e)+.12,an=m.userData.ph+a.t*17,p=foot.clone().lerp(g,e);
      m.position.set(p.x+Math.cos(an)*r,p.y+Math.sin(an*2)*.04,p.z+Math.sin(an)*r);
      m.scale.setScalar(.6+e*.8);if(k>.6)m.material.color.setHex(PALE)});
    core.position.copy(g);core.scale.setScalar(.2+k*.9);core.material.opacity=.4+.6*k;
    if((sparkT-=dt)<=0){sparkT=.05;const i=Math.random()*drops.length|0,j=(i+1+(Math.random()*3|0))%drops.length;
      zap(drops[i].position.clone(),drops[j].position.clone(),VOLT,.06)}
    if(k>.7)B.shake=Math.max(B.shake,.02);
  });
  later(WIND*.45,()=>sfx('zap'));

  /* 2. the fling: a stream pours from the gem to the river's source and the flow begins */
  const tFlow=tAt(S0);
  later(tFlow,()=>{
    const g=gemAt(o.at),src=C.pts[0].clone().setY(.05);
    zap(g,src,VOLT,.12);zap(g,src.clone().addScaledVector(dir,.3),WATER,.08);
    for(let i=0;i<8;i++)puff(g.clone().lerp(src,i/8),i%2?WATER:PALE,{n:1,spd:.4,life:.3,size:.08});
    puff(src.clone().setY(.15),PALE,{n:10,spd:2.4,up:1.3,life:.4,size:.08,g:4});
    sfx('whoosh');sfx('ice');B.shake=Math.max(B.shake,.12);lightAt(src,WATER,3);
  });
  flow(C,base,dir,side,yaw,tFlow);

  /* 3. hits: the same 7 points as the shared engine, reached as the crest passes them */
  const hit=new Set();
  for(let i=0;i<N;i++)later(WIND+i*STEP,()=>{
    const pt=base.clone().addScaledVector(dir,START+i*GAP);pt.y=0;
    if(i%2===0)sfx('ice');
    for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pt)<1.3+g.r*.5){hit.add(g);applyFX(g,13*M,c,CSS);caught(g,dir)}
  });
};

/* the river: rushing water at the crest, ice freezing behind it, veins trapped inside, then the
   crash at the end, the discharge back along the veins, and the shatter */
function flow(C,base,dir,side,yaw,tFlow){
  const R=assets(),grp=new THREE.Group();
  const iceMat=new THREE.MeshLambertMaterial({map:R.iceT,color:0xa8d8f8,emissive:0x082a4c,transparent:true,opacity:.95,depthWrite:false});
  const ice=new THREE.Mesh(strip(C,.035,1.15,.14,.6),iceMat);ice.geometry.setDrawRange(0,0);
  const water=new THREE.Mesh(strip(C,.06,1.25,.05,1),glow(0x4fb8f5,.6));water.material.map=R.waterT.clone();water.material.map.needsUpdate=true;
  water.material.map.wrapS=water.material.map.wrapT=THREE.RepeatWrapping;water.geometry.setDrawRange(0,0);
  const veins=[-.18,.16,0].map((lane,i)=>{const w=i===2?.07:.11,v=veinGeo(C,lane,w);const m=new THREE.Mesh(v.g,glow(i===2?WHITE:0xffe14d,.9));m.geometry.setDrawRange(0,0);return {m,q:v.q,lane,w}});
  grp.add(ice,water,...veins.map(v=>v.m));
  // the crest rides on its own pivot at the head of the river
  const crest=new THREE.Group(),curlBack=new THREE.Mesh(curlGeo(1.25,.55,3.7),new THREE.MeshLambertMaterial({color:WATER,emissive:0x0d4a86,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false})),curlLip=new THREE.Mesh(curlGeo(1.1,.44,4.1),glow(0xbfeeff,.5));
  curlLip.position.set(0,.02,.05);crest.add(curlBack,curlLip);grp.add(crest);
  const headLight=new THREE.Sprite(new THREE.SpriteMaterial({map:R.mistT,color:VOLT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));grp.add(headLight);
  const segAt=s=>Math.max(0,Math.min(SEG,Math.round((s-S0)/DS)));
  const posAt=s=>{const f=Math.max(0,Math.min(SEG-1e-4,(s-S0)/DS)),i=Math.floor(f);return C.pts[i].clone().lerp(C.pts[Math.min(SEG,i+1)],f-i)};
  const life=T_END+2.6-tFlow;let acc=0,veinRe=0,crashed=false,discharged=false,shattered=false,frozenTo=S0,runner=null;
  fx(grp,new V(),life,(a,dt)=>{
    const t=a.t+tFlow,head=Math.min(S1,START+(t-WIND)*SPEED);
    water.material.map.offset.y-=dt*4.5;
    if(!crashed){
      /* rushing: water window behind the crest, ice freezing LAG behind it */
      frozenTo=Math.max(S0,head-LAG);const fi=segAt(frozenTo),hi=segAt(head),wi=segAt(head-LAG-.25);
      ice.geometry.setDrawRange(0,fi*6);water.geometry.setDrawRange(wi*6,Math.max(0,hi-wi)*6);
      const hp=posAt(head),hp2=posAt(Math.min(S1,head+.1)),fd=hp2.clone().sub(hp).setY(0).normalize();
      crest.position.copy(hp).setY(0);crest.rotation.y=Math.atan2(fd.x,fd.z);
      const sw=C.wid[hi]*(.9+.1*Math.sin(t*30)),grow=Math.min(1,(head-S0)/1.2);
      crest.scale.set(sw,grow*(1+.12*Math.sin(t*26)),grow*(1+.08*Math.sin(t*21+1)));
      curlLip.rotation.x=.06*Math.sin(t*40);
      headLight.position.copy(hp).setY(.5);headLight.scale.setScalar(.9+.3*Math.sin(t*50));headLight.material.opacity=.5;
      if((acc+=dt)>.025){acc=0;
        // foam off the lip, spray at the edges, a glint on the freeze line
        const lip=hp.clone().addScaledVector(fd,.3).addScaledVector(side,rnd(-.45,.45)*sw).setY(.8*grow);
        puff(lip,Math.random()<.5?WHITE:PALE,{n:2,spd:1.6,up:1,life:.35,size:.07,g:4});
        if(Math.random()<.5)puff(hp.clone().addScaledVector(side,(Math.random()<.5?-1:1)*sw*.55).setY(.1),WATER,{n:1,spd:1.4,up:1.6,life:.35,size:.07,g:5});
        const fp=posAt(frozenTo).addScaledVector(side,rnd(-.4,.4)*C.wid[fi]).setY(.08);puff(fp,WHITE,{n:1,spd:.3,up:.4,life:.3,size:.05});
        if(Math.random()<.35)zap(hp.clone().setY(.45*grow),posAt(Math.max(S0,head-rnd(.4,1))).addScaledVector(side,rnd(-.3,.3)).setY(.06),VOLT,.1);
      }
      if(head>=S1){crashed=true;crash(posAt(S1),dir,side,C.wid[SEG]);crest.visible=false;headLight.material.opacity=0}
    }else{
      /* after the crash: the last stretch freezes over, then the current discharges back to the source */
      const ct=t-T_END;
      frozenTo=Math.min(S1,S1-LAG+ct/.2*LAG);ice.geometry.setDrawRange(0,segAt(frozenTo)*6);
      const wi=segAt(S1-LAG-.25+ct/.2*(LAG+.25));water.geometry.setDrawRange(wi*6,Math.max(0,SEG-wi)*6);
      if(ct>.22)water.visible=false;
      if(!discharged&&ct>=.38){discharged=true;sfx('lightning');sfx('zap');runner=0}
      if(runner!==null&&runner<1){
        runner=Math.min(1,runner+dt/.38);const s=S1-(S1-S0)*runner,p=posAt(s);
        headLight.position.copy(p).setY(.35);headLight.scale.setScalar(1.6);headLight.material.opacity=1;headLight.material.color.setHex(WHITE);
        lightAt(p,VOLT,3.5);puff(p.clone().setY(.15),VOLT,{n:2,spd:1.5,up:1,life:.3,size:.08});
        if(Math.random()<.5)zap(p.clone().setY(.06),p.clone().addScaledVector(side,rnd(-.6,.6)).setY(rnd(.6,1.3)),VOLT,.12);
        veins.forEach(v=>{v.m.material.color.setHex(WHITE);v.m.material.opacity=1});
        iceMat.emissive.setRGB(.1+.4*runner,.3+.4*runner,.45+.35*runner);
        if(runner>=1){headLight.material.opacity=0}
      }
      if(!shattered&&ct>=.38+.42){shattered=true;shatter(C,dir,side);sfx('crumble');sfx('slash');B.shake=Math.max(B.shake,.2)}
      if(shattered){const k=Math.min(1,(ct-.8)/.5);iceMat.opacity=.92*(1-k);veins.forEach(v=>v.m.material.opacity=1-k);if(k>=1){grp.visible=false;a.life=a.t}}
    }
    /* veins: reveal with the ice, re-jag and flicker so the current looks alive */
    const vi=segAt(frozenTo);
    if((veinRe-=dt)<=0){veinRe=.07;
      veins.forEach(v=>{const n=veinGeo(C,v.lane+rnd(-.05,.05),v.w);v.m.geometry.dispose();v.m.geometry=n.g;v.q=n.q})}
    veins.forEach(v=>{v.m.geometry.setDrawRange(0,vi*6);if(!discharged)v.m.material.opacity=rnd(.45,1)});
  });
}

/* the crest slams down at the end of its run and freezes into a fan of spikes */
function crash(at,dir,side,w){
  const R=assets();sfx('slam');sfx('ice');B.shake=Math.max(B.shake,.25);lightAt(at.clone().setY(.6),ICE,4);
  puff(at.clone().setY(.5),WHITE,{n:16,spd:3.2,up:1.5,life:.5,size:.1,g:5});
  puff(at.clone().setY(.3),WATER,{n:10,spd:2.6,up:1.8,life:.5,size:.08,g:6});
  for(let i=0;i<7;i++){const f=(i-3)/3,m=new THREE.Mesh(R.spikeG,R.crystal({color:i%2?PALE:ICE}));
    const p=at.clone().addScaledVector(side,f*w*.6).addScaledVector(dir,.15+.2*(1-Math.abs(f))).setY(0);
    const lean=dir.clone().multiplyScalar(.7).addScaledVector(side,f*.6);
    m.rotation.set(lean.z*.9,0,-lean.x*.9);
    const h=1.1-.4*Math.abs(f)+rnd(-.1,.1);m.scale.set(1,.01,1);
    fx(m,p,1.35+rnd(0,.15),(a,dt,k)=>{const t=a.t,e=t<.08?t/.08*1.15:t<.14?1.15-.15*(t-.08)/.06:1;m.scale.set(1,Math.max(.01,h*e),1);
      if(a.t>a.life-.05&&!m.userData.done){m.userData.done=1;for(let j=0;j<2;j++)chunk(p.clone().setY(.3),new V(rnd(-1.5,1.5),rnd(2,3.5),rnd(-1.5,1.5)),{geo:R.shardG,mat:R.crystal({color:PALE}),life:rnd(.6,.9)})}})}
  mist(at.clone().setY(.3),{life:2,size:2.2,op:.45});
}

/* the ribbon shatters into plates that pop up and tumble, with cold mist drifting over the course */
function shatter(C,dir,side){
  const R=assets();
  for(let i=0;i<=SEG;i+=2){const p=C.pts[i].clone().addScaledVector(side,rnd(-.4,.4)*C.wid[i]).setY(.08);
    chunk(p,new V(rnd(-1,1),rnd(1.6,3.4),rnd(-1,1)),{scale:rnd(.7,1.25),mat:R.crystal({color:i%4?PALE:ICE}),life:rnd(.7,1.1)});
    if(i%8===0){mist(p.clone().setY(.25),{life:1.8,size:1.6,op:.35});puff(p.clone().setY(.2),VOLT,{n:2,spd:2,life:.3,size:.06})}}
  lightAt(C.pts[SEG>>1],PALE,3);
}

/* lingering: the wave breaks over the creature and freezes mid-curl into a shell, with the trapped
   current arcing inside while it is stunned. Then the curl cracks off, leaving a cuff of ice
   spikes at its feet that sparks while it is slowed, and melts when the slow ends. */
function caught(g,dir){
  const R=assets();
  puff(gpos(g),PALE,{n:14,spd:2.8,life:.45,size:.09});puff(g.pos.clone().setY(.3),WATER,{n:8,spd:2,up:1.5,life:.4,size:.08,g:5});
  zap(g.pos.clone().setY(.05),gpos(g),VOLT,.2);sfx('zap');lightAt(g.pos,VOLT,3);
  if(g._frozenCurrent)return;g._frozenCurrent=true;
  const boss=g.T&&g.T.boss,rad=(g.r||.6)*1.15+.2,hgt=Math.min(boss?3:2.2,(g.barY||1.7)*.85);
  const grp=new THREE.Group();
  // the shell: the same curl as the crest, frozen solid and wrapped round the creature from behind
  const shell=new THREE.Mesh(curlGeo(rad*2.2,hgt*.55,3.9,12,6),new THREE.MeshLambertMaterial({color:0x6cc6f2,emissive:0x123f6e,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));
  const rim=new THREE.Mesh(curlGeo(rad*2.0,hgt*.5,4.2,10,4),new THREE.MeshBasicMaterial({color:PALE,wireframe:true,transparent:true,opacity:.5}));
  const curl=new THREE.Group();curl.add(shell,rim);grp.add(curl);
  // icicles hanging from the frozen lip
  const icicles=[];for(let i=0;i<5;i++){const m=new THREE.Mesh(R.spikeG,R.crystal({color:PALE}));m.rotation.x=Math.PI;m.position.set((i-2)/2*rad*.8,hgt*.55*1.1,hgt*.55*.43);m.scale.set(.6,.5+.3*Math.random(),.6);curl.add(m);icicles.push(m)}
  // the cuff left behind once the curl breaks off
  const cuff=new THREE.Group(),cuffs=[];
  for(let i=0;i<8;i++){const an=i/8*TAU,m=new THREE.Mesh(R.cuffG,R.crystal({color:i%2?PALE:ICE}));m.position.set(Math.cos(an)*rad*.8,0,Math.sin(an)*rad*.8);
    m.rotation.set(Math.sin(an)*.5,0,-Math.cos(an)*.5);m.userData.h=rnd(.8,1.3);m.scale.setScalar(.01);cuff.add(m);cuffs.push(m)}
  grp.add(cuff);
  const face=Math.atan2(dir.x,dir.z);grp.rotation.y=face;
  let phase=0,cut=0,arcT=0,melt=-1;
  fx(grp,g.pos.clone().setY(0),30,(a,dt)=>{
    a.pos.copy(g.pos).setY(0);const t=a.t;
    if(phase===0){
      // the curl crashes down over it and locks, then holds while it is stunned
      const e=t<.1?t/.1:t<.18?1+.15*Math.sin((t-.1)/.08*Math.PI):1;curl.scale.set(1,Math.max(.01,e),Math.max(.01,e));
      cuffs.forEach(m=>m.scale.setScalar(Math.min(1,t/.15)*m.userData.h*.7));
      if((arcT-=dt)<=0){arcT=rnd(.07,.14);
        const top=a.pos.clone().add(new V(rnd(-rad,rad)*.7,hgt*rnd(.4,.9),rnd(-rad,rad)*.7)),bot=a.pos.clone().add(new V(rnd(-rad,rad)*.7,rnd(.1,.4),rnd(-rad,rad)*.7));
        zap(top,bot,VOLT,.12);if(Math.random()<.3)sfx('zap')}
      {const f=Math.random()<.25?1:0;shell.material.emissive.setRGB(.07+.35*f,.25+.3*f,.43+.1*f)}
      if(g.dead||(t>.35&&g.stun<=0)||t>10){phase=1;cut=0;sfx('crumble');
        for(let i=0;i<9;i++){const p=a.pos.clone().add(new V(rnd(-rad,rad),rnd(.4,hgt),rnd(-rad,rad)));
          chunk(p,new V(rnd(-2,2),rnd(1.5,3.5),rnd(-2,2)),{geo:i%2?R.shardG:R.plateG,mat:R.crystal({color:i%3?PALE:ICE}),life:rnd(.8,1.2)})}
        puff(a.pos.clone().setY(hgt*.6),WHITE,{n:12,spd:2.6,life:.45,size:.09,g:3})}
      return;
    }
    // the curl is gone; the cuff sparks and thaws while the creature is slowed, then melts
    cut+=dt;curl.visible=false;
    const thaw=Math.max(.45,Math.min(1,g.slow/4+.35));
    if(melt<0&&(g.dead||g.slow<=0||t>12))melt=0;
    let q=1;if(melt>=0){melt+=dt;q=Math.max(.01,1-melt/.5)}
    cuffs.forEach(m=>{const s=Math.max(.01,m.userData.h*.7*thaw*q);m.scale.set(s,s,s)});
    if(melt<0&&Math.random()<dt*5){const an=rnd(0,TAU),p=a.pos.clone().add(new V(Math.cos(an)*rad*.8,.35*thaw,Math.sin(an)*rad*.8));
      zap(p,a.pos.clone().add(new V(Math.cos(an+2)*rad*.8,.1,Math.sin(an+2)*rad*.8)),VOLT,.08)}
    if(melt<0&&Math.random()<dt*3)puff(a.pos.clone().add(new V(rnd(-rad,rad),.3,rnd(-rad,rad))),ICE,{n:1,spd:.2,life:.6,size:.05,g:3});
    if(melt>=.5){a.life=a.t;g._frozenCurrent=false;mist(a.pos.clone().setY(.2),{life:1.2,size:1.3,op:.35})}
  });
}
})();
