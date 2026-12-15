// Thermal Chain (Fire + Ice + Lightning + Lightning)
// A thermocouple: two wires of opposite temperature twisted into one live cable.
// Wind-up: a red-hot molten bead and a frost crystal pop out of the staff gem,
// rise above the hat and orbit each other faster and tighter while a lightning
// arc snaps between them. On release the pair dives at the first creature,
// spiralling around each other, and lays down a twisted two-strand cable behind
// it: one molten orange strand, one frost blue strand, bridged by flickering
// lightning rungs like a ladder. The strands pinch together into a junction at
// every creature they touch.
// Each hit is a thermal shock: a split crown bursts out of the ground around the
// creature, flame tongues on the side the cable came from and ice crystals on
// the far side, with steam hissing out along the seam, and a half-scorched,
// half-frosted junction mark is left on the ground. The pair then spirals on to
// the next creature (or loops up over the same one if nobody is left).
// Finale: heat races down the hot strand from the staff end while cold races
// back up the cold strand from the far end; where they cross they flash white,
// then the whole cable thermally shocks and crumbles into falling cinders and
// ice chips, with steam where the rungs were.
// Chain Lightning throws square links from a cloud, Ember Chain whips a string
// of coals, Sleet Chain arches bolts that rain sleet, Gale Chain flies a kite;
// Thermal Chain is a twisted hot/cold double helix with lightning rungs.
// Gameplay is unchanged from the shared engine (bigCast 'bolt'): first creature
// in a wide cone (range 14) or the nearest one, up to 6 hits, each jumping to the
// nearest unhit creature within 8 (or the same one again if none is left),
// 30.8 damage falling by 12% per hit, each hit burns, slows and stuns.
// Timing tweak: a 0.4 s wind-up, and each hop takes 0.2 s (was 0.11 s) so the
// spiral can be seen. The finale does no damage and ends well inside the 3.2 s turn.
(function(){
  const KEY='fire+ice+lightning+lightning';
  const HOT=0xff5a1a,MOLT=0xffb03a,DEEP=0xb8260a,SOOT=0x3a1a0a,COLD=0x7fd8ff,FROST=0xe6f8ff,DEEPB=0x3f86d6,
        GOLD=0xffe14d,PALE=0xfff3b0,WHITE=0xffffff,STEAM=0x6a7684;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  // Solid (non-additive) colour, so orange and blue still read over bright grass.
  const sol=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const CHARGE=.4,HOP=.2,TRAVEL=.17,MAX=6,FIN_DELAY=.16,FIN=.42;

  // Flat quads crossed on up to three axes along a polyline, so a thin strand
  // still reads at 240p. ends[i] = vertex count up to and including segment i,
  // so a strand can be revealed with setDrawRange.
  function ribbon(lines,w){
    const pos=[],ends=[],d=new V(),s=new V();
    for(const pts of lines)for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);
      if(d.lengthSq()>1e-6){d.normalize();
        for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(w/2);
          pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                   a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
      ends.push(pos.length/3)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.userData.ends=ends;return g;
  }
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}
  function along(pts,k){k=Math.max(0,Math.min(1,k))*(pts.length-1);const i=Math.min(pts.length-2,Math.floor(k));return pts[i].clone().lerp(pts[i+1],k-i)}

  // Shared shapes, kept alive between casts.
  const hotGeo=flat(new THREE.DodecahedronGeometry(.15,0)),coldGeo=new THREE.OctahedronGeometry(.17,0),haloGeo=new THREE.IcosahedronGeometry(.3,0);
  const flameGeo=flat(new THREE.ConeGeometry(.16,.7,4)),iceGeo=new THREE.OctahedronGeometry(.18,0);
  const halfGeo=new THREE.CircleGeometry(1,8,0,Math.PI).rotateX(-Math.PI/2),halfRim=new THREE.RingGeometry(.85,1,8,1,0,Math.PI).rotateX(-Math.PI/2);
  const chipGeo=new THREE.TetrahedronGeometry(.08,0),cubeGeo=new THREE.BoxGeometry(.08,.08,.08);
  const keep=new Set([hotGeo,coldGeo,haloGeo,flameGeo,iceGeo,halfGeo,halfRim,chipGeo,cubeGeo]);
  // Runs fn(t,dt,grp,a) every frame inside a game "area" (removed on battle end).
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    const a=area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{fn(a.t,dt,grp,a);
      if(a.t>=a.life)grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();m.material.dispose()}})}});
    grp.userData.area=a;return grp}
  const tipNow=o=>typeof gem!=='undefined'?gem.getWorldPosition(new V()):o.at.clone();
  const shake=v=>{if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,v)};

  // The cable between two points: a bowed curve (or a loop over the head when a
  // creature is struck twice) with the two strands twisted around it, pinched
  // together at both ends like a thermocouple junction.
  function helix(a,b,phase){
    const d=a.distanceTo(b),same=d<.6;
    const ctrl=same?a.clone().add(new V(rnd(-1.4,1.4),2.4,rnd(-1.4,1.4))):a.clone().lerp(b,.5).add(new V(0,.45+d*.1,0));
    const f=s=>{const u=1-s;return a.clone().multiplyScalar(u*u).addScaledVector(ctrl,2*u*s).addScaledVector(b,s*s)};
    const L=same?4:d,N=Math.max(14,Math.round(L*7)),turns=Math.max(1.5,L*.5);
    const hot=[],cold=[],mid=[];
    for(let i=0;i<=N;i++){const s=i/N,c=f(s),t=f(Math.min(1,s+.01)).sub(f(Math.max(0,s-.01))).normalize();
      const n1=new V().crossVectors(t,UP);if(n1.lengthSq()<1e-4)n1.set(1,0,0);n1.normalize();const n2=new V().crossVectors(t,n1).normalize();
      const th=phase+s*turns*TAU,r=.32*Math.pow(Math.sin(Math.PI*s),.6);
      const off=n1.multiplyScalar(Math.cos(th)*r).addScaledVector(n2,Math.sin(th)*r);
      hot.push(c.clone().add(off));cold.push(c.clone().sub(off));mid.push(c)}
    return {hot,cold,mid,N};
  }

  // Thermal shock at a struck creature: a split crown of flame and ice with a
  // steam seam, plus a half-scorched, half-frosted junction mark on the ground.
  function junction(g,to,from,fallbackDir){
    const gp=g.pos.clone().setY(0);let inD=to.clone().sub(from).setY(0);
    if(inD.lengthSq()<.04)inD=fallbackDir.clone();inD.normalize();
    const R=(g.r||.6)+.4,yaw=Math.atan2(inD.x,inD.z);
    // Crown: flames on the side facing the incoming cable, ice crystals beyond.
    const flames=[],ices=[];
    for(let i=0;i<5;i++){const an=Math.PI+(i-2)*.38;
      const fm=new THREE.Mesh(flameGeo,sol(i%2?MOLT:HOT,.95));fm.userData.an=an;fm.scale.setScalar(.01);flames.push(fm);
      const im=new THREE.Mesh(iceGeo,sol(i%2?FROST:COLD,.95));im.userData.an=(i-2)*.38;im.scale.setScalar(.01);ices.push(im)}
    let st=0;
    anim(1.25,[...flames,...ices],(t,dt,grp)=>{
      grp.rotation.y=yaw;const rise=Math.min(1,t/.12);
      flames.forEach((m,i)=>{const an=m.userData.an,fl=t<.9?1:Math.max(0,1-(t-.9)/.3);
        m.position.set(Math.sin(an)*R,.3*rise,Math.cos(an)*R);m.rotation.set(Math.cos(an)*.35,0,-Math.sin(an)*.35);
        m.scale.set(rise*fl,rise*fl*(1+Math.sin(t*30+i*2)*.25),rise*fl)});
      ices.forEach((m,i)=>{const an=m.userData.an;m.position.set(Math.sin(an)*R,.32*rise,Math.cos(an)*R);
        m.rotation.set(Math.cos(an)*.4,i,-Math.sin(an)*.4);const k=t<.85?1:0;m.scale.set(rise*k,rise*k*2.4,rise*k);
        if(t>=.85&&!m.userData.shat){m.userData.shat=1;burst(m.getWorldPosition(new V()),i%2?FROST:COLD,5,3,.08)}});
      if((st-=dt)<=0&&t<1){st=.06;const s=rnd(-1,1)*R,side=new V(Math.cos(yaw),0,-Math.sin(yaw));
        puff(gp.clone().addScaledVector(side,s).setY(.25),STEAM,{n:1,spd:.5,up:2.2,life:.6,size:.16})}
    },gp);
    // Junction mark: hot half toward the incoming cable, frost half beyond.
    const scorch=new THREE.Mesh(halfGeo,sol(SOOT,.75)),hotRim=new THREE.Mesh(halfRim,sol(HOT,.9));
    const frost=new THREE.Mesh(halfGeo,sol(FROST,.7)),coldRim=new THREE.Mesh(halfRim,sol(DEEPB,.8));
    scorch.rotation.y=hotRim.rotation.y=Math.PI/2;frost.rotation.y=coldRim.rotation.y=-Math.PI/2;
    [scorch,hotRim].forEach(m=>m.position.y=.03);[frost,coldRim].forEach(m=>m.position.y=.031);
    anim(2.6,[scorch,hotRim,frost,coldRim],(t,dt,grp)=>{grp.rotation.y=yaw;grp.scale.setScalar(R*Math.min(1,.4+t*6));
      const f=Math.max(0,1-Math.max(0,t-1.6));scorch.material.opacity=.75*f;frost.material.opacity=.7*f;
      hotRim.material.opacity=.9*f*(t<.6?1:Math.max(.3,1-(t-.6)));coldRim.material.opacity=.8*f},gp.clone().setY(0));
    // Pop: gold sparks, embers and frost.
    lightAt(to,WHITE,4);burst(to,GOLD,10,4,.1);burst(to,MOLT,8,3,.12);burst(to,FROST,8,3,.12);
    puff(to,STEAM,{n:6,spd:1.2,up:1.5,life:.6,size:.2});
  }

  // Crumbles the finished cable into falling cinders, ice chips and steam.
  function crumble(segs){
    const chips=[];
    for(const s of segs)for(let i=1;i<s.N;i+=2){
      const h=new THREE.Mesh(cubeGeo,sol(i%4===1?HOT:DEEP));h.position.copy(s.hot[i]);
      h.userData={v:new V(rnd(-1,1),rnd(.5,2),rnd(-1,1)),r:rnd(-9,9),hot:1};chips.push(h);
      const c=new THREE.Mesh(chipGeo,sol(i%4===1?FROST:COLD));c.position.copy(s.cold[i]);
      c.userData={v:new V(rnd(-1,1),rnd(.5,2),rnd(-1,1)),r:rnd(-9,9)};chips.push(c);
      if(i%4===1)puff(s.mid[i],STEAM,{n:1,spd:.6,up:1.6,life:.7,size:.18})}
    const ember=new THREE.Color(HOT),soot=new THREE.Color(SOOT);
    anim(.9,chips,(t,dt)=>{for(const m of chips){const u=m.userData;u.v.y-=9*dt;m.position.addScaledVector(u.v,dt);
      if(m.position.y<.05){m.position.y=.05;u.v.multiplyScalar(.3)}m.rotation.x+=u.r*dt;m.rotation.z+=u.r*dt;
      if(u.hot)m.material.color.copy(ember).lerp(soot,Math.min(1,t*1.6));m.material.opacity=Math.min(1,(.9-t)*3)}});
  }

  CAST[KEY]=function(o){
    const C=countsOf(KEY),col=EL.fire.css;
    const side=new V(o.dir.z,0,-o.dir.x);
    const cc=P.pos.clone().addScaledVector(o.dir,.45).setY(2.7);
    const segs=[];let mode='charge',fin=-1;
    const hotOrb=new THREE.Mesh(hotGeo,sol(MOLT)),coldOrb=new THREE.Mesh(coldGeo,sol(FROST));
    const hotHalo=new THREE.Mesh(haloGeo,add(HOT,.5)),coldHalo=new THREE.Mesh(haloGeo,add(COLD,.5));
    const arc=new THREE.Mesh(new THREE.BufferGeometry(),add(PALE,.9));
    const hotBead=new THREE.Mesh(haloGeo,add(MOLT)),coldBead=new THREE.Mesh(haloGeo,add(FROST));hotBead.visible=coldBead.visible=false;
    const matHot=sol(HOT),matCold=sol(COLD),matHotCore=add(MOLT,.8),matColdCore=add(WHITE,.6),matRung=add(PALE,.85);
    let arcT=0,hotAll=null,coldAll=null,flashed=false;
    let ph=0;
    const placePair=(a,b,t)=>{hotOrb.visible=coldOrb.visible=hotHalo.visible=coldHalo.visible=true;hotOrb.position.copy(a);hotHalo.position.copy(a);coldOrb.position.copy(b);coldHalo.position.copy(b);
      hotOrb.rotation.set(t*9,t*7,0);coldOrb.rotation.set(0,t*11,t*5);const pu=1+Math.sin(t*40)*.15;hotHalo.scale.setScalar(pu);coldHalo.scale.setScalar(2-pu)};
    const master=anim(3.4,[hotOrb,coldOrb,hotHalo,coldHalo,arc,hotBead,coldBead],(t,dt,grp,a)=>{
      // Wind-up: the pair rises out of the gem and orbits faster and tighter.
      if(mode==='charge'){const tip=tipNow(o),rise=Math.min(1,t/.12),k=Math.min(1,t/CHARGE);
        const ctr=tip.clone().lerp(cc,rise),r=(.55*(1-k)+.13)*rise+.02,an=t*(6+34*t);
        const hp=ctr.clone().addScaledVector(side,Math.cos(an)*r).addScaledVector(UP,Math.sin(an)*r*.8);
        const cp=ctr.clone().addScaledVector(side,-Math.cos(an)*r).addScaledVector(UP,-Math.sin(an)*r*.8);
        placePair(hp,cp,t);
        if((arcT-=dt)<=0){arcT=.04;setGeo(arc,ribbon([jag(hp,cp,4,.1)],.05))}arc.visible=Math.random()<.8&&t>.08;
        if(Math.random()<dt*30)puff(hp,MOLT,{n:1,spd:.4,g:3,life:.4,size:.06});
        if(Math.random()<dt*30)puff(cp,FROST,{n:1,spd:.4,g:-1,life:.4,size:.06});
      }
      // Cable: reveal each strand behind the travelling pair; rungs crackle.
      for(const s of segs){s.t+=dt;const k=Math.min(1,s.t/TRAVEL),idx=Math.max(1,Math.ceil(k*s.N));
        if(!s.built){s.built=1;s.meshes.forEach(m=>grp.add(m))}
        [s.hotM,s.coldM,s.hotC,s.coldC].forEach(m=>m.geometry.setDrawRange(0,fin>=1?0:m.geometry.userData.ends[idx-1]));
        if((s.rt-=dt)<=0&&fin<1){s.rt=.05;const ls=[];for(let i=1;i<idx;i+=2)ls.push(jag(s.hot[i],s.cold[i],2,.06));setGeo(s.rung,ribbon(ls,.035))}
        s.rung.visible=fin<1&&Math.random()<.85;
        if(k<1){const hp=along(s.hot,k),cp=along(s.cold,k);placePair(hp,cp,t);arc.visible=false;
          puff(hp,MOLT,{n:1,spd:.5,life:.3,size:.07});puff(cp,FROST,{n:1,spd:.5,life:.3,size:.07})}
      }
      if(mode==='cable'||mode==='done'){const last=segs[segs.length-1];if(last&&last.t>=TRAVEL){hotOrb.visible=coldOrb.visible=hotHalo.visible=coldHalo.visible=false}}
      // Finale: heat runs down the hot strand, cold runs back up the cold strand.
      if(fin>=0&&fin<1){fin=Math.min(1,fin+dt/FIN);
        hotBead.visible=coldBead.visible=true;const hp=along(hotAll,fin),cp=along(coldAll,1-fin);
        hotBead.position.copy(hp);coldBead.position.copy(cp);hotBead.rotation.set(t*20,t*13,0);coldBead.rotation.set(0,t*17,t*9);
        puff(hp,MOLT,{n:2,spd:1,life:.3,size:.08});puff(cp,FROST,{n:2,spd:1,life:.3,size:.08});
        const glow=.5+.5*Math.sin(t*50);matHotCore.opacity=.8+.2*glow;matColdCore.opacity=.6+.4*glow;
        if(!flashed&&fin>=.5){flashed=true;lightAt(hp.clone().lerp(cp,.5),WHITE,5);burst(hp.clone().lerp(cp,.5),WHITE,14,4,.12);sfx('zap')}
        if(fin>=1){hotBead.visible=coldBead.visible=false;crumble(segs);sfx('ice');sfx('boom');shake(.15);
          lightAt(along(hotAll,.5),MOLT,4);a.life=a.t+.05}}
    });
    const addSeg=(a,b)=>{const h=helix(a,b,ph);ph+=Math.PI*.6;
      const s={...h,t:0,rt:0,
        hotM:new THREE.Mesh(ribbon([h.hot],.14),matHot),coldM:new THREE.Mesh(ribbon([h.cold],.14),matCold),
        hotC:new THREE.Mesh(ribbon([h.hot],.05),matHotCore),coldC:new THREE.Mesh(ribbon([h.cold],.05),matColdCore),
        rung:new THREE.Mesh(new THREE.BufferGeometry(),matRung)};
      s.meshes=[s.hotM,s.coldM,s.hotC,s.coldC,s.rung];s.meshes.forEach(m=>m.geometry.setDrawRange(0,0));segs.push(s);return s};
    const finale=()=>{if(!segs.length){master.userData.area.life=0;return}
      hotAll=[];coldAll=[];segs.forEach((s,i)=>{hotAll.push(...(i?s.hot.slice(1):s.hot));coldAll.push(...(i?s.cold.slice(1):s.cold))});
      fin=0;mode='done';sfx('windup')};

    // Gameplay: same targets, damage and order as the shared bolt engine.
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14),from=cc,dmg=14*2.2,i=0;const hitS=new Set();
    const hop=()=>{
      if(!g||i>=MAX){later(FIN_DELAY,finale);return}
      const tg=g,to=gpos(g),src=from;hitS.add(tg);addSeg(src,to);sfx('zap');
      later(TRAVEL,()=>{
        if(!tg.dead){applyFX(tg,dmg,C,col);junction(tg,to,src,o.dir)}
        lightAt(to,GOLD,3);sfx(i%2?'ice':'fire');
        from=to;dmg*=.88;i++;
        let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const d=h.pos.distanceTo(tg.pos);if(d<nd){nd=d;nx=h}}
        if(!nx&&alive().includes(tg)&&i<MAX)nx=tg;g=nx;
        later(HOP-TRAVEL,hop)});
    };
    sfx('windup');
    later(CHARGE,()=>{mode='cable';lightAt(cc,PALE,2.5);puff(cc,WHITE,{n:8,spd:3,life:.3,size:.07});
      if(!g){const end=P.pos.clone().addScaledVector(o.dir,8).setY(.4);addSeg(cc,end);sfx('zap');
        later(TRAVEL,()=>{puff(end,STEAM,{n:10,spd:1.4,up:1.5,life:.7,size:.2});burst(end,MOLT,8,3,.1);burst(end,FROST,8,3,.1);later(FIN_DELAY,finale)})}
      else hop()});
  };
})();
