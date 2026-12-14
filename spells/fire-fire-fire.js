// Sunfall Orb (Fire + Fire + Fire)
// Look: a golden sun sigil opens on the ground under the wizard and eight beams of light rise from
// its rim into the staff, where a small sun ignites. The sun climbs high into the sky and sails over
// the battlefield wearing a spinning corona of flat flame rays, throwing off looping solar flares and
// raining sunfire drops onto a bright sunspot that tracks along the ground beneath it. When it
// reaches its mark it flares, then falls straight down inside a column of light. On impact sixteen
// sunray blades fan out across the ground, flare loops arc out of the crater and land at the edge
// of the blast, and a glowing sun glyph is branded into the ground, cooling to char as golden motes
// rise from it. Burned targets wear a small spinning sun halo.
// Gameplay matches the shared engine's fire orb: speed 9, blast radius 2.6,
// damage 32*(1-d/4.16), 4.5 s burn. The sun ignites over a 0.45 s wind-up and the blast lands
// 0.22 s after the orb reaches its mark (the fall).
(function(){
  const KEY='fire+fire+fire';
  const WHITE=0xfffbe0,HOT=0xfff2b0,GOLD=0xffd040,MID=0xffa030,DEEP=0xe2380e;
  const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
  const R=2.6,HIGH=3.2,WU=.45,FALL=.22;
  const UP=new V(0,1,0);

  // a flat ray triangle: wide base at the origin, pointing along +y; vertex coloured hot base to deep tip
  function rayGeo(w,h,base=HOT,tip=DEEP){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([-w/2,0,0, w/2,0,0, 0,h,0],3));
    const a=new THREE.Color(base),b=new THREE.Color(tip);
    g.setAttribute('color',new THREE.Float32BufferAttribute([a.r,a.g,a.b,a.r,a.g,a.b,b.r,b.g,b.b],3));
    return g;
  }
  const coronaGeo=rayGeo(.24,.75,HOT,MID),flareRayGeo=rayGeo(.16,1.3,GOLD,DEEP),
    groundRayGeo=rayGeo(.42,1,WHITE,MID).rotateX(-Math.PI/2),haloRayGeo=rayGeo(.09,.18,GOLD,DEEP).rotateX(-Math.PI/2);
  const rayM=(o={})=>basic(0xffffff,{vertexColors:true,side:THREE.DoubleSide,...add,opacity:1,...o});
  const sunGeo=new THREE.IcosahedronGeometry(.38,0),glowGeo=new THREE.IcosahedronGeometry(.62,0),
    beadGeo=new THREE.TetrahedronGeometry(.09,0),dropGeo=new THREE.OctahedronGeometry(.06,0),
    hexRingGeo=new THREE.RingGeometry(.86,1,6).rotateX(-Math.PI/2),hexDiscGeo=new THREE.CircleGeometry(1,6).rotateX(-Math.PI/2),
    haloGeo=new THREE.RingGeometry(.2,.26,6).rotateX(-Math.PI/2),
    beamGeo=new THREE.CylinderGeometry(.04,.04,1,4,1,true).translate(0,.5,0),
    columnGeo=new THREE.CylinderGeometry(1,1,1,6,1,true).translate(0,.5,0),
    smokeGeo=new THREE.IcosahedronGeometry(.32,0);
  // 32px sun sigil: ring and 12 rays (gold), used on the ground for the wind-up and the brand left behind
  const sigilT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);const c=16;
    x.strokeStyle='#ffd040';x.lineWidth=2;x.beginPath();x.arc(c,c,7,0,TAU);x.stroke();
    x.fillStyle='#fff2b0';x.beginPath();x.arc(c,c,3.5,0,TAU);x.fill();
    for(let i=0;i<12;i++){const a=i*TAU/12,l=i%2?12:15,w=.18;x.fillStyle=i%2?'#ff8a20':'#ffd040';x.beginPath();
      x.moveTo(c+Math.cos(a-w)*9,c+Math.sin(a-w)*9);x.lineTo(c+Math.cos(a)*l,c+Math.sin(a)*l);x.lineTo(c+Math.cos(a+w)*9,c+Math.sin(a+w)*9);x.fill()}});
  const sigilGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);

  // one runner per cast drives all the custom bits; areas don't hold up the turn
  function runner(life){
    const list=[];
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){scene.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>scene.remove(f.m));
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }

  // the sun: faceted core, glow shell, a billboarded double corona of flat rays
  function makeSun(){
    const g=new THREE.Group(),core=new THREE.Mesh(sunGeo,basic(WHITE)),glow=new THREE.Mesh(glowGeo,basic(MID,{...add,opacity:.3}));
    const cor=new THREE.Group(),inner=new THREE.Group(),outer=new THREE.Group();
    for(let i=0;i<12;i++){const r=new THREE.Mesh(coronaGeo,rayM());r.rotation.z=i*TAU/12;r.position.set(-Math.sin(i*TAU/12)*.36,Math.cos(i*TAU/12)*.36,0);inner.add(r)}
    for(let i=0;i<6;i++){const r=new THREE.Mesh(flareRayGeo,rayM({opacity:.85}));const a=i*TAU/6+TAU/12;r.rotation.z=a;r.position.set(-Math.sin(a)*.42,Math.cos(a)*.42,0);outer.add(r)}
    cor.userData.bill=1;cor.add(inner,outer);g.add(core,glow,cor);
    g.userData={core,glow,cor,inner,outer};return g;
  }
  function animSun(s,t,power=1){const u=s.userData;
    u.core.rotation.y+=.05;u.core.rotation.x+=.03;u.glow.scale.setScalar(1+.12*Math.sin(t*23));u.glow.rotation.y-=.04;
    u.cor.quaternion.copy(camera.quaternion);u.inner.rotation.z=t*2.2;u.outer.rotation.z=-t*1.3;
    u.inner.children.forEach((r,i)=>r.scale.set(1,power*(1+.35*Math.sin(t*30+i*1.9)),1));
    u.outer.children.forEach((r,i)=>r.scale.set(1,power*(1+.25*Math.sin(t*17+i*2.3)),1));
  }

  CAST[KEY]=function(o){
    const fx=runner(8.5),P0=P.pos.clone(),at0=()=>o.at.clone().add(P.pos).sub(P0);
    sfx('fire');sfx('windup');
    // 1) wind-up: a sun sigil opens under the wizard, beams rise from its rim into the staff
    const sig=new THREE.Mesh(sigilGeo,basic(0xffffff,{map:sigilT,...add,opacity:1}));
    fx(sig,WU+.25,f=>{const k=Math.min(1,f.t/WU);sig.position.copy(P.pos).setY(.04);sig.scale.setScalar(.4+k*2.6);sig.rotation.y=f.t*3;
      sig.material.opacity=f.t>WU?1-(f.t-WU)/.25:Math.min(1,f.t*8)});
    for(let i=0;i<8;i++){const b=new THREE.Mesh(beamGeo,basic(i%2?GOLD:HOT,{...add,opacity:.9})),a0=i*TAU/8,del=i*.02;
      fx(b,WU,f=>{const k=Math.max(0,f.t-del)/(WU-del),r=1.4*(1-k*.6),tip=at0().add(new V(0,.55,0)),a=a0+f.t*2;
        const base=P.pos.clone().add(new V(Math.cos(a)*r,0,Math.sin(a)*r)).setY(.05),d=tip.clone().sub(base),len=d.length();
        b.position.copy(base);b.quaternion.setFromUnitVectors(UP,d.normalize());b.scale.set(1+k*1.5,len*Math.min(1,k*3),1+k*1.5);b.material.opacity=.9*(1-Math.max(0,k-.85)/.15)})}
    // the small sun ignites above the staff and swells
    const sun=makeSun();
    fx(sun,WU,f=>{const k=f.t/WU;sun.position.copy(at0()).add(new V(0,.55,0));sun.scale.setScalar(.15+k*1.1);animSun(sun,f.t,k);
      if(Math.random()<.5)puff(sun.position,Math.random()<.5?GOLD:HOT,{n:1,spd:.6,life:.25,size:.06})});
    later(WU,()=>launch(o,fx,at0()));
  };

  function launch(o,fx,at){
    sfx('fire');lightAt(at,GOLD,3);burst(at.clone().add(new V(0,.55,0)),HOT,12,4,.12);
    const sun=makeSun(),spot=new THREE.Group();
    const spotDisc=new THREE.Mesh(hexDiscGeo,basic(GOLD,{...add,opacity:.35})),spotRing=new THREE.Mesh(hexRingGeo,basic(HOT,{...add,opacity:.8}));
    spot.add(spotDisc,spotRing);
    const sf=fx(sun,3.2,()=>{}),pf=fx(spot,3.2,()=>{});let da=0,fa=0,landed=false;
    const start=at.clone().add(new V(0,.55,0));
    // invisible tracer keeps the shared engine's flight and hit rules; the sun rides high above it
    const pr=proj({pos:at,dir:o.dir,speed:9,size:.43,color:MID,core:WHITE,life:2.4,
      update:(p,dt)=>{
        p.m.visible=false;
        const rise=Math.min(1,p.t/.45),e=1-Math.pow(1-rise,3),q=p.m.position;
        sun.position.set(q.x,start.y+(HIGH-start.y)*e+Math.sin(p.t*5)*.08,q.z);sun.scale.setScalar(1.25+.2*e);animSun(sun,p.t,1);
        lightAt(sun.position.clone().setY(1.2),GOLD,1.6);
        // the sunspot telegraph on the ground
        spot.position.set(q.x,.05,q.z);spot.scale.setScalar(.5+e*.5+.05*Math.sin(p.t*14));spotRing.rotation.y=p.t*2;
        spotDisc.material.opacity=.25+.15*Math.sin(p.t*20);
        if(Math.random()<.3)puff(spot.position.clone().add(new V(rnd(-.5,.5),0,rnd(-.5,.5))),MID,{n:1,spd:.2,up:2,life:.4,size:.05});
        // sunfire drops rain down onto the sunspot
        if((da+=dt)>.07){da=0;const d=new THREE.Mesh(dropGeo,basic(Math.random()<.5?GOLD:MID));d.position.copy(sun.position).add(new V(rnd(-.25,.25),-.3,rnd(-.25,.25)));d.scale.set(1,3,1);
          fx(d,1,(f,dt)=>{d.position.y-=dt*(4+f.t*14);if(d.position.y<.05){puff(d.position,HOT,{n:2,spd:.8,up:1,life:.25,size:.05});return false}})}
        // solar flare loops: a bead of fire leaves the surface and arcs back in
        if((fa+=dt)>.22){fa=0;flareLoop(fx,sun)}
      },
      onHit:()=>{},
      onEnd:p=>{
        if(landed)return;landed=true;
        const top=sun.position.clone(),gp=p.clone().setY(0);top.x=gp.x;top.z=gp.z;sf.life=0;pf.life=0;
        fall(fx,top,gp);
      }});
  }

  function flareLoop(fx,sun){
    const ax=new V(rnd(-1,1),rnd(-.3,1),rnd(-1,1)).normalize(),side=new V().crossVectors(ax,new V(rnd(-1,1),rnd(-1,1),rnd(-1,1))).normalize();
    for(let j=0;j<4;j++){const b=new THREE.Mesh(beadGeo,basic(j?MID:HOT,{...add,opacity:1})),del=j*.03;
      fx(b,.5+del,f=>{const t=Math.max(0,f.t-del),k=t/.5,a=k*Math.PI;
        b.position.copy(sun.position).addScaledVector(ax,.4+Math.sin(a)*.55).addScaledVector(side,Math.cos(a)*.35);
        b.scale.setScalar(1-j*.18);b.material.opacity=1-k*.6;b.rotation.x+=.3})}
  }

  // 3) the sun flares, then falls straight down inside a column of light
  function fall(fx,top,gp){
    sfx('windup');
    const sun=makeSun(),col=new THREE.Mesh(columnGeo,basic(GOLD,{...add,opacity:0,side:THREE.DoubleSide}));
    col.position.copy(gp);
    fx(col,FALL+.5,f=>{const k=f.t/(FALL+.5);col.scale.set(.38*(1-k*.5),top.y+1.5,.38*(1-k*.5));col.rotation.y+=.1;
      col.material.opacity=f.t<FALL?.32*f.t/FALL:.32*(1-(f.t-FALL)/.5)});
    fx(sun,FALL,f=>{const k=f.t/FALL;sun.position.copy(top).setY(top.y*(1-k*k)+.2*k*k);sun.scale.setScalar(1.45*(1+(k<.3?k*1.5:.45-(k-.3)*.3)));animSun(sun,f.t,1.6);
      puff(sun.position.clone().add(new V(0,.3,0)),GOLD,{n:2,spd:.5,up:3,life:.3,size:.08})});
    later(FALL,()=>impact(fx,gp));
  }

  // 4) impact: flash, sunray blades across the ground, flare loops arcing out; 5) linger: sun brand, motes, halos
  function impact(fx,gp){
    const p=gp.clone().setY(.4),c=countsOf(KEY);
    sfx('boom');sfx('fire');lightAt(p,GOLD,7);B.shake=Math.max(B.shake||0,.35);
    burst(p,WHITE,16,6,.18);burst(p,GOLD,20,8,.22);burst(p,DEEP,12,5,.2);
    const hit=[];
    for(const g of alive()){const d=g.pos.distanceTo(gp);if(d<R){applyFX(g,32*(1-d/(R*1.6)),c,EL.fire.css);hit.push(g)}}
    // white-gold flash
    const fl=new THREE.Mesh(glowGeo,basic(WHITE,{...add,opacity:1}));fl.position.copy(p);
    fx(fl,.3,f=>{const k=f.t/.3;fl.scale.setScalar(1+k*3.2);fl.material.opacity=1-k});
    // sixteen sunray blades fan out across the ground, long and short alternating
    for(let i=0;i<16;i++){const m=new THREE.Mesh(groundRayGeo,rayM()),a=i*TAU/16+rnd(-.05,.05),L=(i%2?.7:1)*R;
      m.position.copy(gp).setY(.07+(i%2)*.005);m.rotation.y=-Math.PI/2-a;
      fx(m,.9,f=>{const out=Math.min(1,f.t/.18),k=f.t/.9;m.scale.set(1-k*.6,1,L*(1-Math.pow(1-out,3))*(1+.08*Math.sin(f.t*40+i)));m.material.opacity=k<.5?1:1-(k-.5)/.5})}
    // expanding hex shock ring and a short-lived bright hex floor
    const ring=new THREE.Mesh(hexRingGeo,basic(HOT,{...add,opacity:1,side:THREE.DoubleSide}));ring.position.copy(gp).setY(.08);
    fx(ring,.45,f=>{const k=f.t/.45;ring.scale.setScalar(.3+k*R);ring.material.opacity=1-k;ring.rotation.y=k*.8});
    const floor=new THREE.Mesh(hexDiscGeo,basic(GOLD,{...add,opacity:.35}));floor.position.copy(gp).setY(.06);floor.scale.setScalar(R);
    fx(floor,.35,f=>{floor.material.opacity=.35*(1-f.t/.35)});
    // flare loops: chains of fire beads arc up out of the crater and land at the blast edge
    for(let i=0;i<6;i++){const a=i*TAU/6+rnd(-.2,.2),dir=new V(Math.cos(a),0,Math.sin(a)),h=rnd(1.4,2.1),dist=R*rnd(.8,1),del=i*.03;
      for(let j=0;j<7;j++){const b=new THREE.Mesh(beadGeo,basic(j<2?HOT:j<5?GOLD:DEEP,{...add,opacity:1})),d2=del+j*.035;
        fx(b,.75+d2,f=>{const t=f.t-d2;if(t<0){b.visible=false;return}b.visible=true;const k=Math.min(1,t/.6);
          b.position.copy(gp).addScaledVector(dir,dist*k).setY(Math.sin(k*Math.PI)*h+.05);b.scale.setScalar(1.3-j*.12);b.rotation.y+=.4;
          if(k>=1){if(j===0)burst(b.position,MID,6,2,.08);return false}})}}
    // a few dark smoke puffs from the crater
    for(let i=0;i<4;i++){const s=new THREE.Mesh(smokeGeo,lam(0x3a2c24));s.material.transparent=true;s.material.depthWrite=false;
      const v=new V(rnd(-.3,.3),rnd(1.1,1.6),rnd(-.3,.3)),del=.15+i*.08;s.position.copy(gp).add(new V(rnd(-.4,.4),.5,rnd(-.4,.4)));
      fx(s,1.6+del,(f,dt)=>{const t=f.t-del;if(t<0){s.visible=false;return}s.visible=true;const k=t/1.6;s.position.addScaledVector(v,dt);s.scale.setScalar(.5+k*1.5);s.material.opacity=Math.min(1,t*6)*.6*(1-k);s.rotation.y+=dt})}
    // the sun glyph branded into the ground: blazing gold, cooling to char
    const brand=new THREE.Mesh(sigilGeo,basic(0xffffff,{map:sigilT,transparent:true,depthWrite:false}));brand.position.copy(gp).setY(.03);brand.rotation.y=rnd(0,TAU);
    fx(brand,4,f=>{const k=f.t/4,g=Math.min(1,f.t/.2);brand.scale.setScalar(R*1.4*(.5+.5*g));
      const heat=1-k;brand.material.color.setRGB(.25+.75*heat+.08*Math.sin(f.t*6),.15+.85*heat*heat,.08+.92*heat*heat*heat);brand.material.opacity=k>.75?1-(k-.75)/.25:1});
    // golden motes drifting up from the brand
    fx(new THREE.Group(),3,f=>{if(Math.random()<.4){const a=rnd(0,TAU),r=rnd(.2,R*.8);puff(gp.clone().add(new V(Math.cos(a)*r,.1,Math.sin(a)*r)),Math.random()<.6?GOLD:HOT,{n:1,spd:.2,up:2.2,life:.7,size:.05})}});
    // a small spinning sun halo over each burned target
    for(const g of hit){if(g.dead)continue;const h=new THREE.Group(),band=new THREE.Mesh(haloGeo,basic(GOLD,{...add,opacity:1,side:THREE.DoubleSide}));h.add(band);
      for(let i=0;i<6;i++){const r=new THREE.Mesh(haloRayGeo,rayM());const a=i*TAU/6;r.rotation.y=-Math.PI/2-a;r.position.set(Math.cos(a)*.25,0,Math.sin(a)*.25);h.add(r)}
      fx(h,5,f=>{if(g.dead||g.burn<=0)return false;h.position.set(g.pos.x,(g.hy||.7)+.55+Math.sin(f.t*4)*.06,g.pos.z);h.rotation.y=f.t*3;
        const s=1+.15*Math.sin(f.t*12);h.scale.setScalar(s*Math.min(1,f.t*5));
        if(Math.random()<.2)puff(h.position,Math.random()<.5?GOLD:MID,{n:1,spd:.2,up:1.2,life:.35,size:.04})})}
  }
})();
