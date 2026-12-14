// Tri-Spark Burst (Fire + Ice + Lightning)
// Look: a firework built from three elements. Three sparks pop out of the staff gem (a red ember,
// a blue ice chip, a gold lightning diamond) and whirl around it on a shrinking triangle, strung
// together by flickering edges, until they snap into one "tri-spark": three crossed triangle
// plates (fire, ice, lightning) spinning like a gyroscope. It flies like a rocket, braiding three
// trails around its path, embers, frost glitter and a jittery crackle, with fuse sputters.
// When it bursts the plates fly apart into a big rotating triangle shockwave that slides across
// the ground. Each corner erupts with its own element: a flame tongue, a ring of ice spikes, and a
// bolt from the sky. A three-colour firework blooms overhead and rains back down. A triangle
// scorch is left on the ground with a smouldering fire edge, a frosted ice edge and a lightning
// edge that sparks crawl along. Every creature hit wears a little triad of sparks over its head,
// one for each status it still has (burn, slow, stun), each blinking out as that status ends.
// Gameplay matches the shared engine's orb: speed 9, blast radius 2.6, damage 32*(1-d/4.16),
// burn, slow and stun via applyFX, plus one extra lightning hop to a creature within 8 outside
// the blast (9.6 damage). Timing tweaks: a 0.38 s wind-up before launch, and the blast lands
// 0.1 s after the orb stops (the flare).
(function(){
  const KEY='fire+ice+lightning';
  const FIRE=0xff6a1f,EMBER=0xffb050,ICE=0x8fe3ff,PALE=0xe8fbff,BOLT=0xffe14d,WHITE=0xffffff;
  const COLS=[FIRE,ICE,BOLT],LITE=[EMBER,PALE,0xfff6b0];
  const R=2.6,WU=.38,FLARE=.1;
  const UP=new V(0,1,0);
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});

  // a jagged five-sided flame tongue, yellow at the base to deep red at the tip
  function flameShape(){
    const g=new THREE.ConeGeometry(.34,1,5,3,true).translate(0,.5,0).toNonIndexed(),pos=g.attributes.position,cols=[],
      a=new THREE.Color(0xfff0a0),b=new THREE.Color(0xff8a20),c=new THREE.Color(0xd02a0a),t=new THREE.Color();
    for(let i=0;i<pos.count;i++){const y=pos.getY(i);if(y>.05&&y<.95){pos.setX(i,pos.getX(i)*(1+.35*Math.sin(i*1.7)));pos.setZ(i,pos.getZ(i)*(1+.35*Math.cos(i*2.3)))}
      if(y<.5)t.copy(a).lerp(b,y*2);else t.copy(b).lerp(c,(y-.5)*2);cols.push(t.r,t.g,t.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));return g;
  }
  // a flat equilateral triangle plate (radius 1, in the xy plane)
  const triGeo=new THREE.CircleGeometry(1,3);
  const triRingGeo=new THREE.RingGeometry(.78,1,3);
  const emberGeo=new THREE.TetrahedronGeometry(.17,0),chipGeo=new THREE.OctahedronGeometry(.15,0),
    diaGeo=new THREE.OctahedronGeometry(.15,0).scale(.6,1.6,.6),
    coreGeo=new THREE.IcosahedronGeometry(.17,0),flashGeo=new THREE.IcosahedronGeometry(.5,0),
    spikeGeo=flat(new THREE.ConeGeometry(.22,1.2,5).translate(0,.6,0)),
    flameGeo=flameShape(),
    edgeGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    dotGeo=new THREE.OctahedronGeometry(.07,0);
  const SHAPES=[emberGeo,chipGeo,diaGeo];

  // corners of a triangle on the ground, first corner pointing along dir
  function corners(ctr,dir,r){const out=[];for(let i=0;i<3;i++){const d=dir.clone().applyAxisAngle(UP,i*TAU/3);out.push(ctr.clone().addScaledVector(d,r).setY(0))}return out}
  // a flat strip on the ground from a to b
  function strip(m,a,b,w){const d=b.clone().sub(a),L=d.length();m.position.copy(a).add(b).multiplyScalar(.5);m.position.y=a.y;m.rotation.set(0,Math.atan2(d.x,d.z)+Math.PI/2,0);m.scale.set(L,1,w)}

  // one runner per cast drives every custom piece; areas never hold up the turn
  function runner(life){
    const list=[];
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){scene.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>scene.remove(f.m));
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }

  // the tri-spark: three crossed triangle plates around a white core, each on its own spin axis
  function makeSpark(){
    const g=new THREE.Group(),core=new THREE.Mesh(coreGeo,basic(WHITE));g.add(core);
    const plates=COLS.map((c,i)=>{const p=new THREE.Group(),fill=new THREE.Mesh(triGeo,add(c,.55)),rim=new THREE.Mesh(triRingGeo,add(LITE[i],1));
      p.add(fill,rim);p.scale.setScalar(.5);
      if(i===1)p.rotation.x=Math.PI/2;if(i===2)p.rotation.y=Math.PI/2;g.add(p);return p});
    g.userData={core,plates};return g;
  }
  function spinSpark(s,t){const u=s.userData;
    u.plates[0].rotation.z=t*7;u.plates[1].rotation.z=-t*9;u.plates[2].rotation.z=t*11;
    u.core.scale.setScalar(1+.3*Math.sin(t*40));
  }

  CAST[KEY]=function(o){
    const fx=runner(9),P0=P.pos.clone(),tip=()=>o.at.clone().add(P.pos).sub(P0).add(new V(0,.35,0));
    sfx('windup');
    // 1) wind-up: three sparks whirl round the gem on a shrinking triangle, edges flickering between them
    const sp=COLS.map((c,i)=>{const m=new THREE.Mesh(SHAPES[i],basic(LITE[i]));return m});
    const edges=COLS.map((c,i)=>new THREE.Mesh(edgeGeo,add(c,.9)));
    const pos=[new V(),new V(),new V()];
    sp.forEach((m,i)=>fx(m,WU,f=>{const k=f.t/WU,r=.95*(1-k*k)+.06,a=i*TAU/3+f.t*(8+k*18),c=tip();
      pos[i].set(c.x+Math.cos(a)*r,c.y+Math.sin(a*1.5+i)*.12*(1-k),c.z+Math.sin(a)*r);
      m.position.copy(pos[i]);m.rotation.x+=.3;m.rotation.y+=.4;m.scale.setScalar(1+k*.6);
      if(Math.random()<.5)puff(pos[i],COLS[i],{n:1,spd:.3,life:.25,size:.05})}));
    edges.forEach((e,i)=>fx(e,WU,f=>{const a=pos[i],b=pos[(i+1)%3];if(!a.lengthSq())return;
      const d=b.clone().sub(a),L=d.length();e.position.copy(a).add(b).multiplyScalar(.5);
      e.quaternion.setFromUnitVectors(new V(1,0,0),d.normalize());e.rotateX(f.t*20);e.scale.set(L,1,.03+.02*Math.random());
      e.material.opacity=Math.random()<.2?.2:.9}));
    later(WU*.5,()=>sfx('zap'));
    later(WU,()=>launch(o,fx,tip()));
  };

  // 2) flight: the gyroscope spark rides an invisible tracer (same speed, size and hit rules as the engine orb)
  function launch(o,fx,start){
    sfx('fire');sfx('ice');lightAt(start,WHITE,3);
    COLS.forEach((c,i)=>burst(start,c,6,3,.1));
    const spark=makeSpark(),sf=fx(spark,3,()=>{});
    const side=new V().crossVectors(o.dir,UP).normalize();
    let ta=0,za=0,landed=false;const hist=[];
    proj({pos:start.clone().add(new V(0,-.35,0)),dir:o.dir,speed:9,size:.43,color:WHITE,core:WHITE,life:2.4,
      update:(p,dt)=>{
        p.m.visible=false;const q=p.m.position.clone().setY(start.y+Math.sin(p.t*9)*.06);
        spark.position.copy(q);spark.rotation.y=p.t*3;spark.rotation.x=p.t*2;spinSpark(spark,p.t);
        spark.scale.setScalar(Math.min(1,p.t*8)*(1+.08*Math.sin(p.t*30)));
        lightAt(q,COLS[(p.t*12|0)%3],1.4);
        // three braided trails, 120 degrees apart
        if((ta+=dt)>.025){ta=0;
          for(let i=0;i<3;i++){const a=p.t*16+i*TAU/3,r=.28,pt=q.clone().addScaledVector(side,Math.cos(a)*r).add(new V(0,Math.sin(a)*r,0));
            if(i===0)puff(pt,Math.random()<.5?FIRE:EMBER,{n:1,spd:.3,up:1.2,life:.4,size:.07});
            else if(i===1)puff(pt,Math.random()<.5?ICE:PALE,{n:1,spd:.15,g:2,life:.5,size:.05});
            else{hist.push(pt);if(hist.length>3)hist.shift();puff(pt,BOLT,{n:1,spd:.6,life:.15,size:.04})}}}
        // crackle: little zaps along the lightning braid, and fuse sputters
        if((za+=dt)>.12&&hist.length>2){za=0;zap(hist[0],q,BOLT,.12);if(Math.random()<.5)sfx('fizz')}
      },
      onHit:()=>{},
      onEnd:pt=>{if(landed)return;landed=true;sf.life=0;flare(fx,pt.clone().setY(start.y),o.dir)}});
  }

  // 3) the flare: the plates split apart and swell for a beat, then the burst
  function flare(fx,top,dir){
    sfx('windup');
    const s=makeSpark();s.position.copy(top);
    fx(s,FLARE,f=>{const k=f.t/FLARE;spinSpark(s,f.t*3);s.scale.setScalar(1+k*1.4);
      s.userData.plates.forEach((p,i)=>{p.position.set(0,0,0).addScaledVector(new V(Math.cos(i*TAU/3),Math.sin(i*TAU/3),0),k*.4)})});
    later(FLARE,()=>burstAt(fx,top,dir));
  }

  // 4) impact and 5) linger
  function burstAt(fx,top,dir){
    const gp=top.clone().setY(0),c=countsOf(KEY);
    sfx('boom');sfx('zap');lightAt(top,BOLT,4.5);B.shake=Math.max(B.shake||0,.35);
    const hit=[];
    for(const g of alive()){const d=g.pos.distanceTo(gp);if(d<R){applyFX(g,32*(1-d/(R*1.6)),c,EL.fire.css);hit.push(g)}}
    // the extra lightning hop, from the lightning corner
    const cs=corners(gp,dir,R*.85);
    for(const g of alive()){if(!hit.includes(g)&&g.pos.distanceTo(top)<8){
      later(.12,()=>{if(g.dead)return;zap(cs[2].clone().setY(.4),gpos(g),BOLT,.4);zap(cs[2].clone().setY(.4),gpos(g),WHITE,.2);applyFX(g,9.6,c,'#ffe14d');sfx('zap');addTriad(fx,g)});break}}
    // white flash shell
    COLS.forEach((col,i)=>{const fl=new THREE.Mesh(flashGeo,add(i?col:WHITE,.6));fl.position.copy(top);fl.rotation.set(i,i*2,0);
      fx(fl,.22,f=>{const k=f.t/.22;fl.scale.setScalar(.5+k*(1.2+i*.35));fl.material.opacity=.6*(1-k)})});
    // three plates fly out to the corners as the triangle shockwave expands and turns
    const ring=new THREE.Group();
    COLS.forEach((col,i)=>{const e=new THREE.Mesh(edgeGeo,add(col,1));e.userData.i=i;ring.add(e)});
    ring.position.copy(gp).setY(.09);
    fx(ring,.5,f=>{const k=f.t/.5,e=1-Math.pow(1-k,3),r=.3+e*R*1.05,ang=k*1.2;
      const cc=corners(new V(),dir.clone().applyAxisAngle(UP,ang),r);
      ring.children.forEach((m,i)=>{strip(m,cc[i],cc[(i+1)%3],.28*(1-k)+.05);m.position.y=0;m.material.opacity=1-k*k})});
    const floor=new THREE.Mesh(triGeo,add(EMBER,.3));floor.rotation.set(-Math.PI/2,0,Math.atan2(dir.x,dir.z)-Math.PI/2);floor.position.copy(gp).setY(.07);
    fx(floor,.3,f=>{const k=f.t/.3;floor.scale.setScalar(R*(.4+k*.8));floor.material.opacity=.3*(1-k)});
    // corner eruptions, one element each, staggered round the triangle
    later(.05,()=>fireCorner(fx,cs[0]));
    later(.12,()=>iceCorner(fx,cs[1]));
    later(.19,()=>boltCorner(fx,cs[2]));
    // firework bloom overhead in three colours, raining back down
    for(let i=0;i<3;i++)later(.08*i,()=>{const at=top.clone().add(new V(0,.8+i*.25,0));
      puff(at,COLS[i],{n:16,spd:4.5,up:.6,g:5,life:1,size:.11});puff(at,LITE[i],{n:6,spd:2.5,up:1,g:4,life:.8,size:.07})});
    // the triangle scorch with its three element edges
    scorch(fx,gp,dir);
    // status triads over every creature caught in the blast
    for(const g of hit)if(!g.dead)addTriad(fx,g);
  }

  function fireCorner(fx,p){
    sfx('fire');burst(p.clone().setY(.3),FIRE,12,4,.14);
    for(let j=0;j<4;j++){const m=new THREE.Mesh(flameGeo,basic(0xffffff,{vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide})),ang=j*TAU/4+rnd(-.3,.3),off=j?.32:0;
      m.position.copy(p).add(new V(Math.cos(ang)*off,0,Math.sin(ang)*off));m.rotation.y=rnd(0,TAU);const H=j?rnd(1,1.4):2.1;
      fx(m,.9,f=>{const k=f.t/.9,h=Math.sin(Math.min(1,k*3)*Math.PI/2)*(1-k*k)*H+.05,w=(1-k*.6)*(j?.8:1.1);
        m.scale.set(w*(1+.15*Math.sin(f.t*37+j)),h*(1+.12*Math.sin(f.t*29+j*2)),w);m.rotation.y+=.12;m.material.opacity=1-k*k;
        if(Math.random()<.3)puff(p.clone().add(new V(rnd(-.3,.3),h*.9,rnd(-.3,.3))),Math.random()<.5?EMBER:FIRE,{n:1,spd:.3,up:2,life:.35,size:.06})})}
    // a scorch-dark smoke puff
    later(.3,()=>puff(p.clone().setY(1.2),0x3a2c24,{n:4,spd:.4,up:1.5,life:.8,size:.16}));
  }
  function iceCorner(fx,p){
    sfx('ice');burst(p.clone().setY(.3),PALE,10,3,.12);
    for(let j=0;j<6;j++){const m=new THREE.Mesh(spikeGeo,lam(j%2?ICE:PALE)),a=j*TAU/6+rnd(-.2,.2),r=j?.35:0;
      m.material.emissive=new THREE.Color(ICE).multiplyScalar(.4);m.position.copy(p).add(new V(Math.cos(a)*r,0,Math.sin(a)*r));
      m.rotation.set(Math.sin(a)*.4*(j?1:0),rnd(0,3),-Math.cos(a)*.4*(j?1:0));const H=j?rnd(.6,.9):1.4;
      fx(m,1.6,f=>{const up=Math.min(1,f.t/.1),dn=f.t>1.2?(f.t-1.2)/.4:0;m.scale.set(1,H*up*(1-dn),1);
        if(f.t>1.2&&f.t-.03<1.2&&j===0)burst(p.clone().setY(.4),PALE,8,2.5,.08)})}
  }
  function boltCorner(fx,p){
    sfx('zap');B.shake=Math.max(B.shake||0,.2);
    const sky=p.clone().add(new V(rnd(-.5,.5),6,rnd(-.5,.5)));
    zap(sky,p.clone().setY(.1),BOLT,.5);zap(sky,p.clone().setY(.1),WHITE,.3);lightAt(p,BOLT,5);
    later(.07,()=>zap(sky,p.clone().setY(.1),BOLT,.6));
    burst(p.clone().setY(.2),BOLT,12,5,.1);
    for(let j=0;j<4;j++){const a=j*TAU/4+rnd(-.3,.3);zap(p.clone().setY(.05),p.clone().add(new V(Math.cos(a)*1.1,.05,Math.sin(a)*1.1)),BOLT,.15)}
  }

  // the triangle scorch: fire edge smoulders, ice edge stays frosted, lightning edge crawls with sparks
  function scorch(fx,gp,dir){
    const cs=corners(gp,dir,R*.85).map(v=>v.setY(.035));
    const base=new THREE.Mesh(triGeo,basic(0x1c1410,{transparent:true,opacity:.55,depthWrite:false}));
    base.rotation.set(-Math.PI/2,0,Math.atan2(dir.x,dir.z)-Math.PI/2);base.position.copy(gp).setY(.03);base.scale.setScalar(R*.85);
    fx(base,4,f=>{base.material.opacity=.55*Math.min(1,f.t*5)*(f.t>3?4-f.t:1)});
    COLS.forEach((col,i)=>{const e=new THREE.Mesh(edgeGeo,add(col,1)),a=cs[i],b=cs[(i+1)%3];strip(e,a,b,.24);
      fx(e,4,f=>{const fade=f.t>3?4-f.t:1;let o=1;
        if(i===0)o=.55+.45*Math.sin(f.t*9)*Math.sin(f.t*13.7);else if(i===2)o=Math.random()<.25?1:.45;else o=.8;
        e.material.opacity=o*fade*Math.min(1,f.t*6);
        if(i===0&&Math.random()<.3)puff(a.clone().lerp(b,Math.random()).setY(.1),Math.random()<.5?FIRE:0x3a2c24,{n:1,spd:.15,up:2,life:.6,size:.06});
        if(i===1&&Math.random()<.12)puff(a.clone().lerp(b,Math.random()).setY(.15),PALE,{n:1,spd:.1,up:.4,life:.7,size:.04})})});
    // sparks crawling along the lightning edge, corner to corner
    for(let j=0;j<2;j++){const d=new THREE.Mesh(dotGeo,add(WHITE,1)),a=cs[2],b=cs[0];
      fx(d,3.4,f=>{const k=((f.t*.9+j*.5)%1);d.position.copy(a).lerp(b,k).setY(.12+Math.random()*.05);d.scale.setScalar(1+Math.random());
        if(Math.random()<.15)zap(d.position,d.position.clone().add(new V(rnd(-.4,.4),.02,rnd(-.4,.4))),BOLT,.08)})}
  }

  // a ring of three little sparks over a creature, one per status it still has
  function addTriad(fx,g){
    if(g.__triad)return;g.__triad=1;
    const h=new THREE.Group(),dots=COLS.map((c,i)=>{const m=new THREE.Mesh(SHAPES[i],basic(LITE[i]));h.add(m);return m});
    const live=[()=>g.burn>0,()=>g.slow>0,()=>g.stun>0];
    fx(h,6,f=>{if(g.dead||!live.some(x=>x())){g.__triad=0;return false}
      h.position.set(g.pos.x,(g.hy||.7)+.6+Math.sin(f.t*4)*.05,g.pos.z);
      dots.forEach((m,i)=>{const on=live[i](),a=f.t*4+i*TAU/3;m.visible=on;m.position.set(Math.cos(a)*.3,Math.sin(f.t*6+i)*.05,Math.sin(a)*.3);m.rotation.y+=.2;m.rotation.x+=.15;
        if(on&&Math.random()<.06)puff(h.position.clone().add(m.position),COLS[i],{n:1,spd:.2,up:.5,life:.3,size:.04})});
      h.scale.setScalar(1.5*Math.min(1,f.t*6));
      if(f.t>=5.9)g.__triad=0});
  }
})();
