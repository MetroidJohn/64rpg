// Shatter Storm (ice + lightning)
// Five ice prisms freeze into a fan-shaped crown in front of the staff. A spark leaps from the
// gem into the middle prism and jumps outward prism to prism, charging each one from pale blue
// to storm green. With a thunder-crack they fly out together, still strung on a crackling
// lightning net that stretches as the fan opens and snaps with a pop when it pulls too far.
// A prism that hits shatters into spinning glass plates with arcs leaping between them, then
// four tall crystal bars slam down around the creature as a storm-glass cage, lightning crawling
// up the bars while it is stunned, and a fractured, glowing glaze spreads under its feet for as
// long as it is slowed. Prisms that miss burst into chips and leave a small crack in the ground.
// Gameplay is unchanged: 5 shards in a fan, each 9 damage, 0.8 s stun, 2 s slow, cost 22.
(function(){
const ICE=0x5cc4f2,PALE=0xe8fbff,CHARGE=0xd8ff7a,GOLD=0xffe14d,WHITE=0xffffff,CSS='#d8ff7a';
const WIND=.5,N=5,SPREAD=.17;
const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
const glow=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
let R=null;
function assets(){
  if(R)return R;
  // fractured glaze: pale ice disc with jagged glowing cracks radiating and branching
  const glazeT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    const g=x.createRadialGradient(0,0,3,0,0,31);g.addColorStop(0,'rgba(220,250,255,.85)');g.addColorStop(.7,'rgba(140,210,245,.45)');g.addColorStop(1,'rgba(140,210,245,0)');
    x.fillStyle=g;x.beginPath();for(let i=0;i<9;i++){const a=i/9*TAU,r=24+Math.random()*7;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}x.fill();
    const crack=(w,col)=>{let seed=12345;const rr=()=>(seed=(seed*16807)%2147483647)/2147483647;x.strokeStyle=col;x.lineWidth=w;x.lineJoin='miter';
      for(let i=0;i<7;i++){let a=i/7*TAU+.3;x.beginPath();x.moveTo(0,0);
        for(let k=1;k<=4;k++){a+=(k%2?.35:-.35)*(.5+rr());const r=k*(6+rr()*2);const nx=Math.cos(a)*r,ny=Math.sin(a)*r;x.lineTo(nx,ny);
          if(k===2){x.moveTo(nx,ny);const f=rr()<.5?1:-1;x.lineTo(nx+Math.cos(a+f)*7,ny+Math.sin(a+f)*7);x.moveTo(nx,ny)}}x.stroke()}};
    crack(3,'rgba(255,240,120,.55)');crack(1.2,'rgba(255,255,230,1)')}); // same seed: a glow pass, then a bright line
  R={glazeT,
    prismG:flat(new THREE.OctahedronGeometry(1,0).scale(.09,.09,.36)),
    coreG:flat(new THREE.OctahedronGeometry(1,0).scale(.035,.035,.24)),
    plateG:flat(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,.16,0,-.1,-.08,0,.11,-.06,0, 0,.16,0,.11,-.06,0,-.1,-.08,0],3))),
    barG:flat(new THREE.CylinderGeometry(.04,.11,1.9,4).translate(0,.95,0)),
    chipG:flat(new THREE.TetrahedronGeometry(.07,0)),
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
  return R;
}

/* a jagged ribbon of crossed quads, so a bolt still reads at 240p from any camera angle */
function ribbon(pts,w){
  const pos=[],d=new V(),s=new V();
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a).normalize();
    for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(w/2);
      pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
               a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
}
function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}
function setGeo(m,g){m.geometry.dispose();m.geometry=g}
const bolt=c=>new THREE.Mesh(new THREE.BufferGeometry(),glow(c));
// a scene object driven by its own area (cleared at battle end like every other effect)
function fx(obj,pos,life,upd){return area({pos:pos.clone(),obj,life,every:99,onUpdate:(a,dt)=>upd(a,dt,Math.min(1,a.t/a.life))})}
const gemAt=fallback=>{if(typeof gem!=='undefined')return gem.getWorldPosition(new V());return fallback.clone()};

/* a prism: crystal body, a core that turns gold when charged, a halo shell */
function buildPrism(){
  const r=assets(),g=new THREE.Group(),spin=new THREE.Group();g.add(spin);
  const body=new THREE.Mesh(r.prismG,new THREE.MeshLambertMaterial({color:ICE,emissive:0x0c3a66,transparent:true,opacity:.92}));
  const core=new THREE.Mesh(r.coreG,basic(PALE));
  const shell=new THREE.Mesh(r.prismG,glow(ICE,.3));shell.scale.set(1.7,1.7,1.25);
  spin.add(body,core,shell);
  return {g,spin,body,core,shell,charged:0};
}
function charge(pr){pr.charged=1;pr.body.material.color.setHex(0x9ee86a);pr.body.material.emissive.setHex(0x2a4a08);pr.core.material.color.setHex(GOLD);pr.shell.material.color.setHex(CHARGE)}

CAST['ice+lightning']=function(o){
  const dir=o.dir.clone(),side=new V(-dir.z,0,dir.x);
  const dirs=[],prisms=[],slots=[];
  for(let i=0;i<N;i++){const k=i-(N-1)/2;const d=dir.clone().applyAxisAngle(UP,k*SPREAD);dirs.push(d);
    // the crown: a shallow arc in front of the staff, outer prisms a little lower and further back
    slots.push(o.at.clone().addScaledVector(side,k*.42).addScaledVector(dir,.15-Math.abs(k)*.15).add(new V(0,.3-Math.abs(k)*.1,0)));
    const pr=buildPrism();pr.g.lookAt(d);pr.g.scale.setScalar(.01);prisms.push(pr)}
  sfx('ice');

  /* 1. wind-up: prisms freeze out of a frost mist, then a spark charges them centre-out */
  const net=[0,1,2,3].map(()=>bolt(CHARGE)),feed=bolt(GOLD),feedIn=bolt(WHITE);
  const holder=new THREE.Group();prisms.forEach(p=>holder.add(p.g));net.forEach(m=>holder.add(m));holder.add(feed,feedIn);
  const order=[2,1,3,0,4];let zapRe=0,charged=0;
  fx(holder,new V(),WIND,(a,dt,k)=>{
    prisms.forEach((pr,i)=>{const d=Math.abs(i-2)*.06,g=Math.max(0,Math.min(1,(a.t-d)/.16)),e=1-Math.pow(1-g,3);
      pr.g.position.copy(slots[i]).addScaledVector(UP,(1-e)*.25);pr.g.scale.set(e,e,e*(1+.3*Math.sin(g*Math.PI)));
      // a crown: prisms tilt up and splay out, then level off just before release
      const lv=Math.max(0,(k-.8)/.2);pr.g.lookAt(slots[i].clone().add(dirs[i]).addScaledVector(UP,.9*(1-lv)).addScaledVector(side,(i-2)*.25*(1-lv)));
      pr.spin.rotation.z+=dt*(6+10*pr.charged);
      if(g<1&&Math.random()<dt*25)puff(slots[i],PALE,{n:1,spd:.6,life:.25,size:.05})});
    const want=Math.min(N,Math.floor(Math.max(0,a.t-.18)/.055));
    while(charged<want){const i=order[charged++];charge(prisms[i]);burst(slots[i],CHARGE,4,2,.05);if(charged%2)sfx('zap')}
    if((zapRe-=dt)<=0){zapRe=.045;
      const from=gemAt(o.at);
      if(charged){const pts=jag(from,slots[2],5,.12);setGeo(feed,ribbon(pts,.09));setGeo(feedIn,ribbon(pts,.035))}
      for(let s=0;s<4;s++){const i=s<2?s:s+1,j=s<2?i+1:i-1; // links 0-1,1-2 / 3-2,4-3: shown once both ends are charged
        const lit=prisms[i].charged&&prisms[j].charged;net[s].visible=!!lit;if(lit)setGeo(net[s],ribbon(jag(slots[i],slots[j],3,.08),.06))}}
    feed.visible=feedIn.visible=charged>0&&k<.92;feed.material.opacity=feedIn.material.opacity=Math.random()<.3?.4:1;
  });

  /* 2. release: thunder-crack, five prisms fly as one fan strung on a lightning net */
  later(WIND,()=>{
    sfx('zap');sfx('ice');lightAt(o.at,CHARGE,3);if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,.08);
    burst(o.at,PALE,10,3,.07);puff(o.at,CHARGE,{n:6,spd:3,life:.25,size:.07});
    const flying=prisms.map((pr,i)=>{
      pr.g.parent&&pr.g.parent.remove(pr.g);pr.g.rotation.set(0,0,0);pr.g.scale.set(1,1,1);
      // the shard really flies from the cast point (same hits as before); the prism starts at its
      // crown slot and slides onto that path in the first tenth of a second
      const off=slots[i].clone().sub(o.at),Q=new THREE.Quaternion();
      let moteAcc=0;
      const p=proj({pos:o.at,dir:dirs[i],speed:19,size:.12,shard:1,color:CHARGE,core:PALE,life:1.1,extra:pr.g,
        update:(p,dt)=>{const k=Math.max(0,1-p.t/.12);Q.copy(p.m.quaternion).invert();pr.g.position.copy(off).multiplyScalar(k*k).applyQuaternion(Q);pr.spin.rotation.z+=dt*20;pr.shell.material.opacity=.25+.2*Math.sin(p.t*50+i);
          if((moteAcc+=dt)>.035){moteAcc=0;puff(p.m.position,i%2?PALE:CHARGE,{n:1,spd:.4,life:.3,size:.045})}},
        onHit:g=>{hurt(g,9,CSS);g.stun=Math.max(g.stun,.8);g.slow=2;staticShatter(gpos(g),dirs[i],1);stormCage(g)},
        onEnd:pt=>{if(!p.hitAny)staticShatter(pt,dirs[i],.55)}});
      p.m.children[0].visible=p.m.children[1].visible=false;
      const oh=p.onHit;p.onHit=(g,pp)=>{p.hitAny=true;oh(g,pp)};p.pr=pr;
      return p});
    // the net: links between neighbours, they stretch, and snap with a pop past 2.4 apart
    const links=[0,1,2,3].map(s=>({a:flying[s],b:flying[s+1],m:bolt(CHARGE),w:bolt(WHITE),snapped:false}));
    const grp=new THREE.Group();links.forEach(l=>grp.add(l.m,l.w));let re=0;
    fx(grp,new V(),1.15,(a,dt)=>{
      if((re-=dt)>0)return;re=.04;
      links.forEach(l=>{if(l.snapped)return;
        const pa=l.a.pr.g.getWorldPosition(new V()),pb=l.b.pr.g.getWorldPosition(new V()),d=pa.distanceTo(pb);
        if(l.a.done||l.b.done||d>2.4){l.snapped=true;l.m.visible=l.w.visible=false;
          if(!l.a.done&&!l.b.done){const mid=pa.clone().lerp(pb,.5);burst(mid,CHARGE,5,3,.05);puff(mid,WHITE,{n:3,spd:2,life:.2,size:.05})}return}
        const pts=jag(pa,pb,4,.1+d*.06);setGeo(l.m,ribbon(pts,.07));setGeo(l.w,ribbon(pts,.025));
        l.m.material.opacity=l.w.material.opacity=Math.random()<.25?.35:1});
    });
  });
};

/* 3. impact: glass plates burst out spinning, arcs leap between them */
function staticShatter(pt,dir,s){
  const r=assets();sfx('slash');if(s>.8){sfx('zap');lightAt(pt,CHARGE,2.5)}
  const plates=[],n=Math.round(8*s);
  for(let i=0;i<n;i++){
    const m=new THREE.Mesh(r.plateG,new THREE.MeshLambertMaterial({color:i%3?ICE:0x9ee86a,emissive:i%3?0x0c3a66:0x2a4a08,transparent:true,opacity:.9,side:THREE.DoubleSide}));
    m.scale.setScalar(rnd(.8,1.4)*s+.3);
    const v=new V(rnd(-1,1),rnd(.2,1.2),rnd(-1,1)).normalize().multiplyScalar(rnd(2.5,4.5)*s).addScaledVector(dir,1.2*s);
    const rs=new V(rnd(-12,12),rnd(-12,12),rnd(-12,12));
    plates.push(fx(m,pt,rnd(.6,.85),(a,dt,k)=>{a.pos.addScaledVector(v,dt);v.multiplyScalar(1-dt*2.2);v.y-=6*dt;if(a.pos.y<.05){a.pos.y=.05;v.y=Math.abs(v.y)*.3}
      m.rotation.x+=rs.x*dt;m.rotation.y+=rs.y*dt;m.rotation.z+=rs.z*dt;m.material.opacity=.9*(1-k*k)}));
  }
  // arcs hop between random pairs of plates while they fly
  const arcs=[0,1,2].map(()=>bolt(CHARGE)),grp=new THREE.Group();arcs.forEach(m=>grp.add(m));let re=0;
  fx(grp,new V(),.5,(a,dt,k)=>{if((re-=dt)>0)return;re=.05;
    arcs.forEach(m=>{const A=plates[Math.random()*n|0],Bp=plates[Math.random()*n|0];if(!A||A===Bp){m.visible=false;return}
      m.visible=true;setGeo(m,ribbon(jag(A.pos.clone(),Bp.pos.clone(),3,.08),.05));m.material.opacity=1-k})});
  burst(pt,PALE,Math.round(10*s),3.5*s,.07);puff(pt,CHARGE,{n:Math.round(6*s),spd:3*s,life:.25,size:.06});
  glaze(pt.clone().setY(.03),s>.8?1.1:.7,s>.8?.5:.8,null);
}

/* a fractured, glowing glaze on the ground; it follows a creature and lasts while it is slowed */
function glaze(pos,size,hold,g){
  const r=assets(),m=new THREE.Mesh(r.decalG,new THREE.MeshBasicMaterial({map:r.glazeT,transparent:true,depthWrite:false,color:WHITE}));
  m.rotation.y=Math.random()*TAU;let fade=-1;
  return fx(m,pos,(g?9:hold)+.5,(a,dt)=>{const t=a.t;
    if(g){a.pos.copy(g.pos).setY(.035);if(fade<0&&(g.dead||g.slow<=0)){fade=0;a.life=a.t+.5}}
    else if(fade<0&&t>hold){fade=0}
    if(fade>=0)fade+=dt;
    m.scale.setScalar(size*Math.min(1,t/.15)*(1+.04*Math.sin(t*9)));
    m.material.opacity=fade>=0?Math.max(0,1-fade/.5):1;
    m.material.color.setHex(Math.sin(t*23)>.6?0xfff8c0:WHITE)});
}

/* 4. lingering: four crystal bars slam down as a cage, lightning crawls up them while stunned */
function stormCage(g){
  if(g._stormCage)return;g._stormCage=true;
  const r=assets(),grp=new THREE.Group(),bars=[],rad=(g.r||.6)+.25,h=Math.max(1.3,(g.barY||1.8)*.85);
  const a0=Math.random()*TAU;
  for(let i=0;i<4;i++){const a=a0+i*TAU/4,b=new THREE.Mesh(r.barG,new THREE.MeshLambertMaterial({color:i%2?ICE:0x9fe0ff,emissive:0x0c3a66,transparent:true,opacity:.85}));
    b.position.set(Math.cos(a)*rad,0,Math.sin(a)*rad);b.rotation.set(Math.sin(a)*.28,0,-Math.cos(a)*.28); // lean in toward the creature
    b.userData={a,d:i*.04};b.scale.set(1,.01,1);grp.add(b);bars.push(b)}
  const crawl=[0,1,2,3].map(()=>bolt(CHARGE)),ring=bolt(GOLD);crawl.forEach(m=>grp.add(m));grp.add(ring);
  const gl=glaze(g.pos.clone().setY(.035),rad*2.6,0,g);
  const top=i=>{const b=bars[i],p=new V(0,1.9*b.scale.y*h/1.9,0);p.applyEuler(b.rotation).add(b.position);return p};
  let re=0,state=0,t2=0;
  sfx('ice');
  fx(grp,g.pos.clone().setY(0),12,(a,dt)=>{
    a.pos.copy(g.pos).setY(0);
    if(state===0){ // slam down from above, overshoot, settle
      bars.forEach(b=>{const t=Math.max(0,a.t-b.userData.d),e=t<.1?t/.1*1.15:1.15-.15*Math.min(1,(t-.1)/.1);b.scale.y=Math.max(.01,e*h/1.9)});
      if(a.t>.08&&!a._land){a._land=1;burst(g.pos.clone().setY(.1),PALE,10,3,.07)}
      if(g.dead||g.stun<=0||a.t>6){state=1;t2=0;sfx('slash');crawl.forEach(m=>m.visible=false);ring.visible=false}
      else if((re-=dt)<=0){re=.05; // a bolt climbs each bar, a ring arcs across the tops
        crawl.forEach((m,i)=>{const b=bars[i],base=b.position.clone(),tp=top(i),k=(a.t*2.5+i*.25)%1;
          setGeo(m,ribbon(jag(base,base.clone().lerp(tp,.35+.65*k),4,.07),.06));m.material.opacity=Math.random()<.3?.4:1});
        const tops=[0,1,2,3,0].map(top);setGeo(ring,ribbon(tops.flatMap((p,i)=>i?jag(tops[i-1],p,2,.06).slice(1):[p]),.05));ring.material.opacity=.5+.5*Math.random();
        if(Math.random()<.5)puff(top(Math.random()*4|0),CHARGE,{n:1,spd:1,life:.2,size:.05})}
    }else{ // crack: bars tip outward, fade and shed chips
      t2+=dt;const k=Math.min(1,t2/.45);
      bars.forEach(b=>{const a2=b.userData.a;b.rotation.x=Math.sin(a2)*(.28-k*1.1);b.rotation.z=-Math.cos(a2)*(.28-k*1.1);b.material.opacity=.88*(1-k)});
      if(t2<.2&&Math.random()<dt*40){const i=Math.random()*4|0;chip(top(i).add(a.pos))}
      if(k>=1){a.life=0;g._stormCage=false}
    }
  });
}
function chip(p){const r=assets(),m=new THREE.Mesh(r.chipG,new THREE.MeshLambertMaterial({color:ICE,transparent:true,opacity:.9}));
  const v=new V(rnd(-2,2),rnd(1,3),rnd(-2,2)),rs=rnd(-15,15);
  fx(m,p,.6,(a,dt,k)=>{a.pos.addScaledVector(v,dt);v.y-=10*dt;if(a.pos.y<.05){a.pos.y=.05;v.set(0,0,0)}m.rotation.x+=rs*dt;m.rotation.z+=rs*dt;m.material.opacity=.9*(1-k)})}
})();
