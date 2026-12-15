// Charged Typhoon (Lightning + Wind + Wind + Wind)
// Look: a storm serpent. The wizard whirls three wind crescents round the staff gem while a gold spark swells
// between them (wind-up), then the spark drops as a bolt into the ground ahead and a small dark sea opens there.
// Out of it climbs a slate cloud serpent: horned head first, then a long body of puffy cloud scales with gold
// spikes along its back, coiling up in a spiral round a column of slanting rain. A crackling lightning spine
// runs head to tail, three pale gust bands race round the coil, and rings of whitecaps keep rolling outward
// across the little sea, which travels with the storm along the aim and leaves charged puddles behind it that
// spit sparks (travel).
// Every pulse, the serpent's mouth flares and it breathes a bolt down onto one creature in reach, and every
// creature inside the sea gets a splash of rain and a gold static halo that tightens round it (impact).
// When the storm runs out, the serpent uncoils and climbs away into the sky, fading, and a last thunderclap
// forks down into the sea, which bursts in a ring of spray and drains away, leaving the puddles to fizzle
// out (linger).
// Gameplay is unchanged from the shared engine (storm form, 1 lightning, 3 wind): a speed 3.2 storm that
// travels along the aim for 5.2s; every .4s it deals 7.04 damage (3.2 x 2.2) and a .3s stun to creatures
// within 2.8, and zaps one random creature within 4 for 8.8 more. The wind-up plays while the storm is
// already on its way, so the timing of every hit matches the shared engine.
{
  const SLATE=0x56617a,BOLT=0xffe14d,BOLT_HI=0xfffbe0,SEA=0x1f3f62,SEA_HI=0x3c6f9a,FOAM=0xeaf6ff,RAIN=0xbcd6f2,GUST=0xe2fff0,PUDDLE=0x24405e;
  const clamp01=x=>Math.min(1,Math.max(0,x));
  const ease=x=>1-Math.pow(1-clamp01(x),3);
  const segGeo=flat(new THREE.DodecahedronGeometry(1,0));
  const spikeGeo=flat(new THREE.ConeGeometry(.08,.3,4));
  const snoutGeo=flat(new THREE.OctahedronGeometry(1,0));
  const eyeGeo=new THREE.OctahedronGeometry(.065,0);
  const mouthGeo=new THREE.IcosahedronGeometry(.12,0);
  const hornGeo=(()=>{const s=new THREE.Shape();[[0,0],[.07,0],[.03,.14],[.1,.14],[-.02,.38],[.01,.2],[-.06,.2]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));return new THREE.ShapeGeometry(s)})();
  const seaGeo=new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2);
  const foamGeo=new THREE.RingGeometry(.9,1,22,1,0,2.1).rotateX(-Math.PI/2);
  const puddleGeo=new THREE.CircleGeometry(1,8).rotateX(-Math.PI/2);
  const haloGeo=new THREE.TorusGeometry(1,.05,3,14).rotateX(Math.PI/2);
  const gustGeo=new THREE.TorusGeometry(1,.035,3,14,2.4).rotateX(Math.PI/2);
  const crescentGeo=new THREE.TorusGeometry(.32,.035,3,10,2.2);

  CAST['lightning+wind+wind+wind']=function(o){
    const SPEED=3.2,LIFE=5.2,TICK=.4,R=2.8,ZR=4,M=2.2,WIND=.45,FIN=1.5,LING=1.8,SEA_R=2.5;
    const C={fire:0,ice:0,lightning:1,wind:3};
    const staff=o.at.clone();
    const root=new THREE.Group();
    const glow=(c,op)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    const soft=(c,op)=>basic(c,{transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide});
    const fx=[];// short-lived bits: {m,t,life,fn}
    const addFx=(m,life,fn)=>{root.add(m);fx.push({m,t:0,life,fn})};
    sfx('wind');

    /* wind-up: three wind crescents whirl round the gem, a gold spark swells between them */
    const crescents=[0,1,2].map(i=>{const m=new THREE.Mesh(crescentGeo,glow(GUST,0));m.position.copy(staff);root.add(m);return m});
    const spark=new THREE.Mesh(mouthGeo,glow(BOLT,0));spark.position.copy(staff);root.add(spark);

    /* the storm itself: everything that travels lives in ty */
    const ty=new THREE.Group();ty.position.copy(staff).setY(0).addScaledVector(o.dir,.2);root.add(ty);
    const sea=new THREE.Mesh(seaGeo,soft(SEA,0));sea.position.y=.035;sea.scale.setScalar(.01);ty.add(sea);
    const seaHi=new THREE.Mesh(seaGeo,soft(SEA_HI,0));seaHi.position.y=.045;seaHi.scale.setScalar(.01);ty.add(seaHi);
    const foams=[0,1,2,3,4,5].map(i=>{const m=new THREE.Mesh(foamGeo,soft(FOAM,0));m.position.y=.06;m.rotation.y=rnd(0,TAU);m.userData={ph:i/6,spin:(i%2?1:-1)*rnd(.8,1.6)};ty.add(m);return m});
    const gusts=[0,1,2].map(i=>{const m=new THREE.Mesh(gustGeo,glow(GUST,0));m.position.y=.7+i*.85;m.userData={r:2.15-i*.25,spin:6+i*1.5};ty.add(m);return m});

    /* rain column: slanting streaks that fall and turn with the storm */
    const RN=46,rain=[],rpos=new Float32Array(RN*6);
    for(let i=0;i<RN;i++)rain.push({a:rnd(0,TAU),r:rnd(.15,1.15),y:rnd(0,3.3)});
    const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rpos,3));
    const rainLines=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:RAIN,transparent:true,opacity:0,depthWrite:false}));rainLines.frustumCulled=false;ty.add(rainLines);

    /* the serpent */
    const bodyMat=new THREE.MeshLambertMaterial({color:SLATE,transparent:true,opacity:1});bodyMat.emissive=new THREE.Color(0x141c2c);
    const spikeMat=new THREE.MeshLambertMaterial({color:BOLT,transparent:true,opacity:1});spikeMat.emissive=new THREE.Color(0x8a6a10);
    const N=18,segs=[];
    for(let i=0;i<N-1;i++){const s=i/(N-1),g=new THREE.Group(),sz=.12+.26*Math.pow(s,.75);
      const b=new THREE.Mesh(segGeo,bodyMat);b.scale.set(sz,sz*.85,sz*1.3);b.rotation.z=i*.7;g.add(b);
      const sp=new THREE.Mesh(spikeGeo,spikeMat);sp.position.set(0,sz*.85,-sz*.2);sp.rotation.x=-.5;sp.scale.setScalar(.6+sz*1.6);g.add(sp);
      g.visible=false;ty.add(g);segs.push({g,s,sz})}
    const head=new THREE.Group();head.visible=false;ty.add(head);
    {const sn=new THREE.Mesh(snoutGeo,bodyMat);sn.scale.set(.27,.2,.5);sn.position.z=.08;head.add(sn);
      const jaw=new THREE.Mesh(snoutGeo,bodyMat);jaw.scale.set(.2,.09,.36);jaw.position.set(0,-.14,.14);head.add(jaw);
      [-1,1].forEach(sd=>{const e=new THREE.Mesh(eyeGeo,basic(BOLT_HI));e.position.set(sd*.17,.09,.2);head.add(e);
        const h=new THREE.Mesh(hornGeo,spikeMat);h.position.set(sd*.13,.14,-.12);h.rotation.set(-1.05,0,sd*.35);h.scale.set(sd,1,1);head.add(h)})}
    const mouth=new THREE.Mesh(mouthGeo,glow(BOLT,0));mouth.position.set(0,-.06,.5);head.add(mouth);
    segs.push({g:head,s:1,sz:.4,head:true});
    const spineN=N*2-1,spinePos=[0,1].map(()=>new Float32Array(spineN*3));
    const spines=[0,1].map(k=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(spinePos[k],3));
      const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:k?BOLT_HI:BOLT,transparent:true,opacity:0,depthWrite:false}));l.frustumCulled=false;ty.add(l);return l});

    // where along the coil a body point sits (ty-local); ph spins, rs shrinks the coil, lift raises it
    const coil=(s,ph,rs,lift)=>{const th=ph+s*2.35*Math.PI,r=(1.6-.6*s)*rs;
      return new V(Math.cos(th)*r,.22+s*2.9+lift*(.4+s)+Math.sin(ph*1.7+s*7)*.07,Math.sin(th)*r)};
    let ph=0,mouthT=0,endT=-1,pos=ty.position.clone(),puddleAcc=0,arcAcc=0,spineAcc=0,clapped=false,dropped=false;

    function breathe(g){const hp=head.getWorldPosition(new V());mouthT=.25;
      zap(hp,gpos(g),BOLT,.45);zap(hp,gpos(g),BOLT_HI,.2);lightAt(g.pos,BOLT,4);sfx('zap')}
    function halo(g){const m=new THREE.Mesh(haloGeo,glow(BOLT,.9));const gp=gpos(g);m.position.copy(gp);
      addFx(m,.55,(f,k)=>{m.scale.setScalar(.9*(1-.6*k)+.05);m.position.y=gp.y+.15*Math.sin(k*9);m.rotation.y+=.3;m.material.opacity=.9*(1-k)});
      puff(gp.clone().add(new V(0,.6,0)),RAIN,{n:6,spd:1.4,g:5,life:.45,size:.07})}

    /* the driver: same projectile, speed, life and pulses as the shared engine's storm */
    const at=o.at.clone();at.y=.9;let acc=0;
    const p=proj({pos:at,dir:o.dir,speed:SPEED,size:.01,color:GUST,life:LIFE,noHit:1,
      update:(p,dt)=>{acc+=dt;const q=p.m.position.clone().setY(0);pos.copy(q);
        if(acc>TICK){acc=0;
          for(const g of alive())if(g.pos.distanceTo(q)<R){applyFX(g,3.2*M,C,'#9cffb0');halo(g)}
          const ts=alive().filter(g=>g.pos.distanceTo(q)<ZR);if(ts.length){const g=ts[Math.random()*ts.length|0];breathe(g);applyFX(g,4*M,C,'#ffe14d')}}}});
    p.m.visible=false;

    area({pos:new V(),r:0,life:1e9,every:1e9,obj:root,onUpdate:(a,dt)=>{
      const t=a.t;dt=Math.min(dt,.1);
      if(endT<0&&(p.done||p.t>=LIFE))endT=t;
      const ft=endT<0?0:t-endT; // time since the storm ran out
      ty.position.copy(pos);

      /* wind-up */
      const wk=t/WIND;
      crescents.forEach((m,i)=>{const an=t*14+i*TAU/3,r=.55*(1-.6*clamp01(wk));
        m.position.set(staff.x+Math.cos(an)*r,staff.y+.05*Math.sin(t*20+i),staff.z+Math.sin(an)*r);
        m.rotation.set(Math.PI/2,0,-an);m.material.opacity=wk<1?.85*clamp01(wk*4):0});
      spark.scale.setScalar(wk<1?.3+1.2*ease(wk):.01);spark.material.opacity=wk<1?.9*clamp01(wk*3):0;
      if(wk<1&&Math.random()<dt*30)puff(staff.clone().add(new V(rnd(-.4,.4),rnd(-.2,.3),rnd(-.4,.4))),GUST,{n:1,spd:.6,life:.3,size:.05});
      if(!dropped&&t>=WIND){dropped=true;zap(staff,ty.position.clone().setY(.05),BOLT,.3);lightAt(ty.position,BOLT,4);sfx('zap');
        burst(ty.position.clone().setY(.2),FOAM,12,3,.1)}

      /* the sea opens, rolls whitecaps, then bursts and drains away */
      const open=ease((t-WIND+.08)/.4),drain=ft>.6?clamp01((ft-.6)/.9):0,seaK=open*(1-drain);
      sea.scale.setScalar(.01+SEA_R*open*(1+.15*drain));sea.material.opacity=.72*seaK;
      seaHi.scale.setScalar(.01+SEA_R*.62*open+.08*Math.sin(t*5));seaHi.material.opacity=.32*seaK;seaHi.rotation.y-=dt*2;
      foams.forEach(m=>{const k=(t*.55+m.userData.ph)%1;m.scale.setScalar(.45+k*(SEA_R+.2)*(1+.6*drain));m.rotation.y+=m.userData.spin*dt;m.material.opacity=.85*(1-k)*seaK});
      if(seaK>.3&&Math.random()<dt*24){const an=rnd(0,TAU);puff(ty.position.clone().add(new V(Math.cos(an)*SEA_R*.95,.15,Math.sin(an)*SEA_R*.95)),FOAM,{n:1,spd:.6,up:1.6,life:.4,size:.06})}

      /* rain */
      const rainK=clamp01((t-WIND)/.4)*(1-clamp01(ft/.7));rainLines.material.opacity=.55*rainK;
      for(let i=0;i<RN;i++){const d=rain[i];d.y-=dt*8;d.a+=dt*2.2;if(d.y<0){d.y+=3.3;d.r=rnd(.15,1.15)}
        const x=Math.cos(d.a)*d.r,z=Math.sin(d.a)*d.r,tx=-Math.sin(d.a)*.16,tz=Math.cos(d.a)*.16;
        rpos.set([x,d.y,z,x-tx,d.y+.42,z-tz],i*6)}
      rainGeo.attributes.position.needsUpdate=true;

      /* gust bands */
      gusts.forEach((m,i)=>{m.rotation.y+=m.userData.spin*dt;m.scale.setScalar(m.userData.r*(1+.4*ft));m.position.y=.7+i*.85+ft*1.5;m.material.opacity=.28*clamp01((t-WIND-.1*i)/.3)*(1-clamp01(ft/.8))});

      /* the serpent climbs out of the sea head first, coils, then uncoils into the sky */
      ph+=dt*(5+2*ft);
      const emerge=clamp01((t-WIND+.05)/.6),rs=1-.75*ease(ft/FIN),lift=ft*ft*3.2+ft*1.2;
      bodyMat.opacity=spikeMat.opacity=1-clamp01((ft-.5)/(FIN-.5));
      const shown=[];
      segs.forEach(sg=>{const se=sg.s-(1-emerge);// shifted down the coil until emerged
        if(se<0||bodyMat.opacity<=0.01){sg.g.visible=false;return}
        const a=coil(se,ph,rs,lift),b=coil(Math.min(1.02,se+.03),ph,rs,lift);
        sg.g.visible=true;sg.g.position.copy(a);sg.g.quaternion.setFromUnitVectors(new V(0,0,1),b.sub(a).normalize());
        if(sg.head){sg.g.rotateX(-.25+.18*Math.sin(t*4));sg.g.scale.setScalar(1.45+.35*mouthT)}
        shown.push(sg)});
      mouthT=Math.max(0,mouthT-dt);mouth.material.opacity=.25+.75*mouthT/.25*(mouthT>0?1:0)+.15*Math.sin(t*20);
      if(mouthT>0)mouth.scale.setScalar(1+mouthT*6);else mouth.scale.setScalar(1);

      /* lightning spine along the back */
      spineAcc+=dt;
      if(spineAcc>.05){spineAcc=0;
        for(let k=0;k<2;k++){const arr=spinePos[k],jit=k?.05:.12;let last=null,n=0;
          for(let i=0;i<segs.length;i++){const sg=segs[i];const v=sg.g.visible?sg.g.position.clone().add(new V(0,sg.sz*1.05,0)):null;
            const w=v||last||new V(0,-5,0);
            if(i){const m=(last||w).clone().lerp(w,.5).add(new V(rnd(-jit,jit)*2,rnd(-jit,jit),rnd(-jit,jit)*2));arr.set([m.x,m.y,m.z],n*3);n++}
            arr.set([w.x+rnd(-jit,jit),w.y,w.z+rnd(-jit,jit)],n*3);n++;if(v)last=v}
          spines[k].geometry.attributes.position.needsUpdate=true}}
      const sp=shown.length>2?bodyMat.opacity*(.7+.3*Math.random()):0;spines[0].material.opacity=sp;spines[1].material.opacity=sp*.8;

      /* the coil charges the sea with little arcs */
      arcAcc+=dt;
      if(endT<0&&shown.length>4&&arcAcc>.28){arcAcc=0;const sg=shown[Math.random()*shown.length|0];const from=sg.g.position.clone().add(ty.position);
        const an=rnd(0,TAU),r=rnd(.4,SEA_R*.9);zap(from,ty.position.clone().add(new V(Math.cos(an)*r,.05,Math.sin(an)*r)),BOLT,.2)}

      /* charged puddles left behind */
      puddleAcc+=dt;
      if(endT<0&&t>WIND+.3&&puddleAcc>.32){puddleAcc=0;
        const an=rnd(0,TAU),r=rnd(1.4,2.3),c=ty.position.clone().add(new V(Math.cos(an)*r,.025,Math.sin(an)*r));
        const m=new THREE.Mesh(puddleGeo,soft(PUDDLE,0));m.position.copy(c);m.rotation.y=rnd(0,TAU);const sc=rnd(.35,.7);
        addFx(m,2.6+LING*.5,(f,k)=>{m.scale.set(sc*1.3*Math.min(1,f.t*5),1,sc*Math.min(1,f.t*5));m.material.opacity=.55*(1-clamp01((k-.6)/.4));
          if(k<.8&&Math.random()<.05)puff(c.clone().add(new V(rnd(-.3,.3)*sc*2,.06,rnd(-.3,.3)*sc*2)),BOLT,{n:2,spd:1.2,up:1,life:.25,size:.04})})}

      /* finale: thunderclap into the sea */
      if(ft>=.55&&!clapped){clapped=true;const g0=ty.position.clone();
        for(let j=0;j<3;j++)zap(g0.clone().add(new V(rnd(-1,1),9,rnd(-1,1))),g0.clone().add(new V(rnd(-.6,.6),.05,rnd(-.6,.6))),j?BOLT:BOLT_HI,.6);
        lightAt(g0,BOLT_HI,9);B.shake=Math.max(B.shake,.3);sfx('zap');sfx('boom');
        for(let j=0;j<20;j++){const an=j/20*TAU;puff(g0.clone().add(new V(Math.cos(an)*SEA_R*.8,.2,Math.sin(an)*SEA_R*.8)),j%3?FOAM:RAIN,{n:1,spd:1.2,up:3.2,g:6,life:.7,size:.1})}
        burst(g0.clone().setY(.3),FOAM,18,4,.12)}

      /* short-lived bits */
      for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;const k=f.t/f.life;if(k>=1){root.remove(f.m);fx.splice(i,1);continue}f.fn(f,k)}

      if(endT>=0&&ft>FIN&&a.life>1e8)a.life=t+LING;
    }});
  };
}
