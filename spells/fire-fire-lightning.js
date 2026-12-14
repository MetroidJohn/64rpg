// Plasma Bomb (Fire + Fire + Lightning)
// Look: a ticking bomb of bottled plasma. Two flame cores (one per Fire) spin round each other in
// front of the staff like a binary star, with sparks jumping the gap, while the struts of a yellow
// containment cage tumble in from wide around them. The cores collide into one violet plasma core
// and the cage snaps shut round it (wind-up).
// The bomb is lobbed in a low arc: a pulsing white-violet core inside a flickering flame jacket,
// with the cage spinning round it on two axes. A lightning tether stays strung from the staff to
// the bomb, thins out and snaps with a spark. A crackling fuse of lightning trails behind, and the
// bomb ticks: every tick throws out a pink pulse ring and the ticks come faster and faster, while a
// warning reticle under it blinks in time (travel).
// At its mark the bomb first implodes: a ring of plasma closes in across the ground, embers and
// sparks are sucked into it and the cage crushes inward. Then it goes off: a flat-shaded white,
// violet and orange plasma dome swells, the cage struts are blown out as tumbling glowing rods,
// jagged lightning crawls out along the ground to the edge of the blast and a zap leaps on to one
// more creature (impact).
// A small ball of leftover plasma hovers over a glassy, cracked violet crater, drifting and shrinking
// as it keeps striking the ground with little arcs. Burned targets fizz with static: short arcs crawl
// over them and they shed embers while they burn (linger).
// Gameplay matches the shared engine's fire orb: speed 9, blast radius 2.6, damage
// 32*(1-d/4.16), 3.5 s burn, 0.3 s stun, and one extra zap (9.6 damage) to the nearest creature
// within 8 that the blast missed. Timing tweaks only: a 0.5 s wind-up, and the blast lands 0.16 s
// after the bomb reaches its mark (the implosion).
(function(){
  const KEY='fire+fire+lightning';
  const WHITE=0xffffff,PINK=0xff5ad8,VIOLET=0x9a4dff,DEEPV=0x5a1ea8,ORANGE=0xff7a1a,EMBER=0xffb040,YEL=0xffe14d;
  const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
  const R=2.6,WU=.5,IMP=.16,SPEED=9,LIFE=2.4,ARC=.9;

  const coreGeo=new THREE.IcosahedronGeometry(.2,0),shellGeo=new THREE.IcosahedronGeometry(.34,0),jacketGeo=new THREE.IcosahedronGeometry(.5,0),
    fireCoreGeo=new THREE.IcosahedronGeometry(.13,0),domeGeo=flat(new THREE.IcosahedronGeometry(1,1)),
    cageEdges=new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(.62,0)),
    strutGeo=new THREE.BoxGeometry(.05,.05,.5),emberGeo=new THREE.TetrahedronGeometry(.07,0),
    hexRingGeo=new THREE.RingGeometry(.86,1,6).rotateX(-Math.PI/2),pulseGeo=new THREE.RingGeometry(.8,1,6),
    reticleGeo=new THREE.RingGeometry(.7,.82,6,1).rotateX(-Math.PI/2),tickGeo=new THREE.PlaneGeometry(.12,.34).rotateX(-Math.PI/2),
    craterGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),ballGeo=new THREE.IcosahedronGeometry(.22,0);
  // 64px fused-glass crater: violet disc, dark rim, glowing radial cracks
  const craterT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);const c=32;
    x.fillStyle='#2a0f4a';x.beginPath();for(let i=0;i<=6;i++){const a=i*TAU/6;x[i?'lineTo':'moveTo'](c+Math.cos(a)*30,c+Math.sin(a)*30)}x.fill();
    x.fillStyle='#6a2cc0';x.beginPath();for(let i=0;i<=6;i++){const a=i*TAU/6+.3;x[i?'lineTo':'moveTo'](c+Math.cos(a)*20,c+Math.sin(a)*20)}x.fill();
    x.fillStyle='#ff9ae8';x.beginPath();x.arc(c,c,6,0,TAU);x.fill();
    x.strokeStyle='#ff7ae0';x.lineWidth=2;
    for(let i=0;i<9;i++){let a=i*TAU/9+Math.random()*.3,r=5;x.beginPath();x.moveTo(c+Math.cos(a)*r,c+Math.sin(a)*r);
      while(r<29){r+=4+Math.random()*3;a+=(Math.random()-.5)*.5;x.lineTo(c+Math.cos(a)*r,c+Math.sin(a)*r)}x.stroke()}});

  // one runner per cast drives every custom piece; areas don't hold up the turn
  function runner(life){
    const list=[];
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){scene.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>scene.remove(f.m));
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  // a short jagged arc between two points that lives for a moment (no particles, unlike zap)
  function jag(a,b,jit,n=6){const pts=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-jit,jit),rnd(-jit,jit),rnd(-jit,jit)));pts.push(p)}return pts}
  function arc(fx,a,b,col,jit=.15,life=.09){
    const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(jag(a,b,jit)),new THREE.LineBasicMaterial({color:col,transparent:true}));
    fx(l,life,f=>{l.material.opacity=1-f.t/life;if(f.t+.02>=life)l.geometry.dispose()});
  }
  const cageMat=()=>new THREE.LineBasicMaterial({color:YEL,transparent:true,opacity:1});

  // the bomb: core, plasma shell, flame jacket, a spinning cage
  function makeBomb(){
    const g=new THREE.Group(),core=new THREE.Mesh(coreGeo,basic(WHITE)),shell=new THREE.Mesh(shellGeo,basic(VIOLET,{...add,opacity:.75})),
      jacket=new THREE.Mesh(jacketGeo,basic(ORANGE,{...add,opacity:.28})),cage=new THREE.LineSegments(cageEdges,cageMat()),cage2=new THREE.LineSegments(cageEdges,cageMat());
    cage2.scale.setScalar(.8);cage2.material.color.setHex(PINK);g.add(core,shell,jacket,cage,cage2);g.userData={core,shell,jacket,cage,cage2};return g;
  }
  function animBomb(b,t,pulse){const u=b.userData;
    u.core.rotation.x+=.13;u.core.rotation.y+=.09;u.core.scale.setScalar(1+.35*pulse);
    u.shell.rotation.y-=.07;u.shell.scale.setScalar(1+.25*pulse+.06*Math.sin(t*41));u.shell.material.color.setHex(pulse>.5?PINK:VIOLET);
    u.jacket.rotation.x+=.05;u.jacket.scale.set(1+.12*Math.sin(t*33),1+.18*Math.sin(t*27+1),1+.12*Math.sin(t*37+2));
    u.cage.rotation.x=t*2.1;u.cage.rotation.y=t*3.3;u.cage2.rotation.z=-t*4;u.cage2.rotation.y=-t*1.7;
    u.cage.material.opacity=.7+.3*pulse;
  }

  CAST[KEY]=function(o){
    const fx=runner(7.5),P0=P.pos.clone(),at0=()=>o.at.clone().add(P.pos).sub(P0).add(new V(0,.25,0));
    sfx('fire');sfx('windup');
    // 1) wind-up: two flame cores circle each other and close in, sparks jumping between them
    const fc=[0,1].map(i=>new THREE.Mesh(fireCoreGeo,basic(i?EMBER:ORANGE)));
    let za=0;
    fc.forEach((m,i)=>fx(m,WU,(f,dt)=>{const k=f.t/WU,r=.6*(1-k*k),a=f.t*(9+k*14)+i*Math.PI;
      m.position.copy(at0()).add(new V(Math.cos(a)*r,Math.sin(a*.5)*.12,Math.sin(a)*r));m.rotation.x+=.3;m.rotation.y+=.2;m.scale.setScalar(1+k*.8);
      if(Math.random()<.5)puff(m.position,i?EMBER:ORANGE,{n:1,spd:.4,up:.8,life:.25,size:.06});
      if(i===0&&(za+=dt)>.07){za=0;arc(fx,fc[0].position.clone(),fc[1].position.clone(),Math.random()<.5?YEL:WHITE,.12,.07)}}));
    // the cage struts tumble in from wide and lock into a cage round the meeting point
    const cg=new THREE.LineSegments(cageEdges,cageMat()),spin=new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();
    fx(cg,WU,f=>{const k=f.t/WU,e=1-Math.pow(1-k,3);cg.position.copy(at0());cg.scale.setScalar(3.2-2.2*e);
      cg.setRotationFromAxisAngle(spin,(1-e)*5);cg.material.opacity=Math.min(1,f.t*5)});
    const sig=new THREE.Mesh(hexRingGeo,basic(PINK,{...add,opacity:.8,side:THREE.DoubleSide}));
    fx(sig,WU,f=>{const k=f.t/WU;sig.position.copy(P.pos).setY(.05);sig.scale.setScalar(1.6-k*1.1);sig.rotation.y=-f.t*5;sig.material.opacity=.8*Math.min(1,f.t*6)});
    later(WU,()=>launch(o,fx,at0()));
  };

  function launch(o,fx,at){
    sfx('zap');sfx('fire');lightAt(at,PINK,3.5);burst(at,WHITE,10,4,.1);burst(at,ORANGE,10,3,.12);
    const fl=new THREE.Mesh(shellGeo,basic(WHITE,{...add,opacity:1}));fl.position.copy(at);
    fx(fl,.2,f=>{fl.scale.setScalar(1+f.t*12);fl.material.opacity=1-f.t/.2});
    const bomb=makeBomb(),ret=new THREE.Group(),retRing=new THREE.Mesh(reticleGeo,basic(PINK,{...add,opacity:.9}));
    ret.add(retRing);for(let i=0;i<3;i++){const t=new THREE.Mesh(tickGeo,basic(YEL,{...add,opacity:.9}));const a=i*TAU/3;t.position.set(Math.cos(a)*1.05,0,Math.sin(a)*1.05);t.rotation.y=-a+Math.PI/2;ret.add(t)}
    const bf=fx(bomb,LIFE+.5,()=>{}),rf=fx(ret,LIFE+.5,()=>{});
    // the tether from the staff: thins and snaps at 0.35 s
    const teth=new THREE.Line(new THREE.BufferGeometry().setFromPoints(jag(at,at,0)),new THREE.LineBasicMaterial({color:YEL,transparent:true}));
    fx(teth,.35,f=>{const tip=at;teth.geometry.setFromPoints(jag(tip,bomb.position,.18*(1+f.t*3),8));
      teth.material.color.setHex(Math.random()<.5?YEL:WHITE);teth.material.opacity=1-f.t/.5;
      if(f.t+.02>=.35){sfx('zap');burst(tip.clone().lerp(bomb.position,.5),YEL,8,3,.08)}});
    let tick=0,nextTick=.3,pulse=0,ended=false;const y0=at.y;
    proj({pos:at.clone().setY(1.3),dir:o.dir,speed:SPEED,size:.43,color:VIOLET,core:WHITE,life:LIFE,
      update:(p,dt)=>{
        p.m.visible=false;
        const q=p.m.position,lob=Math.sin(Math.min(1,p.t/1.1)*Math.PI)*ARC*(p.t<1.1?1:0)+(p.t>=1.1?Math.sin((p.t-1.1)*6)*.06:0);
        bomb.position.set(q.x,y0+lob-Math.min(.25,p.t*.4),q.z);
        // ticking: faster and faster, each tick a flash and a pulse ring
        tick+=dt;pulse=Math.max(0,pulse-dt*6);
        if(tick>=nextTick){tick=0;nextTick=Math.max(.08,nextTick*.8);pulse=1;tickRing(fx,bomb.position.clone());lightAt(bomb.position,PINK,2.2)}
        animBomb(bomb,p.t,pulse);
        // crackling fuse trailing behind
        const back=bomb.position.clone().addScaledVector(o.dir,-.95).add(new V(rnd(-.15,.15),rnd(-.1,.2),rnd(-.15,.15)));
        if(Math.random()<.7)arc(fx,bomb.position.clone().addScaledVector(o.dir,-.3),back,Math.random()<.5?YEL:WHITE,.12,.06);
        puff(back,Math.random()<.5?YEL:EMBER,{n:1,spd:.6,life:.25,size:.05});
        if(Math.random()<.5)puff(bomb.position,Math.random()<.5?ORANGE:EMBER,{n:1,spd:.5,up:.6,life:.3,size:.09});
        // warning reticle on the ground blinks in time
        ret.position.set(q.x,.05,q.z);ret.rotation.y=p.t*1.5;ret.scale.setScalar(.9+.25*pulse);
        retRing.material.opacity=.35+.6*pulse;ret.children.forEach((c,i)=>{if(i)c.material.opacity=.3+.7*pulse});
      },
      onHit:()=>{},
      onEnd:p=>{
        if(ended)return;ended=true;bf.life=0;rf.life=0;
        const gp=p.clone().setY(0);implode(fx,bomb.position.clone().setX(gp.x).setZ(gp.z),gp);
      }});
  }

  function tickRing(fx,pos){
    const r=new THREE.Mesh(pulseGeo,basic(PINK,{...add,opacity:.9,side:THREE.DoubleSide}));r.position.copy(pos);
    fx(r,.25,f=>{const k=f.t/.25;r.quaternion.copy(camera.quaternion);r.scale.setScalar(.4+k*1.1);r.material.opacity=.9*(1-k)});
  }

  // 3) implosion: plasma ring closes in across the ground, sparks are sucked in, the cage crushes
  function implode(fx,pos,gp){
    sfx('windup');
    const b=makeBomb();b.position.copy(pos);
    fx(b,IMP,f=>{const k=f.t/IMP;animBomb(b,f.t*3,k);b.userData.cage.scale.setScalar(1-k*.6);b.userData.cage2.scale.setScalar(.8-k*.5);
      b.userData.core.scale.setScalar(1+k*1.4);b.userData.jacket.scale.setScalar(1-k*.6);b.position.y=pos.y*(1-k*.4)});
    const ring=new THREE.Mesh(hexRingGeo,basic(PINK,{...add,opacity:1,side:THREE.DoubleSide}));ring.position.copy(gp).setY(.07);
    fx(ring,IMP,f=>{const k=f.t/IMP;ring.scale.setScalar(R*(1-k*.9));ring.rotation.y=k*2;ring.material.opacity=.4+.6*k});
    for(let i=0;i<14;i++){const e=new THREE.Mesh(emberGeo,basic(i%3?ORANGE:YEL,{...add,opacity:1})),a=rnd(0,TAU),r0=rnd(1.4,R*1.1),h0=rnd(.05,1.4);
      fx(e,IMP,f=>{const k=f.t/IMP,kk=k*k;e.position.set(gp.x+Math.cos(a)*r0*(1-kk),h0+(pos.y-h0)*kk,gp.z+Math.sin(a)*r0*(1-kk));e.rotation.x+=.4})}
    later(IMP,()=>detonate(fx,pos,gp));
  }

  // 4) detonation and 5) the lingering ball of plasma and glassy crater
  function detonate(fx,pos,gp){
    const c=countsOf(KEY),p=gp.clone().setY(.5);
    sfx('boom');sfx('zap');lightAt(p,PINK,4);B.shake=Math.max(B.shake||0,.4);
    burst(p,WHITE,14,7,.16);burst(p,PINK,18,7,.2);burst(p,ORANGE,18,6,.22);burst(p,YEL,10,8,.1);
    const hit=[];
    for(const g of alive()){const d=g.pos.distanceTo(gp);if(d<R){applyFX(g,32*(1-d/(R*1.6)),c,EL.fire.css);hit.push(g)}}
    // one more creature gets the leftover charge
    for(const g of alive()){if(!hit.includes(g)&&g.pos.distanceTo(p)<8){zap(p.clone().setY(1.2),gpos(g),YEL);zap(p.clone().setY(1.2),gpos(g),PINK,.5);applyFX(g,9.6,c,'#ffe14d');hit.push(g);break}}
    // plasma dome: white core, violet shell, orange outer, flat-shaded
    [[WHITE,.9,.22,.55],[PINK,.6,.34,.85],[ORANGE,.35,.5,1]].forEach(([col,op,life,sz],i)=>{
      const d=new THREE.Mesh(domeGeo,basic(col,{...add,opacity:op}));d.position.copy(gp).setY(.1);d.rotation.y=rnd(0,TAU);
      fx(d,life+.12,f=>{const k=Math.min(1,f.t/life),e=1-Math.pow(1-k,3);d.scale.set(R*sz*e,R*sz*e*.75,R*sz*e);d.rotation.y+=.04*(i+1);
        d.material.opacity=op*(f.t>life?Math.max(0,1-(f.t-life)/.12):1-k*.5)})});
    // ground shock ring
    const sr=new THREE.Mesh(hexRingGeo,basic(VIOLET,{...add,opacity:1,side:THREE.DoubleSide}));sr.position.copy(gp).setY(.08);
    fx(sr,.4,f=>{const k=f.t/.4;sr.scale.setScalar(.3+k*R*1.05);sr.material.opacity=1-k;sr.rotation.y=-k});
    // cage struts blown out as tumbling glowing rods
    for(let i=0;i<10;i++){const s=new THREE.Mesh(strutGeo,basic(i%2?YEL:PINK,{...add,opacity:1})),a=rnd(0,TAU),sp=rnd(3,5.5),
      v=new V(Math.cos(a)*sp,rnd(3,6),Math.sin(a)*sp),w=new V(rnd(-14,14),rnd(-14,14),rnd(-14,14));s.position.copy(pos);
      fx(s,1.3,(f,dt)=>{v.y-=dt*14;s.position.addScaledVector(v,dt);s.rotation.x+=w.x*dt;s.rotation.y+=w.y*dt;s.rotation.z+=w.z*dt;
        if(s.position.y<.05){puff(s.position.clone().setY(.1),YEL,{n:4,spd:1.5,up:1,life:.3,size:.05});return false}})}
    // jagged lightning crawls out along the ground to the blast edge, re-forking each frame
    for(let i=0;i<7;i++){const a=i*TAU/7+rnd(-.2,.2),dir=new V(Math.cos(a),0,Math.sin(a)),L=R*rnd(.85,1.05);
      const l=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:YEL,transparent:true}));
      fx(l,.6,f=>{const k=Math.min(1,f.t/.25),end=gp.clone().addScaledVector(dir,L*k).setY(.08);
        l.geometry.dispose();l.geometry=new THREE.BufferGeometry().setFromPoints(jag(gp.clone().setY(.08),end,.22,8).map(v=>v.setY(.08+Math.random()*.05)));
        l.material.color.setHex(Math.random()<.4?WHITE:i%2?YEL:PINK);l.material.opacity=f.t<.4?1:1-(f.t-.4)/.2;
        if(k>=1&&Math.random()<.3)puff(end,YEL,{n:1,spd:1.2,up:1,life:.2,size:.05})})}
    // a column of rising embers and dark smoke
    for(let i=0;i<4;i++){const s=new THREE.Mesh(shellGeo,lam(0x2c1838));s.material.transparent=true;s.material.depthWrite=false;
      const v=new V(rnd(-.3,.3),rnd(1,1.5),rnd(-.3,.3)),del=.18+i*.07;s.position.copy(gp).add(new V(rnd(-.4,.4),.6,rnd(-.4,.4)));
      fx(s,1.5+del,(f,dt)=>{const t=f.t-del;if(t<0){s.visible=false;return}s.visible=true;const k=t/1.5;s.position.addScaledVector(v,dt);s.scale.setScalar(.8+k*2);s.material.opacity=Math.min(1,t*6)*.55*(1-k);s.rotation.y+=dt})}
    // glassy crater, glowing hot pink and cooling to dark violet
    const cr=new THREE.Mesh(craterGeo,basic(0xffffff,{map:craterT,transparent:true,depthWrite:false}));cr.position.copy(gp).setY(.03);cr.rotation.y=rnd(0,TAU);
    fx(cr,4.2,f=>{const k=f.t/4.2,g=Math.min(1,f.t/.15),heat=1-k;cr.scale.setScalar(R*1.5*(.6+.4*g));
      cr.material.color.setRGB(.45+.55*heat+.1*Math.sin(f.t*9),.3+.7*heat*heat,.6+.4*heat);cr.material.opacity=k>.75?1-(k-.75)/.25:1});
    // the leftover ball of plasma hovers, drifts, shrinks and keeps striking the ground
    const ball=new THREE.Group(),bc=new THREE.Mesh(ballGeo,basic(WHITE)),bs=new THREE.Mesh(shellGeo,basic(PINK,{...add,opacity:.6})),bk=new THREE.LineSegments(cageEdges,cageMat());
    bk.scale.setScalar(.55);ball.add(bc,bs,bk);ball.position.copy(gp).setY(1);
    const drift=new V(rnd(-1,1),0,rnd(-1,1)).normalize().multiplyScalar(.25);let sa=0;
    fx(ball,3.4,(f,dt)=>{const t=f.t-.25;if(t<0){ball.visible=false;return}ball.visible=true;const k=t/3.15;
      ball.position.addScaledVector(drift,dt);ball.position.y=1+Math.sin(t*3)*.12;ball.scale.setScalar(Math.min(1,t*4)*(1-k*.8));
      bc.rotation.x+=.2;bs.rotation.y-=.1;bs.scale.setScalar(1+.2*Math.sin(t*30));bk.rotation.x=t*3;bk.rotation.y=t*5;
      if((sa+=dt)>.22){sa=0;const gr=ball.position.clone().add(new V(rnd(-.9,.9),0,rnd(-.9,.9))).setY(.05);
        arc(fx,ball.position.clone(),gr,Math.random()<.5?PINK:YEL,.15,.1);puff(gr,PINK,{n:3,spd:1,up:1,life:.25,size:.05})}
      if(Math.random()<.3)puff(ball.position,Math.random()<.5?VIOLET:EMBER,{n:1,spd:.3,up:.5,life:.4,size:.05})});
    // burned targets fizz with static and shed embers while they burn
    for(const g of hit){if(g.dead)continue;let ta=0;
      fx(new THREE.Group(),5,(f,dt)=>{if(g.dead||g.burn<=0)return false;
        if((ta+=dt)>.16){ta=0;const h=g.hy||.7,s=(g.r||.6)*.8,pa=gpos(g).add(new V(rnd(-s,s),rnd(-h*.6,h*.5),rnd(-s,s))),pb=pa.clone().add(new V(rnd(-.35,.35),rnd(-.3,.3),rnd(-.35,.35)));
          arc(fx,pa,pb,Math.random()<.5?PINK:YEL,.08,.08)}
        if(Math.random()<.25)puff(gpos(g).add(new V(0,.2,0)),Math.random()<.5?ORANGE:EMBER,{n:1,spd:.4,up:1.2,life:.4,size:.06})})}
  }
})();
