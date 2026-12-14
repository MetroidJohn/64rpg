// Steam Cloud (fire + ice)
// Look: an ember and an ice chip circle the cast point in opposite directions and clash with a
// hiss. What flies is a little "kettle": a faceted magma chunk and an ice crystal corkscrew around
// each other along the flight line, spitting jets of steam from the seam where they touch. On
// impact a geyser of steam shoots up and mushrooms out, a hot orange ring and a cold blue ring roll
// across the ground in opposite spins, and a low, lumpy thundercloud of steam settles over the
// spot. Inside it a warm ember heart pulses, cold droplets rain out of its belly and plink on a wet,
// frost-rimmed patch of ground, and anything caught under it gets scalded with little hissing puffs.
// Gameplay is unchanged: speed 12, cloud radius 3.2 for 4.5 s, every 0.4 s: 3 damage, slow 1 s, burn 1 s.
(function(){
  const HOT=0xffb050,EMBER=0xff5a1e,ICE=0x8fe3ff,PALE=0xe8fbff,STEAM=0xf2f6ff;
  const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
  const UP=new V(0,1,0);
  let A=null;
  function assets(){
    if(A)return A;
    // 32px wet patch: dark damp hex with a frosty rim and a few warm specks
    const wetT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);x.translate(16,16);
      const hex=r=>{x.beginPath();for(let i=0;i<=6;i++){const a=i*TAU/6+.3;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}};
      hex(15);x.fillStyle='rgba(30,40,60,.55)';x.fill();
      hex(14);x.strokeStyle='rgba(210,245,255,.95)';x.lineWidth=2;x.stroke();
      hex(9);x.strokeStyle='rgba(160,220,255,.5)';x.lineWidth=1;x.stroke();
      x.fillStyle='#ffb060';[[-5,2],[4,-6],[7,5],[-2,-8]].forEach(([a,b])=>x.fillRect(a,b,1,1))});
    A={wetT,
      magmaG:flat(new THREE.DodecahedronGeometry(.17,0)),
      iceG:flat(new THREE.OctahedronGeometry(.16,0)),
      puffG:flat(new THREE.IcosahedronGeometry(1,0)),
      dropG:flat(new THREE.ConeGeometry(.07,.3,4).rotateX(Math.PI)),
      ringG:new THREE.RingGeometry(.85,1,6).rotateX(-Math.PI/2),
      ripG:new THREE.RingGeometry(.7,1,6).rotateX(-Math.PI/2),
      decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
    return A;
  }
  const steamMat=(op=.5)=>{const m=new THREE.MeshLambertMaterial({color:STEAM,emissive:0x3a4050,transparent:true,opacity:op,depthWrite:false});return m};

  // one area drives all custom bits of a cast; areas never hold up the turn
  function runner(life){
    const list=[];
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt,f.t/f.life)===false){scene.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>scene.remove(f.m));
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  // a puff of steam: grows, drifts, fades. Flat-shaded and lit, so it reads as a solid N64 cloud lump
  function steam(fx,pos,vel,o={}){
    const {size=.25,grow=2.2,life=.8,op=.6,drag=1.5}=o;
    const m=new THREE.Mesh(assets().puffG,steamMat(op));m.position.copy(pos);m.rotation.set(rnd(0,3),rnd(0,3),0);
    const v=vel.clone(),spin=rnd(-2,2);
    return fx(m,life*rnd(.85,1.15),(f,dt,k)=>{m.position.addScaledVector(v,dt);v.multiplyScalar(1-Math.min(1,dt*drag));
      m.scale.setScalar(size*(1+grow*Math.sqrt(k)));m.rotation.y+=spin*dt;m.material.opacity=op*(1-k*k)});
  }

  CAST['fire+ice']=function(o){
    const R=assets(),fx=runner(8),dir=o.dir.clone();
    const side=new V().crossVectors(dir,UP).normalize();
    const magma=new THREE.Mesh(R.magmaG,new THREE.MeshLambertMaterial({color:EMBER,emissive:0xb02a00}));
    const ice=new THREE.Mesh(R.iceG,new THREE.MeshLambertMaterial({color:ICE,emissive:0x1d5a86,transparent:true,opacity:.95}));
    ice.scale.set(.8,.8,1.5);
    const mGlow=new THREE.Mesh(R.magmaG,basic(HOT,{...add,opacity:.5}));mGlow.scale.setScalar(1.7);magma.add(mGlow);
    const iGlow=new THREE.Mesh(R.iceG,basic(ICE,{...add,opacity:.4}));iGlow.scale.setScalar(1.6);ice.add(iGlow);
    const WIND=.3;sfx('shine');

    // 1) wind-up: ember and ice chip circle the cast point in opposite directions and clash
    const pair=new THREE.Group();pair.add(magma,ice);pair.position.copy(o.at);
    fx(pair,WIND,(f,dt,k)=>{const r=.75*(1-k*k)+.05,a=k*9;
      magma.position.set(Math.cos(a)*r,Math.sin(k*Math.PI)*.25,Math.sin(a)*r);
      ice.position.set(Math.cos(-a+Math.PI)*r,-Math.sin(k*Math.PI)*.15,Math.sin(-a+Math.PI)*r);
      magma.rotation.x+=dt*8;ice.rotation.y+=dt*10;
      if(Math.random()<dt*30)puff(pair.position.clone().add(magma.position),HOT,{n:1,spd:.3,life:.25,size:.05});
      if(Math.random()<dt*30)puff(pair.position.clone().add(ice.position),PALE,{n:1,spd:.3,life:.25,size:.05})});

    later(WIND,()=>{
      pair.remove(magma,ice);
      sfx('steam');lightAt(o.at,0xffe0c0,2.2);
      for(let i=0;i<6;i++){const a=i*TAU/6;steam(fx,o.at,new V(Math.cos(a)*2.2,rnd(.2,1),Math.sin(a)*2.2),{size:.12,grow:2,life:.45,op:.7})}
      // 2) flight: the two halves corkscrew around each other, steam jets from the seam
      const kettle=new THREE.Group();kettle.add(magma,ice);
      const core=new THREE.Mesh(R.puffG,steamMat(.55));core.scale.setScalar(.12);kettle.add(core);
      let jet=0;
      const p=proj({pos:o.at,dir,speed:12,size:.2,color:0xffffff,core:0xffd0b0,life:.9,extra:kettle,
        update:(p,dt)=>{
          p.m.rotation.set(0,0,0);                                  // keep the helix aligned to the flight line
          const a=p.t*22,r=.22;
          const off=side.clone().multiplyScalar(Math.cos(a)*r).addScaledVector(UP,Math.sin(a)*r);
          magma.position.copy(off);ice.position.copy(off).negate();
          magma.rotation.x+=dt*9;magma.rotation.y+=dt*6;ice.lookAt(p.m.position.clone().add(dir));ice.rotateZ(a);
          core.scale.setScalar(.12+.04*Math.sin(p.t*40));core.rotation.y+=dt*8;
          if((jet+=dt)>.045){jet=0;                                  // a hissing jet out of the seam, alternating sides
            const out=new V().crossVectors(dir,off).normalize().multiplyScalar(Math.random()<.5?1:-1);
            steam(fx,p.m.position,out.multiplyScalar(rnd(1.2,2.2)).addScaledVector(dir,-2).add(new V(0,.6,0)),{size:.07,grow:2.6,life:.55,op:.55});
            if(Math.random()<.4)puff(p.m.position.clone().add(magma.position),EMBER,{n:1,spd:.4,life:.3,size:.05,g:3});
            if(Math.random()<.4)puff(p.m.position.clone().add(ice.position),ICE,{n:1,spd:.4,life:.3,size:.05,g:3})}
        },
        onHit:()=>{},
        onEnd:pt=>geyser(fx,pt)});
      // the shared projectile makes a plain ball: hide it, the kettle replaces it
      p.m.children[0].visible=p.m.children[1].visible=false;
    });
  };

  // 3) impact: geyser of steam, hot and cold rings, then 4) the lingering cloud
  function geyser(fx,pt){
    const R=assets(),c=pt.clone().setY(0);
    sfx('steam');sfx('boom');lightAt(pt,0xffd6a0,2);B.shake=Math.max(B.shake||0,.1);
    burst(pt,PALE,8,4,.12);burst(pt,EMBER,6,3,.1);
    // geyser: lumps shoot up in a column, then mushroom outward at the top
    for(let i=0;i<9;i++){const h=.4+i*.38,del=i*.03,ang=rnd(0,TAU);
      const m=new THREE.Mesh(R.puffG,steamMat(.75));m.position.copy(c);m.rotation.set(rnd(0,3),rnd(0,3),0);
      fx(m,1.2+del,(f,dt)=>{const t=Math.max(0,f.t-del),rise=Math.min(1,t/.28),e=1-Math.pow(1-rise,3);
        const spread=Math.max(0,t-.25)*(i>5?1.6:.4);
        m.position.set(c.x+Math.cos(ang)*spread,h*e+Math.max(0,t-.28)*.6,c.z+Math.sin(ang)*spread);
        m.scale.setScalar(t<=0?.01:(.22+i*.03)*(1+t*1.8)*(i>5?1.3:1));m.rotation.y+=dt*2;
        m.material.opacity=.75*Math.max(0,1-Math.max(0,t-.45)/.75)})}
    // hot ring rolls out one way, cold ring the other
    [[EMBER,2.9,.45,1],[ICE,3.3,.65,-1]].forEach(([col,to,life,spin],j)=>{
      const ring=new THREE.Mesh(R.ringG,basic(col,{...add,opacity:1,side:THREE.DoubleSide}));ring.position.copy(c).setY(.05+j*.01);
      fx(ring,life,(f,dt,k)=>{ring.scale.setScalar(.3+k*to);ring.material.opacity=1-k;ring.rotation.y=spin*k*2})});
    cloud(fx,c);
  }

  function cloud(fx,c){
    const R=assets(),LIFE=4.5;
    // the wet patch under the cloud
    const wet=new THREE.Mesh(R.decalG,new THREE.MeshBasicMaterial({map:R.wetT,transparent:true,depthWrite:false}));wet.rotation.y=rnd(0,TAU);
    wet.position.copy(c).setY(.022);
    fx(wet,LIFE+.6,(f,dt)=>{const t=f.t;wet.scale.setScalar(6.4*Math.min(1,t/.5));wet.material.opacity=t>LIFE?Math.max(0,1-(t-LIFE)/.6):.85});
    // the cloud: a ring of lumpy lit puffs high up, a ground-hugging mist layer, and an ember heart
    const cl=new THREE.Group(),lumps=[],mist=[];
    for(let i=0;i<16;i++){const a=i*TAU/13+rnd(-.2,.2),r=i<3?rnd(0,.7):rnd(1.2,2.7);
      const m=new THREE.Mesh(R.puffG,steamMat(0));m.rotation.set(rnd(0,3),rnd(0,3),0);
      m.userData={x:Math.cos(a)*r,z:Math.sin(a)*r,y:rnd(1.9,2.5)+(i<3?.4:0),s:rnd(.7,1.05)*(i<3?1.3:1),ph:rnd(0,TAU)};cl.add(m);lumps.push(m)}
    for(let i=0;i<7;i++){const a=i*TAU/7,m=new THREE.Mesh(R.puffG,steamMat(0));m.scale.set(.9,.25,.9);
      m.userData={x:Math.cos(a)*1.9,z:Math.sin(a)*1.9,ph:rnd(0,TAU)};cl.add(m);mist.push(m)}
    const heart=new THREE.Mesh(R.puffG,basic(EMBER,{...add,opacity:0}));heart.position.y=2.2;cl.add(heart);
    const heart2=new THREE.Mesh(R.puffG,basic(HOT,{...add,opacity:0}));heart2.position.set(.9,2,-.5);cl.add(heart2);
    let drip=0;
    area({pos:c.clone(),r:3.2,life:LIFE,every:.4,obj:cl,
      onUpdate:(a,dt)=>{
        const t=a.t,inK=Math.min(1,t/.45),outK=Math.min(1,(a.life-t)/.8),vis=inK*outK;
        cl.rotation.y+=dt*.35;
        lumps.forEach((m,i)=>{const u=m.userData,b=Math.sin(t*1.6+u.ph);
          m.position.set(u.x*(.6+.4*inK),u.y-(1-inK)*1.2+b*.08+(1-outK)*1.1,u.z*(.6+.4*inK));
          m.scale.setScalar(u.s*(.5+.5*inK)*(1+.06*b)*(1+(1-outK)*.5));m.material.opacity=.5*vis});
        mist.forEach(m=>{const u=m.userData;m.position.set(u.x,.18+.05*Math.sin(t*2+u.ph),u.z);m.rotation.y+=dt*.5;m.material.opacity=.28*vis});
        const beat=.5+.5*Math.sin(t*5)*Math.sin(t*1.7);
        heart.scale.setScalar(.6+.2*beat);heart.material.opacity=(.4+.45*beat)*vis;
        heart2.scale.setScalar(.4+.12*beat);heart2.material.opacity=(.3+.4*(1-beat))*vis;
        // cold droplets fall from the belly, plink on the wet patch
        if(vis>.5&&(drip+=dt)>.04){drip=0;
          const rr=Math.sqrt(Math.random())*2.4,aa=rnd(0,TAU),start=c.clone().add(new V(Math.cos(aa)*rr,1.7,Math.sin(aa)*rr));
          const d=new THREE.Mesh(R.dropG,basic(Math.random()<.8?ICE:PALE,{transparent:true,opacity:.9}));d.position.copy(start);let vy=-3;
          fx(d,1.2,(f,dt)=>{vy-=12*dt;d.position.y+=vy*dt;
            if(d.position.y<=.04){const rip=new THREE.Mesh(R.ripG,basic(PALE,{...add,opacity:.8,side:THREE.DoubleSide}));rip.position.copy(d.position).setY(.04);
              fx(rip,.35,(g,dt,k)=>{rip.scale.setScalar(.05+k*.22);rip.material.opacity=.8*(1-k)});return false}})}
        // now and then a wisp curls up off the top, warm or cold
        if(vis>.3&&Math.random()<dt*4)steam(fx,c.clone().add(new V(rnd(-1.5,1.5),2.7,rnd(-1.5,1.5))),new V(rnd(-.3,.3),rnd(.6,1.1),rnd(-.3,.3)),{size:.18,grow:1.5,life:1.1,op:.4,drag:.3});
        if(vis>.3&&Math.random()<dt*6)puff(c.clone().add(new V(rnd(-2,2),.25,rnd(-2,2))),PALE,{n:1,spd:.4,up:1.4,life:.7,size:.09});
      },
      onTick:g=>{hurt(g,3,'#e8f0ff');g.slow=Math.max(g.slow,1);g.burn=Math.max(g.burn,1);
        // scald: a little hissing burst of steam with an ember fleck on whoever is inside
        const gp=gpos(g);for(let i=0;i<2;i++)steam(fx,gp.clone().add(new V(rnd(-.3,.3),rnd(-.1,.3),rnd(-.3,.3))),new V(rnd(-.6,.6),rnd(.8,1.4),rnd(-.6,.6)),{size:.1,grow:2,life:.5,op:.6});
        puff(gp,EMBER,{n:2,spd:.8,up:1.2,life:.35,size:.06})}});
    sfx('steam');
  }
})();
