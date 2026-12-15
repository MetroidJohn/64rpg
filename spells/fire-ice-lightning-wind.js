// Prism Nova (Fire + Ice + Lightning + Wind)
// Look: the one spell that holds every element, so it is built around a prism that takes light
// apart and puts it back together. Four element motes rise around the wizard at the four corners
// (a fire ember, an ice crystal, a gold bolt, a green wind loop) and spiral in, each feeding a
// coloured ray into a clear triangular glass prism that grows above the staff. The prism lifts off
// on a high arc, trailing a four-colour ribbon, and stops floating over the target. A shaft of white
// light falls on it from the sky and the prism splits it: four coloured beams fan out underneath and
// sweep across the ground, each painting its own quarter of the field with its element (flame
// tongues, sprouting ice crystals, crackling ground bolts, rising wind curls), which draws a
// four-armed pinwheel. Then the beams snap back in and the prism shatters into a nova: a white
// flash, glass shards, a four-colour light column, a four-quarter shockwave ring, and an eruption
// in each quarter (a fan of flames, a crown of ice spikes, bolts from the sky, a spinning wind
// twister). Left behind is a stained-glass compass rose on the ground with a small prism shard
// floating over its heart, turning slowly and casting four thin coloured rays. Every creature hit
// wears a little orbit of the four element motes while it is affected.
// Gameplay matches the shared engine's prism: target = aimed creature (or nearest within 16, else
// 6 ahead), blast radius 4.2, damage 48.4*(1-d/7.56), burn, slow and stun via applyFX. Timing
// tweak: the nova lands 1.36 s after the cast (was 0.6 s): 0.5 s wind-up, 0.32 s flight,
// 0.54 s light sweep.
(function(){
  const KEY='fire+ice+lightning+wind';
  const FIRE=0xff6a1f,ICE=0x8fe3ff,BOLT=0xffe14d,WIND=0x9cffb0,WHITE=0xffffff;
  const COLS=[FIRE,ICE,BOLT,WIND];
  const GLASS=[0xff8a2a,0x7fd8ff,0xffd83a,0xe2fff0],LITE=[0xffd080,0xe8fbff,0xfff6b0,0xffffff]; // stained-glass panes (wind is pale so it reads on grass)
  const R=4.2,H=3.3,WU=.5,FLY=.32,SWEEP=.54,NOVA=WU+FLY+SWEEP,LINGER=4.6;
  const UP=new V(0,1,0);
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const soft=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});

  /* shared geometry */
  const prismGeo=flat(new THREE.CylinderGeometry(.34,.34,.9,3));
  const prismEdge=new THREE.EdgesGeometry(new THREE.CylinderGeometry(.34,.34,.9,3));
  const coreGeo=new THREE.IcosahedronGeometry(.13,0);
  const beamGeo=new THREE.CylinderGeometry(1,1,1,4,1,true).translate(0,.5,0);
  const emberGeo=new THREE.TetrahedronGeometry(.15,0),
    crystalGeo=flat(new THREE.OctahedronGeometry(.13,0).scale(.6,2,.6)),
    boltGeo=new THREE.OctahedronGeometry(.12,0).scale(.45,1.7,.45),
    loopGeo=new THREE.TorusGeometry(.12,.03,3,8);
  const MOTES=[emberGeo,crystalGeo,boltGeo,loopGeo];
  const flameGeo=flat(new THREE.ConeGeometry(.17,.6,5).translate(0,.3,0));
  const bigFlameGeo=flat(new THREE.ConeGeometry(.3,1.5,5).translate(0,.75,0));
  const spikeGeo=flat(new THREE.ConeGeometry(.26,1.5,5).translate(0,.75,0));
  const curlGeo=new THREE.TorusGeometry(.24,.035,3,10,Math.PI*1.35);
  const shardGeo=new THREE.TetrahedronGeometry(.16,0).scale(1,.35,1.6);
  const leadGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);

  // world-space direction for a ground angle a (x = cos, z = sin)
  const dirA=a=>new V(Math.cos(a),0,Math.sin(a));
  // ring / disc quarter centred on ground angle a (RingGeometry angle t lies at ground angle -t)
  const quarterRing=(a,r0,r1)=>new THREE.RingGeometry(r0,r1,8,1,-a-Math.PI/4,Math.PI/2).rotateX(-Math.PI/2);
  // stretch a beam mesh from a to b
  function beam(m,a,b,w){const d=b.clone().sub(a),L=d.length();m.position.copy(a);m.quaternion.setFromUnitVectors(UP,d.divideScalar(L||1));m.scale.set(w,L,w)}
  function makePrism(){
    const g=new THREE.Group(),glass=new THREE.Mesh(prismGeo,add(0xcfe9ff,.32)),edge=new THREE.LineSegments(prismEdge,new THREE.LineBasicMaterial({color:WHITE,transparent:true})),
      core=new THREE.Mesh(coreGeo,basic(WHITE));
    g.add(glass,edge,core);g.userData={glass,edge,core};return g;
  }

  CAST[KEY]=function(o){
    const c=countsOf(KEY),M=2.2;
    const tg=aimTarget(o.at,o.dir,16,1.4)||nearestFoe(16);
    const ctr=(tg?tg.pos.clone():P.pos.clone().addScaledVector(o.dir,6)).setY(0);
    const a0=Math.atan2(o.dir.z,o.dir.x);
    const QA=COLS.map((_,i)=>a0+Math.PI/4+i*Math.PI/2); // quarter centres, diagonal to the aim so all four face the camera
    const root=new THREE.Group(),list=[];
    // one area drives every piece; its obj is the root so victory cleanup removes everything
    area({pos:new V(),r:0,life:NOVA+LINGER,every:99,obj:root,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){root.remove(f.m);list.splice(i,1)}}
    }});
    const fx=(m,life,tick)=>{root.add(m);const f={m,t:0,life,tick};list.push(f);return f};
    const hand=o.at.clone(),pAt=hand.clone().add(new V(0,.55,0));

    /* ---- wind-up: four motes spiral in and feed the prism ---- */
    sfx('windup');
    const prism=makePrism();prism.scale.setScalar(.01);prism.position.copy(pAt);
    COLS.forEach((col,i)=>{
      const m=new THREE.Mesh(MOTES[i],i===1?lam(col):basic(col));if(i===1)m.material.emissive=new THREE.Color(col).multiplyScalar(.5);
      const ray=new THREE.Mesh(beamGeo,add(col,.0));
      const a=QA[i];
      fx(ray,WU,(f)=>{const k=f.t/WU;ray.material.opacity=k<.25?0:.75*Math.min(1,(k-.25)*4);beam(ray,m.position,prism.position,.03+.02*Math.sin(f.t*40))});
      fx(m,WU,(f)=>{const k=f.t/WU,e=k*k,sp=a+k*2.4,r=1.25*(1-e)+.05;
        m.position.copy(P.pos).addScaledVector(dirA(sp),r);m.position.y=.35+(pAt.y-.35)*e;m.position.lerp(pAt,e*e);
        m.rotation.set(f.t*7,f.t*9,0);m.scale.setScalar(1.7-.7*k);if(i===2)m.position.x+=rnd(-.03,.03);
        if(Math.random()<.5)puff(m.position,col,{n:1,spd:.3,life:.35,size:.06,up:i===0||i===3?1:0});
        if(k>.95){burst(pAt,col,6,2.5,.08)}});
    });
    const pf=fx(prism,WU+FLY+SWEEP,(f,dt)=>{});
    pf.tick=(f,dt)=>{const u=prism.userData;
      if(f.t<WU){const k=f.t/WU;prism.scale.setScalar(.15+.85*k*k);prism.rotation.set(.25,f.t*6,.1);u.core.scale.setScalar(.5+k);u.glass.material.opacity=.15+.25*k}
      else if(f.t<WU+FLY){const k=(f.t-WU)/FLY,ek=1-(1-k)*(1-k),apex=ctr.clone().setY(H),mid=pAt.clone().lerp(apex,.5);mid.y=Math.max(pAt.y,H)+1.6;
        // quadratic arc from the staff to the hover point
        prism.position.set(0,0,0).addScaledVector(pAt,(1-ek)*(1-ek)).addScaledVector(mid,2*ek*(1-ek)).addScaledVector(apex,ek*ek);
        prism.rotation.y+=dt*14;prism.rotation.z=.4*Math.sin(f.t*9);
        COLS.forEach((col,i)=>{const off=dirA(QA[i]+f.t*12).multiplyScalar(.22);puff(prism.position.clone().add(off),col,{n:1,spd:.15,life:.5,size:.08,spread:.3})})}
      else{const k=(f.t-WU-FLY)/SWEEP;prism.position.set(ctr.x,H+.08*Math.sin(f.t*20),ctr.z);prism.rotation.set(0,prism.rotation.y+dt*(8+18*k),0);
        prism.scale.setScalar(1+.25*k+.06*Math.sin(f.t*60));u.core.scale.setScalar(1.1+.6*k);u.glass.material.opacity=.3+.15*k}
    };
    later(WU,()=>{sfx('whoosh');lightAt(pAt,WHITE,4);burst(pAt,WHITE,10,3,.1)});

    /* ---- dispersion: white light in, four coloured beams out, painting the quarters ---- */
    later(WU+FLY,()=>{
      sfx('discover');lightAt(ctr.clone().setY(H),WHITE,2.5);
      const top=ctr.clone().setY(13),shaft=new THREE.Mesh(beamGeo,add(0xfff8e0,.0));
      fx(shaft,SWEEP+.05,(f)=>{const k=f.t/SWEEP;shaft.material.opacity=Math.min(.32,k*4);beam(shaft,top,prism.position.clone().add(new V(0,.45,0)),.045+.02*k+.01*Math.sin(f.t*50))});
      COLS.forEach((col,i)=>{
        const bm=new THREE.Mesh(beamGeo,soft(col,1)),hot=new THREE.Mesh(beamGeo,add(col,.3));let acc=0;
        const foot=t=>{const k=Math.min(1,t/SWEEP);return ctr.clone().addScaledVector(dirA(QA[i]-Math.PI/4+.1+k*(Math.PI/2-.2)),.5+3.1*k)};
        fx(hot,SWEEP,(f)=>{beam(hot,prism.position.clone().add(new V(0,-.4,0)),foot(f.t),.15+.04*Math.sin(f.t*50))});
        fx(bm,SWEEP,(f,dt)=>{const p=foot(f.t);beam(bm,prism.position.clone().add(new V(0,-.4,0)),p,.07+.02*Math.sin(f.t*35+i));
          acc+=dt;if(acc<.045)return;acc=0;mark(i,p)});
      });
    });
    // what each beam leaves where it touches the ground
    function mark(i,p){
      const col=COLS[i];
      if(i===0){const fl=new THREE.Mesh(flameGeo,soft(Math.random()<.5?FIRE:0xffb040,.95));fl.position.copy(p);fl.rotation.y=rnd(0,TAU);
        fx(fl,rnd(.7,1.1),(f)=>{const k=f.t/f.life;fl.scale.set(1-k*.6,(1+Math.sin(f.t*30)*.2)*(k<.2?k*5:1-(k-.2)*1.2),1-k*.6);fl.material.opacity=1-k});
        puff(p.clone().setY(.2),FIRE,{n:2,spd:.6,up:2,life:.4,size:.08})}
      else if(i===1){const cr=new THREE.Mesh(crystalGeo,lam(ICE));cr.material.emissive=new THREE.Color(0x2a5a78);cr.position.copy(p);cr.rotation.set(rnd(-.5,.5),rnd(0,TAU),rnd(-.5,.5));
        const s=rnd(1.4,2.4);fx(cr,NOVA+1.4,(f)=>{const k=Math.min(1,f.t/.12);cr.scale.setScalar(s*k);cr.position.y=.08*s;if(f.life-f.t<.4)cr.position.y-=(.4-(f.life-f.t))*1.2});
        puff(p.clone().setY(.15),0xe8fbff,{n:2,spd:.5,life:.4,size:.06})}
      else if(i===2){if(Math.random()<.55)zap(p.clone().add(new V(rnd(-.4,.4),1.1,rnd(-.4,.4))),p,BOLT,.18);puff(p.clone().setY(.1),BOLT,{n:3,spd:2,life:.25,size:.06,g:6});
        const sc=new THREE.Mesh(leadGeo,soft(0x1a1406,.55));sc.position.copy(p).setY(.035);sc.rotation.y=rnd(0,TAU);sc.scale.set(.35,1,.12);
        fx(sc,2.4,(f)=>{sc.material.opacity=.55*Math.min(1,(f.life-f.t)/.8)})}
      else{const cu=new THREE.Mesh(curlGeo,soft(WIND,.9));cu.position.copy(p).setY(.2);const sa=rnd(0,TAU),sp=rnd(8,12);
        fx(cu,.8,(f)=>{const k=f.t/f.life;cu.position.y=.2+k*1.4;cu.rotation.set(Math.PI/2,0,sa+f.t*sp);cu.scale.setScalar(.7+k*.9);cu.material.opacity=.9*(1-k)});
        puff(p.clone().setY(.2),WIND,{n:1,spd:.5,up:2,life:.5,size:.07})}
    }

    /* ---- the nova ---- */
    later(NOVA,()=>{
      const pc=ctr.clone().setY(H),g0=ctr.clone().setY(.05);
      sfx('boom');sfx('shine');B.shake=.55;lightAt(pc,WHITE,2.5);
      burst(pc,WHITE,16,5,.14);COLS.forEach((col,i)=>burst(pc,col,10,4+i*.5,.12));
      // white flash ball
      const fl=new THREE.Mesh(new THREE.IcosahedronGeometry(.45,0),add(WHITE,.8));fl.position.copy(pc);
      fx(fl,.35,(f)=>{const k=f.t/f.life;fl.scale.setScalar(1+k*2.5);fl.material.opacity=.8*(1-k)});
      // glass shards
      for(let j=0;j<14;j++){const sh=new THREE.Mesh(shardGeo,add(j%4===0?WHITE:COLS[j%4],.9)),v=new V(rnd(-1,1),rnd(-.3,1.2),rnd(-1,1)).normalize().multiplyScalar(rnd(4,8)),sp=new V(rnd(-9,9),rnd(-9,9),0);
        sh.position.copy(pc);fx(sh,rnd(.7,1.1),(f,dt)=>{v.y-=12*dt;sh.position.addScaledVector(v,dt);sh.rotation.x+=sp.x*dt;sh.rotation.y+=sp.y*dt;if(sh.position.y<.05){sh.position.y=.05;v.y*=-.3;v.x*=.6;v.z*=.6}sh.material.opacity=Math.min(.9,(f.life-f.t)*3)})}
      // four-colour light column, one quarter per element
      COLS.forEach((col,i)=>{const th=Math.PI/2-QA[i]-Math.PI/4;
        const cy=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,4,1,true,th,Math.PI/2).translate(0,.5,0),soft(GLASS[i],.55));cy.position.copy(g0);
        fx(cy,.85,(f)=>{const k=f.t/f.life;cy.scale.set(.5+1.6*k,Math.min(1,k*5)*(H+4),.5+1.6*k);cy.material.opacity=.55*(1-k)})});
      // four-quarter shockwave ring
      COLS.forEach((col,i)=>{const rg=new THREE.Mesh(quarterRing(QA[i],.82,1),soft(GLASS[i],.9));rg.position.copy(g0).setY(.12);
        fx(rg,.55,(f)=>{const k=f.t/f.life,s=.3+(R-.3)*(1-(1-k)*(1-k));rg.scale.set(s,1,s);rg.material.opacity=.9*(1-k*k)})});
      // eruption in each quarter
      COLS.forEach((col,i)=>{const d=dirA(QA[i]);
        for(let j=0;j<5;j++){const aa=QA[i]+(j-2)*.26,rr=1.5+(j%2)*1.2,p=ctr.clone().addScaledVector(dirA(aa),rr);
          later(.05+.04*j,()=>erupt(i,p,aa))}});
      // damage, same as the shared prism
      for(const g of alive()){const d=g.pos.distanceTo(ctr);if(d<R){applyFX(g,22*M*(1-d/(R*1.8)),c,'#ffffff');halo(g)}}
      rose();
    });
    function erupt(i,p,aa){
      if(i===0){const fl=new THREE.Mesh(bigFlameGeo,soft(Math.random()<.5?FIRE:0xffa030,.95));fl.position.copy(p);fl.rotation.set(Math.cos(aa)*.25,rnd(0,TAU),-Math.sin(aa)*.25);
        fx(fl,.75,(f)=>{const k=f.t/f.life;fl.scale.set(1-k*.5,(k<.15?k/.15:1-(k-.15))*(1+.2*Math.sin(f.t*40)),1-k*.5);fl.material.opacity=.95*(1-k*k)});
        puff(p.clone().setY(.4),FIRE,{n:4,spd:1.5,up:2.5,life:.5,size:.12});sfx('fire')}
      else if(i===1){const sp=new THREE.Mesh(spikeGeo,lam(ICE));sp.material.emissive=new THREE.Color(0x24506a);sp.position.copy(p);sp.rotation.set(Math.sin(aa)*.3,rnd(0,TAU),-Math.cos(aa)*.3);
        fx(sp,1.6,(f)=>{const k=Math.min(1,f.t/.1);sp.scale.set(1,k*(1+.25*Math.sin(aa*7)),1);if(f.t>1.2)sp.position.y=-(f.t-1.2)*3.5});
        burst(p.clone().setY(.3),0xe8fbff,6,3,.08);sfx('ice')}
      else if(i===2){zap(p.clone().add(new V(rnd(-.6,.6),7,rnd(-.6,.6))),p,BOLT,.45);burst(p.clone().setY(.2),BOLT,8,4,.08);sfx('zap');
        const sc=new THREE.Mesh(new THREE.CircleGeometry(.45,6).rotateX(-Math.PI/2),soft(0x1a1406,.6));sc.position.copy(p).setY(.036);fx(sc,3,(f)=>{sc.material.opacity=.6*Math.min(1,(f.life-f.t)/1)})}
      else{const tw=new THREE.Group();for(let j=0;j<3;j++){const t=new THREE.Mesh(curlGeo,soft(WIND,.85));t.rotation.x=Math.PI/2;t.position.y=.3+j*.45;t.scale.setScalar(.8+j*.45);tw.add(t)}
        tw.position.copy(p);fx(tw,.9,(f,dt)=>{const k=f.t/f.life;tw.rotation.y+=dt*16;tw.position.y=k*.8;tw.children.forEach((t,j)=>{t.rotation.z+=dt*(6+j*3);t.material.opacity=.85*(1-k)})});
        puff(p.clone().setY(.4),WIND,{n:3,spd:1.2,up:2,life:.6,size:.08});sfx('wind')}
    }
    // the four element motes orbit each creature hit while it stays affected
    function halo(g){
      const ring=new THREE.Group(),ms=COLS.map((col,i)=>{const m=new THREE.Mesh(MOTES[i],basic(col));ring.add(m);return m});
      fx(ring,2.6,(f)=>{if(g.dead)return false;const y=(g.hy||.7)+.15;ring.position.set(g.pos.x,y,g.pos.z);
        const fade=Math.min(1,(f.life-f.t)/.5),r=(g.r||.6)+.35;
        ms.forEach((m,i)=>{const a=f.t*3.2+i*Math.PI/2;m.position.set(Math.cos(a)*r,.18*Math.sin(f.t*4+i),Math.sin(a)*r);m.rotation.set(f.t*5,f.t*6,0);m.scale.setScalar(Math.min(1,f.t*5)*fade)});
        if(Math.random()<.25)puff(ring.position.clone().add(ms[f.t*7%4|0].position),COLS[f.t*7%4|0],{n:1,spd:.2,life:.3,size:.05})});
    }
    // linger: a stained-glass compass rose with a floating prism shard
    function rose(){
      const g=new THREE.Group();g.position.copy(ctr).setY(.04);const mats=[];
      COLS.forEach((col,i)=>{const m=new THREE.Mesh(quarterRing(QA[i],.35,R*.92),soft(GLASS[i],.0));mats.push([m.material,.5]);g.add(m);
        const inner=new THREE.Mesh(quarterRing(QA[i],.36,R*.45),soft(LITE[i],.0));inner.position.y=.004;mats.push([inner.material,.35]);g.add(inner)});
      for(let i=0;i<4;i++){const a=QA[i]+Math.PI/4,ld=new THREE.Mesh(leadGeo,soft(0x2a2238,.0));ld.position.copy(dirA(a).multiplyScalar(R*.46+.17)).setY(.008);ld.rotation.y=-a;ld.scale.set(R*.92-.35,1,.09);mats.push([ld.material,.8]);g.add(ld)}
      [[R*.92-.06,R*.92+.04],[.3,.38],[R*.45-.03,R*.45+.03]].forEach(([a,b])=>{const rr=new THREE.Mesh(new THREE.RingGeometry(a,b,24).rotateX(-Math.PI/2),soft(0x2a2238,.0));rr.position.y=.01;mats.push([rr.material,.8]);g.add(rr)});
      const star=new THREE.Mesh(new THREE.CircleGeometry(.3,4).rotateX(-Math.PI/2),soft(WHITE,0));star.position.y=.012;mats.push([star.material,.85]);g.add(star);
      fx(g,LINGER,(f)=>{const k=f.t/f.life,o=Math.min(1,f.t*4)*Math.min(1,(f.life-f.t)/1.2);mats.forEach(([m,a])=>m.opacity=a*o);star.rotation.y=f.t*.8});
      const sh=makePrism();sh.scale.setScalar(.45);const rays=COLS.map(col=>{const r=new THREE.Mesh(beamGeo,add(col,0));root.add(r);return r});
      fx(sh,LINGER,(f)=>{const o=Math.min(1,f.t*2)*Math.min(1,(f.life-f.t)/1.2);sh.position.set(ctr.x,1.2+.12*Math.sin(f.t*2.4),ctr.z);sh.rotation.set(.3*Math.sin(f.t),f.t*1.6,0);
        sh.userData.glass.material.opacity=.3*o;sh.userData.edge.material.opacity=o;sh.userData.core.scale.setScalar(.8+.3*Math.sin(f.t*6));
        rays.forEach((r,i)=>{beam(r,sh.position.clone().add(new V(0,-.2,0)),ctr.clone().addScaledVector(dirA(QA[i]+f.t*.6),1.6),.025);r.material.opacity=.55*o});
        if(f.t>f.life-.05)rays.forEach(r=>root.remove(r));
        if(Math.random()<.12)puff(ctr.clone().addScaledVector(dirA(rnd(0,TAU)),rnd(.5,R*.85)).setY(.15),COLS[Math.random()*4|0],{n:1,spd:.3,up:1.5,life:.6,size:.05})});
    }
  };
})();
