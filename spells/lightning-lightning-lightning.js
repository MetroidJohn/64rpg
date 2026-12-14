// Overcharge (Lightning + Lightning + Lightning)
// The wizard turns himself into a capacitor. Three charge orbs, one per
// Lightning, spring out of the staff gem and whirl around him, spiralling
// faster and tighter while arcs snap between them and a pair of
// counter-rotating triangle sigils burn into the ground at his feet. When the
// orbs collapse back into the gem it flares white and the stored charge is
// dumped in one go: a braided beam of three twisting strands (gold, white and a
// hot electric cyan) blasts into the first creature and then jumps on from
// creature to creature. Every creature it touches is left "overcharged": a
// gyroscope of three jagged rings spins around it, brighter and bigger with
// every extra hit. Once the last jump lands, every overcharged creature blows
// its fuse: the rings snap outward, three bolts rip upward from it into the
// sky, and a triangular shockwave runs out across the ground.
// Spark skips a bead along the ground and Chain Lightning throws links from a
// cloud; Overcharge is all about stored power spilling over.
// Gameplay is unchanged from the shared engine: the first creature in a wide
// cone (range 14) or the nearest one, up to 5 jumps to the nearest unhit
// creature within 8 (or the same one again if none is left), 22.4 damage
// falling by 12% per jump, and a 0.9 s stun on each hit. Timing tweak: the
// first hit lands after the 0.55 s charge, and jumps are 0.16 s apart (was
// 0.11) so each one can be seen. The fuse-blow finale does no extra damage.
(function(){
  const GOLD=0xffe14d,WHITE=0xffffff,PALE=0xfff6b0,CYAN=0x9ff4ff;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  // Solid (non-additive) version, so gold and cyan keep their colour over bright grass.
  const sol=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const CHARGE=.55,HOP=.16,FUSE=.32;

  // Jagged ribbon (quads crossed on up to three axes) so a bolt stays visible at 240p.
  function ribbon(pts,w,taper){
    const pos=[],d=new V(),s=new V();
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);if(d.lengthSq()<1e-6)continue;d.normalize();
      const ww=taper?w*(1-taper*i/(pts.length-1)):w;
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(ww/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}

  // Shared shapes, kept alive between casts.
  const triGeo=new THREE.RingGeometry(.82,1,3,1).rotateX(-Math.PI/2);
  const triFill=new THREE.CircleGeometry(1,3).rotateX(-Math.PI/2);
  const orbCore=new THREE.OctahedronGeometry(.14,0),orbShell=new THREE.OctahedronGeometry(.28,0);
  const shardGeo=new THREE.TetrahedronGeometry(.08,0);
  const keep=new Set([triGeo,triFill,orbCore,orbShell,shardGeo]);

  // Runs fn(t,dt,grp) every frame inside a game "area" (cleared on battle end).
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{fn(a.t,dt,grp);
      if(a.t>=life)grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();m.material.dispose()}})}});return grp}

  const tipNow=o=>typeof gem!=='undefined'?gem.getWorldPosition(new V()):o.at.clone();

  // A triangle burned into the ground: dark fill, hot gold rim, fading out.
  function scorch(p,s,rot){
    const burn=new THREE.Mesh(triFill,basic(0x100c06,{transparent:true,opacity:.75,depthWrite:false}));
    const rim=new THREE.Mesh(triGeo,add(GOLD,.9));rim.position.y=.01;
    const grp=anim(1.6,[burn,rim],t=>{burn.material.opacity=.75*Math.max(0,1-t/1.6);rim.material.opacity=Math.max(0,.9-t*1.2)},new V(p.x,.035,p.z));
    grp.rotation.y=rot==null?rnd(0,TAU):rot;grp.scale.setScalar(s);
  }

  // ---------- wind-up: the capacitor ----------
  function capacitor(o){
    const c=P.pos.clone();
    const orbs=[0,1,2].map(i=>{const g=new THREE.Group();g.add(new THREE.Mesh(orbCore,basic(WHITE)));g.add(new THREE.Mesh(orbShell,sol(i===1?CYAN:GOLD,.8)));return g});
    const arcs=[0,1,2].map(i=>new THREE.Mesh(new THREE.BufferGeometry(),add(i===1?CYAN:PALE)));
    const climb=[0,1,2,3].map(()=>new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.9)));
    const sigA=new THREE.Mesh(triGeo,sol(GOLD,0)),sigB=new THREE.Mesh(triGeo,sol(CYAN,0)),glow=new THREE.Mesh(triFill,add(GOLD,0));
    sigA.position.y=.06;sigB.position.y=.07;glow.position.y=.05;
    let re=0,cl=0;
    anim(CHARGE+.06,[...orbs,...arcs,...climb],(t,dt)=>{
      const k=Math.min(1,t/CHARGE),tip=tipNow(o);
      // Orbs leave the gem, whirl around the wizard faster and tighter, then dive back in.
      const out=Math.min(1,t/.12),back=Math.max(0,(t-CHARGE*.78)/(CHARGE*.22));
      const R=(1.25-.75*k)*out*(1-back),spin=t*(5+k*k*26);
      const ps=orbs.map((m,i)=>{const a=spin+i*TAU/3,y=.55+k*.6+Math.sin(spin*.5+i)*.12;
        const p=new V(c.x+Math.cos(a)*R,y,c.z+Math.sin(a)*R).lerp(tip,Math.max(1-out,back));
        m.position.copy(p);m.rotation.set(t*15+i,t*11,0);m.scale.setScalar(1+k*.6+Math.sin(t*70+i)*.2);
        if(Math.random()<dt*25)puff(p,i===1?CYAN:GOLD,{n:1,spd:.8,life:.25,size:.05});return p});
      if((re-=dt)<=0){re=.04;
        arcs.forEach((m,i)=>setGeo(m,ribbon(jag(ps[i],ps[(i+1)%3],4,.16),.06)));
        if((cl-=.04)<=0){cl=.08;climb.forEach(m=>{const a=rnd(0,TAU),r=rnd(.35,.6),b=new V(c.x+Math.cos(a)*r,0,c.z+Math.sin(a)*r);
          setGeo(m,ribbon(jag(b,b.clone().add(new V(rnd(-.2,.2),rnd(.7,1.4)*(.4+k),rnd(-.2,.2))),4,.12),.06,.7))})}}
      arcs.forEach(m=>m.visible=Math.random()<.8&&back<1);
      climb.forEach(m=>{m.material.opacity=k*(Math.random()<.6?1:.25)});
    });
    // Ground: two counter-rotating triangle sigils (a six-point star) at the wizard's feet.
    anim(CHARGE+.25,[glow,sigA,sigB],(t,dt,grp)=>{
      const k=Math.min(1,t/CHARGE),fade=t>CHARGE?Math.max(0,1-(t-CHARGE)/.25):1;
      grp.position.set(P.pos.x,0,P.pos.z);
      sigA.rotation.y=t*(2+k*7);sigB.rotation.y=-t*(2+k*7)+Math.PI;
      const s=.4+k*1.1+(t>CHARGE?(t-CHARGE)*4:0);sigA.scale.setScalar(s);sigB.scale.setScalar(s*.92);glow.scale.setScalar(s*.9);
      sigA.material.opacity=sigB.material.opacity=Math.min(1,k*2)*fade*(.75+Math.sin(t*50)*.25);glow.material.opacity=.25*k*fade;
    },c);
    sfx('windup');later(CHARGE*.5,()=>sfx('zap'));
  }

  // ---------- the braided beam ----------
  // Three strands twist around a white core from a to b. The beam front races out
  // in 0.05 s, then the strands keep writhing and thin out as it fades.
  function beam(a,b,life,scale){
    const L=a.distanceTo(b),d=b.clone().sub(a).normalize();
    const s1=new V().crossVectors(d,Math.abs(d.y)>.9?AX[0]:UP).normalize(),s2=new V().crossVectors(d,s1).normalize();
    const cols=[GOLD,CYAN,PALE];
    const strands=cols.map(c=>new THREE.Mesh(new THREE.BufferGeometry(),sol(c)));
    const core=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE)),halo=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.35));
    const n=Math.max(8,Math.round(L*3)),tw=Math.max(1.5,L*.45);let re=0;
    anim(life,[halo,...strands,core],(t,dt)=>{
      const front=Math.min(1,t/.05),fade=Math.max(0,1-t/life);
      if((re-=dt)<=0){re=.035;
        const R=.26*scale*(.5+.5*fade);
        strands.forEach((m,s)=>{const pts=[];
          for(let i=0;i<=n;i++){const u=i/n*front,ph=u*tw*TAU+s*TAU/3-t*40,env=Math.pow(Math.sin(Math.min(1,u/front)*Math.PI),.5);
            const p=a.clone().addScaledVector(d,u*L).addScaledVector(s1,Math.cos(ph)*R*env).addScaledVector(s2,Math.sin(ph)*R*env);
            if(i&&i<n)p.add(new V(rnd(-.05,.05),rnd(-.05,.05),rnd(-.05,.05)));pts.push(p)}
          setGeo(m,ribbon(pts,.13*scale*(.4+.6*fade)))});
        const cp=jag(a,a.clone().addScaledVector(d,L*front),Math.max(3,n>>1),.08);
        setGeo(core,ribbon(cp,.11*scale*(.4+.6*fade)));setGeo(halo,ribbon(cp,.5*scale*fade))}
      const fl=t<.08?1:fade*(Math.sin(t*95)>-.3?1:.35);
      strands.forEach(m=>m.material.opacity=fl);core.material.opacity=fl;halo.material.opacity=.35*fl;
    });
  }

  // ---------- the overcharged mark ----------
  // Three jagged rings spinning on tilted axes around a creature, like a gyroscope.
  // Each extra hit pumps them up. blow() snaps them outward at the finale.
  const marks=new Map();
  function mark(g){
    let m=marks.get(g);
    if(m){m.lvl++;m.pump=1;return m}
    const rings=[GOLD,CYAN,PALE].map(c=>new THREE.Mesh(new THREE.BufferGeometry(),sol(c)));
    const tilts=[new THREE.Euler(0,0,0),new THREE.Euler(1.1,0,.4),new THREE.Euler(-1.1,0,.4)].map(e=>new THREE.Quaternion().setFromEuler(e));
    const core=new THREE.Mesh(new THREE.OctahedronGeometry(.3,0),add(WHITE,.0));
    m={g,lvl:1,pump:1,done:false,blowT:-1,t:0,pos:gpos(g)};
    const R0=(g.r||.6)+.35;let re=0;
    anim(3.5,[...rings,core],(t,dt,grp)=>{
      m.t=t;if(!m.done&&!g.dead)m.pos.copy(gpos(g));
      m.pump=Math.max(0,m.pump-dt*5);
      const blown=m.blowT>=0?t-m.blowT:-1;
      const R=R0*(1+.14*(m.lvl-1)+m.pump*.35)*(blown>=0?1+blown*9:1);
      const op=blown>=0?Math.max(0,1-blown/.3):Math.min(1,t*8)*(g.dead&&!m.done?.5:1);
      if((re-=dt)<=0){re=.05;
        rings.forEach((r,i)=>{const pts=[],N=12,sp=t*(6+2*m.lvl)*(i%2?-1:1)+i;
          for(let j=0;j<=N;j++){const a=j/N*TAU+sp,rr=R*(1+rnd(-.12,.12));pts.push(new V(Math.cos(a)*rr,0,Math.sin(a)*rr).applyQuaternion(tilts[i]).add(m.pos))}
          setGeo(r,ribbon(pts,.05+.02*m.lvl))})}
      rings.forEach(r=>r.material.opacity=op*(Math.random()<.85?1:.3));
      core.position.copy(m.pos);core.rotation.set(t*9,t*13,0);core.material.opacity=blown>=0?0:.18+.25*m.pump+.05*m.lvl;
      if(blown>=0&&blown>.35&&!m.end){m.end=true;grp.visible=false}
      if(m.end)return;
      if(blown<0&&Math.random()<dt*(6+4*m.lvl))puff(m.pos.clone().add(new V(rnd(-R,R),rnd(-.3,.4),rnd(-R,R))),Math.random()<.5?CYAN:GOLD,{n:1,spd:1.2,life:.2,size:.05});
    });
    marks.set(g,m);return m;
  }

  // The fuse blows: three bolts rip upward into the sky and a triangle shockwave spreads.
  function blow(m){
    m.done=true;m.blowT=m.t||0;
    const p=m.pos.clone(),grd=p.clone().setY(.05),lvl=m.lvl;
    const bolts=[0,1,2].map(i=>({m:new THREE.Mesh(new THREE.BufferGeometry(),sol(i===1?CYAN:GOLD)),c:new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE)),
      top:p.clone().add(new V(Math.cos(i*TAU/3+rnd(-.4,.4))*rnd(1,2),rnd(6.5,8),Math.sin(i*TAU/3+rnd(-.4,.4))*rnd(1,2)))}));
    let re=0;
    anim(.5,[...bolts.map(b=>b.m),...bolts.map(b=>b.c)],t=>{
      const grow=Math.min(1,t/.07),k=Math.max(0,1-t/.5);
      if((re-=1/60)<=0){re=.04;bolts.forEach(b=>{const pts=jag(p,p.clone().lerp(b.top,grow),9,.4);setGeo(b.m,ribbon(pts,.28,.6));setGeo(b.c,ribbon(pts,.09,.6))})}
      bolts.forEach(b=>{b.m.material.opacity=b.c.material.opacity=k*(Math.sin(t*80)>-.4?1:.3)});
    });
    const ring=new THREE.Mesh(triGeo,sol(GOLD,1)),ring2=new THREE.Mesh(triGeo,sol(CYAN,1));
    anim(.6,[ring,ring2],t=>{const s=.6+t*(5+lvl);ring.scale.setScalar(s);ring2.scale.setScalar(s*.8);
      ring.rotation.y=t*3;ring2.rotation.y=Math.PI-t*3;ring.material.opacity=ring2.material.opacity=Math.max(0,1-t/.6)},grd);
    scorch(grd,1.1+.15*lvl);
    // Ring shards fly off.
    for(let i=0;i<5+lvl*2;i++){const sh=new THREE.Mesh(shardGeo,add(i%3?GOLD:CYAN)),v=new V(rnd(-3,3),rnd(1,4),rnd(-3,3)),r=new V(rnd(-12,12),rnd(-12,12),0);
      anim(.65,[sh],(t,dt)=>{v.y-=10*dt;sh.position.addScaledVector(v,dt);if(sh.position.y<.05){sh.position.y=.05;v.multiplyScalar(.3)}
        sh.rotation.x+=r.x*dt;sh.rotation.y+=r.y*dt;sh.material.opacity=Math.min(1,(.65-t)*3)}).children[0].position.copy(p)}
    burst(p,PALE,14+lvl*3,5,.12);puff(p,CYAN,{n:8,spd:3,life:.35,size:.08});lightAt(p,PALE,6);
  }

  CAST['lightning+lightning+lightning']=function(o){
    const c={fire:0,ice:0,lightning:3,wind:0},MAX=5;
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14),from=null,hitS=new Set(),dmg=14*1.6,i=0;
    marks.clear();
    capacitor(o);
    const finale=()=>later(FUSE,()=>{sfx('boom');sfx('zap');later(.06,()=>sfx('zap'));if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,.35);
      for(const m of marks.values())blow(m);marks.clear()});
    // Release: the gem flares white and the beam goes out.
    later(CHARGE,()=>{const tip=tipNow(o);lightAt(tip,WHITE,5);burst(tip,WHITE,12,4,.09);puff(tip,CYAN,{n:8,spd:3,life:.3,size:.07});
      if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,.12);
      if(!g){ // No target: three beams fan out and scorch the ground.
        for(let j=0;j<3;j++){const e=o.at.clone().addScaledVector(o.dir.clone().applyAxisAngle(UP,(j-1)*.3),8).setY(.05);
          later(j*.06,()=>{beam(tipNow(o),e,.35,.8);scorch(e,.9);burst(e.clone().setY(.2),GOLD,8,3,.09);sfx('zap')})}
        return}
      hop()});
    const hop=()=>{
      if(!g||i>=MAX){finale();return}
      hitS.add(g);const to=gpos(g),src=from||tipNow(o);
      // A fresh target is jumped to from the last one; a repeat hit comes again from the staff.
      beam(src,to,.3,1+.08*i);
      applyFX(g,dmg,c,'#ffe14d');mark(g);
      lightAt(g.pos,i%2?CYAN:GOLD,4);burst(to,PALE,10,4,.1);sfx('zap');
      if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,.08);
      dmg*=.88;i++;
      let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const d=h.pos.distanceTo(g.pos);if(d<nd){nd=d;nx=h}}
      if(nx)from=to;else from=null;
      if(!nx&&alive().includes(g)&&i<MAX)nx=g;
      g=nx;later(HOP,hop);
    };
  };
})();
