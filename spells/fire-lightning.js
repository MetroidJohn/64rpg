// Plasma Lance (fire + lightning)
// Look: a rail-gun of the elements. Three spinning hex rings (flame orange, storm gold,
// plasma pink) snap into line in front of the staff with arcs jumping between them, then
// a white-hot needle of plasma fires straight through them. In flight a flame ribbon and
// a crackling lightning ribbon corkscrew around the lance and a pink rail scar hangs in
// the air behind it. Every creature it pierces gets a ring shockwave across the lance's
// path, a spray of molten droplets out the far side and a glowing slag puddle on the
// ground. While the target burns, plasma arcs keep grounding from it into the puddle.
// Gameplay is unchanged: speed 34, pierces, 22 damage, 2 s burn, 0.3 s stun.
// The only timing change is a 0.3 s charge before the lance leaves the staff.
(function(){
  const PINK=0xff4dd2,PALE=0xff8ae6,WHITE=0xffffff,FLAME=0xff7a2a,GOLD=0xffe14d,DEEP=0xc0206a;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  // solid (non additive) colour so pink still reads as pink over the bright grass
  const sol=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),FWD=new V(0,0,1),AX=[new V(1,0,0),UP,new V(0,0,1)];

  // Flat quads crossed on up to three axes along a polyline, so thin beams still read at 240p.
  function ribbon(pts,w,taper=.55){
    const pos=[],d=new V(),s=new V();
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);if(d.lengthSq()<1e-6)continue;d.normalize();
      const ww=w*(1-taper*(1-i/(pts.length-1)));
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(ww/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}
  const setGeo=(m,g)=>{m.geometry.dispose();m.geometry=g};

  // Shared geometry (never disposed).
  const hexGeo=new THREE.RingGeometry(.42,.52,6,1);
  const shockGeo=new THREE.RingGeometry(.55,.8,8,1);
  const dropGeo=new THREE.TetrahedronGeometry(.07,0);
  const nodeGeo=new THREE.OctahedronGeometry(.06,0);
  const lanceGeo=new THREE.OctahedronGeometry(.16,0);
  const SHARED=new Set([hexGeo,shockGeo,dropGeo,nodeGeo,lanceGeo]);
  // 16px slag puddle: white-hot centre cooling to dark red, ragged edge (bilinear, N64 style)
  const slagT=tex(16,(x,s)=>{x.clearRect(0,0,s,s);
    const rows=[[4,11],[2,13],[1,14],[1,14],[0,15],[0,15],[1,15],[0,14],[0,15],[1,15],[0,14],[1,14],[2,13],[2,12],[4,11]];
    rows.forEach(([a,b],y)=>{x.fillStyle='#5a0c20';x.fillRect(a,y,b-a+1,1)});
    x.fillStyle='#c0206a';x.fillRect(3,3,10,9);x.fillStyle='#ff4dd2';x.fillRect(5,5,6,5);x.fillStyle='#ffd0f0';x.fillRect(7,6,2,3);
    x.fillStyle='#ff9a40';[[2,8],[13,6],[9,13],[4,2]].forEach(([a,b])=>x.fillRect(a,b,1,1))});
  const slagGeo=new THREE.PlaneGeometry(1.7,1.7).rotateX(-Math.PI/2);

  // One manager per cast drives every custom piece. Areas are cleared on battle end and
  // never hold up the turn, so the enemy phase starts as soon as the lance is gone.
  function runner(life){
    const list=[];
    const kill=f=>{scene.remove(f.m);f.m.traverse(m=>{if(m.isMesh){if(!SHARED.has(m.geometry))m.geometry.dispose();m.material.dispose()}})};
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){kill(f);list.splice(i,1)}}
      if(a.t+dt>=a.life){list.forEach(kill);list.length=0}
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }

  const CH=.3; // charge time before the lance fires

  CAST['fire+lightning']=function(o){
    const fx=runner(6),dir=o.dir.clone().normalize(),at=o.at.clone();
    const side=new V().crossVectors(dir,UP).normalize(),up2=new V().crossVectors(side,dir).normalize();
    const q=new THREE.Quaternion().setFromUnitVectors(FWD,dir);

    /* 1) charge: three accelerator rings line up in front of the staff */
    const RC=[FLAME,GOLD,PINK],rings=[];
    for(let i=0;i<3;i++){
      const g=new THREE.Group(),r=new THREE.Mesh(hexGeo,sol(RC[i],0));g.add(r);
      const nodes=[];for(let j=0;j<3;j++){const n=new THREE.Mesh(nodeGeo,add(WHITE,0));g.add(n);nodes.push(n)}
      const ctr=at.clone().addScaledVector(dir,.35+i*.55);g.position.copy(ctr);g.quaternion.copy(q);
      const sc=1.45-i*.22,del=i*.06;
      const ring={g,ctr,fired:false};rings.push(ring);
      fx(g,CH+.35,f=>{
        if(f.t<CH){const k=Math.max(0,Math.min(1,(f.t-del)/(CH-del)));
          g.scale.setScalar(sc*(2.2-1.2*k));r.material.opacity=k;r.rotation.z=(i%2?-1:1)*f.t*(6+k*18);
          nodes.forEach((n,j)=>{const a=r.rotation.z+j*TAU/3;n.position.set(Math.cos(a)*.47,Math.sin(a)*.47,0);n.material.opacity=k;n.rotation.y+=.5})}
        else{ // the lance passes through: the ring flares and blows outward
          if(!ring.fired){ring.fired=true;puff(ctr,RC[i],{n:5,spd:2.5,life:.25,size:.07})}
          const k=(f.t-CH)/.35;g.scale.setScalar(sc*(1+k*1.2));r.material.opacity=1-k;nodes.forEach(n=>n.material.opacity=1-k);r.rotation.z+=.3}
      });
    }
    // arcs jumping ring to ring while charging
    const chArcs=[0,1].map(()=>new THREE.Mesh(new THREE.BufferGeometry(),add(PALE)));
    const chg=new THREE.Group();chArcs.forEach(m=>chg.add(m));let re=0;
    fx(chg,CH,(f,dt)=>{if((re-=dt)>0)return;re=.045;
      chArcs.forEach((m,i)=>{const a=rings[i].ctr,b=rings[i+1].ctr,ang=rnd(0,TAU),off=side.clone().multiplyScalar(Math.cos(ang)*.45).addScaledVector(up2,Math.sin(ang)*.45);
        setGeo(m,ribbon(jag(a.clone().add(off),b.clone().add(off.clone().multiplyScalar(.8)),4,.12),.06,0));m.material.opacity=f.t>CH*.25?1:0})});
    // sparks drawn into the staff tip
    fx(new THREE.Group(),CH,f=>{if(Math.random()<.6){const p=at.clone().add(new V(rnd(-1,1),rnd(-.6,.8),rnd(-1,1)).setLength(rnd(.7,1.1)));
      const c=Math.random()<.5?FLAME:GOLD,m=new THREE.Mesh(nodeGeo,add(c));m.position.copy(p);const from=p.clone();
      fx(m,.2,g=>{m.position.lerpVectors(from,at,g.t/.2);m.rotation.x+=.4})}});
    sfx('zap');later(.15,()=>sfx('fire'));

    /* 2) flight */
    later(CH,()=>{
      sfx('zap');sfx('boom');lightAt(at,PINK,3);B.shake=Math.max(B.shake||0,.1);
      burst(at,WHITE,8,4,.09);
      // lance: long white needle with a pink sheath, plus double helix and rail scar
      const needle=new THREE.Mesh(lanceGeo,basic(WHITE));needle.scale.set(.55,.55,4.2);
      const sheath=new THREE.Mesh(lanceGeo,sol(PINK,.75));sheath.scale.set(1.3,1.3,5.5);
      const head=new THREE.Mesh(nodeGeo,add(PALE));head.scale.setScalar(3);head.position.z=.6;
      const lance=new THREE.Group();lance.add(needle,sheath,head);lance.quaternion.copy(q);
      const flameH=new THREE.Mesh(new THREE.BufferGeometry(),sol(FLAME,.95));
      const boltH=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD));
      const scarO=new THREE.Mesh(new THREE.BufferGeometry(),sol(PINK,.7)),scarI=new THREE.Mesh(new THREE.BufferGeometry(),add(PALE,.7));
      const trail=new THREE.Group();trail.add(flameH,boltH,scarO,scarI);
      const tf=fx(trail,2.2,()=>{});
      const hist=[];let tipD=0,endD=-1,hre=0;
      const hits=[];
      const pr=proj({pos:at,dir,speed:34,size:.18,shard:1,color:PINK,core:WHITE,life:.9,pierce:1,extra:lance,
        update:(p,dt)=>{
          p.m.children[0].visible=p.m.children[1].visible=false; // our own lance replaces the default shard
          lance.quaternion.identity();sheath.scale.set(1.3+Math.sin(p.t*70)*.25,1.3+Math.sin(p.t*70)*.25,5.5);head.rotation.z+=.6;
          tipD=p.t*34;hist.push(tipD);
          if(Math.random()<.5)puff(p.m.position,Math.random()<.5?PALE:FLAME,{n:1,spd:.6,life:.3,size:.07});
        },
        onHit:g=>{hurt(g,22,'#ff8ae6');g.burn=Math.max(g.burn,2);g.stun=Math.max(g.stun,.3);lightAt(g.pos,PINK,3);hits.push(g);pierce(fx,g,dir,q)},
        onEnd:p=>{endD=tipD;burst(p,PINK,10);puff(p,FLAME,{n:6,spd:2,life:.3})}});
      // helix ribbons and rail scar, rebuilt each frame from the lance's travelled distance
      tf.tick=(f,dt)=>{
        const head=endD>=0?endD:tipD;
        const fade=endD>=0?Math.max(0,1-(f.t-endD/34)/.6):1;
        // rail scar: tail chases the head, stays up to 6 units long, lingers once the lance is gone
        const tail=Math.max(0,head-6-(endD>=0?(f.t-endD/34)*20:0));
        if(head-tail>.05){const A=at.clone().addScaledVector(dir,tail),Bp=at.clone().addScaledVector(dir,head);
          setGeo(scarO,ribbon([A,Bp],.2,1));setGeo(scarI,ribbon([A,Bp],.06,1));}
        scarO.material.opacity=.7*fade;scarI.material.opacity=.8*fade;
        // corkscrews: last 2.2 units behind the head, flame and bolt half a turn apart
        if(endD<0||f.t-endD/34<.15){
          const fp=[],bp=[],L=2.2,N=14;
          for(let i=0;i<=N;i++){const d=Math.max(0,head-L*(1-i/N)),ang=d*3.2+f.t*14,r=.22*(.4+.6*i/N);
            const c=at.clone().addScaledVector(dir,d);
            fp.push(c.clone().addScaledVector(side,Math.cos(ang)*r).addScaledVector(up2,Math.sin(ang)*r));
            const bj=.05;bp.push(c.clone().addScaledVector(side,Math.cos(ang+Math.PI)*r+rnd(-bj,bj)).addScaledVector(up2,Math.sin(ang+Math.PI)*r+rnd(-bj,bj)))}
          setGeo(flameH,ribbon(fp,.11));
          if((hre-=dt)<=0){hre=.035;setGeo(boltH,ribbon(bp,.07))}
        }else{flameH.visible=boltH.visible=false}
        if(endD>=0&&fade<=0)return false;
        // small arcs licking off the scar
        if(head-tail>1&&Math.random()<.25*fade){const d=rnd(tail,head),c=at.clone().addScaledVector(dir,d);
          const e=c.clone().add(new V(rnd(-.6,.6),rnd(-.5,.5),rnd(-.6,.6)));const m=new THREE.Mesh(ribbon(jag(c,e,3,.12),.05,0),add(PALE));
          fx(m,.08,()=>{})}
      };
    });
  };

  /* 3) pierce: shockwave ring across the path, molten spray out the far side, slag puddle */
  function pierce(fx,g,dir,q){
    const hp=gpos(g);B.shake=Math.max(B.shake||0,.14);sfx('zap');
    burst(hp,WHITE,8,5,.1);burst(hp,PINK,8,3,.14);
    for(let i=0;i<2;i++){const s=new THREE.Mesh(shockGeo,i?sol(PINK):add(WHITE));s.position.copy(hp);s.quaternion.copy(q);
      fx(s,.4+i*.12,f=>{const k=f.t/f.life;s.scale.setScalar((.4+k*(2.4-i*.6))*(g.r||.6));s.material.opacity=1-k;s.rotation.z+=.25})}
    // molten droplets spray forward out of the exit wound, then splat
    for(let i=0;i<10;i++){const m=new THREE.Mesh(dropGeo,sol(i%3?PINK:FLAME));
      const v=dir.clone().multiplyScalar(rnd(3,6)).add(new V(rnd(-2,2),rnd(1,3.5),rnd(-2,2)));
      m.position.copy(hp).addScaledVector(dir,(g.r||.5)*.8);
      fx(m,.9,(f,dt)=>{v.y-=12*dt;m.position.addScaledVector(v,dt);m.rotation.x+=dt*12;
        if(m.position.y<.04){puff(m.position.clone().setY(.08),PINK,{n:2,spd:.6,life:.25,size:.05});return false}})}
    // crackle crawling over the body
    const crawl=[0,1,2].map(()=>new THREE.Mesh(new THREE.BufferGeometry(),add(PALE)));const cg=new THREE.Group();crawl.forEach(m=>cg.add(m));let re=0;
    fx(cg,.45,(f,dt)=>{if((re-=dt)>0)return;re=.05;const c=gpos(g);
      crawl.forEach(m=>{const a=c.clone().add(new V(rnd(-1,1),rnd(-.5,.6),rnd(-1,1)).setLength(g.r||.5)),b=c.clone().add(new V(rnd(-1,1),rnd(-.5,.6),rnd(-1,1)).setLength(g.r||.5));
        setGeo(m,ribbon(jag(a,b,4,.15),.05,0));m.material.opacity=1-f.t/.45})});
    slag(fx,g);
  }

  /* 4) linger: a slag puddle that cools, and arcs grounding from the burning target into it */
  function slag(fx,g){
    const gp=g.pos.clone().setY(.03);
    const pool=new THREE.Mesh(slagGeo,basic(WHITE,{map:slagT,transparent:true,depthWrite:false}));pool.position.copy(gp);pool.rotation.y=rnd(0,TAU);
    const sz=(g.r||.6)*1.1;
    fx(pool,2.8,f=>{const k=f.t/2.8,grow=Math.min(1,f.t/.15);pool.scale.setScalar(sz*grow);
      const heat=Math.max(0,1-k*1.6);pool.material.color.setRGB(1,.55+.45*heat,.7+.3*heat);pool.material.opacity=k<.75?1:1-(k-.75)/.25;
      if(Math.random()<.15*(1-k))puff(gp.clone().add(new V(rnd(-.4,.4)*sz,.05,rnd(-.4,.4)*sz)),Math.random()<.5?PALE:FLAME,{n:1,spd:.3,up:3,life:.45,size:.05})});
    const arc=new THREE.Mesh(new THREE.BufferGeometry(),sol(PINK)),core=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE));
    const ag=new THREE.Group();ag.add(arc,core);let next=.25,on=0;
    fx(ag,2.6,(f,dt)=>{
      if(g.dead)return false;
      if(g.burn<=0&&f.t>.3)return false;
      next-=dt;on-=dt;
      if(next<=0){next=rnd(.15,.3);on=.12;
        const a=gpos(g).add(new V(rnd(-.25,.25),rnd(-.1,.3),rnd(-.25,.25))),b=gp.clone().add(new V(rnd(-.5,.5)*sz,.04,rnd(-.5,.5)*sz));
        const pts=jag(a,b,5,.18);setGeo(arc,ribbon(pts,.16,0));setGeo(core,ribbon(pts,.05,0));
        puff(b.clone().setY(.1),PALE,{n:2,spd:1,life:.2,size:.05});if(Math.random()<.5)sfx('zap')}
      ag.visible=on>0;
    });
  }
})();
