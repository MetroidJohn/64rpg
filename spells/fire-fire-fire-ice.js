// Molten Comet (Fire + Fire + Fire + Ice)
// Look: ice chips spiral into the staff and freeze into a faceted blue-white comet nucleus. Three
// shooting stars dive out of the sky behind the wizard on curving paths and smash into it one
// after another, each with a ring flash, wrapping it in a roaring molten coma (wind-up).
// The comet streaks low across the battlefield: the frozen nucleus tumbles inside a layered,
// flickering teardrop of flame, a long curving dust tail of molten clots droops and sways behind
// it, a straight pale-blue ion tail glitters with frost, and lava drips fall from it and splat on
// the ground as glowing spatters that cool to black glass rimmed with frost (travel).
// At its mark it dives into the ground: a white flash, a fountain of molten droplets, a lava wave
// rolls out to the edge of the blast, and the nucleus shatters into eight long ice shards that
// cartwheel out and plant themselves at the rim, leaning outward like a crown of frozen spokes.
// The dust tail, left behind, rains down along the flight line in a string of falling embers
// (impact). An eight-pointed star of comet glass is left in the ground, glowing molten orange
// and cooling to black while frost creeps along its edges; a molten heart pulses in the middle
// under a rising smoke plume, and the ice spokes slowly melt away in steam (linger). Burned
// creatures are circled by a tiny comet, an ice mote with a flame tail, while they burn or are slowed.
// Gameplay matches the shared engine's fire orb (4 elements): speed 9, size 0.48, life 2.4,
// blast radius 2.6, damage 44*(1-d/4.16), burn 4.5 s, slow 3 s. Timing tweaks only: a 0.55 s
// wind-up before the comet flies, and the blast lands 0.1 s after the comet ends (the dive).
(function(){
  const KEY='fire+fire+fire+ice';
  const MAG=0xff5a14,HOT=0xffb040,WHITE=0xfff6e8,RED=0xc4260c,DEEP=0x7a1406,ICE=0x8fe3ff,ICEW=0xdff8ff,ION=0x6cc4ff,GLASS=0x17121a,SMOKE=0x3c3438,STEAM=0xe4ecf0;
  const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
  const ARC=.9,R=2.6,DMG=44,SPEED=9,SIZE=.48,LIFE=2.4,WU=.55,DIVE=.1,SPOKES=8,TAIL=22;
  const UP=new V(0,1,0);

  // a teardrop of flame: a cone whose tip trails back along -z, capped in front by a ball
  function tearGeo(r,L){return flat(new THREE.ConeGeometry(r,L,6,1,true).translate(0,L/2,0).rotateX(-Math.PI/2))}
  const nucGeo=flat(new THREE.IcosahedronGeometry(.2,0)),capGeo=new THREE.IcosahedronGeometry(1,0),
    tearIn=tearGeo(.24,.9),tearMid=tearGeo(.36,1.5),tearOut=tearGeo(.5,2.1),ionGeo=tearGeo(.12,2.8),
    headGeo=new THREE.IcosahedronGeometry(.11,0),chipGeo=new THREE.OctahedronGeometry(.07,0),segGeo=flat(new THREE.IcosahedronGeometry(.16,0)),
    dropGeo=new THREE.OctahedronGeometry(.06,0),spatGeo=new THREE.CircleGeometry(.2,6).rotateX(-Math.PI/2),
    spatRing=new THREE.RingGeometry(.19,.26,6).rotateX(-Math.PI/2),flareGeo=new THREE.RingGeometry(.3,.42,8),
    waveGeo=new THREE.TorusGeometry(1,.13,4,20).rotateX(Math.PI/2),flashGeo=new THREE.IcosahedronGeometry(.7,0),
    spokeGeo=flat(new THREE.ConeGeometry(.13,1,4).translate(0,.5,0)),lumpGeo=flat(new THREE.IcosahedronGeometry(.28,0)),
    heartGeo=flat(new THREE.IcosahedronGeometry(.3,0)),shadowGeo=new THREE.CircleGeometry(.5,6).rotateX(-Math.PI/2);
  // an eight-pointed star; point i sits at world angle i*TAU/8 once laid flat
  const star=(()=>{const s=new THREE.Shape();for(let i=0;i<SPOKES*2;i++){const a=-i*Math.PI/SPOKES,r=i%2?.34:1;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(r,0)}
    return new THREE.ShapeGeometry(s).rotateX(-Math.PI/2)})();

  // one runner per cast drives every custom piece; areas don't hold up the turn
  function runner(life){
    // every piece lives under one group held by an area, so a battle's end clears them all
    const list=[],root=new THREE.Group();
    area({pos:new V(),r:0,life,every:99,obj:root,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){root.remove(f.m);list.splice(i,1)}}
    }});
    return (m,lifeS,tick)=>{root.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  const glowMat=(c,op=1)=>basic(c,{...add,opacity:op});
  function iceMat(c=ICE,e=0x24506a){const m=new THREE.MeshLambertMaterial({color:c});m.emissive=new THREE.Color(e);return m}
  // a thrown bit that falls under gravity; land(pos) runs when it reaches the ground
  function toss(fx,m,pos,vel,land,life=1.6,spin=8){
    m.position.copy(pos);const sp=new V(rnd(-spin,spin),rnd(-spin,spin),rnd(-spin,spin));
    fx(m,life,(f,dt)=>{vel.y-=11*dt;m.position.addScaledVector(vel,dt);m.rotation.x+=sp.x*dt;m.rotation.y+=sp.y*dt;m.rotation.z+=sp.z*dt;
      if(m.position.y<.06&&vel.y<0){m.position.y=.06;return land?land(m.position.clone(),f):false}});
  }
  // a molten splat on the ground that cools to black glass with a frost rim
  const hotC=new THREE.Color(HOT),redC=new THREE.Color(RED),glassC=new THREE.Color(GLASS);
  function spatter(fx,pos,s=1,life=2.6){
    const g=new THREE.Group(),d=new THREE.Mesh(spatGeo,basic(HOT,{transparent:true,depthWrite:false,opacity:.95})),rim=new THREE.Mesh(spatRing,basic(ICEW,{transparent:true,depthWrite:false,opacity:0}));
    g.add(d,rim);g.position.set(pos.x,.035+Math.random()*.01,pos.z);g.rotation.y=rnd(0,TAU);g.scale.setScalar(.2*s);
    fx(g,life,f=>{const k=f.t/life,c=Math.min(1,f.t/(life*.55));g.scale.setScalar(s*Math.min(1,.2+f.t*9));
      d.material.color.copy(c<.5?hotC.clone().lerp(redC,c*2):redC.clone().lerp(glassC,c*2-1));
      const fade=k>.75?1-(k-.75)/.25:1;d.material.opacity=.95*fade;rim.material.opacity=Math.max(0,(c-.5)*1.6)*fade});
  }
  function smoke(fx,pos,vel,life=1.6,s0=.4,s1=1.5,col=SMOKE,op=.7){
    const m=new THREE.Mesh(lumpGeo,new THREE.MeshLambertMaterial({color:col,transparent:true,depthWrite:false,opacity:op}));
    m.position.copy(pos);m.rotation.set(rnd(0,3),rnd(0,3),0);const spin=rnd(-2,2);
    fx(m,life,(f,dt)=>{const k=f.t/life;m.position.addScaledVector(vel,dt);vel.multiplyScalar(1-dt*.8);m.scale.setScalar(s0+(s1-s0)*Math.sqrt(k));
      m.material.opacity=op*Math.min(1,f.t*8)*(1-k);m.rotation.y+=spin*dt});
  }

  // the comet: ice nucleus inside a three-layer molten coma, plus a pale ion tail
  function makeComet(){
    const g=new THREE.Group(),nuc=new THREE.Mesh(nucGeo,iceMat(ICEW,0x3a7090));nuc.scale.set(1,1.2,1);
    const coma=new THREE.Group(),layers=[[tearOut,capGeo,.5,RED,.42],[tearMid,capGeo,.36,MAG,.45],[tearIn,capGeo,.24,HOT,.5]].map(([t,c,r,col,op])=>{
      const l=new THREE.Group(),m=glowMat(col,op);l.add(new THREE.Mesh(t,m));const cap=new THREE.Mesh(c,m);cap.scale.setScalar(r);l.add(cap);coma.add(l);return l});
    const ion=new THREE.Mesh(ionGeo,glowMat(ION,.55));ion.position.y=.12;
    g.add(nuc,coma,ion);g.userData={nuc,coma,layers,ion};coma.scale.setScalar(0);ion.scale.setScalar(0);
    return g;
  }

  // how long the comet will fly before it meets something (or runs out), so the arc lands on time
  function flightTime(at,dir){
    let best=LIFE;
    for(const g of alive()){const v=g.pos.clone().sub(at).setY(0),along=v.dot(dir);if(along<0)continue;
      const lat=v.addScaledVector(dir,-along).length(),reach=SIZE+g.r+.15;
      if(lat<reach){const t=(along-Math.sqrt(reach*reach-lat*lat))/SPEED;if(t<best)best=Math.max(.05,t)}}
    return best;
  }

  CAST[KEY]=function(o){
    const fx=runner(10),at=o.at.clone(),dir=o.dir.clone(),side=new V(dir.z,0,-dir.x);
    sfx('windup');sfx('ice');
    const cm=makeComet(),u=cm.userData;cm.position.copy(at);cm.lookAt(at.clone().add(dir));u.nuc.scale.setScalar(.01);
    // the comet keeps one runner entry for its whole life; each phase swaps in its own tick
    let mt=0;fx(cm,9.8,(f,dt)=>{mt+=dt;return u.tick(mt,dt)});
    u.phase=fn=>{mt=0;u.tick=fn};
    let hits=0,shake=0;
    u.phase((t,dt)=>{
      const n=Math.min(1,Math.max(0,(t-.12)/.12));u.nuc.scale.set(n,1.2*n,n);u.nuc.rotation.y+=dt*4;u.nuc.rotation.x+=dt*2.5;
      const c=hits/3+.06*Math.sin(t*40);u.coma.scale.setScalar(Math.max(.001,c));u.coma.rotation.z+=dt*6;
      u.layers.forEach((l,i)=>l.scale.z=1+.25*Math.sin(t*30+i*2));
      if(hits)lightAt(at,HOT,1+hits);
    });
    // 1) ice chips spiral into the staff and freeze into the nucleus
    for(let i=0;i<6;i++){const ch=new THREE.Mesh(chipGeo,iceMat(i%2?ICE:ICEW)),a0=i*TAU/6,r0=1.1;
      fx(ch,.24,f=>{const k=f.t/.24,a=a0+k*3,r=r0*(1-k*k);ch.position.copy(at).add(new V(Math.cos(a)*r,(1-k)*.4*Math.sin(a0*3),Math.sin(a)*r));ch.rotation.y+=.3;
        if(f.t+.02>=.24)puff(at,ICEW,{n:2,spd:.8,life:.25,size:.06})})}
    // three shooting stars dive out of the sky behind the wizard and smash into it
    [.27,.37,.47].forEach((tArr,i)=>{
      const src=at.clone().addScaledVector(dir,-rnd(2.2,3)).addScaledVector(side,(i-1)*2.4).add(new V(0,rnd(4.2,5),0)),
        mid=src.clone().lerp(at,.5).addScaledVector(side,(i-1)*1.2).add(new V(0,.8,0)),t0=tArr-.24;
      later(t0,()=>{const h=new THREE.Mesh(headGeo,glowMat(WHITE)),hg=new THREE.Mesh(headGeo,glowMat(MAG,.8));hg.scale.setScalar(2.2);h.add(hg);
        fx(h,.24,f=>{const k=Math.min(1,f.t/.24),a=src.clone().lerp(mid,k),b=mid.clone().lerp(at,k);h.position.copy(a.lerp(b,k));
          puff(h.position,Math.random()<.5?HOT:MAG,{n:2,spd:.3,life:.3,size:.09})})});
      later(tArr,()=>{hits=i+1;sfx('fire');B.shake=Math.max(B.shake||0,.08+.05*i);burst(at,i===2?WHITE:HOT,10,3.5,.1);
        const ring=new THREE.Mesh(flareGeo,glowMat(i%2?ICEW:HOT));ring.position.copy(at);ring.lookAt(at.clone().add(dir));
        fx(ring,.25,f=>{const k=f.t/.25;ring.scale.setScalar(1+k*2.6);ring.material.opacity=1-k})});
    });
    later(WU,()=>launch(o,fx,cm,dir,side));
  };

  // 2) travel: the comet streaks low along the aim line, trailing a molten dust tail and an ion tail
  function launch(o,fx,cm,dir,side){
    const u=cm.userData;sfx('fire');sfx('boom');lightAt(o.at,HOT,4);B.shake=Math.max(B.shake||0,.2);
    const hist=[],segs=[];
    for(let i=0;i<TAIL;i++){const k=i/TAIL,m=new THREE.Mesh(segGeo,glowMat(k<.3?HOT:k<.65?MAG:RED,.9*(1-k*.8)));m.scale.setScalar((1.3-k)*1.1);m.visible=false;m.rotation.set(rnd(0,3),rnd(0,3),0);
      const s={m,i,vel:null};segs.push(s);fx(m,9,(f,dt)=>tailTick(s,f,dt))}
    let falling=false,landed=0;
    function tailTick(s,f,dt){
      if(!falling){const h=hist[Math.min(hist.length-1,s.i+1)];if(!h)return;s.m.visible=true;
        const sway=Math.sin(f.t*7-s.i*.5)*.025*s.i;s.m.position.copy(h).addScaledVector(side,sway).add(new V(0,-.0015*s.i*s.i,0));s.m.rotation.x+=dt*4;return}
      // the tail rains down along the flight line once the head is gone
      if(!s.m.visible)return false;
      if(!s.vel)s.vel=dir.clone().multiplyScalar(rnd(1.5,3)*(1-s.i/TAIL)).add(new V(rnd(-.4,.4),rnd(0,1),rnd(-.4,.4)));
      s.vel.y-=11*dt;s.m.position.addScaledVector(s.vel,dt);s.m.scale.multiplyScalar(1-dt*.8);
      if(s.m.position.y<.08){if(s.i%2===0)spatter(fx,s.m.position,rnd(.6,1),rnd(2,2.8));if(s.i%5===0)smoke(fx,s.m.position.clone().setY(.2),new V(0,.8,0),1,.2,.8);return false}
    }
    const shadow=new THREE.Group(),sd=new THREE.Mesh(shadowGeo,basic(0x000000,{transparent:true,opacity:.3,depthWrite:false})),sg=new THREE.Mesh(spatRing,glowMat(MAG,.5));
    sg.scale.setScalar(2.4);shadow.add(sd,sg);const shF=fx(shadow,LIFE+1,()=>{});
    let da=0,ended=false;const T=flightTime(o.at,dir);
    const pr=proj({pos:o.at,dir,speed:SPEED,size:SIZE,color:MAG,core:WHITE,life:LIFE,
      update:(p,dt)=>{
        p.m.visible=false;const q=p.m.position,k=Math.min(1,p.t/LIFE);
        const a=Math.min(1,p.t/T),y=q.y-.35*a+ARC*4*a*(1-a);
        // nose follows the arc: slightly up on the way out, down on the way in
        cm.position.set(q.x,y+.05*Math.sin(p.t*14),q.z);cm.lookAt(cm.position.clone().add(dir).add(new V(0,ARC*4*(1-2*a)/(T*SPEED),0)));
        hist.unshift(cm.position.clone());if(hist.length>TAIL+2)hist.pop();
        shadow.position.set(q.x,.04,q.z);sd.material.opacity=.3+.1*Math.sin(p.t*30);
        lightAt(cm.position,HOT,2.4);
        if(Math.random()<.8)puff(cm.position.clone().addScaledVector(dir,-.3),Math.random()<.5?HOT:MAG,{n:1,spd:.7,life:.35,size:.12});
        if(Math.random()<.6)puff(cm.position.clone().addScaledVector(dir,-rnd(.5,2.2)).add(new V(0,.12,0)),Math.random()<.5?ICEW:ION,{n:1,spd:.25,life:.4,size:.05});
        if((da+=dt)>.07){da=0;const d=new THREE.Mesh(dropGeo,glowMat(Math.random()<.5?HOT:MAG));d.scale.set(1,2,1);
          toss(fx,d,cm.position.clone().addScaledVector(dir,-rnd(.2,.8)).add(new V(rnd(-.2,.2),-.2,rnd(-.2,.2))),dir.clone().multiplyScalar(rnd(1,2.5)).add(new V(0,rnd(-.5,.4),0)),
            pos=>{spatter(fx,pos,rnd(.7,1.1));puff(pos.clone().setY(.15),STEAM,{n:1,spd:.3,up:1.4,life:.4,size:.06});return false})}
      },
      onHit:()=>{},
      onEnd:p=>{
        if(ended)return;ended=true;shF.life=0;
        const y0=cm.position.y,gp=new V(cm.position.x,0,cm.position.z);
        u.phase(t=>{const k=Math.min(1,t/DIVE);cm.position.y=y0*(1-k)+.2*k;cm.lookAt(cm.position.clone().add(dir).add(new V(0,-1.2,0)))});
        later(DIVE,()=>{falling=true;impact(fx,gp,cm,dir)});
      }});
    u.phase((t,dt)=>{u.coma.scale.setScalar(1+.07*Math.sin(t*36));u.coma.rotation.z+=dt*9;u.layers.forEach((l,i)=>l.scale.z=1.15+.35*Math.sin(t*28+i*2.1));
      u.ion.scale.set(1,1,Math.min(1,t*3)*(1+.1*Math.sin(t*20)));u.ion.scale.x=u.ion.scale.y=Math.min(1,t*3);
      u.nuc.rotation.x+=dt*7;u.nuc.rotation.y+=dt*5});
  }

  // 3) impact: flash, molten fountain, lava wave, the nucleus shatters into a crown of ice spokes
  function impact(fx,gp,cm,dir){
    const c=countsOf(KEY),p=gp.clone().setY(.4);
    sfx('boom');sfx('fire');sfx('ice');lightAt(p,WHITE,8);B.shake=Math.max(B.shake||0,.5);
    burst(p,WHITE,16,6,.2);burst(p,MAG,22,7,.22);burst(p,ICEW,14,6,.14);
    for(const g of alive()){const d=g.pos.distanceTo(gp);if(d<R)applyFX(g,DMG*(1-d/(R*1.6)),c,EL.fire.css)}
    // the comet itself is gone
    cm.userData.phase(()=>false);
    const fl=new THREE.Mesh(flashGeo,glowMat(WHITE));fl.position.copy(p);
    fx(fl,.24,f=>{const k=f.t/.24;fl.scale.setScalar(.8+k*1.8);fl.material.opacity=.9*(1-k)*(1-k)});
    const fl2=new THREE.Mesh(flashGeo,glowMat(ION,.8));fl2.position.copy(p);
    fx(fl2,.22,f=>{const k=f.t/.22;fl2.scale.setScalar(.6+k*2);fl2.material.opacity=.8*(1-k)});
    // a lava wave rolls out to the edge of the blast, a darker one behind it
    [[MAG,0,.5],[DEEP,.08,.6]].forEach(([col,d0,life])=>later(d0,()=>{const w=new THREE.Mesh(waveGeo,glowMat(col));w.position.copy(gp).setY(.1);
      fx(w,life,f=>{const k=f.t/life,e=1-Math.pow(1-k,2);w.scale.set(.3+e*(R-.3),1+1.5*(1-k),.3+e*(R-.3));w.material.opacity=1-k*k;
        if(Math.random()<.5){const a=rnd(0,TAU),r=.3+e*(R-.3);puff(gp.clone().add(new V(Math.cos(a)*r,.15,Math.sin(a)*r)),HOT,{n:1,spd:.6,up:1.5,life:.35,size:.09})}})}));
    // a fountain of molten droplets falls back around the crater
    for(let i=0;i<22;i++){const a=rnd(0,TAU),out=rnd(.6,2.6),d=new THREE.Mesh(dropGeo,glowMat(i%3?MAG:HOT));d.scale.setScalar(rnd(1.2,2));
      toss(fx,d,p.clone(),new V(Math.cos(a)*out,rnd(5,8),Math.sin(a)*out),pos=>{if(i%2)spatter(fx,pos,rnd(.8,1.3),rnd(2.6,3.4));else burst(pos,HOT,4,1.5,.06);return false},2)}
    // the nucleus shatters: eight ice spokes cartwheel out and plant at the rim, leaning outward
    for(let i=0;i<SPOKES;i++){const a=i*TAU/SPOKES,dist=R*rnd(.82,.95),fl=rnd(.34,.44),v=new V(Math.cos(a)*dist/fl,11*fl/2,Math.sin(a)*dist/fl),h=rnd(.9,1.4);
      const sh=new THREE.Mesh(spokeGeo,iceMat(i%2?ICE:ICEW));sh.scale.set(1,h*.7,1);
      toss(fx,sh,p.clone(),v,pos=>{burst(pos,ICEW,8,2.5,.08);sfx(i%3?'ice':'fizz');plantSpoke(fx,gp,a,pos,h,i);return false},1.2,12)}
    later(.12,()=>sfx('ice'));
    // 4) linger: the star of comet glass, frost creeping along its edges
    const frostS=new THREE.Mesh(star,basic(ICEW,{transparent:true,depthWrite:false,opacity:0})),glassS=new THREE.Mesh(star,basic(HOT,{transparent:true,depthWrite:false,opacity:.95})),
      glowS=new THREE.Mesh(star,glowMat(MAG,.8));
    frostS.position.copy(gp).setY(.03);glassS.position.copy(gp).setY(.04);glowS.position.copy(gp).setY(.05);
    const S=R*.92,L=5.6;
    fx(frostS,L,f=>{const k=Math.max(0,Math.min(1,(f.t-1.2)/2));frostS.scale.setScalar(S*Math.min(1,f.t/.2)*1.06);frostS.material.opacity=.9*k*(f.t>L-.8?(L-f.t)/.8:1)});
    fx(glassS,L,f=>{const sp=Math.min(1,f.t/.2),c2=Math.min(1,f.t/3.6);glassS.scale.setScalar(S*sp);
      glassS.material.color.copy(c2<.35?hotC.clone().lerp(redC,c2/.35):redC.clone().lerp(glassC,(c2-.35)/.65));glassS.material.opacity=.95*(f.t>L-.8?(L-f.t)/.8:1)});
    fx(glowS,3.2,f=>{const k=f.t/3.2;glowS.scale.setScalar(S*Math.min(1,f.t/.2)*(.98-.4*k));glowS.material.opacity=.8*(1-k)*(1+.2*Math.sin(f.t*12))});
    // a molten heart pulses in the middle under a rising smoke plume
    const heart=new THREE.Group(),hr=new THREE.Mesh(heartGeo,lam(GLASS)),hg=new THREE.Mesh(heartGeo,glowMat(HOT));hg.scale.setScalar(1.08);heart.add(hr,hg);
    heart.position.copy(gp).setY(.05);heart.rotation.set(rnd(0,3),rnd(0,3),0);
    fx(heart,L,f=>{const k=f.t/L;hg.material.opacity=Math.max(0,1-k*1.4)*(.7+.3*Math.sin(f.t*9));heart.scale.setScalar(Math.min(1,f.t*6)*(f.t>L-.5?(L-f.t)/.5:1));
      if(Math.random()<.25*(1-k))puff(heart.position.clone().setY(.3),Math.random()<.5?HOT:MAG,{n:1,spd:.3,up:2,life:.5,size:.07})});
    fx(new THREE.Group(),3.4,f=>{if(Math.random()<.2*(1-f.t/3.4)+.03)smoke(fx,gp.clone().add(new V(rnd(-.3,.3),.4,rnd(-.3,.3))),new V(rnd(-.15,.15),rnd(1.1,1.6),rnd(-.15,.15)),rnd(1.6,2.2),.35,1.7,SMOKE,.65)});
    // burned creatures are circled by a tiny comet while they burn or are slowed
    for(const g of alive()){if(g.dead||g.pos.distanceTo(gp)>=R)continue;
      const mc=new THREE.Group(),n=new THREE.Mesh(chipGeo,iceMat(ICEW,0x3a7090)),tl=new THREE.Mesh(tearIn,glowMat(MAG,.85));n.scale.setScalar(1.4);tl.scale.setScalar(.45);mc.add(n,tl);
      const a0=rnd(0,TAU);let acc=0;
      fx(mc,6,(f,dt)=>{if(g.dead||(g.burn<=0&&g.slow<=0))return false;
        const a=a0+f.t*4.2,r=(g.r||.5)+.35,y=(g.hy||.7)+.15*Math.sin(f.t*3);mc.position.set(g.pos.x+Math.cos(a)*r,y,g.pos.z+Math.sin(a)*r);
        mc.lookAt(mc.position.clone().add(new V(-Math.sin(a),0,Math.cos(a))));n.rotation.x+=dt*6;tl.scale.z=.45*(1+.3*Math.sin(f.t*30));
        if((acc+=dt)>.1){acc=0;puff(mc.position,Math.random()<.6?HOT:ICEW,{n:1,spd:.2,life:.35,size:.05})}})}
  }
  // a planted ice spoke at the rim: leans outward, smoulders a little, then melts away in steam
  function plantSpoke(fx,gp,a,pos,h,i){
    const s=new THREE.Mesh(spokeGeo,iceMat(i%2?ICE:ICEW,0x2a5a78)),out=new V(Math.cos(a),0,Math.sin(a));
    s.position.set(pos.x,-.12,pos.z);s.lookAt(s.position.clone().add(out));s.rotateX(rnd(.4,.65));s.rotateY(rnd(0,TAU));
    const L=4.8+i*.05;let acc=0;
    fx(s,L,(f,dt)=>{const up=Math.min(1,f.t/.08),melt=Math.max(0,(f.t-3.2)/(L-3.2));s.scale.set(1+.3*(1-up)-.5*melt,h*(.7+.3*up)*(1-melt*.9),1+.3*(1-up)-.5*melt);
      if(melt>0&&(acc+=dt)>.18){acc=0;puff(s.position.clone().setY(.2+h*.4*(1-melt)),STEAM,{n:1,spd:.25,up:1.6,life:.6,size:.08})}});
    // its landing makes a small frosted dent
    spatter(fx,pos,.8,3.2);
  }
})();
