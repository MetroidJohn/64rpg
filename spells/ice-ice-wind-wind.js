// Polar Vortex (Ice + Ice + Wind + Wind)
// Look: a tiny frozen world. Above the staff a little flat-shaded globe with a white polar cap spins up,
// a pale jet-stream ring wobbling round its top, and frost is sucked up into it from the grass. It drops
// in front of the wizard and, as it lands, its polar cap unrolls across the ground (wind-up).
// The cap is a wide, flat disc of sea ice etched with a glowing polar map grid (latitude rings and
// meridians) and fringed with a ragged rim of tilted ice slabs, with a slim ice pole standing at its
// centre like the planet's axis. Round it, two wavy jet streams race in opposite directions: a pale mint
// one at chest height with five meandering lobes, and an icy blue one lower down with four, each carrying
// bright streaks. Aurora curtains (green fading to violet) ripple in a ring above it, snowflakes spiral
// in across the cap toward the pole, and it leaves a trail of cracked pack-ice floes on the grass (travel).
// Every pulse, a creature caught in it gets a cold-air outbreak: a sinking column of frozen air drops out
// of the aurora onto it, and a rime band winds up round it in a helix, holding it while it is frozen and
// shattering into flakes when the freeze ends (impact).
// When it runs out the vortex splits: the jet streams buckle and pinch off into two small spinning
// cut-off swirls that drift apart and fade, the ice cap cracks into eight wedge floes that slide apart and
// sink, the pole sinks into the ground and the aurora rises away (linger).
// Gameplay is unchanged from the shared engine (storm form, 2 ice, 2 wind): a speed 3.2 vortex that
// travels along the aim for 5.2 s; every 0.4 s creatures within 2.5 take 7.04 damage (3.2 x 2.2), are
// slowed 4 s and frozen (stunned) 0.8 s (applyFX with ice 2, wind 2). Only change: a 0.4 s wind-up
// before it sets off.
(function(){
  const KEY='ice+ice+wind+wind',C={fire:0,ice:2,lightning:0,wind:2},M=2.2,DMG=3.2*M;
  const WIND=.4,SPEED=3.2,LIFE=3.6+.4*4,EVERY=.4,REACH=1.9+.3*2,CAP=2.35;
  const ICE=0x9fe6ff,PALE=0xeefbff,DEEP=0x3f6fb0,GRID=0x6fc4ff,JET=0xd8fff0,JET2=0x8fd8ff,AUR_LO=0x55ffaa,AUR_HI=0x9a6cff,CSS='#bff0ff';
  const UP=new V(0,1,0),clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-Math.pow(1-clamp(x),3);
  const glow=(c,op=.8)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const soft=(c,op=.8)=>basic(c,{transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide});
  const iceM=(c,op=.9,em=.25)=>{const m=new THREE.MeshLambertMaterial({color:c,transparent:true,opacity:op,side:THREE.DoubleSide});m.emissive=new THREE.Color(c).multiplyScalar(em);return m};

  // A ribbon: a strip of quads whose two edges are set point by point every frame.
  function ribbon(segs,mat,colsFn){
    const g=new THREE.BufferGeometry(),pos=new Float32Array((segs+1)*6),idx=[];
    for(let i=0;i<segs;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
    g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);
    if(colsFn){const col=new Float32Array((segs+1)*6);for(let i=0;i<=segs;i++)for(let e=0;e<2;e++){const c=colsFn(i/segs,e);col.set([c.r,c.g,c.b],(i*2+e)*3)}g.setAttribute('color',new THREE.BufferAttribute(col,3))}
    const m=new THREE.Mesh(g,mat);m.frustumCulled=false;
    m.set=(i,e,x,y,z)=>{pos[(i*2+e)*3]=x;pos[(i*2+e)*3+1]=y;pos[(i*2+e)*3+2]=z};
    m.done=()=>{g.attributes.position.needsUpdate=true};
    return m;
  }
  // A wavy jet stream: radius and height meander with `lobes` waves that drift round.
  function setJet(rb,segs,R,lobes,amp,ph,y,h,spin){
    for(let i=0;i<=segs;i++){const a=i/segs*TAU+spin,w=Math.sin(lobes*a+ph),r=R*(1+amp*w),yy=y+amp*1.1*Math.cos(lobes*a+ph);
      const x=Math.cos(a)*r,z=Math.sin(a)*r;rb.set(i,0,x,yy-h/2,z);rb.set(i,1,x*1.02,yy+h/2,z*1.02)}
    rb.done();
  }
  const jetPt=(R,lobes,amp,ph,y,a)=>{const w=Math.sin(lobes*a+ph),r=R*(1+amp*w);return new V(Math.cos(a)*r,y+amp*1.1*Math.cos(lobes*a+ph),Math.sin(a)*r)};

  // Ragged polygon shape for the cap and the floes.
  function ragged(n,r,j){const s=new THREE.Shape();for(let i=0;i<n;i++){const a=i/n*TAU,rr=r*(1+rnd(-j,j));i?s.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):s.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}return new THREE.ShapeGeometry(s).rotateX(-Math.PI/2)}

  function buildVortex(){
    const vx=new THREE.Group();
    // the polar cap with its etched grid
    const cap=mesh(ragged(26,CAP,.06),iceM(0xe4f4ff,.88,.3),0,.04,0);vx.add(cap);
    const under=mesh(ragged(26,CAP+.12,.05),soft(DEEP,.55),0,.025,0);vx.add(under);
    const grid=new THREE.Group();grid.position.y=.06;vx.add(grid);
    [.55,1.1,1.65,2.1].forEach(r=>grid.add(mesh(new THREE.RingGeometry(r-.035,r+.035,32).rotateX(-Math.PI/2),glow(GRID,.75))));
    for(let i=0;i<8;i++){const m=mesh(new THREE.PlaneGeometry(.06,CAP-.25).rotateX(-Math.PI/2).translate(0,0,(CAP-.25)/2),glow(GRID,.6));m.rotation.y=i/8*TAU;grid.add(m)}
    // ragged rim of tilted ice slabs
    const rim=new THREE.Group();vx.add(rim);
    for(let i=0;i<20;i++){const a=i/20*TAU+rnd(-.08,.08),s=rnd(.7,1.2);
      const sl=mesh(flat(new THREE.BoxGeometry(.5*s,.32*s,.12)),iceM(i%3?ICE:PALE,.95,.3),Math.cos(a)*CAP,.08,Math.sin(a)*CAP);
      sl.rotation.set(0,-a+Math.PI/2,0);sl.rotateX(rnd(-.7,-.35));sl.userData.a=a;rim.add(sl)}
    // the pole: a slim hexagonal crystal standing at the centre
    const pole=new THREE.Group();vx.add(pole);
    const shaft=mesh(flat(new THREE.CylinderGeometry(.09,.13,1.5,6).translate(0,.75,0)),iceM(PALE,.95,.45));pole.add(shaft);
    const tip=mesh(flat(new THREE.ConeGeometry(.1,.32,6).translate(0,1.66,0)),iceM(0xffffff,1,.6));pole.add(tip);
    const star=mesh(new THREE.OctahedronGeometry(.16,0),glow(PALE,.9),0,1.95,0);pole.add(star);
    // jet streams
    const jetA=ribbon(96,soft(JET,.82)),jetB=ribbon(96,soft(JET2,.78));vx.add(jetA,jetB);
    const beads=[];for(let i=0;i<10;i++){const b=mesh(new THREE.OctahedronGeometry(.07,0),basic(0xffffff));b.scale.set(1,1,3.2);b.userData={o:i/10*TAU,lo:i%2};vx.add(b);beads.push(b)}
    // aurora curtains
    const AC=new THREE.Color(AUR_LO),AH=new THREE.Color(AUR_HI);
    const aur=[];for(let k=0;k<4;k++){const rb=ribbon(22,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),(u,e)=>e?AH.clone().multiplyScalar(.75):AC.clone());
      rb.userData={a0:k/4*TAU+.3,len:1.15,r:1.55+(k%2)*.35,y:2.15+(k%2)*.25,h:1.15+(k%2)*.3};vx.add(rb);aur.push(rb)}
    // snowflakes spiralling in to the pole
    const flakeGeo=new THREE.CircleGeometry(.075,6);
    const flakes=[];for(let i=0;i<18;i++){const f=mesh(flakeGeo,basic(0xffffff,{side:THREE.DoubleSide}));f.userData={a:rnd(0,TAU),k:i/18};vx.add(f);flakes.push(f)}
    return {vx,cap,under,grid,rim,pole,star,jetA,jetB,beads,aur,flakes};
  }

  function animVortex(V_,t,grow,amp){
    const {vx,grid,rim,pole,star,jetA,jetB,beads,aur,flakes}=V_;
    vx.scale.set(grow,1,grow);
    grid.rotation.y=t*.5;rim.rotation.y=t*.5;V_.cap.rotation.y=t*.5;
    pole.scale.y=ease(grow);pole.rotation.y=-t*1.4;star.rotation.y=t*4;star.scale.setScalar(1+.25*Math.sin(t*9));
    grid.children.forEach((m,i)=>m.material.opacity=(i<4?.55:.4)+.25*Math.sin(t*5-i*.7));
    const phA=t*2.2,spA=t*1.6,phB=-t*1.8,spB=-t*2.1;
    setJet(jetA,96,2.05,5,.12*amp,phA,1.15,.22,spA);
    setJet(jetB,96,2.3,4,.1*amp,phB,.45,.17,spB);
    for(const b of beads){const lo=b.userData.lo,a=lo?b.userData.o-t*6.5:b.userData.o+t*7.5,da=lo?-.05:.05;
      const J=lo?[2.3,4,.1*amp,phB,.45]:[2.05,5,.12*amp,phA,1.15],p=jetPt(...J,a),n=jetPt(...J,a+da);
      b.position.copy(p);b.rotation.set(0,Math.atan2(n.x-p.x,n.z-p.z),0)}
    for(const rb of aur){const u=rb.userData;
      for(let i=0;i<=22;i++){const s=i/22,a=u.a0+t*.35+s*u.len,r=u.r+.18*Math.sin(t*2.3+s*7+u.a0),x=Math.cos(a)*r,z=Math.sin(a)*r,w=.12*Math.sin(t*3.1+s*9);
        rb.set(i,0,x,u.y+w,z);rb.set(i,1,x*1.12,u.y+u.h+w+.15*Math.sin(t*1.7+s*5),z*1.12)}
      rb.done();rb.material.opacity=.45+.2*Math.sin(t*2+u.a0*3)}
    for(const f of flakes){const d=f.userData;d.k-=.0042+.002*Math.sin(d.a*3);if(d.k<=0){d.k=1;d.a=rnd(0,TAU)}
      const r=.15+d.k*(CAP-.2),a=d.a+(1-d.k)*5.5+t*.5;f.position.set(Math.cos(a)*r,.12+.35*Math.sin(d.k*Math.PI),Math.sin(a)*r);f.rotation.set(-Math.PI/2+.4*Math.sin(t*6+d.a),0,t*3)}
  }

  // little job runner, driven from one root area so everything is cleaned up with the battle
  function mkRunner(root){const jobs=[];return {jobs,add:(dur,fn,end)=>{const j={t:0,dur,fn,end};jobs.push(j);return j},
    tick:dt=>{for(let i=jobs.length-1;i>=0;i--){const j=jobs[i];j.t+=dt;j.fn&&j.fn(clamp(j.t/j.dur),j,dt);if(j.t>=j.dur){j.end&&j.end(j);jobs.splice(i,1)}}}}}

  CAST[KEY]=function(o){
    const root=new THREE.Group(),run=mkRunner(root);let clock=0;
    const drv=area({pos:new V(0,0,0),r:0,life:30,every:99,obj:root,onUpdate:(a,dt)=>{clock+=dt;run.tick(dt);if(!run.jobs.length&&clock>1)a.life=a.t}});
    const dir=o.dir.clone().setY(0).normalize(),start=o.at.clone().setY(0);
    const live=()=>!!root.parent;
    sfx('windup');

    /* ---- wind-up: the little frozen world ---- */
    const gl=new THREE.Group();root.add(gl);
    const gGeo=new THREE.IcosahedronGeometry(.36,1).toNonIndexed(),gp=gGeo.attributes.position,gc=new Float32Array(gp.count*3);
    for(let i=0;i<gp.count;i+=3){const y=(gp.getY(i)+gp.getY(i+1)+gp.getY(i+2))/3,c=new THREE.Color(y>.2?0xf4fbff:y>.12?0x9fd6ff:(i/3)%5===0?0x4f9a6a:0x2f5fb0);for(let k=0;k<3;k++)gc.set([c.r,c.g,c.b],(i+k)*3)}
    gGeo.setAttribute('color',new THREE.BufferAttribute(gc,3));gGeo.computeVertexNormals();
    const globe=new THREE.Mesh(gGeo,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,emissive:0x101828}));gl.add(globe);
    const halo=mesh(new THREE.IcosahedronGeometry(.46,1),glow(ICE,.08));halo.material.wireframe=true;gl.add(halo);
    const mini=ribbon(48,soft(JET,.9));gl.add(mini);
    const gStart=o.at.clone().add(new V(0,.75,0)).addScaledVector(dir,.35);gl.position.copy(gStart);gl.scale.setScalar(.01);
    run.add(WIND,(k,j,dt)=>{
      const g=k<.65?ease(k/.65):1;gl.scale.setScalar(Math.max(.01,g));
      globe.rotation.y+=dt*(4+10*k);globe.rotation.z=.35;
      setJet(mini,48,.46,5,.16,clock*6,.24,.08,clock*5);mini.rotation.z=.35;
      if(k>.65){const d=(k-.65)/.35;gl.position.copy(gStart).lerp(start.clone().setY(.3),d*d);gl.position.y+=Math.sin(d*Math.PI)*.25}
      if(Math.random()<dt*30){const a=rnd(0,TAU);puff(start.clone().add(new V(Math.cos(a)*1.4,.1,Math.sin(a)*1.4)),ICE,{n:1,spd:.6,up:3,life:.45,size:.06})}
      halo.material.opacity=.25+.35*k;halo.rotation.y-=dt*2;
    },()=>{root.remove(gl);burst(start.clone().setY(.3),PALE,16,4,.13);burst(start.clone().setY(.3),JET,10,5,.1);sfx('ice');lightAt(start,ICE,5);B.shake=.15});

    /* ---- the vortex itself ---- */
    later(WIND,()=>{
      if(!live())return;
      const V_=buildVortex();root.add(V_.vx);V_.vx.position.copy(start);let vt=0,amp=1,ended=false,floeAcc=0;
      const spin=run.add(99,(k,j,dt)=>{vt+=dt;animVortex(V_,vt,ease(vt/.35),amp)});
      sfx('wind');let acc=0;
      proj({pos:start.clone().setY(.9),dir,speed:SPEED,size:.01,color:ICE,life:LIFE,noHit:1,
        update:(p,dt)=>{const q=p.m.position.clone().setY(0);V_.vx.position.copy(q);acc+=dt;floeAcc+=dt;
          if(Math.random()<dt*14){const a=rnd(0,TAU);puff(q.clone().add(new V(Math.cos(a)*2.2,rnd(.3,1.3),Math.sin(a)*2.2)),Math.random()<.5?PALE:JET,{n:1,spd:1,life:.4,size:.07})}
          if(floeAcc>.22&&live()){floeAcc=0;dropFloe(q.clone().addScaledVector(dir,-1.6).add(new V(rnd(-1.2,1.2),0,rnd(-.4,.4)).applyAxisAngle(UP,Math.atan2(dir.x,dir.z))))}
          if(acc>EVERY){acc=0;let any=false;
            for(const g of alive())if(g.pos.distanceTo(q)<REACH){applyFX(g,DMG,C,CSS);any=true;if(live())outbreak(g)}
            if(any)sfx('ice')}},
        onEnd:pp=>{if(ended)return;ended=true;spin.dur=0;if(live())split(V_,pp.clone().setY(0))}});
    });

    /* pack-ice floes left behind */
    function dropFloe(at){
      const f=new THREE.Group();f.position.copy(at);f.rotation.y=rnd(0,TAU);root.add(f);const s=rnd(.25,.5);
      const top=mesh(ragged(6,s,.3),iceM(0xdff3ff,.9,.25),0,.035,0),edge=mesh(ragged(6,s+.06,.2),soft(DEEP,.6),0,.02,0);f.add(edge,top);
      const crack=mesh(new THREE.PlaneGeometry(.03,s*1.4).rotateX(-Math.PI/2),soft(DEEP,.8),0,.045,0);crack.rotation.y=rnd(0,3);f.add(crack);
      run.add(1.7,k=>{f.scale.setScalar(k<.1?ease(k/.1):1);const op=k>.55?1-(k-.55)/.45:1;top.material.opacity=.9*op;edge.material.opacity=.6*op;crack.material.opacity=.8*op;f.position.y=-.06*Math.max(0,k-.55)},()=>root.remove(f));
    }

    /* cold-air outbreak onto a creature + rime helix that holds while it is frozen */
    const helices=new Map();
    function outbreak(g){
      const col=mesh(new THREE.CylinderGeometry(.55,.95,2.6,8,1,true),glow(ICE,.35));root.add(col);
      const ring=mesh(new THREE.RingGeometry(.3,.9,16).rotateX(-Math.PI/2),glow(PALE,.7));root.add(ring);
      run.add(.38,k=>{col.position.copy(g.pos).setY(3.6-2.3*ease(k));col.material.opacity=.4*(1-k*k);col.rotation.y=k*3;
        ring.position.copy(g.pos).setY(.06);const s=.6+1.4*ease(k);ring.scale.set(s,1,s);ring.material.opacity=.7*(1-k)},()=>{root.remove(col);root.remove(ring)});
      puff(gpos(g),PALE,{n:6,spd:1.4,life:.35,size:.08});
      if(helices.has(g)){helices.get(g).t=Math.min(helices.get(g).t,.3);return}
      const pts=[],hr=(g.r||.5)+.18,hh=(g.hy||.7)*1.7+.2;for(let i=0;i<=40;i++){const s=i/40,a=s*TAU*2.6;pts.push(new V(Math.cos(a)*hr*(1-.15*s),s*hh,Math.sin(a)*hr*(1-.15*s)))}
      const tg=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.055,4,false),full=tg.index.count;tg.setDrawRange(0,0);
      const hx=new THREE.Group(),tube=mesh(tg,iceM(PALE,.92,.45));hx.add(tube);
      const spikes=[];for(let i=0;i<7;i++){const p=pts[4+i*5],sp=mesh(flat(new THREE.ConeGeometry(.05,.22,4)),iceM(ICE,.95,.35));sp.position.copy(p);sp.lookAt(p.clone().multiplyScalar(2).setY(p.y+.2));sp.rotateX(Math.PI/2);sp.scale.setScalar(.01);hx.add(sp);spikes.push(sp)}
      root.add(hx);const h={t:0};helices.set(g,h);
      run.add(3.2,(k,j,dt)=>{h.t+=dt;hx.position.copy(g.pos);hx.rotation.y+=dt*.6;
        const r=ease(h.t/.32);tg.setDrawRange(0,Math.floor(full*r/6)*6);spikes.forEach((s,i)=>s.scale.setScalar(Math.max(.01,clamp(r*7-i))));
        if((g.dead||(g.stun<=0&&h.t>.6))&&j.t<j.dur)j.t=j.dur},
        ()=>{helices.delete(g);root.remove(hx);if(!live())return;const c=g.pos.clone().setY(.6);burst(c,PALE,14,4,.11);burst(c,ICE,8,3,.08);sfx('ice')});
    }

    /* the vortex splits */
    function split(V_,at){
      const {vx,cap,under,grid,rim,pole,jetA,jetB,beads,aur,flakes}=V_;
      sfx('wind');later(.1,()=>sfx('ice'));burst(at.clone().setY(.4),PALE,22,5,.12);lightAt(at,ICE,4);
      cap.visible=under.visible=grid.visible=false;flakes.forEach(f=>f.visible=false);beads.forEach(b=>b.visible=false);
      // eight wedge floes
      const wedges=[];for(let i=0;i<8;i++){const a=i/8*TAU+vt0();const w=mesh(new THREE.CircleGeometry(CAP,4,a+.03,TAU/8-.06).rotateX(-Math.PI/2),iceM(0xe4f4ff,.88,.3),0,.04,0);
        const ln=mesh(new THREE.CircleGeometry(CAP+.1,4,a+.02,TAU/8-.04).rotateX(-Math.PI/2),soft(DEEP,.55),0,.025,0);w.add(ln);ln.position.y=-.015;w.userData.d=new V(Math.cos(a+TAU/16),0,-Math.sin(a+TAU/16));vx.add(w);wedges.push(w)}
      function vt0(){return cap.rotation.y}
      // two cut-off swirls
      const side=new V(o.dir.z,0,-o.dir.x).normalize(),sw=[];
      for(let s=-1;s<=1;s+=2){const rb=ribbon(48,soft(s<0?JET:JET2,.85));const g=new THREE.Group();g.add(rb);g.position.copy(at);root.add(g);sw.push({g,rb,s})}
      run.add(1.7,(k,j,dt)=>{
        const a=Math.min(1,k/.25);
        setJet(jetA,96,2.05*(1-.4*a),5,.12+.5*a,k*9,1.15,.22*(1-a),k*6);setJet(jetB,96,2.3*(1-.4*a),4,.1+.5*a,-k*9,.45,.17*(1-a),-k*6);
        jetA.visible=jetB.visible=k<.25;
        for(const c of sw){const d=clamp((k-.15)/.85);c.g.visible=k>.15;c.g.position.copy(at).addScaledVector(side,c.s*(.6+2.2*ease(d))).add(new V(0,.2,0));
          setJet(c.rb,48,1.05*(1-.45*d)+.1,3,.2,k*14*c.s,.7+.3*d,.3,k*10*c.s);c.rb.material.opacity=.85*(1-d*d);
          if(Math.random()<dt*12)puff(c.g.position.clone().setY(.8),PALE,{n:1,spd:.8,life:.35,size:.06})}
        for(const w of wedges){w.position.copy(w.userData.d).multiplyScalar(.7*ease(k)).setY(.04-.1*Math.max(0,k-.5));w.material.opacity=.88*(1-Math.max(0,(k-.5)/.5));w.children[0].material.opacity=.55*(1-Math.max(0,(k-.5)/.5))}
        rim.children.forEach(sl=>{sl.position.y=.08-.25*ease(k)});
        pole.position.y=-1.8*ease(k/.6);
        aur.forEach(rb=>{rb.position.y=1.6*ease(k);rb.material.opacity=.55*(1-ease(k/.8))});
      },()=>{root.remove(vx);sw.forEach(c=>root.remove(c.g))});
    }
  };
})();
