// Gale Chain (Lightning + Lightning + Wind)
// A storm kite flown on a string of lightning. A little whirl of wind gathers
// at the staff gem and folds itself into a diamond kite (gold and wind-green
// panels on crossed spars, with a bow-tie tail). The wizard lets it go and the
// gale carries it out in a swooping arc, paying out a crackling gold string
// behind it. Over each creature it dips and a bolt runs down from the kite,
// a whirl of wind slices around the creature and a spiral scorch is burnt into
// the ground. The string stays pinned to every creature it struck, so the
// "chain" zigzags across the battlefield and flutters like a rope in the wind,
// and the kite swoops on to the next creature. When the last strike lands, a
// white surge runs down the whole string from staff to kite, a gale of speed
// lines blows through, the string snaps into sparks that blow downwind, and
// the kite tumbles away up into the sky.
// Chain Lightning throws links from a cloud, Overcharge dumps a braided beam,
// Ember Chain whips a string of beads: Gale Chain is the only one that is flown.
// Gameplay is unchanged from the shared engine: the first creature in a wide
// cone (range 14) or the nearest one, then up to 6 hits in all, each on the
// nearest unhit creature within 8 (or the same one again if none is left),
// 22.4 damage falling by 12% per hit, and a 0.6 s stun on each hit. Timing
// tweak: a 0.42 s wind-up and a 0.26 s first flight before the first hit, then
// swoops 0.24 s apart (was 0.11) so each one can be followed.
(function(){
  const KEY='lightning+lightning+wind';
  const GOLD=0xffe14d,WHITE=0xffffff,PALE=0xfff6b0,GREEN=0x9cffb0,TEAL=0x3fc9a0,CHAR=0x2b2618,WOOD=0x6b4a2a;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const CHARGE=.42,FLY0=.26,HOP=.24,ABOVE=1.55;

  // Jagged ribbon (quads crossed on up to three axes) so a thin line stays visible at 240p.
  function ribbon(pts,w){
    const pos=[],d=new V(),s=new V();
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);if(d.lengthSq()<1e-6)continue;d.normalize();
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(w/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}

  // Shared shapes.
  const kiteGeo=(()=>{ // four flat triangles, one colour each (N64 vertex colours)
    const T=[0,.55,0],R=[.34,.08,0],B=[0,-.5,0],L=[-.34,.08,0],C=[0,.08,0];
    const tris=[[T,L,C,0xcfffe0],[T,C,R,TEAL],[L,B,C,GOLD],[C,B,R,0xffb43a]];
    const pos=[],col=[];tris.forEach(([a,b,c,h])=>{const k=new THREE.Color(h);[a,b,c].forEach(p=>{pos.push(...p);col.push(k.r,k.g,k.b)})});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g})();
  const haloGeo=new THREE.BufferGeometry().setFromPoints([new V(0,.75,0),new V(-.48,.08,0),new V(0,-.7,0),new V(0,.75,0),new V(0,-.7,0),new V(.48,.08,0)]);
  const sparV=new THREE.BoxGeometry(.035,1.05,.035).translate(0,.03,.01),sparH=new THREE.BoxGeometry(.68,.035,.035).translate(0,.08,.01);
  const bowGeo=new THREE.BufferGeometry().setFromPoints([new V(0,0,0),new V(-.13,.07,0),new V(-.13,-.07,0),new V(0,0,0),new V(.13,-.07,0),new V(.13,.07,0)]);
  const arcGeo=new THREE.TorusGeometry(1,.06,3,10,2.1).rotateX(Math.PI/2);
  const keep=new Set([kiteGeo,haloGeo,sparV,sparH,bowGeo,arcGeo]);

  // Runs fn(t,dt,grp) every frame inside a game "area" (cleared on battle end).
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{fn(a.t,dt,grp);
      if(a.t>=life)grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();m.material.dispose()}})}});return grp}

  // Wind-up: green crescents spiral into the staff gem.
  function gather(at){
    const arcs=[];for(let i=0;i<4;i++){const m=new THREE.Mesh(arcGeo,add(i%2?GREEN:PALE,0));arcs.push(m)}
    anim(CHARGE,arcs,(t)=>{const k=t/CHARGE;
      arcs.forEach((m,i)=>{const s=.95*(1-k)+.12;m.scale.set(s,1,s);m.position.set(0,Math.sin(i*1.7)*.25*(1-k),0);
        m.rotation.set(.5*Math.sin(i*2.1),t*(9+i*2)+i*1.6,.4*Math.cos(i*1.3));m.material.opacity=Math.min(1,k*3)*.85});
      if(Math.random()<.5)puff(at.clone().add(new V(rnd(-.5,.5),rnd(-.3,.4),rnd(-.5,.5))),Math.random()<.5?GOLD:GREEN,{n:1,spd:.4,life:.25,size:.06});
    },at.clone());
  }

  // Spiral scorch burnt into the ground where a strike lands: char spiral + a gold glow that fades first.
  function scorch(p){
    const pts=[];for(let i=0;i<=34;i++){const a=i/34*TAU*2.1,r=.12+i/34*.85;pts.push(new V(Math.cos(a)*r,0,Math.sin(a)*r))}
    const flatRib=(w)=>{const pos=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],d=b.clone().sub(a).normalize(),s=new V(-d.z,0,d.x).multiplyScalar(w*(.4+i/34));
      pos.push(a.x-s.x,0,a.z-s.z, a.x+s.x,0,a.z+s.z, b.x+s.x,0,b.z+s.z, a.x-s.x,0,a.z-s.z, b.x+s.x,0,b.z+s.z, b.x-s.x,0,b.z-s.z)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g};
    const ch=new THREE.Mesh(flatRib(.16),basic(CHAR,{transparent:true,opacity:.7,depthWrite:false,side:THREE.DoubleSide}));ch.position.y=.035;
    const gl=new THREE.Mesh(flatRib(.09),add(GOLD,1));gl.position.y=.05;
    const life=2.6;
    anim(life,[ch,gl],(t,dt,grp)=>{grp.rotation.y=-t*.9;const s=Math.min(1,t/.12);grp.scale.set(s,1,s);
      gl.material.opacity=Math.max(0,1-t/.7)*(t<.25&&Math.random()<.4?.4:1);gl.material.color.setHex(t<.3?WHITE:GOLD);
      ch.material.opacity=.7*Math.min(1,(life-t)/.8)},p.clone().setY(0));
  }

  // Strike on a creature: bolt from the kite down into it and a whirl of wind cuts around it.
  function strike(from,g){
    const bolt=new THREE.Mesh(new THREE.BufferGeometry(),add(PALE,1)),core=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,1));
    const arcs=[];for(let i=0;i<3;i++)arcs.push(new THREE.Mesh(arcGeo,add(i===1?PALE:GREEN,.9)));
    let re=0;const y=g.hy||.7,R=(g.r||.6)+.35;
    anim(.42,[bolt,core,...arcs],(t,dt)=>{const to=g.pos.clone().setY(y);
      if((re-=dt)<=0){re=.045;const pts=jag(from,to,6,.22);setGeo(bolt,ribbon(pts,.16));setGeo(core,ribbon(pts,.06))}
      const bf=t<.2?(Math.random()<.75?1:.15):0;bolt.material.opacity=bf;core.material.opacity=bf;
      arcs.forEach((m,i)=>{const k=Math.min(1,t/.42),s=R*(.7+k*.8);m.scale.set(s,1,s);
        m.position.set(to.x,y-.35+i*.35,to.z);m.rotation.set(.25*(i-1),t*16*(i%2?-1:1)+i*2,0);m.material.opacity=(1-k)*.95});
    });
  }

  CAST[KEY]=function(o){
    const c=countsOf(KEY),n=3,M=1.6,cssMain=EL.lightning.css,max=2+n+c.wind;
    const tip=o.at.clone(),side=new V(o.dir.z,0,-o.dir.x);
    sfx('wind');gather(tip);

    // --- the kite ---
    const kite=new THREE.Group();
    const face=new THREE.Mesh(kiteGeo,basic(0xffffff,{vertexColors:true,side:THREE.DoubleSide}));
    const halo=new THREE.Mesh(haloGeo,add(PALE,.5));halo.position.z=-.02;
    kite.add(halo,face,new THREE.Mesh(sparV,lam(WOOD)),new THREE.Mesh(sparH,lam(WOOD)));
    const bows=[];for(let i=0;i<5;i++){const b=new THREE.Mesh(bowGeo,add(i%2?GOLD:GREEN,.95));bows.push(b)}
    const str=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.95)),strC=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9));
    const surge=new THREE.Mesh(new THREE.IcosahedronGeometry(.2,0),add(WHITE,0));
    kite.scale.setScalar(.01);kite.position.copy(tip);

    // Flight plan, filled in as strikes happen: legs {a, to(), t0, t1, sgn}.
    const anchors=[()=>tip.clone()];   // the string is pinned here, in order
    const legs=[];let T=0,snapAt=1e9,snapped=false,trail=[],jit=[],reJ=0,prev=tip.clone(),vel=o.dir.clone();
    const kp=new V();
    function kitePos(t){
      if(t<CHARGE){const k=t/CHARGE;return tip.clone().add(new V(0,.15*k,0))}
      if(snapped){return null}
      let L=null;for(const l of legs)if(t>=l.t0)L=l;
      if(!L)return tip.clone().addScaledVector(o.dir,(t-CHARGE)*6).setY(tip.y+(t-CHARGE)*4);
      const b=L.to(),k=Math.min(1,(t-L.t0)/(L.t1-L.t0)),e=k*k*(3-2*k);
      const p=L.a.clone().lerp(b,e);
      // swoop: bow out sideways and up, dip just before the strike
      p.addScaledVector(L.side,Math.sin(e*Math.PI)*L.bow);p.y+=Math.sin(e*Math.PI)*1.1;
      if(k>=1){const h=t-L.t1;p.y+=Math.sin(h*5)*.12;p.addScaledVector(L.side,Math.sin(h*3.3)*.15)}
      return p;
    }
    const life=CHARGE+FLY0+HOP*(max-1)+1.7;
    anim(life,[kite,...bows,str,strC,surge],(t,dt)=>{
      T=t;
      // --- kite position / orientation ---
      if(!snapped){const p=kitePos(t);kp.copy(p)}
      else{const h=t-snapAt;vel.addScaledVector(o.dir,dt*7).add(new V(0,dt*5,0));kp.addScaledVector(vel,dt)}
      const v=kp.clone().sub(prev);if(v.lengthSq()>1e-6&&!snapped)vel.copy(v.clone().divideScalar(Math.max(dt,1e-3)));prev.copy(kp);
      kite.position.copy(kp);
      const sc=t<CHARGE?Math.min(1,t/CHARGE)*1.2:snapped?Math.max(0,1.5-(t-snapAt)*1):1.5;kite.scale.setScalar(Math.max(.01,sc));
      const fw=o.dir.clone().addScaledVector(vel.clone().setY(0).normalize(),.25).normalize(); // the gale blows along the aim, so the kite always faces back down it
      kite.lookAt(kp.clone().sub(fw));   // face into the wind (towards the caster)
      kite.rotateX(-.35);kite.rotateZ(Math.sin(t*7)*.25+(snapped?(t-snapAt)*9:0));
      if(t<CHARGE)kite.rotateY((1-t/CHARGE)*9);
      halo.material.opacity=.35+.35*Math.random();
      // tail: bows trail through recent positions
      trail.unshift(kp.clone());if(trail.length>40)trail.pop();
      bows.forEach((b,i)=>{const q=trail[Math.min(trail.length-1,2+i*3)];b.position.copy(q).add(new V(0,-.55-i*.11+Math.sin(t*12+i)*.05,0));
        b.lookAt(b.position.clone().sub(fw));b.rotateZ(Math.sin(t*14+i*1.3)*.6);b.visible=t>CHARGE*.6;b.scale.setScalar(sc*1.1)});
      // --- the string: tip -> pinned creatures -> kite, fluttering in the gale ---
      if(t<CHARGE*.7){str.visible=strC.visible=false;return}
      str.visible=strC.visible=true;
      if((reJ-=dt)<=0){reJ=.05;jit=[]}
      const nodes=anchors.map(f=>f());if(!snapped)nodes.push(kp.clone().add(new V(0,-.35,0)));
      const pts=[];let si=0;
      for(let s=0;s<nodes.length-1;s++){const a=nodes[s],b=nodes[s+1],d=b.clone().sub(a),len=d.length(),N=Math.max(4,Math.min(12,Math.round(len*1.2)));
        const lat=new V(-d.z,0,d.x);if(lat.lengthSq()<1e-4)lat.copy(side);lat.normalize();
        for(let i=(s?1:0);i<=N;i++){const k=i/N,q=a.clone().lerp(b,k),env=Math.sin(k*Math.PI);
          q.addScaledVector(lat,env*Math.sin(t*10-k*7+s)*Math.min(.45,len*.05));q.y-=env*Math.min(.6,len*.05);
          if(i&&i<N){if(!jit[si])jit[si]=new V(rnd(-.12,.12),rnd(-.12,.12),rnd(-.12,.12));q.add(jit[si])}si++;pts.push(q)}}
      const fade=snapped?Math.max(0,1-(t-snapAt)/.12):1;
      setGeo(str,ribbon(pts,.11));setGeo(strC,ribbon(pts,.04));
      str.material.opacity=.95*fade*(Math.random()<.85?1:.35);strC.material.opacity=.9*fade;
      if(snapped&&fade<=0){str.visible=strC.visible=false}
      // white surge racing from staff to kite just before the snap
      const sk=(t-(snapAt-.2))/.2;
      if(sk>0&&sk<1&&pts.length>1){const idx=sk*(pts.length-1),i0=Math.floor(idx);surge.position.copy(pts[i0]).lerp(pts[Math.min(pts.length-1,i0+1)],idx-i0);surge.material.opacity=1;
        puff(surge.position,WHITE,{n:1,spd:.6,life:.2,size:.08})}
      else surge.material.opacity=0;
      if(Math.random()<.35&&pts.length)puff(pts[Math.random()*pts.length|0],Math.random()<.5?GOLD:GREEN,{n:1,spd:.5,life:.25,size:.06});
    });

    later(CHARGE,()=>{sfx('zap');sfx('wind');puff(tip,GREEN,{n:8,spd:2.2,life:.35,size:.09})});

    // --- gameplay: same hops as the shared engine's chaining bolt ---
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14),hitS=new Set(),dmg=14*M,i=0,lastA=tip.clone(),sgn=1;
    const finale=(at)=>{
      snapAt=T+.2;
      later(.2,()=>{snapped=true;vel.copy(o.dir).multiplyScalar(3).add(new V(0,2.5,0));sfx('wind');sfx('zap');B.shake=.15;
        // the string bursts into sparks that blow downwind
        const nodes=anchors.map(f=>f());nodes.push(kite.position.clone());
        for(let s=0;s<nodes.length-1;s++)for(let k=0;k<6;k++){const q=nodes[s].clone().lerp(nodes[s+1],k/6);q.y-=Math.sin(k/6*Math.PI)*.3;
          puff(q.addScaledVector(o.dir,.3),k%2?GOLD:GREEN,{n:1,spd:1.2,up:1,life:.6,size:.08})}
        gale(at)});
    };
    if(!g){ // no creature: the kite flies out, strikes the ground, and blows away
      const pt=tip.clone().addScaledVector(o.dir,7).setY(0);
      legs.push({a:tip.clone().add(new V(0,.15,0)),to:()=>pt.clone().setY(ABOVE+.6),t0:CHARGE,t1:CHARGE+FLY0+.1,side,bow:1});
      later(CHARGE+FLY0+.1,()=>{const k=pt.clone().setY(ABOVE+.6);for(let j=0;j<2;j++)zap(k,pt.clone().addScaledVector(side,(j-.5)*.6),j?WHITE:GOLD,.3);
        scorch(pt);sfx('zap');later(.15,()=>finale(pt))});
      return;
    }
    const hop=()=>{
      if(!g||i>=max){finale(lastA);return}
      const tg=g;hitS.add(tg);
      // strike
      const kpNow=kite.position.clone();
      strike(kpNow,tg);scorch(tg.pos);
      zap(kpNow,gpos(tg),GOLD,.2);applyFX(tg,dmg,c,cssMain);lightAt(tg.pos,GOLD,4);sfx('zap');B.shake=Math.max(B.shake,.08);
      burst(gpos(tg),GREEN,8,3,.1);
      anchors.push(()=>(tg.pos.clone().setY((tg.hy||.7)+.15)));
      lastA=tg.pos.clone();dmg*=.88;i++;
      let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const d=h.pos.distanceTo(tg.pos);if(d<nd){nd=d;nx=h}}
      if(!nx&&alive().includes(tg)&&i<max)nx=tg;g=nx;
      if(!g||i>=max){later(.12,()=>finale(lastA));return}
      // next swoop
      sgn=-sgn;const nxg=g,from=kpNow.clone(),same=nxg===tg;
      legs.push({a:from,to:()=>nxg.pos.clone().setY((nxg.hy||.7)+ABOVE),t0:T,t1:T+HOP,side:side.clone().multiplyScalar(sgn),bow:same?1.6:.9});
      later(HOP,hop);
    };
    const first=g;
    legs.push({a:tip.clone().add(new V(0,.15,0)),to:()=>first.pos.clone().setY((first.hy||.7)+ABOVE),t0:CHARGE,t1:CHARGE+FLY0,side,bow:1.2});
    later(CHARGE+FLY0,hop);

    // Final gale: speed lines sweep through along the aim direction.
    function gale(at){
      const lines=[];for(let j=0;j<12;j++){const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.07),add(j%3?GREEN:WHITE,.8));lines.push(m)}
      const base=at.clone().setY(0),fw=o.dir.clone(),yaw=Math.atan2(fw.x,fw.z);
      const seeds=lines.map(()=>({s:rnd(-3.5,3.5),h:rnd(.3,3),d:rnd(0,.25),sp:rnd(14,20)}));
      anim(.75,lines,(t)=>{lines.forEach((m,j)=>{const q=seeds[j],tt=Math.max(0,t-q.d);
        m.position.copy(base).addScaledVector(side,q.s).addScaledVector(fw,-6+tt*q.sp).setY(q.h);
        m.rotation.set(0,yaw+Math.PI/2,0);m.material.opacity=tt>0?.8*Math.max(0,1-tt/.5):0})});
    }
  };
})();
