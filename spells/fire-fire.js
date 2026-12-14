// Inferno Orb (fire + fire)
// Look: a ring of flame tongues bursts up around the wizard's feet and is sucked up into the staff,
// where a molten core swells inside a shell of dark, cracked crust plates. The heavy orb rolls
// through the air with two small fireballs orbiting it on tilted paths, dripping lava blobs and
// leaving a line of flickering ground flames behind it. On impact the crust shatters into tumbling
// glowing slag, a flame pillar shoots up, a flat-shaded heat dome swells, and a wall of fire races
// out to the edge of the blast. A magma pool and a ring of fire burn on and cool down afterwards,
// and burned targets carry two orbiting flame wisps. Gameplay is unchanged: speed 8, blast radius
// 3.4, damage 32*(1-d/5), 4 s burn (the projectile now launches after a 0.4 s wind-up).
(function(){
  const HOT=0xfff2b0,MID=0xffa030,DEEP=0xe2380e,CRUST=0x2a1208;
  const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
  const UP=new V(0,1,0);
  // a flame tongue: base at y=0, vertex coloured deep red at the root to pale yellow at the tip
  function flameGeo(r,h,sides=5){
    const g=flat(new THREE.ConeGeometry(r,h,sides,1).translate(0,h/2,0));
    const pos=g.attributes.position,col=[],a=new THREE.Color(DEEP),b=new THREE.Color(HOT),c=new THREE.Color();
    for(let i=0;i<pos.count;i++){c.copy(a).lerp(b,Math.min(1,pos.getY(i)/h));col.push(c.r,c.g,c.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
  }
  const footGeo=flameGeo(.14,.9),trailGeo=flameGeo(.12,.6),wallGeo=flameGeo(.22,1.3),pillarGeo=flameGeo(.7,6,6),
    ringFlameGeo=flameGeo(.13,.7),wispGeo=flameGeo(.09,.45,4);
  const fireM=(o={})=>basic(0xffffff,{vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:1,...o});
  const plateGeo=flat(new THREE.TetrahedronGeometry(.3,0)),slagGeo=flat(new THREE.DodecahedronGeometry(.13,0)),
    blobGeo=new THREE.OctahedronGeometry(.07,0),satGeo=new THREE.IcosahedronGeometry(.11,0),
    domeGeo=flat(new THREE.SphereGeometry(1,8,4,0,TAU,0,Math.PI/2)),coreGeo=new THREE.IcosahedronGeometry(.42,0),
    smokeGeo=new THREE.IcosahedronGeometry(.35,0),hexRingGeo=new THREE.RingGeometry(.85,1,6).rotateX(-Math.PI/2);
  // 32px magma pool: dark crust with glowing cracks (bilinear, N64 style)
  const poolT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);x.fillStyle='#ff8a1a';x.beginPath();
    for(let i=0;i<8;i++){const a=i*TAU/8,r=14+(i%2?-1.5:1);x[i?'lineTo':'moveTo'](16+Math.cos(a)*r,16+Math.sin(a)*r)}x.fill();
    x.fillStyle='#3a1606';for(let i=0;i<9;i++){const a=i*TAU/9+.3,r=4+(i%3)*3;x.beginPath();x.arc(16+Math.cos(a)*r,16+Math.sin(a)*r,2.6,0,TAU);x.fill()}
    x.fillStyle='#ffe07a';x.fillRect(15,15,2,2);[[9,20],[22,11],[20,22],[10,10]].forEach(([a,b])=>x.fillRect(a,b,1,1))});
  const poolGeo=new THREE.PlaneGeometry(3,3).rotateX(-Math.PI/2);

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
  const WU=.4;

  CAST['fire+fire']=function(o){
    const fx=runner(7),P0=P.pos.clone(),at0=()=>o.at.clone().add(P.pos).sub(P0);
    sfx('fire');sfx('windup');
    // 1) wind-up: six tongues burst from the ground around the wizard, then streak up into the staff
    for(let i=0;i<6;i++){const m=new THREE.Mesh(footGeo,fireM()),a0=i*TAU/6;
      fx(m,WU,f=>{const k=f.t/WU,base=P.pos.clone(),tip=at0();
        if(k<.45){const q=k/.45;m.position.set(base.x+Math.cos(a0+q)*1.1,0,base.z+Math.sin(a0+q)*1.1);m.scale.set(1,q*1.3,1);m.rotation.set(0,q*3,0)}
        else{const q=(k-.45)/.55,r=1.1*(1-q),a=a0+1+q*4;
          m.position.set(base.x+(tip.x-base.x)*q+Math.cos(a)*r,tip.y*q*q,base.z+(tip.z-base.z)*q+Math.sin(a)*r);m.scale.set(1-q*.6,1.3*(1-q*.7),1-q*.6)}})}
    // the core swells at the staff inside closing crust plates
    const core=new THREE.Mesh(coreGeo,basic(HOT,{...add,opacity:1}));
    fx(core,WU,f=>{const k=f.t/WU;core.position.copy(at0());core.scale.setScalar(.15+k*.85+Math.sin(f.t*40)*.06);core.rotation.y+=.2;
      if(Math.random()<.6)puff(core.position.clone().add(new V(rnd(-.9,.9),rnd(-.6,.6),rnd(-.9,.9))),Math.random()<.5?MID:DEEP,{n:1,spd:.2,life:.2,size:.07})});
    later(WU,()=>launch(o,fx,at0()));
  };

  function launch(o,fx,at){
    sfx('fire');lightAt(at,MID,3);burst(at,HOT,10,4,.14);B.shake=Math.max(B.shake||0,.08);
    // the orb's dressing: crust plates, two satellite fireballs on tilted orbits
    const shell=new THREE.Group(),orbit=new THREE.Group(),plates=[];
    for(let i=0;i<8;i++){const pl=new THREE.Mesh(plateGeo,lam(CRUST));pl.material.emissive=new THREE.Color(0x4a1400);
      const d=new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();pl.position.copy(d).multiplyScalar(.4);pl.lookAt(d.clone().multiplyScalar(2));
      pl.userData.d=d;shell.add(pl);plates.push(pl)}
    const sats=[0,1].map(i=>{const s=new THREE.Mesh(satGeo,basic(HOT));const g=new THREE.Mesh(satGeo,basic(DEEP,{...add,opacity:.7}));g.scale.setScalar(1.9);s.add(g);orbit.add(s);return s});
    const sf=fx(shell,3,()=>{}),of=fx(orbit,3,()=>{});let target=null,ta=0,da=0,bob=0;
    proj({pos:at,dir:o.dir,speed:8,size:.42,color:0xff4a10,core:0xffd070,life:2.4,
      update:(p,dt)=>{
        // heavy roll: slight bob, pulsing glow
        const nb=Math.sin(p.t*7)*.1;p.m.position.y+=nb-bob;bob=nb;
        p.m.children[1].scale.setScalar(1.7+Math.sin(p.t*22)*.2);
        shell.position.copy(p.m.position);orbit.position.copy(p.m.position);shell.rotation.y+=dt*3;shell.rotation.x+=dt*2.2;
        plates.forEach((pl,i)=>{pl.position.copy(pl.userData.d).multiplyScalar(.42+.05*Math.sin(p.t*18+i))});
        sats.forEach((s,i)=>{const a=p.t*9+i*Math.PI,tilt=i?.7:-.7;
          const v=new V(Math.cos(a)*.85,Math.sin(a)*.85*Math.sin(tilt),Math.sin(a)*.85*Math.cos(tilt));
          s.position.copy(v);
          if(Math.random()<.7)puff(shell.position.clone().add(v),i?MID:HOT,{n:1,spd:.2,life:.25,size:.07})});
        // ground flames along the path
        if((ta+=dt)>.06){ta=0;const g=new THREE.Mesh(trailGeo,fireM());g.position.copy(p.m.position).setY(0).add(new V(rnd(-.25,.25),0,rnd(-.25,.25)));g.rotation.y=rnd(0,TAU);const sc=rnd(.7,1.2);
          fx(g,1.1,f=>{const k=f.t/1.1;g.scale.set(sc,sc*Math.min(1,f.t*10)*(1-k)*(1+.3*Math.sin(f.t*30)),sc)})}
        // lava drips that fall and splash
        if((da+=dt)>.09){da=0;const b=new THREE.Mesh(blobGeo,basic(Math.random()<.5?MID:DEEP));b.position.copy(p.m.position).add(new V(rnd(-.2,.2),-.3,rnd(-.2,.2)));const v=new V(rnd(-.4,.4),rnd(-.5,.3),rnd(-.4,.4));
          fx(b,1,(f,dt)=>{v.y-=9*dt;b.position.addScaledVector(v,dt);if(b.position.y<.04){puff(b.position,MID,{n:3,spd:1,up:.8,life:.3,size:.06});return false}})}
      },
      onHit:g=>{target=g},
      onEnd:p=>{sf.life=of.life=0;impact(fx,p,target)}});
  }

  // 3) impact: shell shatters, pillar, heat dome, racing fire wall; 4) linger: magma pool, fire ring, wisps
  function impact(fx,p,first){
    const gp=p.clone().setY(0),R=3.4;
    sfx('boom');sfx('fire');sfx('slam');lightAt(p,0xff5a10,5);B.shake=Math.max(B.shake||0,.4);
    burst(p,HOT,24,7,.2);burst(p,0xff5a10,30,9,.26);
    const hit=[];
    for(const g of alive()){const d=g.pos.distanceTo(gp);if(d<R){hurt(g,32*(1-d/5),'#ff9a40');g.burn=4;hit.push(g)}}
    // flash
    const fl=new THREE.Mesh(coreGeo,basic(HOT,{...add,opacity:1}));fl.position.copy(p);
    fx(fl,.3,f=>{const k=f.t/.3;fl.scale.setScalar(1+k*4);fl.material.opacity=1-k});
    // crust shatters into glowing slag that tumbles, lands and cools
    for(let i=0;i<14;i++){const s=new THREE.Mesh(i<8?plateGeo:slagGeo,lam(CRUST));s.material.emissive=new THREE.Color(0xff6a10);
      s.position.copy(p);const v=new V(rnd(-1,1),rnd(.6,1.6),rnd(-1,1)).normalize().multiplyScalar(rnd(4,8));const spin=new V(rnd(-9,9),rnd(-9,9),rnd(-9,9));let landed=0;
      s.scale.setScalar(i<8?rnd(.5,.8):rnd(.8,1.4));
      fx(s,3.4,(f,dt)=>{if(!landed){v.y-=16*dt;s.position.addScaledVector(v,dt);s.rotation.x+=spin.x*dt;s.rotation.y+=spin.y*dt;s.rotation.z+=spin.z*dt;
          if(Math.random()<.4)puff(s.position,MID,{n:1,spd:.1,life:.3,size:.05});
          if(s.position.y<.08&&v.y<0){s.position.y=.08;landed=f.t;puff(s.position,0x6a5a50,{n:3,spd:1,up:1,life:.4,size:.07})}}
        const k=Math.max(0,(f.t-(landed||f.t))/2.2);s.material.emissive.setRGB(1*(1-k),.42*(1-k)*(1-k),.06*(1-k));
        if(f.t>2.9)s.scale.multiplyScalar(.9)})}
    // flame pillar shooting up
    const pil=new THREE.Mesh(pillarGeo,fireM());pil.position.copy(gp);
    fx(pil,.9,f=>{const k=f.t/.9,g=Math.min(1,f.t/.12);pil.scale.set((1-k)*1.1+.1,g*(1-k*k)*(1+.15*Math.sin(f.t*40)),(1-k)*1.1+.1);pil.rotation.y+=.25;pil.material.opacity=1-k*k});
    // heat dome
    const dome=new THREE.Mesh(domeGeo,basic(0xff6a1a,{...add,opacity:.6,side:THREE.DoubleSide}));dome.position.copy(gp);
    fx(dome,.55,f=>{const k=f.t/.55,s=.4+Math.sqrt(k)*R;dome.scale.set(s,s*.7,s);dome.material.opacity=.6*(1-k);dome.rotation.y+=.05});
    // ground hex shock rings
    [0,.1].forEach((d,j)=>{const r=new THREE.Mesh(hexRingGeo,basic(j?DEEP:HOT,{...add,opacity:1,side:THREE.DoubleSide}));r.position.copy(gp).setY(.06+j*.01);
      fx(r,.5+d,f=>{const k=Math.max(0,f.t-d)/.5;r.scale.setScalar(.2+k*R);r.material.opacity=1-k;r.rotation.y=k*(j?-1:1)})});
    // fire wall racing out to the blast edge, then becoming the lingering ring of fire
    const N=18;
    for(let i=0;i<N;i++){const a=i*TAU/N,m=new THREE.Mesh(wallGeo,fireM()),ph=rnd(0,TAU);m.rotation.y=-a;
      fx(m,3.6,f=>{const out=Math.min(1,f.t/.35),r=.3+(R-.3)*(1-Math.pow(1-out,2));
        m.position.set(gp.x+Math.cos(a)*r,0,gp.z+Math.sin(a)*r);
        const h=f.t<.35?1.3:f.t<.8?1.3-(f.t-.35)/.45*.75:.55*(1-Math.max(0,f.t-2.6));
        m.scale.set(1,Math.max(.01,h*(1+.25*Math.sin(f.t*26+ph))),1);m.material.opacity=f.t>3?1-(f.t-3)/.6:1;
        if(f.t>.4&&Math.random()<.05)puff(m.position.clone().setY(.4),MID,{n:1,spd:.3,up:2,life:.5,size:.06})})}
    // magma pool: glows, then cools to dark crust
    const pool=new THREE.Mesh(poolGeo,basic(0xffffff,{map:poolT,transparent:true,depthWrite:false}));pool.position.copy(gp).setY(.03);pool.rotation.y=rnd(0,TAU);
    fx(pool,4.2,f=>{const k=f.t/4.2,g=Math.min(1,f.t/.25);pool.scale.setScalar(.3+.7*g);
      const heat=1-k;pool.material.color.setRGB(.35+.65*heat+.1*Math.sin(f.t*5),.2+.8*heat*heat,.15+.85*heat*heat*heat);pool.material.opacity=k>.8?1-(k-.8)/.2:1;
      if(Math.random()<.25*heat){const q=gp.clone().add(new V(rnd(-.8,.8),.05,rnd(-.8,.8)));puff(q,HOT,{n:1,spd:.4,up:2.4,life:.5,size:.07})}});
    // bubbles popping in the pool
    fx(new THREE.Group(),2.5,f=>{if(Math.random()<.12){const q=gp.clone().add(new V(rnd(-.7,.7),.05,rnd(-.7,.7)));burst(q,MID,4,1.6,.07)}});
    // thick smoke column
    for(let i=0;i<7;i++){const s=new THREE.Mesh(smokeGeo,lam(0x30241e));s.material.transparent=true;s.material.depthWrite=false;
      const v=new V(rnd(-.3,.3),rnd(1.4,2.2),rnd(-.3,.3)),del=i*.1;s.position.copy(gp).add(new V(rnd(-.6,.6),.8,rnd(-.6,.6)));
      fx(s,2+del,(f,dt)=>{const t=f.t-del;if(t<0){s.visible=false;return}s.visible=true;const k=t/2;s.position.addScaledVector(v,dt);s.scale.setScalar(.6+k*1.8);s.material.opacity=Math.min(1,t*6)*.75*(1-k);s.rotation.y+=dt})}
    // twin flame wisps orbiting each burned target
    for(const g of hit){if(g.dead)continue;const grp=new THREE.Group(),ws=[0,1].map(()=>{const w=new THREE.Mesh(wispGeo,fireM());grp.add(w);return w});
      fx(grp,4.2,f=>{if(g.dead||g.burn<=0)return false;const h=(g.hy||.7),r=(g.r||.5)+.25;grp.position.set(g.pos.x,0,g.pos.z);
        ws.forEach((w,i)=>{const a=f.t*4+i*Math.PI,y=h+Math.sin(f.t*3+i*Math.PI)*.45;w.position.set(Math.cos(a)*r,y,Math.sin(a)*r);
          w.rotation.set(0,-a,-.6);w.scale.set(1,1+.4*Math.sin(f.t*30+i),1);
          if(Math.random()<.3)puff(grp.position.clone().add(w.position),i?MID:HOT,{n:1,spd:.1,life:.3,size:.05})})})}
  }
})();
