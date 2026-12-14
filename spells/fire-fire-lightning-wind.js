// Blazing Thunder (Fire + Fire + Lightning + Wind)
// Look: a thunderclap comet. Two pale gale streamers spiral in around the staff tip and crush a
// fireball between them while sparks jump across the gap (wind-up). With a crack the fireball
// breaks the sound barrier: it flies trailing a faceted shock cone of wind with a burning cone
// inside, a ring of flame tongues licking off the cone's lip, and every few metres a visible
// thunderclap ring peels off behind it. Small lightning forks drop from the comet to the ground and
// leave scorch dots under its path (travel). On arrival it stalls and squeezes down to a white-hot
// point, then claps: an eight-point thunder star flashes in the air, a flat shockwave of flame and
// a wider gale ring race across the ground with wind streaks, and the ground splits into a
// starburst of lightning fissures with flame jets spurting from their tips. If the blast misses a
// creature, one fissure races across the ground to it and a bolt erupts upward from under its feet
// (impact). Afterwards the fissures cool from white to gold, orange and char, ember dust devils
// whirl at their tips, and a hot smoke ring rises and spreads overhead (linger).
// Gameplay matches the shared engine's exploding orb: speed 9, life 2.4 s, blast radius 3.2,
// 44 damage falling off with distance, 3.5 s burn and 0.3 s stun, plus one extra lightning hit of
// 13.2 on the nearest unhit creature within 8. Timing: a 0.42 s wind-up, a 0.12 s stall before the
// blast, and the extra hit lands 0.18 s after the blast, when its fissure arrives.
(function(){
  const KEY='fire+fire+lightning+wind';
  const HOT=0xfff2b0,FLAME=0xff8a2a,DEEP=0xe2380e,GOLD=0xffe14d,WHITE=0xffffff,GALE=0xc8ffd8,GALE2=0x7cf0a0,EMBER=0xff6a1a,CHAR=0x2a1208;
  const UP=new V(0,1,0),FWD=new V(0,0,1),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const WU=.42,STALL=.12,SPEED=9,LIFE=2.4,SIZE=.48,CRACKS=8,REACH=.18,LINGER=2.4;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const sol=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const vadd=(o=1)=>basic(0xffffff,{vertexColors:true,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const vsol=(o=1)=>basic(0xffffff,{vertexColors:true,transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const ease=x=>1-Math.pow(1-clamp(x,0,1),3);
  const qFrom=d=>new THREE.Quaternion().setFromUnitVectors(FWD,d.clone().normalize());

  // vertex-coloured gradient along y between y0 and y1 through a list of colours
  function gradY(g,y0,y1,cols){const pos=g.attributes.position,out=[],cs=cols.map(c=>new THREE.Color(c)),c=new THREE.Color();
    for(let i=0;i<pos.count;i++){const k=clamp((pos.getY(i)-y0)/(y1-y0),0,1)*(cs.length-1),j=Math.min(cs.length-2,Math.floor(k));
      c.copy(cs[j]).lerp(cs[j+1],k-j);out.push(c.r,c.g,c.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(out,3));return g}
  // colour along a list of stops for t in 0..1
  const tmpC=new THREE.Color();
  function ramp(stops,t,into){t=clamp(t,0,1)*(stops.length-1);const j=Math.min(stops.length-2,Math.floor(t));
    return into.setHex(stops[j]).lerp(tmpC.setHex(stops[j+1]),t-j)}
  // A polyline as flat quads crossed on up to three axes, so thin bolts still read at 240p.
  function ribbon(pts,w,taper=.5){
    const pos=[],d=new V(),s=new V();
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);if(d.lengthSq()<1e-6)continue;d.normalize();
      const ww=w*(1-taper*i/(pts.length-1));
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(ww/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g}
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}
  // A ground crack: a flat tapering strip through 2D points (x,z) lying just above the grass.
  function crackGeo(pts,w,y){
    const pos=[];
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;
      const nx=-dz/l,nz=dx/l,wa=w*(1-.75*i/(pts.length-1))/2,wb=w*(1-.75*(i+1)/(pts.length-1))/2;
      pos.push(a.x-nx*wa,y,a.z-nz*wa, b.x-nx*wb,y,b.z-nz*wb, b.x+nx*wb,y,b.z+nz*wb,
               a.x-nx*wa,y,a.z-nz*wa, b.x+nx*wb,y,b.z+nz*wb, a.x+nx*wa,y,a.z+nz*wa)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g}
  function crackPts(dx,dz,len,n,j){const out=[new V(0,0,0)],px=-dz,pz=dx;
    for(let i=1;i<=n;i++){const k=i/n,s=i<n?rnd(-j,j):0;out.push(new V(dx*len*k+px*s,0,dz*len*k+pz*s))}return out}

  // Shared geometry (never disposed).
  const ballGeo=flat(new THREE.IcosahedronGeometry(.36,0)),coreGeo=new THREE.OctahedronGeometry(.24,0),glowGeo=new THREE.IcosahedronGeometry(.58,0);
  // shock cones: apex forward (+z), open base trailing behind
  const machGeo=gradY(new THREE.ConeGeometry(1.05,2.1,8,1,true),-1.05,1.05,[0x0a2a18,GALE2,GALE]).rotateX(Math.PI/2).translate(0,0,-.8);
  const fireConeGeo=gradY(new THREE.ConeGeometry(.6,1.3,7,1,true),-.65,.65,[0x2a0800,DEEP,FLAME,HOT]).rotateX(Math.PI/2).translate(0,0,-.35);
  const lipGeo=gradY(flat(new THREE.ConeGeometry(.1,.5,4,1).translate(0,.25,0)),0,.5,[HOT,FLAME,DEEP]).rotateX(-Math.PI/2);
  const jetGeo=gradY(flat(new THREE.ConeGeometry(.17,1,4,1).translate(0,.5,0)),0,1,[HOT,FLAME,DEEP]);
  const boomGeo=flat(new THREE.TorusGeometry(1,.07,3,14));
  const flatRingGeo=new THREE.RingGeometry(.86,1,20,1).rotateX(-Math.PI/2);
  const streakGeo=new THREE.PlaneGeometry(.09,.9).rotateX(-Math.PI/2);
  const dotGeo=new THREE.CircleGeometry(.2,6).rotateX(-Math.PI/2);
  const smokeGeo=flat(new THREE.TorusGeometry(.8,.26,4,10)).rotateX(Math.PI/2);
  function starGeo(ro,ri,n){const s=new THREE.Shape();for(let i=0;i<=n*2;i++){const a=i/(n*2)*TAU+Math.PI/2,r=i%2?ri:ro;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}return new THREE.ShapeGeometry(s)}
  const starOut=starGeo(1.5,.42,8),starIn=starGeo(.85,.26,8);
  // two gale streamers spiralling in on the fireball (local +z = aim)
  function helixGeo(ph){const pts=[];for(let i=0;i<=22;i++){const s=i/22,r=1-s*.72,a=ph+s*TAU*1.35;pts.push(new V(Math.cos(a)*r,Math.sin(a)*r,(.5-s)*.7))}
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),22,.04,3,false)}
  const helixA=helixGeo(0),helixB=helixGeo(Math.PI);

  // A thunderclap ring that peels off behind the comet, facing along its flight.
  function boomRing(at,dir,s0,s1,life,col){
    const m=mesh(boomGeo,add(col,.9));m.quaternion.copy(qFrom(dir));m.scale.setScalar(s0);
    area({pos:at.clone(),r:0,life,every:9,obj:m,onUpdate:a=>{const k=a.t/life;m.scale.setScalar(s0+(s1-s0)*ease(k));m.material.opacity=.9*(1-k)}});
  }

  /* ---------- wind-up ---------- */
  function windup(o){
    const W=new THREE.Group();W.quaternion.copy(qFrom(o.dir));
    const ball=mesh(ballGeo,basic(FLAME)),core=mesh(coreGeo,basic(HOT)),glow=mesh(glowGeo,add(EMBER,.5));
    ball.scale.setScalar(.05);core.scale.setScalar(.05);glow.scale.setScalar(.05);W.add(ball,core,glow);
    const spin=new THREE.Group();spin.add(mesh(helixA,add(GALE,.85)),mesh(helixB,add(GALE2,.85)));spin.scale.setScalar(1.5);W.add(spin);
    let sp=0;sfx('wind');sfx('windup');
    area({pos:o.at.clone(),r:0,life:WU,every:9,obj:W,onUpdate:(a,dt)=>{const k=a.t/WU,e=ease(k);
      ball.scale.setScalar(.1+.95*e);core.scale.setScalar(.1+.9*e);glow.scale.setScalar((.2+.9*e)*(1+Math.sin(a.t*40)*.08));
      ball.rotation.z+=dt*9;ball.rotation.x+=dt*4;
      spin.rotation.z+=dt*(10+18*k);spin.scale.setScalar(1.5-.85*e);spin.children.forEach(m=>m.material.opacity=.85*(1-Math.max(0,k-.8)/.2));
      if((sp+=dt)>.07){sp=0;W.updateMatrixWorld(true);const h=spin.children[Math.random()*2|0],pa=h.geometry.attributes.position,i=(Math.random()*pa.count*.6)|0;
        const from=new V(pa.getX(i),pa.getY(i),pa.getZ(i));h.localToWorld(from);zap(from,o.at.clone(),Math.random()<.5?GOLD:WHITE,.12);
        puff(from,GALE,{n:2,spd:.6,life:.3,size:.07})}
      if(Math.random()<dt*30)puff(o.at.clone().add(new V(rnd(-.5,.5),rnd(-.4,.4),rnd(-.5,.5))),EMBER,{n:1,spd:.4,life:.35,size:.07})
    }});
  }

  /* ---------- travel ---------- */
  function launch(o,c){
    const C=new THREE.Group();
    const ball=mesh(ballGeo,basic(FLAME)),core=mesh(coreGeo,basic(HOT)),glow=mesh(glowGeo,add(EMBER,.55));
    const mach=mesh(machGeo,vadd(.55)),fire=mesh(fireConeGeo,vadd(.9)),lips=new THREE.Group();
    for(let i=0;i<9;i++){const a=i/9*TAU,t=mesh(lipGeo,vsol(.95),Math.cos(a)*.56,Math.sin(a)*.56,-.98);t.rotation.z=a;lips.add(t)}
    C.add(mach,fire,lips,glow,ball,core);
    boomRing(o.at,o.dir,.4,2.2,.3,WHITE);boomRing(o.at,o.dir,.3,1.6,.36,GALE);
    sfx('whoosh');sfx('fire');lightAt(o.at,FLAME,4);
    let ringAcc=0,forkAcc=.1,emb=0;
    const p=proj({pos:o.at,dir:o.dir,speed:SPEED,size:SIZE,color:FLAME,life:LIFE,extra:C,
      update:(p,dt)=>{
        const pos=p.m.position;p.m.lookAt(pos.clone().add(p.vel));
        ball.rotation.z+=dt*11;ball.rotation.x+=dt*5;mach.rotation.z-=dt*7;fire.rotation.z+=dt*9;
        glow.scale.setScalar(1+Math.sin(p.t*45)*.1);
        lips.children.forEach((t,i)=>t.scale.set(1,1,.7+.5*Math.abs(Math.sin(p.t*26+i*1.7))));
        // thunderclap rings peel off behind the shock cone
        if((ringAcc+=dt)>.15){ringAcc=0;boomRing(pos.clone().addScaledVector(o.dir,-1.3),o.dir,.9,1.9,.34,Math.random()<.5?GALE:WHITE)}
        // lightning forks drop from the comet and scorch the ground
        if((forkAcc+=dt)>.17){forkAcc=0;const side=new V(-o.dir.z,0,o.dir.x).multiplyScalar(rnd(-1.3,1.3));
          const g0=pos.clone().add(side).addScaledVector(o.dir,-rnd(.2,.8)).setY(0);
          const bolt=mesh(ribbon(jag(pos.clone(),g0,5,.22),.08),add(Math.random()<.5?GOLD:WHITE,1));
          area({pos:new V(),r:0,life:.13,every:9,obj:bolt,onUpdate:a=>{bolt.material.opacity=Math.random()<.3?.3:1;if(a.t>=.12)bolt.geometry.dispose()}});
          const dot=mesh(dotGeo,sol(CHAR,.8));dot.rotation.y=rnd(0,TAU);dot.scale.setScalar(rnd(.8,1.3));
          area({pos:g0.setY(.03),r:0,life:1.4,every:9,obj:dot,onUpdate:a=>{dot.material.opacity=.8*(1-a.t/1.4)}});
          puff(g0,GOLD,{n:4,spd:1.6,up:1,life:.3,size:.07});if(Math.random()<.5)sfx('zap')}
        // embers ride the wake in a spiral
        emb+=dt*60;while(emb>=1){emb--;const a=p.t*20+Math.random()*TAU,r=rnd(.3,.8),side=new V(-o.dir.z,0,o.dir.x);
          puff(pos.clone().addScaledVector(o.dir,-rnd(.6,1.6)).addScaledVector(side,Math.cos(a)*r).add(new V(0,Math.sin(a)*r,0)),Math.random()<.7?EMBER:GALE,{n:1,spd:.4,life:.35,size:.08})}
      },
      onHit:()=>{},onEnd:pt=>stall(pt,o,c)});
    p.m.children[0].visible=p.m.children[1].visible=false;p.m.lookAt(o.at.clone().add(o.dir));
  }

  /* ---------- stall: the comet squeezes to a white-hot point ---------- */
  function stall(pt,o,c){
    const S=new THREE.Group(),core=mesh(coreGeo,basic(WHITE)),glow=mesh(glowGeo,add(GOLD,.7)),ring=mesh(flatRingGeo,add(GALE,.9));
    ring.rotation.x=Math.PI/2;S.add(glow,core);const R=new THREE.Group();R.add(ring);R.quaternion.copy(qFrom(o.dir));S.add(R);
    sfx('lightning');
    area({pos:pt.clone(),r:0,life:STALL,every:9,obj:S,onUpdate:(a,dt)=>{const k=a.t/STALL;
      core.scale.setScalar(1.5-1.1*k);glow.scale.setScalar((1.6-1.2*k)*(1+Math.sin(a.t*90)*.15));ring.scale.setScalar(1.8-1.6*k);core.rotation.y+=dt*20;
      if(Math.random()<.6){const d=new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).setLength(1.4);zap(pt.clone().add(d),pt.clone(),Math.random()<.5?GOLD:WHITE,.1)}}});
    later(STALL,()=>detonate(pt,c));
  }

  /* ---------- impact and linger ---------- */
  function detonate(p,c){
    const M=2.2,R=2.6+.6*c.wind,ctr=p.clone().setY(0);
    sfx('boom');sfx('zap');sfx('fire');B.shake=.4;lightAt(p,GOLD,3.5);
    burst(p,FLAME,18,6,.22);burst(p,GOLD,14,7,.18);burst(p,GALE,12,8,.16);
    // gameplay: the same numbers as the shared engine's orb
    const hit=[];for(const g of alive()){const d=g.pos.distanceTo(ctr);if(d<R){applyFX(g,20*M*(1-d/(R*1.6)),c,'#ff8a2a');hit.push(g);burst(gpos(g),EMBER,8,3,.14)}}
    const extra=[];if(c.lightning){let left=c.lightning;for(const g of alive()){if(left<=0)break;if(!hit.includes(g)&&g.pos.distanceTo(p)<8){extra.push(g);left--}}}

    const D=new THREE.Group(),ticks=[];
    // thunder star: an eight-point flash hanging in the air, always facing the camera
    const star=new THREE.Group(),so=mesh(starOut,add(FLAME,1)),si=mesh(starIn,add(WHITE,1));si.position.z=.02;star.add(so,si);star.position.y=p.y;star.scale.setScalar(.1);D.add(star);
    ticks.push(t=>{star.quaternion.copy(camera.quaternion);const k=t<.07?t/.07:Math.max(0,1-(t-.07)/.28);star.visible=k>0;
      star.scale.setScalar(.2+1.3*(t<.07?k:1+.2*(t-.07)));so.material.opacity=k;si.material.opacity=k;star.rotateZ(t*.6)});
    // flat flame shockwave and a wider gale ring behind it
    const wave=mesh(flatRingGeo,sol(FLAME,.9),0,.07,0),gale=mesh(flatRingGeo,add(GALE,.8),0,.1,0);wave.scale.setScalar(.2);gale.scale.setScalar(.2);D.add(wave,gale);
    ticks.push(t=>{const kw=ease(t/.32),kg=ease(t/.45);wave.scale.setScalar(.2+R*kw);wave.material.opacity=.9*Math.max(0,1-t/.4);wave.material.color.setHex(t<.12?HOT:FLAME);
      gale.scale.setScalar(.2+R*1.2*kg);gale.material.opacity=.8*Math.max(0,1-t/.5)});
    // wind streaks blown out across the ground
    for(let i=0;i<14;i++){const a=i/14*TAU+rnd(-.1,.1),s=mesh(streakGeo,sol(i%2?GALE:WHITE,.8),0,.09,0);s.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));D.add(s);
      const sp=rnd(.85,1.15);ticks.push(t=>{const k=ease(t/.4*sp);s.position.set(Math.cos(a)*(.5+R*1.15*k),.09,Math.sin(a)*(.5+R*1.15*k));s.scale.set(1,1,1.6-k);s.material.opacity=.8*Math.max(0,1-t/.45);s.visible=t<.45})}
    // starburst of lightning fissures in the ground, with flame jets at the tips
    const STOPS=[WHITE,GOLD,FLAME,DEEP,CHAR],cracks=[];
    const addCrack=(pts,w,delay,reach,jet)=>{const m=mesh(crackGeo(pts,w,.05),sol(WHITE,1));const tip=pts[pts.length-1];m.scale.set(.01,1,.01);D.add(m);
      const cr={m,tip,pts,delay};cracks.push(cr);
      let j=null;if(jet){j=mesh(jetGeo,vsol(.95),tip.x,.04,tip.z);j.rotation.set(rnd(-.2,.2),rnd(0,TAU),rnd(-.2,.2));j.scale.set(1,.01,1);D.add(j)}
      ticks.push(t=>{const tt=t-delay;if(tt<0){m.visible=false;return}m.visible=true;const k=ease(tt/reach);m.scale.set(k,1,k);
        const flick=tt<.6&&Math.random()<.25?.6:1;ramp(STOPS,tt/1.9,m.material.color).multiplyScalar(flick);m.material.opacity=Math.min(1,(LINGER-t)/.45);
        if(j){const q=(tt-reach)/.55;j.visible=q>0&&q<1;if(j.visible)j.scale.set(1-.4*q,Math.sin(q*Math.PI)*(1.1+.4*Math.sin(tt*40)),1-.4*q)}
        if(tt<.8&&Math.random()<.2){const pp=pts[1+(Math.random()*(pts.length-1)|0)];puff(ctr.clone().add(pp).setY(.1),Math.random()<.5?GOLD:WHITE,{n:1,spd:1.2,up:1.5,life:.3,size:.06})}});
      return cr};
    const a0=rnd(0,TAU);
    for(let i=0;i<CRACKS;i++){const a=a0+i/CRACKS*TAU+rnd(-.15,.15),dx=Math.cos(a),dz=Math.sin(a),len=R*rnd(.75,1.05);
      const pts=crackPts(dx,dz,len,5,.28);addCrack(pts,.3,0,.14,true);
      const b=pts[2+(Math.random()*2|0)],ba=a+(Math.random()<.5?-1:1)*rnd(.5,.8),bl=len*rnd(.3,.45);
      addCrack(crackPts(Math.cos(ba),Math.sin(ba),bl,3,.15).map(q=>q.add(b)),.15,.06,.1,false)}
    // the extra lightning hit: a fissure races out to the creature and a bolt erupts up from under it
    for(const g of extra){const to=g.pos.clone().sub(ctr).setY(0),len=to.length(),dx=to.x/len,dz=to.z/len;
      addCrack(crackPts(dx,dz,len,Math.max(5,Math.round(len*1.4)),.3),.22,.02,REACH,false);
      later(REACH+.02,()=>{if(!alive().includes(g))return;const base=g.pos.clone().setY(0),top=base.clone().add(new V(rnd(-.4,.4),5.5,rnd(-.4,.4)));
        const bolt=mesh(ribbon(jag(base,top,8,.35),.22,.6),add(WHITE,1)),halo=mesh(ribbon(jag(base,top,8,.5),.4,.6),add(GOLD,.7));
        const grp=new THREE.Group();grp.add(halo,bolt);
        area({pos:new V(),r:0,life:.32,every:9,obj:grp,onUpdate:a=>{const k=Math.random()<.35?.35:1;bolt.material.opacity=k*(1-a.t/.32);halo.material.opacity=.7*k*(1-a.t/.32);if(a.t>=.31){bolt.geometry.dispose();halo.geometry.dispose()}}});
        zap(base.clone().setY(.1),gpos(g),GOLD,.2);applyFX(g,6*M,c,'#ffe14d');lightAt(g.pos,GOLD,5);burst(gpos(g),GOLD,12,4,.15);sfx('zap')})}
    // hot smoke ring that rises and spreads overhead
    const smoke=mesh(smokeGeo,new THREE.MeshLambertMaterial({color:0x6a605a,transparent:true,opacity:0,depthWrite:false}),0,.7,0);smoke.scale.setScalar(.8);D.add(smoke);
    ticks.push(t=>{const k=clamp((t-.12)/(LINGER-.12),0,1);smoke.visible=t>.12;smoke.position.y=.7+2.4*ease(k*1.2);smoke.scale.set(.8+1.8*ease(k*1.3),1,.8+1.8*ease(k*1.3));
      smoke.rotation.y=t*.8;smoke.material.opacity=.7*Math.min(1,(t-.12)/.15)*(1-k);smoke.material.emissive.setHex(0).lerp(tmpC.setHex(DEEP),Math.max(0,1-k*2.2)*.8)});
    // ember dust devils whirl at a few fissure tips
    const devils=cracks.filter((_,i)=>i%2===0).slice(0,CRACKS).filter((_,i)=>i%3===0);
    ticks.push((t,dt)=>{if(t<.35||t>1.9)return;for(const [i,cr] of devils.entries()){const a=t*14+i*2.1,h=((t*2.2+i*.37)%1)*1.4,r=.18+h*.25;
      if(Math.random()<dt*40)puff(ctr.clone().add(cr.tip).add(new V(Math.cos(a)*r,.1+h,Math.sin(a)*r)),Math.random()<.65?EMBER:GALE,{n:1,spd:.25,up:1.2,life:.4,size:.07})}});
    area({pos:ctr,r:0,life:LINGER,every:9,obj:D,onUpdate:(a,dt)=>{for(const f of ticks)f(a.t,dt);
      if(a.t>=LINGER-.02)for(const cr of cracks)cr.m.geometry.dispose()}});
  }

  CAST[KEY]=function(o){
    const c=countsOf(KEY),at=o.at.clone(),dir=o.dir.clone();
    windup({at,dir});
    later(WU,()=>launch({at,dir},c));
  };
})();
