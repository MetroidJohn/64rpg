// Whiteout (Ice + Wind + Wind)
// Look: two pale green wind ribbons braid round the staff gem while a big six-armed snowflake glyph
// stands up out of the ground in front of the wizard and spins faster and faster, until a gust from
// the staff blows it apart into a spray of flakes (wind-up).
// The flakes whip round into a squall wheel: a low, wide bank of white snow billows (a wide skirt with a crest on top) that churns round
// and round as it rolls forward, so thick you can barely see through it. Inside it, sideways sheets of
// driven snow race round in rings at different heights, four pale green wind scythes skim round its rim
// at knee height, and it lays a trail of white snow with wind-carved ripples across the grass (travel).
// No funnel and no cloud overhead: it is a ground-hugging snow squall, not a tornado or a storm cloud.
// A creature caught in it is pelted by a burst of horizontal snow streaks, a small drift piles up
// against its windward side and grows with each gust, and frost flakes cling to it (impact).
// When it runs out the wheel stops dead: the billows slump outwards into a flat rolling ring of snow
// fog, a last flurry settles out of the air, and it leaves a snowfield with sharp wind-carved
// ridges (sastrugi) that slowly sink and melt away (linger).
// Gameplay is unchanged from the shared engine (roaming vortex): speed 3.2, 4.8 s, every 0.4 s creatures
// within 2.5 take 5.1 damage and are slowed 3 s (applyFX with ice 1, wind 2). Only change: a 0.4 s
// wind-up before it sets off.
(function(){
  const SNOW=0xf4faff,FROST=0xcfeeff,ICE=0x8fe3ff,DEEP=0x6f9cc4,GALE=0x9cffb0,GALE_HI=0xe0ffe8;
  const add=o=>({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,...o});
  const UP=new V(0,1,0),clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-Math.pow(1-clamp(x),3);
  const KEY='ice+wind+wind',WIND=.4,SPEED=3.2,LIFE=4.8,EVERY=.4,REACH=1.9+.3*2;
  const C={fire:0,ice:1,lightning:0,wind:2},DMG=3.2*1.6;
  const BILLOWS=28,STREAKS=36,SCYTHES=4;

  let A=null;
  function assets(){
    if(A)return A;
    // the snowflake glyph: six arms with side barbs, built from thin boxes
    const flakeG=(()=>{const geos=[];
      for(let i=0;i<6;i++){const a=i*TAU/6;
        const arm=new THREE.BoxGeometry(.11,1.25,.05).translate(0,.62,0);
        const b1=new THREE.BoxGeometry(.08,.42,.05).translate(0,.21,0).rotateZ(.75).translate(0,.62,0);
        const b2=new THREE.BoxGeometry(.08,.42,.05).translate(0,.21,0).rotateZ(-.75).translate(0,.62,0);
        const b3=new THREE.BoxGeometry(.07,.26,.05).translate(0,.13,0).rotateZ(.8).translate(0,.98,0);
        const b4=new THREE.BoxGeometry(.07,.26,.05).translate(0,.13,0).rotateZ(-.8).translate(0,.98,0);
        [arm,b1,b2,b3,b4].forEach(g=>{g.rotateZ(a);geos.push(g.toNonIndexed())})}
      geos.push(new THREE.CylinderGeometry(.24,.24,.06,6).rotateX(Math.PI/2).toNonIndexed());
      let n=0;geos.forEach(g=>n+=g.attributes.position.count);
      const pos=new Float32Array(n*3);let o=0;geos.forEach(g=>{pos.set(g.attributes.position.array,o);o+=g.attributes.position.array.length});
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.computeVertexNormals();return g})();
    // snowfield: white with wind-carved ripple lines, soft edge
    const fieldT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);
      const gr=x.createRadialGradient(32,32,6,32,32,31);gr.addColorStop(0,'rgba(246,251,255,.95)');gr.addColorStop(.7,'rgba(236,246,255,.85)');gr.addColorStop(1,'rgba(236,246,255,0)');
      x.fillStyle=gr;x.fillRect(0,0,s,s);
      x.strokeStyle='rgba(150,190,225,.75)';x.lineWidth=1.5;
      for(let r=0;r<7;r++){const y=8+r*8;x.beginPath();for(let k=0;k<=16;k++){const xx=2+k*3.75;x[k?'lineTo':'moveTo'](xx,y+Math.sin(k*.9+r*1.7)*2.2)}x.stroke()}
      x.fillStyle='#ffffff';for(let i=0;i<40;i++)x.fillRect(Math.random()*s|0,Math.random()*s|0,1,1)});
    // trail stamp: a short patch of snow with ripples
    const trailT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);
      const gr=x.createRadialGradient(16,16,3,16,16,15);gr.addColorStop(0,'rgba(245,250,255,.9)');gr.addColorStop(1,'rgba(245,250,255,0)');
      x.fillStyle=gr;x.fillRect(0,0,s,s);x.strokeStyle='rgba(140,180,220,.7)';x.lineWidth=1;
      for(let r=0;r<4;r++){const y=7+r*6;x.beginPath();x.moveTo(4,y);x.quadraticCurveTo(16,y+(r%2?3:-3),28,y);x.stroke()}});
    // wind scythe: a flat crescent
    const scytheG=new THREE.RingGeometry(.5,.8,10,1,0,2.1).rotateX(-Math.PI/2);
    A={flakeG,fieldT,trailT,scytheG,
      lumpG:flat(new THREE.IcosahedronGeometry(1,0)),
      streakG:new THREE.BoxGeometry(.08,.06,1),
      ribbonG:new THREE.BoxGeometry(.05,.05,.32),
      chipG:flat(new THREE.OctahedronGeometry(.06,0)),
      driftG:flat(new THREE.ConeGeometry(.5,.5,4,1).rotateY(Math.PI/4)),
      ridgeG:flat(new THREE.ConeGeometry(.5,.5,3,1)),
      ringG:new THREE.RingGeometry(.8,1,16).rotateX(-Math.PI/2),
      decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
    return A;
  }
  const snowMat=(op,col=SNOW,em=0x6a7a90)=>new THREE.MeshLambertMaterial({color:col,emissive:em,transparent:true,opacity:op,depthWrite:false});

  // one area drives all the loose bits of a cast (never holds up the turn)
  function runner(life){
    const list=[];
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt,f.t/f.life)===false){scene.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>scene.remove(f.m));
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);tick(f,0,0);return f};
  }
  // a tumbling chip of snow (normal blending, so it reads white on the bright grass)
  function chip(fx,pos,vel,o={}){
    const {life=.6,size=1,g=2,col=SNOW}=o;
    const m=new THREE.Mesh(assets().chipG,new THREE.MeshLambertMaterial({color:col,emissive:0x8090a0,transparent:true}));
    m.position.copy(pos);const v=vel.clone(),s=size*rnd(.7,1.3);
    return fx(m,life*rnd(.8,1.2),(f,dt,k)=>{v.y-=g*dt;m.position.addScaledVector(v,dt);if(m.position.y<.04){m.position.y=.04;v.set(0,0,0)}
      m.rotation.x+=dt*8;m.rotation.z+=dt*6;m.scale.setScalar(s*(1-k*k));m.material.opacity=1-k*k});
  }

  CAST[KEY]=function(o){
    const S=assets(),fx=runner(WIND+LIFE+4),dir=o.dir.clone().setY(0).normalize();
    const side=new V().crossVectors(dir,UP).normalize();
    const glyphAt=o.at.clone().addScaledVector(dir,1.2).setY(0);
    sfx('windup');sfx('wind');

    /* 1) wind-up: wind ribbons braid round the staff gem, a snowflake glyph stands up and spins */
    for(let i=0;i<2;i++)for(let j=0;j<5;j++){
      const m=new THREE.Mesh(S.ribbonG,basic(j%2?GALE_HI:GALE,add({opacity:.9})));
      fx(m,WIND+.05,(f,dt,k)=>{const a=k*14+i*Math.PI+j*.35,r=.5*(1-k*.7);
        m.position.set(o.at.x+Math.cos(a)*r,o.at.y+.1+Math.sin(a*2)*.12+(j-2)*.04,o.at.z+Math.sin(a)*r);
        m.lookAt(o.at.x+Math.cos(a+.5)*r,m.position.y,o.at.z+Math.sin(a+.5)*r);m.material.opacity=.9*(1-k*.4)})}
    const glyph=new THREE.Mesh(S.flakeG,new THREE.MeshLambertMaterial({color:FROST,emissive:0x4a88b8,transparent:true,side:THREE.DoubleSide}));
    const glow=new THREE.Mesh(S.flakeG,basic(ICE,add({opacity:.4})));glow.scale.setScalar(1.15);glyph.add(glow);
    let spin=0;
    fx(glyph,WIND,(f,dt,k)=>{const e=ease(k*1.6);spin+=dt*(3+k*k*30);
      glyph.position.copy(glyphAt).setY(.15+1.05*e);glyph.scale.setScalar(.15+.85*e);
      glyph.lookAt(glyph.position.clone().add(dir));glyph.rotateZ(spin);
      if(Math.random()<dt*30){const a=rnd(0,TAU);puff(glyphAt.clone().add(new V(Math.cos(a)*1.2,.05,Math.sin(a)*1.2)),FROST,{n:1,spd:.4,up:1.4,life:.4,size:.05})}});

    later(WIND,()=>{
      sfx('ice');sfx('whoosh');lightAt(glyphAt.clone().setY(1),0xdff4ff,2.5);
      // the glyph is blown apart into a spray of flakes that streams forward
      for(let i=0;i<22;i++){const a=i*TAU/22,r=rnd(.2,1.1),pos=glyphAt.clone().addScaledVector(side,Math.cos(a)*r).setY(1.2+Math.sin(a)*r);
        chip(fx,pos,dir.clone().multiplyScalar(rnd(3,5.5)).addScaledVector(side,rnd(-1.5,1.5)).setY(rnd(-.4,1)),{life:.6,size:1.3,g:1.5,col:i%3?SNOW:FROST})}
      burst(glyphAt.clone().setY(1.2),ICE,10,3,.08);

      /* 2) the squall wheel */
      const wheel=new THREE.Group();wheel.position.y=-.9;   // proj rides at y .9, the wheel sits on the ground
      const churn=new THREE.Group();wheel.add(churn);
      const billows=[];
      // three rings of billows: a wide skirt on the ground, a crest above it, a thin churn inside
      const rows=[{n:14,r:[1.8,2.25],y:[.35,.8],s:[.5,.68],op:.74,col:SNOW,a0:0},{n:8,r:[1.45,1.7],y:[1.15,1.4],s:[.4,.5],op:.68,col:SNOW,a0:.2},{n:6,r:[.6,1],y:[.8,1.2],s:[.38,.5],op:.45,col:FROST,a0:.5}];
      rows.forEach(R=>{for(let j=0;j<R.n;j++){
        const m=new THREE.Mesh(S.lumpG,snowMat(R.op,R.col));m.rotation.set(rnd(0,3),rnd(0,3),0);
        m.userData={a:j*TAU/R.n+R.a0,r:rnd(...R.r),y:rnd(...R.y),s:rnd(...R.s),ph:rnd(0,TAU)};
        churn.add(m);billows.push(m)}});
      const streaks=[];
      for(let i=0;i<STREAKS;i++){const m=new THREE.Mesh(S.streakG,basic(i%4?SNOW:FROST,{transparent:true,opacity:.9,depthWrite:false}));
        wheel.add(m);streaks.push({m,a:rnd(0,TAU),r:rnd(.4,2.6),y:rnd(.15,1.7),sp:rnd(4.5,7),len:rnd(.6,1.3)})}
      const scythes=[];
      for(let i=0;i<SCYTHES;i++){const m=new THREE.Mesh(S.scytheG,basic(i%2?GALE:GALE_HI,{transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));
        wheel.add(m);scythes.push({m,a:i*TAU/SCYTHES,y:i%2?1.6:.22})}
      const base=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.fieldT,transparent:true,opacity:.75,depthWrite:false}));
      base.position.y=.03;base.scale.setScalar(5.2);wheel.add(base);
      wheel.scale.setScalar(.05);

      let acc=0,stamp=0;
      const p=proj({pos:o.at.clone().setY(.9),dir,speed:SPEED,size:.01,color:0xffffff,life:LIFE,extra:wheel,noHit:1,
        update:(p,dt)=>{
          p.m.rotation.set(0,0,0);const t=p.t,q=p.m.position.clone().setY(0);
          const grow=ease(t/.45);wheel.scale.set(.05+.95*grow,.05+.95*grow,.05+.95*grow);
          churn.rotation.y-=dt*2.2;
          for(const m of billows){const u=m.userData,b=Math.sin(t*3+u.ph);
            m.position.set(Math.cos(u.a)*u.r,u.y+b*.12,Math.sin(u.a)*u.r);
            m.scale.set(u.s*(1.25+.15*b),u.s*(.75-.08*b),u.s*(1.25+.15*b));m.rotation.y+=dt*1.5}
          for(const s of streaks){s.a-=dt*s.sp/Math.max(.6,s.r);
            const x=Math.cos(s.a)*s.r,z=Math.sin(s.a)*s.r;s.m.position.set(x,s.y,z);
            s.m.rotation.set(0,-s.a,0);  // lies along the tangent of its ring
            s.m.scale.set(1,1,s.len*(.7+.3*Math.sin(t*9+s.a*3)))}
          for(const s of scythes){s.a-=dt*5.5;s.m.position.set(0,s.y,0);s.m.rotation.y=s.a;s.m.scale.setScalar(2.6+.15*Math.sin(t*6+s.a));
            s.m.material.opacity=.6+.3*Math.sin(t*7+s.a*2)}
          base.rotation.y-=dt*1.2;
          // loose snow thrown off the rim
          if(Math.random()<dt*22){const a=rnd(0,TAU);
            puff(q.clone().add(new V(Math.cos(a)*2.3,rnd(.2,1.4),Math.sin(a)*2.3)),Math.random()<.5?SNOW:FROST,{n:1,spd:1.2,life:.4,size:.05})}
          // stamp the snow trail
          if((stamp+=dt)>.28&&t<LIFE-.2){stamp=0;const d=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.trailT,transparent:true,depthWrite:false}));
            d.position.copy(q).addScaledVector(side,rnd(-.6,.6)).setY(.021+Math.random()*.004);d.rotation.y=Math.atan2(dir.x,dir.z)+rnd(-.3,.3);const sz=rnd(2.2,2.8);
            fx(d,2.2,(f,dt,k)=>{d.scale.setScalar(sz);d.material.opacity=.85*(1-k*k)})}
          if(t>LIFE-.3)wheel.scale.setScalar(1-.15*(t-(LIFE-.3))/.3);
          // gameplay: same pulse as the shared roaming vortex
          if((acc+=dt)>EVERY){acc=0;let any=false;
            for(const g of alive())if(g.pos.distanceTo(q)<REACH){applyFX(g,DMG,C,EL.ice.css);pelt(fx,q,g);any=true}
            if(any)sfx('ice')}
        },
        onEnd:pt=>settle(fx,p.m,wheel,billows,pt.clone().setY(0),dir,side)});
      p.m.children[0].visible=p.m.children[1].visible=false;
    });
  };

  /* 3) impact: driven snow pelts the creature, a drift piles up on its windward side, flakes cling */
  const drifts=new Map();
  function pelt(fx,q,g){
    const S=assets(),gp=gpos(g),tang=new V(-(g.pos.z-q.z),0,g.pos.x-q.x).normalize();  // wind blows round the wheel
    for(let i=0;i<7;i++){const m=new THREE.Mesh(S.streakG,basic(SNOW,{transparent:true,opacity:.95,depthWrite:false}));
      const off=new V(0,rnd(-.4,.5),0).addScaledVector(tang,-rnd(1,1.8)).add(new V(rnd(-.25,.25),0,rnd(-.25,.25)));
      fx(m,.3,(f,dt,k)=>{m.position.copy(gp).add(off).addScaledVector(tang,k*3);m.lookAt(m.position.clone().add(tang));m.scale.set(1,1,.8);m.material.opacity=.95*(1-k)})}
    for(let i=0;i<4;i++)chip(fx,gp.clone().add(new V(rnd(-.2,.2),rnd(-.2,.3),rnd(-.2,.2))),tang.clone().multiplyScalar(rnd(1.5,2.5)).setY(rnd(.2,1)),{life:.4});
    // the drift: one per creature per cast, grows with every gust
    let d=drifts.get(g);
    if(!d||d.done){const m=new THREE.Mesh(S.driftG,new THREE.MeshLambertMaterial({color:SNOW,emissive:0x5a6a80,transparent:true}));
      d={m,h:0,done:false,side:tang.clone()};drifts.set(g,d);
      fx(m,99,(f,dt)=>{if(g.dead||g.slow<=0||f.t>9){d.h-=dt*.8;if(d.h<=0){d.done=true;return false}}
        m.position.copy(g.pos).setY(0).addScaledVector(d.side,-(g.r||.5)*.9);m.rotation.y=Math.atan2(d.side.x,d.side.z);
        m.scale.set(.55+d.h*.5,Math.max(.01,d.h)*.7,.9+d.h*.4);m.position.y=d.h*.17})}
    d.side=tang.clone();d.h=Math.min(1.2,d.h+.35);
    // frost flakes cling to it for a moment
    const fl=new THREE.Mesh(S.flakeG,basic(FROST,{transparent:true,depthWrite:false,side:THREE.DoubleSide}));const off=new V(rnd(-.3,.3),rnd(.1,.5),rnd(-.3,.3)),rz=rnd(0,TAU);
    fx(fl,.9,(f,dt,k)=>{if(g.dead)return false;fl.position.copy(gpos(g)).add(off);fl.quaternion.copy(camera.quaternion);fl.rotateZ(rz+k);fl.scale.setScalar(.16*Math.min(1,f.t*10));fl.material.opacity=1-k*k});
  }

  /* 4) linger: the wheel stops dead, slumps into a rolling ring of snow fog, leaves a sastrugi snowfield */
  function settle(fx,host,wheel,billows,c,dir,side){
    const S=assets();sfx('wind');sfx('whoosh');lightAt(c.clone().setY(.5),0xe8f6ff,1.6);
    host.updateMatrixWorld(true);
    const lumps=billows.map(m=>{const w=m.getWorldPosition(new V()),sc=m.getWorldScale(new V());
      return {m,w,sc,v:w.clone().sub(c).setY(0).normalize().multiplyScalar(rnd(1.8,2.8))}});
    host.remove(wheel);
    const hold=new THREE.Group();
    lumps.forEach(s=>{s.m.parent.remove(s.m);s.m.position.copy(s.w);s.m.scale.copy(s.sc);hold.add(s.m)});
    fx(hold,1.5,(f,dt,k)=>{lumps.forEach(s=>{s.m.position.addScaledVector(s.v,dt);s.v.multiplyScalar(1-dt*1.6);
      s.m.position.y=Math.max(.18,s.m.position.y-dt*1.2);s.m.scale.x*=1+dt*.5;s.m.scale.z*=1+dt*.5;s.m.scale.y*=1-dt*.6;
      s.m.material.opacity=Math.min(s.m.material.opacity,.75*(1-k))})});
    // rolling ring of snow fog along the ground
    const ring=new THREE.Mesh(S.ringG,basic(SNOW,{transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));ring.position.copy(c).setY(.06);
    fx(ring,.8,(f,dt,k)=>{ring.scale.setScalar(1+k*3.4);ring.material.opacity=.8*(1-k)});
    // a last flurry settles out of the air
    for(let i=0;i<26;i++){const a=rnd(0,TAU),r=rnd(0,2.4);
      chip(fx,c.clone().add(new V(Math.cos(a)*r,rnd(1,2.6),Math.sin(a)*r)),new V(rnd(-.4,.4),rnd(-.6,-.2),rnd(-.4,.4)),{life:1.6,size:.9,g:.3,col:i%3?SNOW:FROST})}
    // the snowfield with wind-carved ridges
    const field=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.fieldT,transparent:true,depthWrite:false}));
    field.position.copy(c).setY(.027);field.rotation.y=Math.atan2(dir.x,dir.z);
    fx(field,3.4,(f,dt,k)=>{field.scale.setScalar(5.4*(.6+.4*ease(f.t/.5)));field.material.opacity=.95*(1-Math.pow(k,3))});
    const ridgeMat=new THREE.MeshLambertMaterial({color:SNOW,emissive:0x5a6a80,transparent:true});
    for(let i=0;i<7;i++){const m=new THREE.Mesh(S.ridgeG,ridgeMat),along=rnd(-1.8,1.8),across=(i-3)*.55+rnd(-.15,.15);
      m.position.copy(c).addScaledVector(dir,along).addScaledVector(side,across);m.rotation.y=Math.atan2(dir.x,dir.z)+rnd(-.2,.2);
      const L=rnd(1,1.7),H=rnd(.22,.38),W=rnd(.25,.4),rise=rnd(.15,.45);
      fx(m,3.4,(f,dt,k)=>{const up=ease((f.t-rise)/.35),down=clamp((k-.55)/.45);const h=H*up*(1-down);
        m.scale.set(W,Math.max(.001,h)*2,L);m.position.y=h*.5-.01;m.visible=up>0})}
  }
})();
