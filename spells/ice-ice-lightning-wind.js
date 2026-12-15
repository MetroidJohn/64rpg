// Frostcrack Field (Ice + Ice + Lightning + Wind)
// Look: a ring of diamond dust spirals in round the wizard while a hex ice floe freezes under their
// feet and a star of electric cracks crawls across it. On release, three jagged fissures of live
// lightning race out across the grass in a fan, freezing hex floes of crazed ice as they go. At each
// point a frost-heave dome swells up out of the ground, lightning crawls over its skin, and it
// cracks open like an egg: its shell flies off in chips and a cluster of jagged ice shards erupts
// from inside, with a short bolt snapping up from the fissure. The shards stay up humming, with
// small arcs jumping between neighbouring clusters. A hit creature has its feet frozen into a cracked
// ice puck that fizzes with static while it is stunned and breaks into chunks when it frees itself.
// Then a ground gust blows out from behind the wizard carrying spindrift: the shard clusters topple
// over like dominoes in a wave, smash on the floes, the fissures go dark one by one, and the
// cracked floes whiten to frost and melt away.
// Gameplay matches the shared engine's spike lines: 3 lines (aim +/- 0.38 rad), 8 points each,
// 1.3 apart starting 1.8 ahead, each hits a creature once within 1.3 + half its radius, 13 x 2.2
// damage, slow 4 s, stun 0.8 s (applyFX with ice 2, lightning 1, wind 1).
// Timing tweak only: a 0.4 s wind-up and points 0.09 s apart (was 0.07 s). The topple finale runs
// on the spell's own clock, so it does not hold up the enemy turn.
(function(){
const KEY='ice+ice+lightning+wind';
const ICE=0xbfe8ff,PALE=0xeefaff,DEEP=0x3d7cb8,CYAN=0x7ff4ff,VOLT=0xffe14d,FROST=0xf4fbff;
const WIND=.4,STEP=.09,N=8,LINES=3,FAN=.38,START=1.8,GAP=1.3,HEAVE=.16,GUST_AFTER=.75,WAVE=.05;
const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
const UP=new V(0,1,0),cl=x=>Math.min(1,Math.max(0,x)),ease=x=>1-Math.pow(1-cl(x),3);
const back=x=>{x=cl(x);const s=2.4;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2)};

let A=null;
function assets(){
  if(A)return A;
  // crazed ice: a pale hex with branching white cracks and a few live cyan ones
  const crackT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    x.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6;x[i?'lineTo':'moveTo'](Math.cos(a)*31,Math.sin(a)*31)}x.closePath();
    const g=x.createRadialGradient(0,0,2,0,0,31);g.addColorStop(0,'rgba(150,200,240,.55)');g.addColorStop(1,'rgba(220,245,255,.8)');x.fillStyle=g;x.fill();
    x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=1.5;x.stroke();
    const crack=(x0,y0,a,len,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(x0,y0);let px=x0,py=y0;
      for(let k=0;k<len;k++){a+=rnd(-.6,.6);px+=Math.cos(a)*4;py+=Math.sin(a)*4;x.lineTo(px,py);
        if(Math.random()<.18&&w>.8){x.stroke();crack(px,py,a+rnd(-1.3,1.3),len-k-2,w*.7,col);x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(px,py)}}
      x.stroke()};
    for(let i=0;i<5;i++)crack(rnd(-4,4),rnd(-4,4),i*TAU/5+rnd(-.3,.3),8,1.6,'rgba(255,255,255,.95)');
    for(let i=0;i<2;i++)crack(rnd(-8,8),rnd(-8,8),rnd(0,TAU),6,1.2,'rgba(140,250,255,1)');});
  A={crackT,
    floeG:new THREE.CircleGeometry(1,6).rotateX(-Math.PI/2),
    domeG:flat(new THREE.SphereGeometry(1,7,3,0,TAU,0,Math.PI/2)),
    shardG:flat(new THREE.ConeGeometry(.2,1,4).translate(0,.5,0)),
    chipG:flat(new THREE.TetrahedronGeometry(.12,0)),
    puckG:flat(new THREE.CylinderGeometry(1,1.12,.3,6)),
    streakG:new THREE.PlaneGeometry(1,.07),
    ice:()=>new THREE.MeshLambertMaterial({color:0x9fd6f4,emissive:0x1d5a8c,transparent:true,opacity:.9}),
  };
  return A;
}

// every mesh of one cast lives under one root group, driven by one area, so battle cleanup clears it all
function makeRoot(life){
  const root=new THREE.Group(),run=[];
  area({pos:new V(),r:0,life,every:99,obj:root,onUpdate:(a,dt)=>{
    for(let i=run.length-1;i>=0;i--){const r=run[i];r.t+=dt;if(r.fn(r.t,dt)===false||r.t>=r.life){r.end&&r.end();run.splice(i,1)}}}});
  return{root,go:(life,fn,end)=>run.push({t:0,life,fn,end})};
}

// a hex floe of crazed ice frozen flat on the grass
function floe(R,pos,size,meltAt,live=true){
  const m=basic(0xffffff,{map:A.crackT,transparent:true,depthWrite:false,opacity:0}),d=new THREE.Mesh(A.floeG,m);
  d.position.copy(pos).setY(.035+rnd(0,.01));d.rotation.y=rnd(0,TAU);d.scale.setScalar(.01);R.root.add(d);
  const c=new THREE.Color();
  R.go(meltAt+.7,(t,dt)=>{d.scale.setScalar(size*(.15+.85*back(t/.14)));
    const melt=cl((t-meltAt)/.7);
    // live floes flicker cyan with charge until the gust, then whiten to frost and fade
    const hum=live&&t<meltAt?.5+.5*Math.sin(t*31+pos.x*3):0;
    c.setHex(0xffffff).lerp(new THREE.Color(CYAN),hum*.35).lerp(new THREE.Color(FROST),melt);m.color.copy(c);
    m.opacity=.85*Math.min(1,t/.08)*(1-melt*melt);
    if(live&&t<meltAt&&Math.random()<dt*2.2)puff(pos.clone().add(new V(rnd(-.5,.5),.08,rnd(-.5,.5))),Math.random()<.5?CYAN:VOLT,{n:2,spd:.9,up:1,life:.2,size:.04})},
  ()=>R.root.remove(d));
}

// a jagged live fissure drawn point by point along a line
function fissure(R,base,line,goDark){
  const pts=[base.clone().addScaledVector(line.d,.6).setY(.07)];
  line.pts.forEach(p=>{const prev=pts[pts.length-1],q=p.clone().setY(.07);
    for(let k=1;k<=3;k++){const m=prev.clone().lerp(q,k/4);m.addScaledVector(new V(-line.d.z,0,line.d.x),rnd(-.28,.28));pts.push(m)}pts.push(q)});
  const geo=new THREE.BufferGeometry().setFromPoints(pts);geo.setDrawRange(0,1);
  const core=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xffffff,transparent:true})),
        glowGeo=new THREE.BufferGeometry().setFromPoints(pts.map(p=>p.clone().add(new V(rnd(-.05,.05),.01,rnd(-.05,.05))))),
        glow=new THREE.Line(glowGeo,new THREE.LineBasicMaterial({color:CYAN,transparent:true}));
  glowGeo.setDrawRange(0,1);R.root.add(core,glow);
  const T=N*STEP;
  R.go(goDark+.5,(t)=>{
    // the crack tip reaches point i at i*STEP (5 vertices per point after the first)
    const n=Math.min(pts.length,2+Math.floor(cl(t/T)*(pts.length-1)));geo.setDrawRange(0,n);glowGeo.setDrawRange(0,n);
    if(t<T){const tip=pts[n-1];if(Math.random()<.6)puff(tip,Math.random()<.5?CYAN:0xffffff,{n:1,spd:1.4,up:1.2,life:.22,size:.05})}
    const dark=cl((t-goDark)/.4),fl=.55+.45*Math.sin(t*47+line.i*2);
    core.material.opacity=fl*(1-dark);glow.material.opacity=(.6+.4*Math.sin(t*29))*(1-dark);
    glow.material.color.setHex(dark>.3?DEEP:CYAN)},
  ()=>R.root.remove(core,glow));
}

// wind-up: diamond dust spirals in, a hex floe freezes underfoot, a star of cracks crackles across it
function windup(R,o){
  const feet=P.pos.clone().setY(0),gem=o.at.clone().add(new V(0,.75,0));
  floe(R,feet,1.7,WIND+.5,false);
  for(let i=0;i<5;i++){const a=i*TAU/5+rnd(-.2,.2),b=feet.clone().setY(.08),e=b.clone().add(new V(Math.cos(a)*1.5,0,Math.sin(a)*1.5));
    later(.08+i*.05,()=>zap(b,e,i%2?CYAN:0xffffff,.18))}
  for(let i=0;i<16;i++){const a0=i*TAU/16,r0=rnd(1.8,2.6),y0=rnd(.2,2.4),sp=rnd(3,5);
    R.go(WIND,(t)=>{const k=ease(t/WIND),a=a0+k*sp,r=r0*(1-k)+.15,p=new V(feet.x+Math.cos(a)*r,y0+(gem.y-y0)*k,feet.z+Math.sin(a)*r);
      if(Math.random()<.5)puff(p,Math.random()<.75?PALE:CYAN,{n:1,spd:.1,life:.18,size:.05})})}
  R.go(WIND,(t,dt)=>{if(Math.random()<dt*14)zap(gem,gem.clone().add(new V(rnd(-.4,.4),rnd(-.3,.3),rnd(-.4,.4))),CYAN,.08)},
    ()=>{burst(feet.clone().setY(.2),PALE,14,4,.08);puff(gem,CYAN,{n:6,spd:1.8,life:.3,size:.06});B.shake=Math.max(B.shake,.12)});
}

// a frost-heave dome swells up, lightning crawls on it, it cracks open and a shard cluster erupts
function heave(R,pt,j,L,dir,topple){
  const grp=new THREE.Group(),tilt=new THREE.Group();grp.position.copy(pt).setY(0);grp.add(tilt);R.root.add(grp);
  const domeM=A.ice(),dome=new THREE.Mesh(A.domeG,domeM),dr=.55+.03*j;dome.scale.set(dr,.001,dr);dome.rotation.y=rnd(0,TAU);grp.add(dome);
  const H=(.85+.11*j)*(L===1?1:.88),shards=[],sm=A.ice();
  const cnt=3+(j%2);
  for(let k=0;k<cnt;k++){const m=new THREE.Mesh(A.shardG,sm),a=k*TAU/cnt+rnd(-.4,.4),lean=k?rnd(.28,.5):rnd(0,.12);
    const h=H*(k?rnd(.55,.8):1),w=k?rnd(.8,1.1):1.35;m.position.set(Math.cos(a)*(k?.18:0),0,Math.sin(a)*(k?.18:0));
    m.rotation.set(Math.sin(a)*lean,rnd(0,TAU),-Math.cos(a)*lean,'YXZ');m.scale.set(.001,.001,.001);tilt.add(m);shards.push({m,h,w,dl:k*.03})}
  // topple axis: fall away from the wizard, along the line
  const axis=new V(dir.z,0,-dir.x).normalize(),fallDir=topple.t0;let fallen=false,sparkAcc=0;
  R.go(topple.t0+topple.dur+.6,(t,dt)=>{
    // dome heave, crackling, then pop
    if(t<HEAVE){const k=t/HEAVE;dome.scale.set(dr*(1+k*.15),Math.max(.001,dr*.75*ease(k*1.3)),dr*(1+k*.15));
      domeM.emissive.setHex(Math.random()<.5?0x1d5a8c:0x48c8e8);
      if(Math.random()<.5)zap(pt.clone().add(new V(rnd(-.4,.4),.1,rnd(-.4,.4))),pt.clone().setY(dr*.7),Math.random()<.5?CYAN:0xffffff,.12)}
    else if(dome.visible){dome.visible=false;const c=pt.clone().setY(.3);
      for(let k=0;k<6;k++){const ch=new THREE.Mesh(A.chipG,domeM),a=k*TAU/6+rnd(-.3,.3),v=new V(Math.cos(a)*rnd(1.6,2.6),rnd(2.2,3.4),Math.sin(a)*rnd(1.6,2.6)),sp=new V(rnd(-9,9),rnd(-9,9),rnd(-9,9));
        ch.position.copy(c);R.root.add(ch);R.go(.6,(u,d2)=>{ch.position.addScaledVector(v,d2);v.y-=d2*11;ch.rotation.x+=sp.x*d2;ch.rotation.z+=sp.z*d2;if(ch.position.y<.05){ch.position.y=.05;v.multiplyScalar(.4)}
          ch.scale.setScalar(Math.max(.001,1-Math.max(0,u-.4)/.2))},()=>R.root.remove(ch))}
      burst(c,PALE,8,3.5,.08);zap(pt.clone().setY(.05),pt.clone().setY(H+.7),j%2?VOLT:CYAN,.22);
      if(j%2===0)sfx('ice');if(j===2&&L===1)sfx('zap')}
    // shards erupt with overshoot and hum
    shards.forEach(s=>{const k=back((t-HEAVE-s.dl)/.13);s.m.scale.set(Math.max(.001,k*s.w),Math.max(.001,k*s.h),Math.max(.001,k*s.w))});
    if(t>HEAVE&&t<fallDir){sm.emissive.setHex(Math.sin(t*23+j)>.8?0x3fb0d8:0x1d5a8c);
      sparkAcc+=dt;if(sparkAcc>.12&&Math.random()<.35){sparkAcc=0;const tip=pt.clone().setY(H*rnd(.6,.95)),q=topple.next&&topple.next();
        if(q)zap(tip,q,Math.random()<.6?CYAN:VOLT,.15);else puff(tip,CYAN,{n:3,spd:1,life:.2,size:.05})}}
    // the gust: lean back a touch, then topple over and smash
    if(t>=fallDir&&!fallen){const g=t-fallDir,ang=g<.08?-.12*ease(g/.08):-.12+(Math.PI*.48+.12)*Math.pow(cl((g-.08)/topple.dur),2);
      tilt.quaternion.setFromAxisAngle(axis,-ang);
      if(g>=.08+topple.dur){fallen=true;shards.forEach(s=>s.m.visible=false);
        const hitAt=pt.clone().addScaledVector(dir,H*.7).setY(.15);
        for(let k=0;k<9;k++){const ch=new THREE.Mesh(A.chipG,sm),v=new V(rnd(-1.6,1.6),rnd(1,2.6),rnd(-1.6,1.6)).addScaledVector(dir,2.2);
          ch.position.copy(hitAt).add(new V(rnd(-.3,.3),0,rnd(-.3,.3)));ch.scale.setScalar(rnd(.7,1.3));R.root.add(ch);
          R.go(.55,(u,d2)=>{ch.position.addScaledVector(v,d2);v.y-=d2*10;ch.rotation.x+=d2*12;if(ch.position.y<.04)ch.position.y=.04;ch.scale.setScalar(Math.max(.001,1.1-u*2))},()=>R.root.remove(ch))}
        puff(hitAt,PALE,{n:8,spd:1.8,up:.6,life:.5,size:.09});burst(hitAt,ICE,6,3,.07);
        if(j%3===0)sfx('crumble')}}
  },()=>R.root.remove(grp));
  return{tip:()=>pt.clone().setY(H*.9)};
}

// a hit creature's feet freeze into a cracked ice puck that fizzes while stunned
function puck(R,g){
  const m=new THREE.MeshLambertMaterial({color:0xb4e2fa,emissive:0x1d5a8c,transparent:true,opacity:.8,map:A.crackT}),pk=new THREE.Mesh(A.puckG,m);
  const r=g.r+.3;pk.scale.set(.001,.001,.001);R.root.add(pk);let done=0;
  R.go(3.2,(t,dt)=>{const c=g.pos.clone();pk.position.set(c.x,.12,c.z);
    const on=!g.dead&&g.stun>0;
    if(!on&&!done){done=t;
      for(let k=0;k<6;k++){const ch=new THREE.Mesh(A.chipG,m),a=k*TAU/6,v=new V(Math.cos(a)*2.2,rnd(1.5,2.6),Math.sin(a)*2.2);ch.scale.setScalar(1.6);ch.position.set(c.x+Math.cos(a)*r*.7,.2,c.z+Math.sin(a)*r*.7);R.root.add(ch);
        R.go(.5,(u,d2)=>{ch.position.addScaledVector(v,d2);v.y-=d2*10;ch.rotation.y+=d2*10;ch.scale.setScalar(Math.max(.001,1.6*(1-u*2)))},()=>R.root.remove(ch))}
      pk.visible=false;sfx('crumble');return false}
    const k=back(t/.16);pk.scale.set(Math.max(.001,r*k),Math.max(.001,k),Math.max(.001,r*k));
    m.emissive.setHex(Math.random()<.15?0x56d8f0:0x1d5a8c);
    if(Math.random()<dt*9){const a=rnd(0,TAU),p=new V(c.x+Math.cos(a)*r,.3,c.z+Math.sin(a)*r);zap(p,p.clone().add(new V(rnd(-.3,.3),rnd(.3,.7),rnd(-.3,.3))),Math.random()<.5?CYAN:VOLT,.1)}},
  ()=>R.root.remove(pk));
}

// spindrift: low snow streaks blown out along the aim
function spindrift(R,base,dir,side){
  sfx('wind');
  for(let i=0;i<14;i++){const m=new THREE.Mesh(A.streakG,basic(PALE,{...add,opacity:0,side:THREE.DoubleSide})),len=rnd(1.2,2.4);
    const off=rnd(-4,4),y=rnd(.15,1.1),dl=rnd(0,.35),sp=rnd(13,17);m.scale.set(len,1,1);m.rotation.y=Math.atan2(-dir.z,dir.x);R.root.add(m);
    R.go(.85+dl,(t)=>{if(t<dl)return;const k=(t-dl)/.85,p=base.clone().addScaledVector(dir,-1+k*sp).addScaledVector(side,off*(.6+k*.6));p.y=y+Math.sin(k*7+i)*.1;
      m.position.copy(p);m.material.opacity=.6*Math.sin(k*Math.PI);if(Math.random()<.3)puff(p,FROST,{n:1,spd:.4,life:.3,size:.05})},()=>R.root.remove(m))}
}

CAST[KEY]=function(o){
  assets();
  const c=countsOf(KEY),M=2.2,css=EL.ice.css,dir=o.dir.clone().setY(0).normalize();
  const side=new V(-dir.z,0,dir.x),base=P.pos.clone().setY(0),hit=new Set();
  const gustAt=WIND+(N-1)*STEP+GUST_AFTER,R=makeRoot(gustAt+N*WAVE+1.6);
  const lines=[];
  for(let L=0;L<LINES;L++){const d=dir.clone().applyAxisAngle(UP,(L-(LINES-1)/2)*FAN),pts=[],vis=[];
    for(let i=0;i<N;i++){const p=base.clone().addScaledVector(d,START+i*GAP);pts.push(p);vis.push(p.clone().addScaledVector(new V(-d.z,0,d.x),rnd(-.12,.12)))}
    lines.push({i:L,d,pts,vis,tips:[]})}
  sfx('windup');sfx('ice');
  windup(R,o);
  later(WIND,()=>{lines.forEach(l=>fissure(R,base,l,gustAt-WIND+.25));sfx('zap')});
  for(let i=0;i<N;i++)later(WIND+i*STEP,()=>{
    const now=WIND+i*STEP;
    for(const l of lines){
      const pt=l.vis[i];
      floe(R,pt,.95+.03*i,gustAt-now+i*WAVE+.3);
      // the gust wave reaches farther clusters a little later
      const tips=l.tips,idx=tips.length;
      const h=heave(R,pt,i,l.i,l.d,{t0:gustAt-now+i*WAVE,dur:.26,next:()=>{const n=lines[(l.i+1)%LINES].tips[idx]||tips[idx-1];return n?n():null}});
      tips.push(h.tip);
      for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(l.pts[i])<1.3+g.r*.5){hit.add(g);applyFX(g,13*M,c,css);puck(R,g)}
    }
    lightAt(lines[1].vis[i],i%2?CYAN:ICE,1.8);if(i===0)B.shake=Math.max(B.shake,.18);
  });
  R.go(gustAt+.1,(t)=>{if(t>=gustAt){spindrift(R,base,dir,side);return false}});
};
})();
