// Scorchfrost Bomb (Fire + Fire + Ice + Lightning)
// Look: a spiked frost mine with a fire heart. In front of the staff, twenty flat ice facets fly in
// from all sides and lock together one by one into a clear faceted ice shell, each with a little
// white flash. Two flame wisps (one per Fire) spin up inside it and glow through the ice, then six
// short contact horns push out of the shell, each tipped with a gold lightning bead, and sparks
// hop from horn to horn (wind-up).
// The mine is lobbed in a low arc, tumbling slowly. Its horn tips blink one after another like a
// countdown, sparks jump between neighbouring horns, and the fire inside slowly cracks the shell:
// glowing orange cracks creep over the ice during the flight, leaking steam, while frost mist and
// falling ice chips trail behind (travel).
// On contact it stops dead for a heartbeat: the horn tips flash white, the cracks blaze and the
// shell bulges. Then it bursts: a flat-shaded fireball wrapped in a pale frost flash, a white frost
// ring sweeping out across the ground, and the twenty shell facets flying out as spinning shrapnel
// that shatter where they land. The six horns are blown outward and stab into the ground in a
// ring around the blast like little pylons, and a crackling lightning fence jumps between them,
// with the extra lightning zap fired from the pylon nearest its target (impact).
// The ground is left scorched black in the middle with a jagged frost rim, the embers in the char
// cooling while the pylons keep crackling, then each pylon pops and sinks. Creatures caught in it
// carry ice shrapnel stuck in them that glows orange and steams while they burn, crackles while
// they are stunned and falls away once the slow wears off (linger).
// Gameplay matches the shared engine's fire orb for this mix: speed 9, blast radius 2.6, damage
// 44*(1-d/4.16), 3.5 s burn, 3 s slow, 0.3 s stun, plus one extra zap (13.2 damage) to the nearest
// creature within 8 that the blast missed. Timing tweaks only: a 0.45 s wind-up, the blast lands
// 0.12 s after contact, and the extra zap fires 0.3 s later, once the pylons land.
(function(){
  const KEY='fire+fire+ice+lightning';
  const FIRE=0xff5a14,EMBER=0xffb040,RED=0xc8280a,ICE=0x9fe8ff,ICEW=0xe6fbff,BOLT=0xffe14d,WHITE=0xffffff,STEAM=0xe4ecf0;
  const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
  const R=2.6,WU=.45,CONTACT=.12,SPEED=9,LIFE=2.4,SIZE=.48,RS=.4,ARC=.75,M=2.2;
  const UP=new V(0,1,0);

  // the ice shell: an icosahedron split into 20 loose triangle facets (each centred on its own middle)
  const FACETS=(()=>{const g=new THREE.IcosahedronGeometry(RS,0).toNonIndexed(),p=g.attributes.position,out=[];
    for(let f=0;f<p.count;f+=3){const a=new V().fromBufferAttribute(p,f),b=new V().fromBufferAttribute(p,f+1),c=new V().fromBufferAttribute(p,f+2),
      ctr=a.clone().add(b).add(c).multiplyScalar(1/3),geo=new THREE.BufferGeometry().setFromPoints([a.sub(ctr),b.sub(ctr),c.sub(ctr)]);
      geo.computeVertexNormals();out.push({geo,ctr,n:ctr.clone().normalize()})}
    return out})();
  const shellEdges=new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(RS*1.01,0));
  const HORNS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(a=>new V(...a));
  const wispGeo=new THREE.TetrahedronGeometry(.13,0),heartGeo=new THREE.IcosahedronGeometry(.17,0),
    hornGeo=new THREE.ConeGeometry(.065,.24,4).translate(0,.12,0),tipGeo=new THREE.OctahedronGeometry(.055,0),
    pylonGeo=flat(new THREE.ConeGeometry(.17,1.15,4).translate(0,.575,0)),pylonTipGeo=new THREE.OctahedronGeometry(.15,0),
    chipGeo=new THREE.TetrahedronGeometry(.07,0),shardGeo=new THREE.TetrahedronGeometry(.09,0),
    ballGeo=flat(new THREE.IcosahedronGeometry(1,1)),ringGeo=new THREE.RingGeometry(.84,1,8).rotateX(-Math.PI/2),
    decalGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),glowGeo=new THREE.CircleGeometry(1,8).rotateX(-Math.PI/2),
    puffGeo=new THREE.IcosahedronGeometry(.3,0);

  // 64px scorchfrost ground: jagged frost rim around a black char with ember specks and frost needles
  const scarT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);const c=32;
    x.fillStyle='#dff6ff';x.beginPath();for(let i=0;i<=24;i++){const a=i*TAU/24,r=i%2?25:31;x[i?'lineTo':'moveTo'](c+Math.cos(a)*r,c+Math.sin(a)*r)}x.fill();
    x.fillStyle='#8ccfe8';x.beginPath();for(let i=0;i<=12;i++){const a=i*TAU/12+.2,r=24;x[i?'lineTo':'moveTo'](c+Math.cos(a)*r,c+Math.sin(a)*r)}x.fill();
    x.fillStyle='#1a1210';x.beginPath();for(let i=0;i<=10;i++){const a=i*TAU/10,r=18+(i%3)*2;x[i?'lineTo':'moveTo'](c+Math.cos(a)*r,c+Math.sin(a)*r)}x.fill();
    x.fillStyle='#3a241a';x.beginPath();x.arc(c,c,9,0,TAU);x.fill();
    x.strokeStyle='#ffffff';x.lineWidth=1;
    for(let i=0;i<14;i++){const a=i*TAU/14+Math.random()*.2;x.beginPath();x.moveTo(c+Math.cos(a)*27,c+Math.sin(a)*27);x.lineTo(c+Math.cos(a)*17,c+Math.sin(a)*17);x.stroke()}
    x.fillStyle='#ff8a2a';for(let i=0;i<18;i++){const a=Math.random()*TAU,r=Math.random()*15;x.fillRect(c+Math.cos(a)*r|0,c+Math.sin(a)*r|0,2,2)}});

  // one runner per cast; every mesh lives under one area group so victory cleanup removes it
  function runner(life){
    const root=new THREE.Group(),list=[];
    area({pos:new V(),r:0,life,every:99,obj:root,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){root.remove(f.m);list.splice(i,1)}}
    }});
    return (m,lifeS,tick)=>{root.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  function jag(a,b,jit,n=6){const pts=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-jit,jit),rnd(-jit,jit),rnd(-jit,jit)));pts.push(p)}return pts}
  function arc(fx,a,b,col,jit=.15,life=.09){
    const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(jag(a,b,jit)),new THREE.LineBasicMaterial({color:col,transparent:true}));
    fx(l,life,f=>{l.material.opacity=1-f.t/life;if(f.t+.02>=life)l.geometry.dispose()});
  }
  // crack lines that wander over the shell surface, drawn progressively
  function makeCracks(){
    const pts=[];
    for(let i=0;i<7;i++){let d=new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();const step=new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();
      for(let j=0;j<4;j++){const n=d.clone().addScaledVector(step,.45).add(new V(rnd(-.25,.25),rnd(-.25,.25),rnd(-.25,.25))).normalize();
        pts.push(d.clone().multiplyScalar(RS*1.03),n.clone().multiplyScalar(RS*1.03));d=n}}
    const geo=new THREE.BufferGeometry().setFromPoints(pts);geo.setDrawRange(0,0);
    return new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:FIRE,transparent:true}));
  }

  // the mine: fire heart + two wisps, ice facets, facet edges, six horns with bolt beads, cracks
  function makeMine(){
    const g=new THREE.Group(),heart=new THREE.Mesh(heartGeo,basic(EMBER)),wisps=[0,1].map(i=>new THREE.Mesh(wispGeo,basic(i?FIRE:EMBER))),
      facets=FACETS.map(F=>{const m=new THREE.Mesh(F.geo,basic(ICE,{transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}));m.position.copy(F.ctr);return m}),
      edges=new THREE.LineSegments(shellEdges,new THREE.LineBasicMaterial({color:ICEW,transparent:true,opacity:.9})),
      horns=HORNS.map(d=>{const h=new THREE.Group(),c=new THREE.Mesh(hornGeo,lam(0xbfe9ff)),t=new THREE.Mesh(tipGeo,basic(BOLT));
        c.material.emissive=new THREE.Color(0x2a5a70);t.position.y=.26;h.add(c,t);h.quaternion.setFromUnitVectors(UP,d);h.position.copy(d).multiplyScalar(RS*.9);h.userData.tip=t;return h}),
      cracks=makeCracks();
    g.add(heart,...wisps,...facets,edges,...horns,cracks);g.userData={heart,wisps,facets,edges,horns,cracks};return g;
  }
  function animCore(m,t,heat){const u=m.userData;
    u.heart.rotation.x+=.11;u.heart.rotation.y+=.08;u.heart.scale.setScalar(1+.15*Math.sin(t*23)+.3*heat);u.heart.material.color.setHex(heat>.6?WHITE:EMBER);
    u.wisps.forEach((w,i)=>{const a=t*11+i*Math.PI;w.position.set(Math.cos(a)*.15,Math.sin(t*7+i)*.07,Math.sin(a)*.15);w.rotation.x+=.3;w.rotation.z+=.2});
  }
  const tipWorld=(m,i)=>m.userData.horns[i].userData.tip.getWorldPosition(new V());

  CAST[KEY]=function(o){
    const fx=runner(8),P0=P.pos.clone(),at0=()=>o.at.clone().add(P.pos).sub(P0).add(new V(0,.25,0));
    sfx('ice');sfx('windup');
    const mine=makeMine(),u=mine.userData;mine.position.copy(at0());mine.scale.setScalar(1.3);
    u.heart.scale.setScalar(.01);u.wisps.forEach(w=>w.scale.setScalar(.01));u.horns.forEach(h=>h.scale.setScalar(.01));u.edges.material.opacity=0;
    // facets fly in from all around and lock into place one by one
    const order=FACETS.map((F,i)=>i).sort(()=>Math.random()-.5),dock=order.map((_,k)=>.03+k*.012),spinA=FACETS.map(()=>new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize());
    let docked=0,sa=0;
    fx(mine,WU,(f,dt)=>{const t=f.t;mine.position.copy(at0());mine.rotation.y+=dt*1.5;mine.rotation.x+=dt*.6;
      order.forEach((fi,k)=>{const F=FACETS[fi],m=u.facets[fi],t0=dock[k]-.12,kk=Math.min(1,Math.max(0,(t-t0)/.12)),e=1-Math.pow(1-kk,3);
        m.visible=t>t0;m.position.copy(F.ctr).addScaledVector(F.n,(1-e)*1.6);m.setRotationFromAxisAngle(spinA[fi],(1-e)*4);
        m.material.color.setHex(kk>=1&&t-dock[k]<.05?WHITE:ICE)});
      const nd=dock.filter(d=>d<=t).length;if(nd>docked){docked=nd;if(docked%4===0)sfx('ice');if(docked===20){burst(mine.position,ICEW,8,2.5,.06);lightAt(mine.position,ICE,2)}}
      u.edges.material.opacity=Math.min(.9,Math.max(0,(t-.22)*6));
      const kf=Math.min(1,Math.max(0,(t-.12)/.18));u.heart.scale.setScalar(.01+kf);u.wisps.forEach(w=>w.scale.setScalar(.01+kf));animCore(mine,t,0);
      const kh=Math.min(1,Math.max(0,(t-.3)/.12));u.horns.forEach(h=>h.scale.set(1,.01+kh,1));
      if(kh>.5&&(sa+=dt)>.05){sa=0;const i=Math.random()*6|0;arc(fx,tipWorld(mine,i),tipWorld(mine,[2,4,0,5,1,3][i]),Math.random()<.5?BOLT:WHITE,.08,.06)}
      if(kf>0&&Math.random()<.4)puff(mine.position,EMBER,{n:1,spd:.3,up:.6,life:.2,size:.05});
      if(f.t+dt>=WU)return false});
    later(WU,()=>launch(o,fx,at0()));
  };

  function launch(o,fx,at){
    sfx('fire');sfx('whoosh');lightAt(at,EMBER,3);burst(at,ICEW,10,3.5,.08);burst(at,EMBER,8,3,.1);
    const mine=makeMine(),u=mine.userData;mine.position.copy(at);mine.scale.setScalar(1.3);
    const crackCount=u.cracks.geometry.attributes.position.count,tumble=new V(rnd(-1,1),.4,rnd(-1,1)).normalize();
    let blink=0,blinkT=0,sa=0,ended=false;const y0=at.y;
    const mf=fx(mine,LIFE+.5,()=>{});
    // shadow on the ground under the mine
    const sh=new THREE.Mesh(glowGeo,basic(0x000000,{transparent:true,opacity:.35,depthWrite:false}));
    const sf=fx(sh,LIFE+.5,()=>{});
    proj({pos:at.clone().setY(.9),dir:o.dir,speed:SPEED,size:SIZE,color:ICE,core:WHITE,life:LIFE,
      update:(p,dt)=>{
        p.m.visible=false;const q=p.m.position,k=Math.min(1,p.t/1.1);
        mine.position.set(q.x,y0+Math.sin(k*Math.PI)*ARC*(p.t<1.1?1:0)+(p.t>=1.1?Math.sin((p.t-1.1)*5)*.05:0),q.z);
        mine.rotateOnAxis(tumble,dt*2.4);animCore(mine,p.t,0);
        sh.position.set(q.x,.03,q.z);sh.scale.setScalar(.35+.15*(1-mine.position.y/2));
        // cracks creep over the shell as the fire inside heats it
        const cn=Math.min(crackCount,Math.floor(p.t/.06)*2);u.cracks.geometry.setDrawRange(0,cn);u.cracks.material.color.setHex(Math.random()<.3?EMBER:FIRE);
        if(cn>4&&Math.random()<.35){const s=mine.position.clone().add(new V(rnd(-.3,.3),rnd(-.1,.3),rnd(-.3,.3)));puff(s,STEAM,{n:1,spd:.4,up:1,life:.4,size:.08})}
        // horn tips blink round like a countdown
        if((blinkT+=dt)>.11){blinkT=0;blink=(blink+1)%6}
        u.horns.forEach((h,i)=>{h.userData.tip.material.color.setHex(i===blink?WHITE:BOLT);h.userData.tip.scale.setScalar(i===blink?1.8:1)});
        if((sa+=dt)>.09){sa=0;const i=Math.random()*6|0;arc(fx,tipWorld(mine,i),tipWorld(mine,[2,4,0,5,1,3][i]),BOLT,.07,.06);if(Math.random()<.3)sfx('zap')}
        // frost mist and falling chips behind
        const back=mine.position.clone().addScaledVector(o.dir,-.45);
        puff(back,Math.random()<.5?ICEW:ICE,{n:1,spd:.3,life:.45,size:.1});
        if(Math.random()<.18){const c=new THREE.Mesh(chipGeo,basic(ICEW)),v=new V(rnd(-.6,.6),rnd(0,1),rnd(-.6,.6));c.position.copy(back);
          fx(c,1,(f,dt)=>{v.y-=dt*9;c.position.addScaledVector(v,dt);c.rotation.x+=dt*9;c.rotation.z+=dt*7;if(c.position.y<.04){puff(c.position,ICEW,{n:2,spd:.6,life:.2,size:.04});return false}})}
      },
      onHit:()=>{},
      onEnd:p=>{if(ended)return;ended=true;mf.life=0;sf.life=0;contact(fx,mine.position.clone(),p.clone().setY(0),mine.quaternion.clone())}});
  }

  // contact: a heartbeat of stillness, tips flash white, cracks blaze, the shell bulges
  function contact(fx,pos,gp,quat){
    sfx('zap');sfx('windup');
    const m=makeMine(),u=m.userData;m.position.copy(pos);m.quaternion.copy(quat);
    u.cracks.geometry.setDrawRange(0,u.cracks.geometry.attributes.position.count);
    fx(m,CONTACT,f=>{const k=f.t/CONTACT;animCore(m,f.t*4,k);m.scale.setScalar(1.3*(1+.35*k*k+.05*Math.sin(f.t*90)));
      u.cracks.material.color.setHex(Math.random()<.5?WHITE:EMBER);u.horns.forEach(h=>{h.userData.tip.material.color.setHex(WHITE);h.userData.tip.scale.setScalar(2+k)});
      u.facets.forEach(fm=>fm.material.color.setRGB(.6+.4*k,.9,1))});
    lightAt(pos,ICE,1.5);
    later(CONTACT,()=>detonate(fx,pos,gp,quat));
  }

  function detonate(fx,pos,gp,quat){
    const c=countsOf(KEY),p=gp.clone().setY(.5);
    sfx('boom');sfx('ice');sfx('fire');lightAt(p,FIRE,6);B.shake=Math.max(B.shake||0,.4);
    burst(p,FIRE,18,6,.2);burst(p,EMBER,14,7,.16);burst(p,ICEW,16,7,.14);burst(p,BOLT,8,8,.08);
    const hit=[];
    for(const g of alive()){const d=g.pos.distanceTo(gp);if(d<R){applyFX(g,20*M*(1-d/(R*1.6)),c,EL.fire.css);hit.push(g)}}
    // fireball inside a frost flash
    [[0xfff2a0,.25,.34,1],[FIRE,.36,.5,.85],[RED,.46,.62,.6]].forEach(([col,life,sz,op],i)=>{
      const b=new THREE.Mesh(ballGeo,basic(col,{transparent:true,opacity:op,depthWrite:false}));b.position.copy(pos);b.rotation.set(rnd(0,3),rnd(0,3),0);
      fx(b,life+.15,f=>{const k=Math.min(1,f.t/life),e=1-Math.pow(1-k,3);b.scale.setScalar(R*sz*e);b.position.y=pos.y+f.t*.8;b.rotation.y+=.05*(i+1);
        b.material.opacity=op*(f.t>life?Math.max(0,1-(f.t-life)/.15):1-k*.35)})});
    const fr=new THREE.Mesh(ballGeo,basic(ICEW,{...add,opacity:.55}));fr.position.copy(pos);
    fx(fr,.3,f=>{const k=f.t/.3;fr.scale.setScalar(R*(.3+.5*k));fr.material.opacity=.55*(1-k)});
    // frost ring sweeping across the ground, leaving a ring of ice prickles
    const ring=new THREE.Mesh(ringGeo,basic(ICEW,{transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false}));ring.position.copy(gp).setY(.06);
    fx(ring,.45,f=>{const k=f.t/.45;ring.scale.setScalar(.3+R*1.02*(1-Math.pow(1-k,2)));ring.material.opacity=.95*(1-k*k)});
    for(let i=0;i<16;i++){const a=i*TAU/16+rnd(-.1,.1),r=R*rnd(.75,1),pr=new THREE.Mesh(chipGeo,basic(i%2?ICEW:ICE)),del=r/R*.3;
      pr.position.set(gp.x+Math.cos(a)*r,.04,gp.z+Math.sin(a)*r);pr.rotation.set(rnd(0,3),rnd(0,3),0);
      fx(pr,2.6,f=>{const t=f.t-del;pr.visible=t>0;if(t<0)return;pr.scale.set(1,Math.min(2.2,t*14),1);if(t>2)pr.scale.multiplyScalar(Math.max(.01,1-(t-2)/.6))})}
    // the twenty shell facets as spinning shrapnel
    FACETS.forEach(F=>{const s=new THREE.Mesh(F.geo,basic(ICE,{transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false})),n=F.n.clone().applyQuaternion(quat),
      v=new V(n.x*rnd(4,6.5),Math.abs(n.y)*3+rnd(2.5,4.5),n.z*rnd(4,6.5)),w=new V(rnd(-15,15),rnd(-15,15),rnd(-15,15));
      s.position.copy(pos).addScaledVector(n,RS*1.3);s.scale.setScalar(1.3);
      fx(s,1.4,(f,dt)=>{v.y-=dt*13;s.position.addScaledVector(v,dt);s.rotation.x+=w.x*dt;s.rotation.y+=w.y*dt;s.rotation.z+=w.z*dt;
        s.material.color.setHex(f.t<.15?EMBER:ICE);if(s.position.y<.05){burst(s.position.clone().setY(.1),ICEW,5,2,.05);return false}})});
    // steam where fire meets frost
    for(let i=0;i<5;i++){const s=new THREE.Mesh(puffGeo,basic(STEAM,{transparent:true,opacity:0,depthWrite:false})),v=new V(rnd(-.4,.4),rnd(.9,1.4),rnd(-.4,.4)),del=.15+i*.06;
      s.position.copy(gp).add(new V(rnd(-.8,.8),.5,rnd(-.8,.8)));
      fx(s,1.4+del,(f,dt)=>{const t=f.t-del;if(t<0)return;const k=t/1.4;s.position.addScaledVector(v,dt);s.scale.setScalar(1+k*2.2);s.rotation.y+=dt;s.material.opacity=Math.min(1,t*6)*.5*(1-k)})}
    // ground: scorch with a frost rim, plus a fading ember glow
    const scar=new THREE.Mesh(decalGeo,basic(WHITE,{map:scarT,transparent:true,depthWrite:false}));scar.position.copy(gp).setY(.03);scar.rotation.y=rnd(0,TAU);
    fx(scar,4.6,f=>{const k=f.t/4.6;scar.scale.setScalar(R*2*Math.min(1,.5+f.t*4));scar.material.opacity=k>.75?1-(k-.75)/.25:1});
    const glow=new THREE.Mesh(glowGeo,basic(FIRE,{...add,opacity:.8}));glow.position.copy(gp).setY(.045);
    fx(glow,2.6,f=>{const k=f.t/2.6;glow.scale.setScalar(R*.7*(1-.3*k));glow.material.opacity=.8*(1-k)*(.8+.2*Math.sin(f.t*13))});
    // the six horns blown out to stab the ground as crackling pylons
    const base=rnd(0,TAU),PL=.32,pyl=[];
    for(let i=0;i<6;i++){const a=base+i*TAU/6,end=gp.clone().add(new V(Math.cos(a),0,Math.sin(a)).multiplyScalar(R*.9)),
      h=new THREE.Group(),cone=new THREE.Mesh(pylonGeo,lam(0xbfe9ff)),tip=new THREE.Mesh(pylonTipGeo,basic(BOLT));
      cone.material.emissive=new THREE.Color(0x3a7a98);tip.position.y=1.2;h.add(cone,tip);
      const lean=new THREE.Quaternion().setFromAxisAngle(new V(-Math.sin(a),0,Math.cos(a)),-.38),pd={h,tip,end,a,landed:false};pyl.push(pd);
      fx(h,PL+2.9,(f,dt)=>{const t=f.t;
        if(t<PL){const k=t/PL;h.position.copy(pos).lerp(end,k);h.position.y=pos.y*(1-k)+Math.sin(k*Math.PI)*1.4;h.rotation.set(t*20,a,t*14);h.scale.setScalar(.6+.4*k);return}
        if(!pd.landed){pd.landed=true;h.rotation.set(0,0,0);h.quaternion.copy(lean);h.position.copy(end).setY(-.15);h.scale.setScalar(1);burst(end.clone().setY(.1),ICEW,6,2.5,.06);puff(end.clone().setY(.1),0x5a4a40,{n:4,spd:1,up:.6,life:.4,size:.08})}
        tip.rotation.y+=dt*6;tip.material.color.setHex(Math.random()<.3?WHITE:BOLT);
        const tl=t-PL;if(tl>2.3){const k=(tl-2.3)/.6;h.position.y=-.15-k*.9;if(!pd.pop){pd.pop=1;burst(tip.getWorldPosition(new V()),BOLT,8,3,.06);sfx('zap')}}})}
    const ptip=i=>pyl[i].tip.getWorldPosition(new V());
    // the lightning fence between neighbouring pylons, with the odd arc to the scar's centre
    let fa=0;
    fx(new THREE.Group(),PL+2.3,(f,dt)=>{if(f.t<PL)return;if((fa+=dt)<.07)return;fa=0;
      for(let n=0;n<2;n++){const i=Math.random()*6|0;arc(fx,ptip(i),ptip((i+1)%6),Math.random()<.4?WHITE:BOLT,.22,.12);arc(fx,ptip(i),ptip((i+1)%6),BOLT,.12,.1)}const i=Math.random()*6|0;
      if(Math.random()<.25)arc(fx,ptip(i),gp.clone().setY(.08),BOLT,.22,.08);if(Math.random()<.15)sfx('zap')});
    // the leftover charge leaps from the nearest pylon to one more creature
    later(PL,()=>{for(const g of alive()){if(hit.includes(g)||g.pos.distanceTo(p)>=8)continue;
      let bi=0,bd=1e9;pyl.forEach((pd,i)=>{const d=pd.end.distanceTo(g.pos);if(d<bd){bd=d;bi=i}});
      const from=ptip(bi);zap(from,gpos(g),BOLT);zap(from,gpos(g),WHITE,.5);applyFX(g,6*M,c,'#ffe14d');sfx('zap');hit.push(g);shrapnel(fx,g);break}});
    // shrapnel stuck in every creature hit
    for(const g of hit)shrapnel(fx,g);
  }

  // ice shrapnel stuck in a creature: glows and steams while burning, crackles while stunned, drops off when the slow ends
  function shrapnel(fx,g){
    if(g.dead)return;const h=g.hy||.7,s=(g.r||.6)*.75,offs=[0,1,2].map(i=>{const a=i*TAU/3+rnd(-.4,.4);return new V(Math.cos(a)*s,rnd(-.25,.25)*h,Math.sin(a)*s)});
    const grp=new THREE.Group(),bits=offs.map(o=>{const m=new THREE.Mesh(shardGeo,basic(ICE));m.position.copy(o);m.rotation.set(rnd(0,3),rnd(0,3),0);m.scale.set(1,2.2,1);grp.add(m);return m});
    let ta=0;
    fx(grp,7,(f,dt)=>{if(g.dead)return false;grp.position.copy(gpos(g));
      if(g.slow<=0&&g.burn<=0){bits.forEach(b=>burst(b.getWorldPosition(new V()),ICEW,3,1.5,.04));return false}
      const hot=g.burn>0;bits.forEach((b,i)=>b.material.color.setHex(hot&&Math.sin(f.t*9+i)>0?EMBER:ICE));
      if(hot&&Math.random()<.25)puff(bits[Math.random()*3|0].getWorldPosition(new V()),STEAM,{n:1,spd:.3,up:1.2,life:.45,size:.07});
      if(g.stun>0&&(ta+=dt)>.1){ta=0;const i=Math.random()*3|0;arc(fx,bits[i].getWorldPosition(new V()),bits[(i+1)%3].getWorldPosition(new V()),BOLT,.1,.08)}});
  }
})();
