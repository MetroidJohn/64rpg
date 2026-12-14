// Supernova (Fire + Fire + Fire + Fire)
// Look: the life of a star in one cast. Four fire seeds (one per Fire point) spiral in around the
// wizard while gravity rings tighten on the ground and embers stream inward from every side. Above
// the staff a swollen, dim red giant grows, shudders, and caves in to a tiny blue-white star. The
// star flies low and heavy, wearing a tilted, spinning accretion disc and two flickering polar jets,
// tugging streaks of ember out of the air around it and shedding crimson gas behind. At its mark it
// stops and collapses: the disc spins up and shrinks, rings of light rush inward, everything goes
// quiet for a breath. Then it explodes: a white flash, three nested faceted shells (white, gold,
// red) racing out past the blast edge, a flat equatorial ring, a spray of tumbling star shards, a
// twin pillar of light punching up into the sky, and two rows of flame spikes erupting as the
// shockwave crosses the ground. Left behind is a glassy black crater ringed by a slowly drifting
// crimson-and-magenta nebula, with a pulsar spinning at its heart sweeping two lighthouse beams.
// Burned targets carry a twinkling star flare.
// Gameplay matches the shared engine's fire orb for four Fire: speed 9, size .48, blast radius 2.6,
// damage 44*(1-d/4.16), 5.5 s burn. The star forms over a 0.55 s wind-up and the blast lands
// 0.2 s after the star reaches its mark (the collapse).
(function(){
  const KEY='fire+fire+fire+fire';
  const WHITE=0xffffff,BLUE=0xbfe4ff,GOLD=0xffd040,MID=0xffa030,DEEP=0xe2380e,CRIMSON=0xb01830,MAGENTA=0xc83070,GIANT=0xff4a1c;
  const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
  const R=2.6,WU=.55,COLLAPSE=.2;
  const UP=new V(0,1,0);

  // a flame spike: base at y=0, vertex coloured deep red at the root to pale yellow at the tip
  function spikeGeo(r,h){
    const g=flat(new THREE.ConeGeometry(r,h,4,1).translate(0,h/2,0));
    const pos=g.attributes.position,col=[],a=new THREE.Color(DEEP),b=new THREE.Color(0xfff2b0),c=new THREE.Color();
    for(let i=0;i<pos.count;i++){c.copy(a).lerp(b,Math.min(1,pos.getY(i)/h));col.push(c.r,c.g,c.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
  }
  const flameSpikeGeo=spikeGeo(.16,1.1),smallSpikeGeo=spikeGeo(.11,.7);
  const coreGeo=new THREE.IcosahedronGeometry(.2,0),glowGeo=new THREE.IcosahedronGeometry(.34,0),
    shellGeo=flat(new THREE.IcosahedronGeometry(1,1)),giantGeo=flat(new THREE.IcosahedronGeometry(1,1)),
    seedGeo=new THREE.TetrahedronGeometry(.1,0),streakGeo=new THREE.OctahedronGeometry(.045,0),
    plateGeo=new THREE.CircleGeometry(.09,3),discGeo=new THREE.RingGeometry(.42,.78,12),
    jetGeo=new THREE.ConeGeometry(.07,1,5,1,true).translate(0,.5,0),
    shardGeo=flat(new THREE.TetrahedronGeometry(.13,0)),
    hexRingGeo=new THREE.RingGeometry(.86,1,6).rotateX(-Math.PI/2),
    thinRingGeo=new THREE.RingGeometry(.93,1,24).rotateX(-Math.PI/2),
    pillarGeo=new THREE.CylinderGeometry(1,1,1,6,1,true).translate(0,.5,0),
    nebGeo=flat(new THREE.IcosahedronGeometry(.42,0)),
    craterGeo=new THREE.CircleGeometry(1,8).rotateX(-Math.PI/2),
    pulsarGeo=new THREE.OctahedronGeometry(.13,0),
    beamGeo=new THREE.CylinderGeometry(.02,.16,4.2,5,1,true).translate(0,2.1,0),
    flareGeo=new THREE.PlaneGeometry(1,.08);

  // one runner per cast drives every custom mesh; areas don't hold up the turn
  function runner(life){
    const list=[];
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){scene.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>scene.remove(f.m));
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  const bill=m=>m.quaternion.copy(camera.quaternion);

  // an ember streak that falls inward toward a moving point (the gravity well)
  function pullStreak(fx,getC,r0,col){
    const s=new THREE.Mesh(streakGeo,basic(col,{...add,opacity:1})),off=new V(rnd(-1,1),rnd(-.6,1),rnd(-1,1)).normalize().multiplyScalar(r0);
    s.scale.set(1,1,3.5);s.position.copy(getC()).add(off);
    fx(s,.6,f=>{const k=Math.min(1,f.t/.45),c=getC(),p=c.clone().addScaledVector(off,1-k*k);s.lookAt(c);s.position.copy(p);
      s.material.opacity=Math.min(1,f.t*6);if(k>=1)return false});
  }

  // the star: white core, blue glow, breathing red shell, tilted accretion disc and polar jets
  function makeStar(){
    const g=new THREE.Group(),core=new THREE.Mesh(coreGeo,basic(WHITE)),glow=new THREE.Mesh(glowGeo,basic(BLUE,{...add,opacity:.7})),
      shell=new THREE.Mesh(giantGeo,basic(DEEP,{...add,opacity:.28}));shell.scale.setScalar(.5);
    const tilt=new THREE.Group();tilt.rotation.set(.45,0,.25);
    const disc=new THREE.Group(),ring=new THREE.Mesh(discGeo,basic(GOLD,{...add,opacity:.55,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;disc.add(ring);
    for(let i=0;i<14;i++){const a=i*TAU/14,pl=new THREE.Mesh(plateGeo,basic(i%3?MID:0xfff2b0,{...add,opacity:.95,side:THREE.DoubleSide}));
      pl.rotation.x=-Math.PI/2;pl.position.set(Math.cos(a)*(.85+.12*(i%2)),0,Math.sin(a)*(.85+.12*(i%2)));disc.add(pl)}
    const jU=new THREE.Mesh(jetGeo,basic(BLUE,{...add,opacity:.8})),jD=jU.clone();jD.rotation.x=Math.PI;
    tilt.add(disc,jU,jD);g.add(shell,glow,core,tilt);
    g.userData={core,glow,shell,disc,jU,jD,tilt};return g;
  }
  function animStar(s,t,spin=1){const u=s.userData;
    u.core.rotation.y+=.09;u.core.rotation.x+=.05;u.glow.scale.setScalar(1+.18*Math.sin(t*31));u.glow.rotation.y-=.07;
    u.shell.scale.setScalar(.5+.07*Math.sin(t*7));u.shell.rotation.y+=.02;
    u.disc.rotation.y-=.35*spin;u.disc.children.forEach((c,i)=>{if(i)c.position.y=.03*Math.sin(t*20+i)});
    u.jU.scale.set(1,.8+.5*Math.abs(Math.sin(t*19)),1);u.jD.scale.set(1,.8+.5*Math.abs(Math.sin(t*23+1)),1);
  }

  CAST[KEY]=function(o){
    const fx=runner(9.5),P0=P.pos.clone(),at0=()=>o.at.clone().add(P.pos).sub(P0),tip=()=>at0().add(new V(0,.5,0)),gtip=()=>at0().add(new V(0,1.35,0));
    sfx('fire');sfx('windup');
    // 1) wind-up: gravity rings tighten on the ground under the wizard
    for(let i=0;i<3;i++){const rg=new THREE.Mesh(hexRingGeo,basic(i%2?DEEP:MID,{...add,opacity:0,side:THREE.DoubleSide})),del=i*.12;
      fx(rg,WU,f=>{const t=Math.max(0,f.t-del),k=Math.min(1,t/(WU-del));rg.position.copy(P.pos).setY(.05+i*.004);rg.scale.setScalar(3.2*(1-k)+.2);
        rg.rotation.y=-f.t*(2+i);rg.material.opacity=t>0?.85*Math.min(1,t*8)*(1-k*.4):0})}
    // four fire seeds, one per Fire point, spiral in and up into the staff
    for(let i=0;i<4;i++){const s=new THREE.Mesh(seedGeo,basic([0xfff2b0,GOLD,MID,DEEP][i])),a0=i*TAU/4;
      fx(s,WU*.85,f=>{const k=f.t/(WU*.85),e=k*k,a=a0+k*5,r=1.7*(1-e),c=tip();
        s.position.set(P.pos.x+Math.cos(a)*r,.35+(c.y-.35)*e,P.pos.z+Math.sin(a)*r).lerp(c,e*e);s.rotation.x+=.3;s.rotation.y+=.2;s.scale.setScalar(1.6-k*.6);
        if(Math.random()<.6)puff(s.position,i<2?GOLD:DEEP,{n:1,spd:.3,life:.3,size:.06});
        if(k>.97){burst(c,GOLD,4,2,.07);return false}})}
    // the red giant swells above the staff, shudders, then caves in to a star
    const giant=new THREE.Mesh(giantGeo,basic(GIANT,{...add,opacity:.5})),gcore=new THREE.Mesh(coreGeo,basic(WHITE));
    fx(giant,WU,f=>{const k=f.t/WU;giant.position.copy(tip()).lerp(gtip(),Math.min(1,k*3)*(k<.72?1:1-(k-.72)/.28));const grow=k<.72?Math.pow(k/.72,.7)*1.05:1.05*(1-Math.pow((k-.72)/.28,2))+.06;
      giant.scale.setScalar(grow*(1+.06*Math.sin(f.t*40)*(k>.55?1:.3)));giant.rotation.y+=.03;giant.rotation.x+=.017;
      giant.material.color.setHex(k<.72?GIANT:k<.86?MID:BLUE);giant.material.opacity=k<.72?.5:.5+(k-.72)*1.5});
    fx(gcore,WU,f=>{const k=f.t/WU;gcore.position.copy(giant.position);gcore.scale.setScalar(k<.72?.2+k*.3:.4+(k-.72)*2.2);gcore.rotation.y+=.2});
    let sa=0;
    fx(new THREE.Group(),WU,(f,dt)=>{if((sa+=dt)>.03){sa=0;pullStreak(fx,tip,rnd(1.8,2.8),Math.random()<.5?MID:GOLD)}});
    later(WU,()=>launch(o,fx,at0()));
  };

  function launch(o,fx,at){
    sfx('fire');lightAt(at,BLUE,3.5);
    const start=at.clone().add(new V(0,.5,0));burst(start,GIANT,14,4,.14);burst(start,BLUE,8,3,.1);
    // the giant's outer layers blow off in a thin ring as the star leaves
    const shed=new THREE.Mesh(thinRingGeo,basic(GIANT,{...add,opacity:.9,side:THREE.DoubleSide}));shed.position.copy(start);
    fx(shed,.4,f=>{const k=f.t/.4;shed.scale.setScalar(.3+k*1.8);shed.material.opacity=.9*(1-k);bill(shed);shed.rotateX(Math.PI/2)});
    const star=makeStar(),sf=fx(star,3,()=>{});let sa=0,ta=0,landed=false;
    const pr=proj({pos:at,dir:o.dir,speed:9,size:.48,color:MID,core:WHITE,life:2.4,
      update:(p,dt)=>{
        p.m.visible=false;
        const q=p.m.position,rise=Math.min(1,p.t/.25);
        star.position.set(q.x,q.y+.5*(1-rise)+.06*Math.sin(p.t*9),q.z);star.scale.setScalar(1.35+.1*Math.sin(p.t*13));animStar(star,p.t,1);
        lightAt(star.position.clone().setY(.8),Math.random()<.5?BLUE:GOLD,2.2);
        // gravity: ember streaks pulled in from the air around it
        if((sa+=dt)>.025){sa=0;pullStreak(fx,()=>star.position,rnd(1.2,2),Math.random()<.4?GOLD:Math.random()<.5?MID:DEEP)}
        // crimson gas shed behind
        if((ta+=dt)>.04){ta=0;puff(star.position.clone().addScaledVector(o.dir,-.4),Math.random()<.5?CRIMSON:DEEP,{n:1,spd:.35,life:.7,size:.16});
          puff(new V(q.x,.06,q.z),DEEP,{n:1,spd:.15,up:1.2,life:.4,size:.07})}
      },
      onHit:()=>{},
      onEnd:p=>{
        if(landed)return;landed=true;sf.life=0;
        const c=star.position.clone();c.y=Math.max(.9,Math.min(1.4,c.y));
        collapse(fx,c,p.clone().setY(0));
      }});
  }

  // 3) collapse: the star freezes, its disc spins up and shrinks, rings of light rush inward
  function collapse(fx,c,gp){
    sfx('windup');
    const star=makeStar();
    fx(star,COLLAPSE,f=>{const k=f.t/COLLAPSE;star.position.copy(c);star.scale.setScalar(1.4*(1-k*k*.9));animStar(star,f.t,1+k*5);
      star.userData.tilt.scale.setScalar(1-k*.5)});
    for(let i=0;i<3;i++){const rg=new THREE.Mesh(thinRingGeo,basic(i===1?BLUE:GOLD,{...add,opacity:0,side:THREE.DoubleSide})),del=i*.04;
      fx(rg,COLLAPSE,f=>{const t=Math.max(0,f.t-del),k=Math.min(1,t/(COLLAPSE-del));rg.position.copy(c);rg.scale.setScalar(2.4*(1-k)+.05);
        bill(rg);rg.rotateX(Math.PI/2);rg.rotateZ(i*.6);rg.material.opacity=t>0?.9:0})}
    for(let i=0;i<10;i++)pullStreak(fx,()=>c,rnd(1.5,2.4),i%2?WHITE:BLUE);
    later(COLLAPSE,()=>blast(fx,c,gp));
  }

  // 4) the supernova; 5) the remnant: crater, nebula and pulsar
  function blast(fx,c,gp){
    const cc=countsOf(KEY);
    sfx('boom');sfx('fire');sfx('boom');lightAt(c,WHITE,9);B.shake=Math.max(B.shake||0,.5);
    burst(c,WHITE,18,7,.2);burst(c,GOLD,22,9,.24);burst(c,DEEP,16,6,.22);
    const hit=[];
    for(const g of alive()){const d=g.pos.distanceTo(gp);if(d<R){applyFX(g,44*(1-d/(R*1.6)),cc,EL.fire.css);hit.push(g)}}
    // white flash
    const fl=new THREE.Mesh(glowGeo,basic(WHITE,{...add,opacity:1}));fl.position.copy(c);
    fx(fl,.28,f=>{const k=f.t/.28;fl.scale.setScalar(1+k*9);fl.material.opacity=1-k});
    // three nested faceted shells race outward
    [[0xfff2b0,.5,R*.95],[GOLD,.7,R*1.25],[DEEP,.95,R*1.55]].forEach(([col,life,r],i)=>{
      const sh=new THREE.Mesh(shellGeo,basic(col,{transparent:true,depthWrite:false,opacity:.6,side:THREE.DoubleSide}));sh.position.copy(c);sh.rotation.set(rnd(0,3),rnd(0,3),0);
      fx(sh,life,f=>{const k=f.t/life,e=1-Math.pow(1-k,3);sh.scale.set(r*e,r*e*(.75+i*.05),r*e);sh.rotation.y+=.02*(i%2?-1:1);
        sh.material.opacity=(.42-i*.08)*(1-k)})});
    // flat equatorial ring
    const eq=new THREE.Mesh(thinRingGeo,basic(0xfff2b0,{...add,opacity:1,side:THREE.DoubleSide}));eq.position.copy(c);
    fx(eq,.6,f=>{const k=f.t/.6;eq.scale.set(.3+k*R*1.9,1,.3+k*R*1.9);eq.material.opacity=1-k});
    // twin pillar of light punching into the sky
    const pil=new THREE.Mesh(pillarGeo,basic(0xfffbe8,{transparent:true,depthWrite:false,opacity:.85,side:THREE.DoubleSide})),pil2=new THREE.Mesh(pillarGeo,basic(MID,{transparent:true,depthWrite:false,opacity:.5,side:THREE.DoubleSide}));
    pil.position.copy(gp);pil2.position.copy(gp);
    fx(pil,.8,f=>{const k=f.t/.8;pil.scale.set(.32*(1-k),Math.min(1,f.t/.12)*11,.32*(1-k));pil.rotation.y+=.2;pil.material.opacity=.9*(1-k*k)});
    fx(pil2,.65,f=>{const k=f.t/.65;pil2.scale.set(.62*(1-k)+.05,Math.min(1,f.t/.15)*8,.62*(1-k)+.05);pil2.rotation.y-=.15;pil2.material.opacity=.5*(1-k)});
    // star shards tumbling outward in every direction
    for(let i=0;i<26;i++){const d=new V(rnd(-1,1),rnd(-.25,1),rnd(-1,1)).normalize(),sp=rnd(5,9),sh=new THREE.Mesh(shardGeo,basic([WHITE,GOLD,MID,DEEP][i%4],{...add,opacity:1}));
      sh.position.copy(c);sh.scale.set(.7,.7,2.2);
      fx(sh,rnd(.55,.85),(f,dt)=>{const v=sp*Math.exp(-f.t*3.2);sh.position.addScaledVector(d,v*dt);sh.position.y=Math.max(.05,sh.position.y-f.t*3*dt);
        sh.lookAt(sh.position.clone().add(d));sh.rotateZ(f.t*12);sh.material.opacity=1-f.t/f.life})}
    // ground shockwave: wide hex ring with two rows of flame spikes erupting as it passes
    const sw=new THREE.Mesh(hexRingGeo,basic(0xfff2b0,{...add,opacity:1,side:THREE.DoubleSide}));sw.position.copy(gp).setY(.07);
    fx(sw,.5,f=>{const k=f.t/.5;sw.scale.setScalar(.3+k*R*1.25);sw.rotation.y=k*.5;sw.material.opacity=1-k*k});
    [[R*.55,9,flameSpikeGeo,.06],[R*.98,14,smallSpikeGeo,.16]].forEach(([r,n,geo,del],row)=>{
      for(let i=0;i<n;i++){const a=i*TAU/n+row*.2+rnd(-.08,.08),m=new THREE.Mesh(geo,basic(0xffffff,{vertexColors:true,transparent:true,opacity:1,side:THREE.DoubleSide}));
        m.position.copy(gp).add(new V(Math.cos(a)*r,0,Math.sin(a)*r));m.rotation.set(Math.sin(a)*.35,rnd(0,3),-Math.cos(a)*.35);m.scale.set(1,.01,1);
        const h=rnd(.8,1.25);
        fx(m,.75+del,f=>{const t=f.t-del;if(t<0)return;const up=Math.min(1,t/.08),k=Math.max(0,(t-.25)/.5);
          m.scale.set(1-k*.5,Math.max(.01,h*up*(1-k)*(1+.15*Math.sin(t*50+i))),1-k*.5);
          if(t<.03)puff(m.position.clone().setY(.1),MID,{n:2,spd:1,up:1.5,life:.3,size:.08})})}});
    later(.35,()=>remnant(fx,gp,c,hit));
  }

  function remnant(fx,gp,c,hit){
    const LIFE=4.2;
    // glassy black crater with a cooling rim
    const cr=new THREE.Mesh(craterGeo,basic(0x120806,{transparent:true,opacity:.85,depthWrite:false})),rim=new THREE.Mesh(hexRingGeo,basic(DEEP,{...add,opacity:1,side:THREE.DoubleSide}));
    cr.position.copy(gp).setY(.03);rim.position.copy(gp).setY(.035);cr.rotation.y=rim.rotation.y=rnd(0,TAU);
    fx(cr,LIFE,f=>{const k=f.t/LIFE;cr.scale.setScalar(R*.72*Math.min(1,f.t*6));cr.material.opacity=.85*(k>.7?1-(k-.7)/.3:1)});
    fx(rim,LIFE,f=>{const k=f.t/LIFE;rim.scale.setScalar(R*.76);const heat=1-k;rim.material.color.setRGB(.9*heat+.1,.35*heat*heat,.05*heat);rim.material.opacity=1-k*k});
    // drifting nebula: crimson, magenta and orange gas clouds in a slowly widening, turning ring
    const neb=new THREE.Group();neb.position.copy(gp);
    const N=18;for(let i=0;i<N;i++){const cl=new THREE.Mesh(nebGeo,basic([CRIMSON,MAGENTA,DEEP,MID][i%4],{transparent:true,opacity:0,depthWrite:false}));
      const a=i*TAU/N+rnd(-.1,.1);cl.userData={a,y:rnd(.3,1.5),s:rnd(.8,1.5),sp:rnd(-1,1)};cl.rotation.set(rnd(0,3),rnd(0,3),0);neb.add(cl)}
    fx(neb,LIFE,f=>{const k=f.t/LIFE,r=R*(.55+.5*(1-Math.pow(1-k,2)));neb.rotation.y=f.t*.25;
      neb.children.forEach((cl,i)=>{const u=cl.userData;cl.position.set(Math.cos(u.a)*r,u.y+.15*Math.sin(f.t*1.5+i),Math.sin(u.a)*r);
        cl.scale.setScalar(u.s*(.85+.75*k));cl.rotation.y+=.01*u.sp;cl.material.opacity=Math.min(1,f.t*3)*.6*(k>.65?1-(k-.65)/.35:1)})});
    // the pulsar: a tiny spinning star sweeping two lighthouse beams
    const pul=new THREE.Group(),pc=new THREE.Mesh(pulsarGeo,basic(WHITE)),pg=new THREE.Mesh(glowGeo,basic(BLUE,{...add,opacity:.6}));pg.scale.setScalar(.6);
    const axis=new THREE.Group();axis.rotation.z=1.05;
    const bA=new THREE.Mesh(beamGeo,basic(BLUE,{...add,opacity:.6,side:THREE.DoubleSide})),bB=bA.clone();bB.material=bA.material;bB.rotation.x=Math.PI;axis.add(bA,bB);
    pul.add(pc,pg,axis);pul.position.copy(gp).setY(1.1);let pa=0;
    fx(pul,LIFE-.3,(f,dt)=>{const k=f.t/(LIFE-.3);pul.rotation.y=f.t*4.2;pc.rotation.x+=.3;pc.rotation.y+=.2;
      const beat=Math.pow(.5+.5*Math.sin(f.t*TAU*3),4);pg.scale.setScalar(.5+.35*beat);
      bA.material.opacity=(.25+.55*beat)*(1-k)*Math.min(1,f.t*4);pul.scale.setScalar(Math.min(1,f.t*5)*(1-Math.max(0,k-.85)/.15));
      if((pa+=dt)>1/3){pa=0;lightAt(pul.position.clone().setY(.6),BLUE,2.2*(1-k))}
      if(Math.random()<.25)puff(pul.position,Math.random()<.5?BLUE:WHITE,{n:1,spd:.6,life:.35,size:.04})});
    // embers settling out of the nebula
    fx(new THREE.Group(),LIFE-.6,f=>{if(Math.random()<.45){const a=rnd(0,TAU),r=rnd(.4,R);puff(gp.clone().add(new V(Math.cos(a)*r,rnd(.6,1.6),Math.sin(a)*r)),Math.random()<.5?MAGENTA:MID,{n:1,spd:.15,up:-.6,life:.8,size:.05})}});
    // a twinkling star flare pinned on each burned target
    for(const g of hit){if(g.dead)continue;const fl=new THREE.Group(),h=new THREE.Mesh(flareGeo,basic(0xfff2b0,{...add,opacity:1,side:THREE.DoubleSide})),v=h.clone();v.rotation.z=Math.PI/2;
      const dot=new THREE.Mesh(seedGeo,basic(WHITE));fl.add(h,v,dot);
      fx(fl,6,f=>{if(g.dead||g.burn<=0)return false;fl.position.copy(gpos(g)).add(new V(0,.25,0));bill(fl);
        const tw=.5+.5*Math.sin(f.t*9+g.seed);fl.rotateZ(f.t*1.5);fl.scale.setScalar((.35+.45*tw)*Math.min(1,f.t*4));dot.rotation.y+=.2;h.material.opacity=v.material.opacity=.5+.5*tw;
        if(Math.random()<.15)puff(fl.position,Math.random()<.5?GOLD:MAGENTA,{n:1,spd:.3,up:.8,life:.3,size:.04})})}
  }
})();
