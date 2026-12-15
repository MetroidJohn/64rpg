// Smog Meteor (Fire + Fire + Ice + Wind)
// Look: a dirty brown smog gathers above the wizard's staff. Wind drags the billows inward in a
// spiral until they knot around a lump of coal that condenses out of them: a black clinker with
// glowing ember cracks and patches of grey hoarfrost, wrapped in a churning smog shroud (wind-up).
// The coal meteor drops out of the knot in a shallow dive. It drags a heavy smog wake behind it:
// fat dark billows that sink toward the grass instead of rising, get blown sideways by the wind and
// hang in a low dirty bank along its path, with embers and grey frost flakes shed on the way (travel).
// On impact there is no bright fireball: the meteor punches into the ground with a dull orange
// flash, a ring of smog rolls out along the ground like a surge, lit orange from below by the
// embers, and a smog stalk climbs into a mushroom cap. Coal chunks fly out and land smouldering
// (impact). The cap sheds sooty black snow over the blast, rime creeps across the soot stain as it
// cools, and the smog bank broods over the area until a gust sweeps it away in streaks, leaving the
// frosted coal half buried in a sooty, frost-speckled crater (linger). Hit creatures carry a little
// clinging cloud of smog while they burn and shed grey rime while they are slowed.
// Gameplay matches the shared engine's orb: speed 9, blast radius 3.2, damage 44*(1-d/5.12),
// burn 3.5 s, slow 3 s. Only change: a 0.5 s wind-up before the meteor flies.
(function(){
  const KEY='fire+fire+ice+wind';
  const SMOG=[0x57524b,0x6c665c,0x423e3a,0x7d766a,0x5c5748],SULF=0x8a7a48,
    COAL=0x1b1815,RIME=0xb9c6cf,RIMEW=0xe6eef2,EMB=0xff6a1c,HOT=0xffb050,SOOT=0x26221e,STREAK=0xd8e2e6;
  const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
  const R=3.2,WU=.5,SPEED=9,LIFE=2.4,SIZE=.48,UP=new V(0,1,0);

  // a lump of coal: a jagged icosahedron whose faces are black coal, glowing ember cracks or grey rime.
  // Two meshes share it: the lit rock (with rime coloured in) and an additive glow on the ember faces.
  function coalGeo(r,seed,detail=1){
    const g=flat(new THREE.IcosahedronGeometry(r,detail)),pa=g.attributes.position,col=[],glow=[];
    const h=(x,y,z)=>{const s=Math.sin(x*12.9898+y*78.233+z*37.719+seed)*43758.5453;return s-Math.floor(s)};
    for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),k=.8+.36*h(+x.toFixed(3),+y.toFixed(3),+z.toFixed(3));pa.setXYZ(i,x*k,y*k,z*k)}
    for(let f=0;f<pa.count/3;f++){const v=h(f,seed,2),ember=v<.3,rime=v>.72;
      const c=new THREE.Color(ember?0x2a1810:rime?(v>.86?RIMEW:RIME):COAL),e=new THREE.Color(ember?(v<.12?HOT:EMB):0);
      for(let j=0;j<3;j++){col.push(c.r,c.g,c.b);glow.push(e.r,e.g,e.b)}}
    g.computeVertexNormals();g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    const gg=g.clone();gg.setAttribute('color',new THREE.Float32BufferAttribute(glow,3));
    return [g,gg];
  }
  const [bigCoal,bigGlow]=coalGeo(.4,2.3),[chunkCoal,chunkGlow]=coalGeo(.13,5.1,0);
  function makeCoal(geo,glowGeo){
    const g=new THREE.Group(),r=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true})),gl=new THREE.Mesh(glowGeo,basic(0xffffff,{vertexColors:true,...add,opacity:1}));
    gl.scale.setScalar(1.02);g.add(r,gl);g.userData={r,gl};return g}

  const lumpGeo=flat(new THREE.IcosahedronGeometry(.3,1)),flakeGeo=new THREE.OctahedronGeometry(.045,0),
    crystGeo=flat(new THREE.ConeGeometry(.05,.22,4).translate(0,.11,0)),speckGeo=new THREE.CircleGeometry(.09,6).rotateX(-Math.PI/2),
    flashGeo=flat(new THREE.SphereGeometry(.7,7,4,0,TAU,0,Math.PI/2)),streakGeo=new THREE.PlaneGeometry(1,.05);
  // a ragged soot star for the crater
  const sootGeo=(()=>{const s=new THREE.Shape(),n=14;for(let i=0;i<=n;i++){const a=i/n*TAU,r=i%2?.62:1;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(r,0)}
    return new THREE.ShapeGeometry(s).rotateX(-Math.PI/2)})();

  // one runner per cast drives every custom piece. All meshes live under one Group that is the
  // area's obj, so the battle-end cleanup removes them too.
  function runner(life){
    const list=[],root=new THREE.Group();
    area({pos:new V(),r:0,life,every:99,obj:root,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){root.remove(f.m);list.splice(i,1)}}
    }});
    return (m,lifeS,tick)=>{root.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  // a lit, flat-shaded smog billow: swells, drifts (optionally sinks toward the grass), fades.
  // glow tints it orange from inside and dies away.
  function smog(fx,pos,vel,o={}){
    const {life=1.6,s0=.4,s1=1.6,op=.85,sink=0,floor=.3,glow=0,drag=1.5,col=SMOG[Math.random()*SMOG.length|0],tick}=o;
    const m=new THREE.Mesh(lumpGeo,new THREE.MeshLambertMaterial({color:col,transparent:true,depthWrite:false,opacity:0}));
    const eg=new THREE.Color(EMB);m.material.emissive=eg.clone().multiplyScalar(glow);
    m.position.copy(pos);m.rotation.set(rnd(0,3),rnd(0,3),0);m.scale.setScalar(s0);const spin=rnd(-1.5,1.5);
    return fx(m,life,(f,dt)=>{const k=f.t/life;vel.y-=sink*dt;m.position.addScaledVector(vel,dt);vel.multiplyScalar(Math.max(0,1-dt*drag));
      if(m.position.y<floor){m.position.y=floor;vel.y=Math.max(0,vel.y)}
      {const s=s0+(s1-s0)*Math.sqrt(k);m.scale.set(s,s*.78,s)}m.rotation.y+=spin*dt;
      m.material.opacity=op*Math.min(1,f.t*8)*(k>.6?1-(k-.6)/.4:1);
      if(glow)m.material.emissive.copy(eg).multiplyScalar(glow*Math.max(0,1-f.t*1.4)*Math.max(.15,Math.min(1,1.3-(m.position.y-.3)*.45)));
      if(tick)return tick(f,dt,m,vel)});
  }
  // a cue on the runner's own clock (not later()), so lingering effects don't hold up the enemy turn
  function after(fx,t,fn){fx(new THREE.Group(),t+1,f=>{if(f.t>=t){fn();return false}})}
  // sooty snow / grey rime flakes that flutter down
  function flake(fx,pos,col=SOOT,life=1.6){
    const m=new THREE.Mesh(flakeGeo,basic(col,{transparent:true,depthWrite:false}));m.position.copy(pos);m.scale.set(1,.4,1);
    const ph=rnd(0,TAU),fall=rnd(.5,.9),dx=rnd(-.3,.3);
    fx(m,life,(f,dt)=>{m.position.y-=fall*dt;m.position.x+=(Math.sin(f.t*5+ph)*.6+dx)*dt;m.rotation.y+=dt*4;m.rotation.z=Math.sin(f.t*6+ph)*.6;
      m.material.opacity=Math.min(1,(life-f.t)*3);if(m.position.y<.05)return false});
  }
  // a thrown bit that falls under gravity; land(pos) runs when it touches the ground
  function toss(fx,m,pos,vel,land,life=1.6){
    m.position.copy(pos);const sp=new V(rnd(-8,8),rnd(-8,8),rnd(-8,8));
    fx(m,life,(f,dt)=>{vel.y-=11*dt;m.position.addScaledVector(vel,dt);m.rotation.x+=sp.x*dt;m.rotation.y+=sp.y*dt;m.rotation.z+=sp.z*dt;
      if(Math.random()<.4)puff(m.position,EMB,{n:1,spd:.2,life:.25,size:.05});
      if(m.position.y<.08&&vel.y<0){m.position.y=.08;return land?land(m.position.clone(),f):false}});
  }
  // how long the projectile flies before it meets something (or runs out), so the dive lands on time
  function flightTime(at,dir){
    let best=LIFE;
    for(const g of alive()){const v=g.pos.clone().sub(at).setY(0),along=v.dot(dir);if(along<0)continue;
      const lat=v.addScaledVector(dir,-along).length(),reach=SIZE+g.r+.15;
      if(lat<reach){const t=(along-Math.sqrt(reach*reach-lat*lat))/SPEED;if(t<best)best=Math.max(.05,t)}}
    return best;
  }

  CAST[KEY]=function(o){
    const fx=runner(10),at=o.at.clone(),dir=o.dir.clone();
    const K=at.clone().addScaledVector(dir,.6).add(new V(0,1.15,0)); // where the smog knots
    sfx('wind');sfx('windup');
    // 1) wind-up: smog billows spiral in from around the wizard and knot above the staff
    for(let i=0;i<16;i++){const a0=i/16*TAU,r0=rnd(1.8,2.6),h0=rnd(-.8,.6),t0=rnd(0,.12),dur=WU-.06-t0;
      const m=new THREE.Mesh(lumpGeo,new THREE.MeshLambertMaterial({color:SMOG[i%SMOG.length],transparent:true,depthWrite:false,opacity:0}));
      m.rotation.set(rnd(0,3),rnd(0,3),0);m.visible=false;
      fx(m,WU+.05,f=>{if(f.t<t0)return;m.visible=true;const k=Math.min(1,(f.t-t0)/dur),e=k*k*(3-2*k),a=a0+e*2.6,r=r0*(1-e)+.25;
        m.position.set(K.x+Math.cos(a)*r,K.y+h0*(1-e),K.z+Math.sin(a)*r);m.scale.setScalar(.9+.9*(1-e));m.rotation.y+=.05;
        m.material.opacity=.85*Math.min(1,(f.t-t0)*6)*(k>.92?1-(k-.92)/.08:1)})}
    later(.15,()=>sfx('fire'));
    // the coal condenses in the knot, cracks catching light, rime frosting over it
    const met=makeCoal(bigCoal,bigGlow);met.scale.setScalar(.01);
    const shroud=new THREE.Group();
    for(let i=0;i<7;i++){const m=new THREE.Mesh(lumpGeo,new THREE.MeshLambertMaterial({color:SMOG[i%SMOG.length],transparent:true,depthWrite:false,opacity:.8}));
      const a=i/7*TAU;m.position.set(Math.cos(a)*.48,rnd(-.18,.18),Math.sin(a)*.48);m.scale.setScalar(rnd(.75,1.05));m.rotation.set(rnd(0,3),rnd(0,3),0);m.userData.a=a;shroud.add(m)}
    shroud.scale.setScalar(.01);
    // the meteor and its shroud keep ONE runner entry each for their whole life; phases swap the tick
    let mt=0;fx(met,9.8,(f,dt)=>{mt+=dt;return met.userData.tick(mt,dt)});
    let st=0;fx(shroud,9.8,(f,dt)=>{st+=dt;return shroud.userData.tick(st,dt)});
    const phase=(fn,sh)=>{mt=0;met.userData.tick=fn;if(sh){st=0;shroud.userData.tick=sh}};
    phase((t,dt)=>{const k=Math.max(0,Math.min(1,(t-.12)/.32));met.position.copy(K);met.scale.setScalar(.01+.99*k*k);
      met.rotation.y+=dt*4;met.rotation.x+=dt*2.2;met.userData.gl.material.opacity=k*(.6+.4*Math.sin(t*38));
      if(k>0&&Math.random()<.5)puff(K.clone().add(new V(rnd(-.3,.3),rnd(-.3,.3),rnd(-.3,.3))),Math.random()<.6?EMB:HOT,{n:1,spd:.6,life:.3,size:.06})},
    (t,dt)=>{const k=Math.max(0,Math.min(1,(t-.25)/.25));shroud.position.copy(K);shroud.scale.setScalar(.01+.99*k);shroud.rotation.y+=dt*5;
      shroud.children.forEach(m=>{m.material.emissive=new THREE.Color(EMB).multiplyScalar(.25+.15*Math.sin(t*20+m.userData.a))})});
    // a sickly yellow glow behind the knot
    const halo=new THREE.Mesh(lumpGeo,basic(SULF,{...add,opacity:0}));halo.position.copy(K);
    fx(halo,WU+.1,f=>{const k=f.t/(WU+.1);halo.scale.setScalar(1+2.2*k);halo.material.opacity=.22*Math.sin(k*Math.PI)});
    later(.3,()=>{sfx('ice');lightAt(K,HOT,2)});
    later(WU,()=>launch(o,fx,met,shroud,phase,K,dir));
  };

  // 2) travel: a shallow dive out of the knot, dragging a heavy wake of smog that sinks and blows sideways
  function launch(o,fx,met,shroud,phase,K,dir){
    sfx('whoosh');sfx('fire');lightAt(K,EMB,3);
    const T=flightTime(o.at,dir),side=new V(-dir.z,0,dir.x),y0=K.y,y1=.5;
    phase(()=>{},(t,dt)=>{shroud.rotation.y+=dt*9;shroud.position.copy(met.position)});
    for(let i=0;i<5;i++)smog(fx,K.clone(),new V(rnd(-1,1),rnd(-.2,.6),rnd(-1,1)),{life:rnd(1,1.4),s0:.6,s1:1.6,op:.7,glow:.3});
    let wa=0,n=0,done=false;const tum=new V(rnd(4,6),rnd(1,3),rnd(2,4));
    proj({pos:o.at,dir,speed:SPEED,size:SIZE,color:EMB,core:0xffffff,life:LIFE,
      update:(p,dt)=>{
        p.m.visible=false;const q=p.m.position,k=Math.min(1,p.t/T);
        met.position.set(q.x,y0+(y1-y0)*Math.pow(k,1.4),q.z);
        met.rotation.x+=tum.x*dt;met.rotation.y+=tum.y*dt;met.rotation.z+=tum.z*dt;
        met.userData.gl.material.opacity=.75+.25*Math.sin(p.t*40);lightAt(met.position,EMB,1.6);
        // the heavy wake: billows shed behind, sinking and drifting out to alternating sides on the wind
        if((wa+=dt)>.045){wa=0;n++;const s=n%2?1:-1,back=met.position.clone().addScaledVector(dir,-.35);
          smog(fx,back.add(new V(rnd(-.12,.12),rnd(-.1,.1),rnd(-.12,.12))),side.clone().multiplyScalar(s*rnd(.5,1.1)).addScaledVector(dir,-rnd(.3,.8)).add(new V(0,rnd(-.1,.2),0)),
            {life:rnd(1.8,2.4),s0:.5,s1:rnd(1.9,2.5),op:.62,sink:.55,floor:rnd(.35,.6),glow:.15,drag:.9})}
        if(Math.random()<.8)puff(met.position,Math.random()<.6?EMB:HOT,{n:1,spd:1,life:.35,size:.07});
        if(Math.random()<.35)flake(fx,met.position.clone().add(new V(rnd(-.3,.3),-.2,rnd(-.3,.3))),Math.random()<.5?RIME:SOOT,1.4);
      },
      onHit:()=>{},
      onEnd:()=>{
        if(done)return;done=true;const gp=new V(met.position.x,0,met.position.z);
        if(met.position.y>.8){ // cut short in the air: drop straight down
          const yA=met.position.y;phase(t=>{met.position.y=Math.max(.4,yA+(.4-yA)*t/.12)});
          later(.12,()=>impact(fx,gp,met,shroud,phase,dir))}
        else impact(fx,gp,met,shroud,phase,dir)}});
  }

  // 3) impact: dull flash, ground-hugging smog surge, mushroom cap, flying coal; 4) linger: sooty snow, rime, the gust
  function impact(fx,gp,met,shroud,phase,dir){
    const c=countsOf(KEY),p=gp.clone().setY(.4),side=new V(-dir.z,0,dir.x);
    sfx('boom');sfx('fire');sfx('steam');lightAt(p,EMB,6);B.shake=Math.max(B.shake||0,.4);
    burst(p,EMB,22,6,.18);burst(p,HOT,10,4,.14);
    const hit=[];
    for(const g of alive()){const d=g.pos.distanceTo(gp);if(d<R){applyFX(g,44*(1-d/(R*1.6)),c,EL.fire.css);hit.push(g)}}
    // the shroud bursts apart
    phase(null,(t)=>t<.01?void shroud.children.slice().forEach(m=>{const wp=m.getWorldPosition(new V());
      smog(fx,wp,wp.clone().sub(p).setY(0).normalize().multiplyScalar(3).add(new V(0,1.5,0)),{life:1.3,s0:.5,s1:1.6,glow:.5})}):false);
    // a dull orange flash dome that chokes into smog
    const fl=new THREE.Mesh(flashGeo,basic(EMB,{...add,opacity:.9}));fl.position.copy(gp);
    fx(fl,.35,f=>{const k=f.t/.35;fl.scale.set(1+k*2.4,1+k*1.6,1+k*2.4);fl.material.opacity=.9*(1-k)*(1-k);fl.material.color.setHex(k<.3?HOT:EMB)});
    // the surge: a ring of smog rolls out along the ground to the edge of the blast, lit from below
    for(let i=0;i<22;i++){const a=i/22*TAU+rnd(-.06,.06),d=new V(Math.cos(a),0,Math.sin(a)),tan=new V(-d.z,0,d.x),spd=R*rnd(2.4,2.9);
      smog(fx,gp.clone().addScaledVector(d,.5).setY(.35),d.clone().multiplyScalar(spd),{life:rnd(2.4,3),s0:.6,s1:rnd(1.9,2.4),op:.8,glow:.45,drag:2.6,floor:.35,
        tick:(f,dt,m)=>{m.rotateOnWorldAxis(tan,dt*6*Math.max(0,1-f.t))}})}
    // the stalk climbs and spreads into a mushroom cap
    for(let i=0;i<6;i++)later(i*.05,()=>smog(fx,gp.clone().add(new V(rnd(-.2,.2),.4,rnd(-.2,.2))),new V(rnd(-.15,.15),5-i*.35,rnd(-.15,.15)),{life:3.4,s0:.7,s1:1.6+i*.08,op:.85,glow:.4,drag:2.4}));
    later(.32,()=>{for(let i=0;i<12;i++){const a=i/12*TAU+rnd(-.1,.1),d=new V(Math.cos(a),0,Math.sin(a));
      smog(fx,gp.clone().add(new V(0,2.5,0)),d.multiplyScalar(rnd(2.6,3.4)).add(new V(0,rnd(.2,.7),0)),{life:3.2,s0:.8,s1:rnd(2,2.5),op:.85,glow:.2,drag:2.2,col:i%3?SMOG[i%5]:SULF})}});
    // coal chunks fly out and land smouldering, rimed with frost
    for(let i=0;i<9;i++){const a=i/9*TAU+rnd(-.2,.2),dist=R*rnd(.45,.95),fl=rnd(.55,.75),v=new V(Math.cos(a)*dist/fl,5.5*fl/2+rnd(0,.5),Math.sin(a)*dist/fl);
      const ch=makeCoal(chunkCoal,chunkGlow);ch.scale.setScalar(rnd(.9,1.5));
      toss(fx,ch,p.clone(),v,pos=>{burst(pos,EMB,5,2,.07);
        const lump=makeCoal(chunkCoal,chunkGlow);lump.position.copy(pos);lump.rotation.copy(ch.rotation);lump.scale.copy(ch.scale);
        fx(lump,4.6,g=>{const k=g.t/4.6;lump.userData.gl.material.opacity=Math.max(0,1-k*1.4)*(1+.3*Math.sin(g.t*11));lump.position.y=.08-.14*k*k;
          if(Math.random()<.05)smog(fx,lump.position.clone().setY(.2),new V(0,.5,0),{life:1,s0:.15,s1:.5,op:.6,floor:0})});return false},2)}
    // the soot stain, then rime speckles creep across it as it cools
    const soot=new THREE.Mesh(sootGeo,basic(SOOT,{transparent:true,depthWrite:false,opacity:0}));soot.position.copy(gp).setY(.03);soot.rotation.y=rnd(0,TAU);
    fx(soot,5.4,f=>{soot.scale.setScalar(.4+(R*.75-.4)*Math.min(1,f.t/.35));soot.material.opacity=.82*Math.min(1,f.t*8)*(f.t>4.7?1-(f.t-4.7)/.7:1)});
    for(let i=0;i<34;i++){const a=rnd(0,TAU),r=Math.sqrt(rnd(.04,1))*R*.85,s=new THREE.Mesh(speckGeo,basic(i%3?RIME:RIMEW,{transparent:true,depthWrite:false,opacity:0}));
      s.position.copy(gp).add(new V(Math.cos(a)*r,.04,Math.sin(a)*r));s.rotation.y=rnd(0,TAU);const t0=.8+(1-r/R)*1.6+rnd(0,.4),sc=rnd(.7,1.6);
      fx(s,5.4,f=>{const k=Math.max(0,Math.min(1,(f.t-t0)/.4));s.scale.setScalar(sc*k);s.material.opacity=.85*k*(f.t>4.7?1-(f.t-4.7)/.7:1)})}
    // rime crystals bristle up around the rim
    for(let i=0;i<12;i++){const a=i/12*TAU+rnd(-.15,.15),r=rnd(.7,1.05),cr=new THREE.Mesh(crystGeo,lam(i%2?RIME:RIMEW));cr.material.emissive=new THREE.Color(0x30404a);
      cr.position.copy(gp).add(new V(Math.cos(a)*r,0,Math.sin(a)*r));cr.rotation.set(rnd(-.4,.4),rnd(0,3),rnd(-.4,.4));const t0=1.4+rnd(0,.8),h=rnd(.8,1.6);
      fx(cr,5.3,f=>{const k=Math.max(0,Math.min(1,(f.t-t0)/.3)),dn=f.t>4.8?(f.t-4.8)/.5:0;cr.scale.set(1,Math.max(.01,h*k*(1-dn)),1)})}
    // the meteor sits half sunk, cracks dimming, steaming as the rime takes it
    met.position.copy(gp).setY(.15);met.rotation.set(rnd(0,3),rnd(0,3),0);
    phase(t=>{if(t>=5.3)return false;const k=t/5;met.userData.gl.material.opacity=Math.max(0,1-k*1.2)*(1+.25*Math.sin(t*9));
      met.position.y=.15-.2*k*k;met.scale.setScalar(t>4.8?1-(t-4.8)/.5:1);
      if(Math.random()<.06)smog(fx,met.position.clone().setY(.5),new V(rnd(-.1,.1),.8,rnd(-.1,.1)),{life:1.4,s0:.25,s1:.9,op:.6,glow:.4})});
    // 4) linger: a brooding smog bank over the blast, sooty snow falling from the cap...
    after(fx,.5,()=>{for(let i=0;i<12;i++){const a=i/12*TAU,r=rnd(.6,R*.75),h=rnd(.45,1.1),w=rnd(.25,.45)*(i%2?1:-1);
      const m=smog(fx,gp.clone().add(new V(Math.cos(a)*r,h,Math.sin(a)*r)),new V(),{life:4.6,s0:1,s1:2.3,op:.62,floor:0,drag:0,
        tick:(f,dt,mm,vel)=>{if(f.t<2.6){const aa=a+f.t*w;mm.position.set(gp.x+Math.cos(aa)*r,h+.1*Math.sin(f.t*2+a),gp.z+Math.sin(aa)*r);mm.material.opacity=.62*Math.min(1,f.t*2)}
          else{ // ...until a gust sweeps it away
            if(!mm.userData.blown){mm.userData.blown=1;vel.copy(dir).multiplyScalar(rnd(5,7)).addScaledVector(side,rnd(-1.2,1.2)).add(new V(0,rnd(.3,.9),0))}
            mm.position.addScaledVector(vel,dt);vel.multiplyScalar(1-dt*.5);mm.material.opacity=Math.max(0,.62*(1-(f.t-2.6)/1.4));mm.scale.multiplyScalar(1+dt*.6);if(f.t>4)return false}}})}});
    fx(new THREE.Group(),3,f=>{if(Math.random()<.85*(1-f.t/3)){const a=rnd(0,TAU),r=Math.sqrt(Math.random())*R*.9;
      flake(fx,gp.clone().add(new V(Math.cos(a)*r,rnd(2,2.9),Math.sin(a)*r)),Math.random()<.65?SOOT:RIME,3)}});
    // the gust: wind streaks blow across in the aim direction
    after(fx,3.05,()=>{sfx('wind');sfx('whoosh');
      for(let i=0;i<14;i++){const s=new THREE.Mesh(streakGeo,basic(STREAK,{transparent:true,depthWrite:false,opacity:0,side:THREE.DoubleSide})),L=rnd(1.4,2.6),t0=rnd(0,.35);
        const st=gp.clone().addScaledVector(dir,-R-1).addScaledVector(side,rnd(-R,R)).setY(rnd(.3,1.9));s.lookAt(s.position.clone().add(side));s.visible=false;
        const q=new THREE.Quaternion().setFromUnitVectors(new V(1,0,0),dir);s.quaternion.copy(q);s.scale.set(L,1,1);
        fx(s,1.2,f=>{if(f.t<t0)return;s.visible=true;const k=(f.t-t0)/(1.2-t0);s.position.copy(st).addScaledVector(dir,k*(2*R+3));s.material.opacity=.75*Math.sin(Math.PI*Math.min(1,k))})}});
    // hit creatures carry a clinging smog cloud while they burn and shed grey rime while slowed
    for(const g of hit){if(g.dead)continue;
      const cl=new THREE.Group();for(let i=0;i<3;i++){const m=new THREE.Mesh(lumpGeo,new THREE.MeshLambertMaterial({color:SMOG[i],transparent:true,depthWrite:false,opacity:.75}));
        m.userData.a=i/3*TAU;m.scale.setScalar(.55);cl.add(m)}
      let acc=0;
      fx(cl,5,(f,dt)=>{if(g.dead||(g.burn<=0&&g.slow<=0))return false;const top=gpos(g);cl.visible=g.burn>0;cl.position.set(top.x,top.y+.45+(g.r||.5)*.3,top.z);
        cl.children.forEach(m=>{const a=m.userData.a+f.t*2.2;m.position.set(Math.cos(a)*.32,.08*Math.sin(f.t*4+m.userData.a),Math.sin(a)*.32);m.rotation.y+=dt*2;
          m.material.emissive=new THREE.Color(EMB).multiplyScalar(.2+.2*Math.sin(f.t*9+m.userData.a))});
        if((acc+=dt)>.14){acc=0;if(g.burn>0)puff(top.clone().add(new V(rnd(-.2,.2),.2,rnd(-.2,.2))),EMB,{n:1,spd:.3,up:1.2,life:.4,size:.06});
          if(g.slow>0)flake(fx,top.clone().add(new V(rnd(-.3,.3),.1,rnd(-.3,.3))),Math.random()<.5?RIME:RIMEW,.9)}})}
  }
})();
