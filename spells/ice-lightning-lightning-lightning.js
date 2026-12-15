// Sleet Overload (Ice + Lightning + Lightning + Lightning)
// A storm battery packed with sleet and charged until it blows. Above the staff
// a hexagonal ice jar with two gold bands (a Leyden jar made of ice) forms and
// fills with whirling sleet. Three gold prongs of lightning, one per Lightning,
// stab down into it from above, the sleet churns faster and glows, frost
// cracks race over the glass and the jar starts to rattle. When it is full the
// jar bursts into ice shards and the stored charge leaps out.
// The bolt is a sleet stream: a pale ice-blue arc with a gold core, and a line
// of grey-white sleet pellets visibly racing along it from the wizard to the
// creature. When the arc fades, the pellets still in it drop out as falling
// sleet.
// Where it lands, three ice insulators (poles stacked with ribbed ice discs and
// a gold terminal, like the ones on a power line) shoot up round the creature
// in a triangle over a puddle of grey slush scattered with sleet. Gold arcs
// crackle from terminal to terminal and down into the creature for as long as
// it is stunned; once the stun wears off the insulators glaze over with frost.
// A creature hit again overcharges its insulators: they flash and the arcs get
// thicker. After the last hit the whole grid overloads: one by one each set of
// insulators flashes white, its discs pop off and fly, and the poles collapse
// into slush with a burst of sleet.
// Spark skips, Chain Lightning throws square links, Overcharge fires a braided
// beam, Sleet Chain arches bolts that rain sleet, Ember Overload pours molten
// bolts; Sleet Overload is a sleet battery that cages each creature in
// insulators and blows them all at the end.
// Gameplay is unchanged from the shared engine (bolt form): the first creature
// in a wide cone (range 14) or the nearest one, up to 6 hits, each jumping to
// the nearest unhit creature within 8 (or the same one again if none is left),
// 30.8 damage falling by 12% per hit, 3 s slow and 0.9 s stun on each hit.
// Timing tweak: a 0.45 s wind-up, and bolts are 0.17 s apart (was 0.11 s) so
// each sleet stream can be seen. The overload finale does no damage.
(function(){
  const KEY='ice+lightning+lightning+lightning';
  const ICE=0x9fe8ff,PALE=0xe6f8ff,SLEET=0xd0dce6,DEEP=0x3a7fb0,SLUSH=0x6f8ea2,GOLD=0xffe14d,AMBER=0xffb020,WHITE=0xffffff;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  // Normal blended colour, so pale ice still reads over bright grass.
  const sol=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const CHARGE=.45,GROW=.07,HOP=.17,MELT=.3,MAX=6;
  const cA=new THREE.Color(),cB=new THREE.Color();
  const mixHex=(m,a,b,k)=>{cA.setHex(a);cB.setHex(b);m.color.copy(cA.lerp(cB,Math.max(0,Math.min(1,k))))};

  // Flat quads crossed on up to three axes along polylines, so arcs read at 240p.
  function ribbon(lines,w){
    const pos=[],d=new V(),s=new V();
    for(const pts of lines)for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);if(d.lengthSq()<1e-6)continue;d.normalize();
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(w/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j)*.7,rnd(-j,j)));out.push(p)}return out}
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}
  // Point at fraction u along a polyline.
  function along(pts,u){const n=pts.length-1,k=Math.max(0,Math.min(n-1e-6,u*n)),i=Math.floor(k);return pts[i].clone().lerp(pts[i+1],k-i)}

  // Shared shapes, kept alive between casts.
  const jarGeo=new THREE.CylinderGeometry(.24,.2,.5,6,1,true),bandGeo=new THREE.TorusGeometry(.235,.035,3,6).rotateX(Math.PI/2);
  const lidGeo=new THREE.CylinderGeometry(.08,.12,.1,6),pelGeo=new THREE.OctahedronGeometry(.045,0),shardGeo=new THREE.TetrahedronGeometry(.09,0);
  const crackGeo=new THREE.PlaneGeometry(.02,.22);
  const poleGeo=new THREE.CylinderGeometry(.035,.05,1,5).translate(0,.5,0),discGeo=new THREE.CylinderGeometry(.21,.21,.06,6);
  const termGeo=new THREE.OctahedronGeometry(.1,0),puddleGeo=new THREE.CircleGeometry(1,8).rotateX(-Math.PI/2);
  const keep=new Set([jarGeo,bandGeo,lidGeo,pelGeo,shardGeo,crackGeo,poleGeo,discGeo,termGeo,puddleGeo]);
  // Runs fn(t,dt,grp,a) every frame inside a game "area", with all meshes under the area's
  // obj so battle cleanup removes them.
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    const a=area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{fn(a.t,dt,grp,a);
      if(a.t>=a.life)grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();m.material.dispose()}})}});
    grp.userData.area=a;return grp}
  const tipNow=o=>typeof gem!=='undefined'?gem.getWorldPosition(new V()):o.at.clone();
  // The jar floats above and ahead of the gem, so the hat does not hide it.
  const jarAt=o=>tipNow(o).add(new V(0,.75,0)).addScaledVector(o.dir,.3);
  const shake=v=>{if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,v)};
  // Where a creature's body really is (a moth's body is not at gpos while it bobs).
  function bodyAt(g){if(g.abd&&!g.dead){const p=g.abd.getWorldPosition(new V());return p}return gpos(g)}

  // Things thrown with gravity (ice shards, discs, sleet). Positions are world.
  function debris(p,n,geo,cols,spd,life,up,scl){
    const ms=[];for(let i=0;i<n;i++){const m=new THREE.Mesh(geo,sol(cols[i%cols.length],.95));m.position.copy(p);if(scl)m.scale.setScalar(scl);
      ms.push({m,v:new V(rnd(-1,1),rnd(.2,1)+(up||0),rnd(-1,1)).normalize().multiplyScalar(spd*rnd(.6,1.2)),r:new V(rnd(-9,9),rnd(-9,9),rnd(-9,9))})}
    anim(life,ms.map(s=>s.m),(t,dt)=>{const f=Math.max(0,1-t/life);
      ms.forEach(s=>{s.v.y-=9*dt;s.m.position.addScaledVector(s.v,dt);if(s.m.position.y<.04){s.m.position.y=.04;s.v.multiplyScalar(.4);s.v.y=Math.abs(s.v.y)*.3}
        s.m.rotation.x+=s.r.x*dt;s.m.rotation.y+=s.r.y*dt;s.m.material.opacity=Math.min(.95,f*2)})});
  }

  // ---------- wind-up: the sleet jar ----------
  function chargeJar(o,state){
    const jar=new THREE.Mesh(jarGeo,sol(ICE,.42)),inner=new THREE.Mesh(jarGeo,add(ICE,.2));inner.scale.setScalar(.8);
    const bandT=new THREE.Mesh(bandGeo,sol(GOLD)),bandB=new THREE.Mesh(bandGeo,sol(GOLD)),lid=new THREE.Mesh(lidGeo,sol(DEEP,.9));
    bandT.position.y=.17;bandB.position.y=-.2;lid.position.y=.29;
    const cracks=[];for(let i=0;i<8;i++){const c=new THREE.Mesh(crackGeo,sol(WHITE,0)),an=i/8*TAU+rnd(-.2,.2);
      c.position.set(Math.sin(an)*.235,rnd(-.15,.12),Math.cos(an)*.235);c.rotation.set(0,an,rnd(-.8,.8));c.userData.at=rnd(.35,.85);cracks.push(c)}
    const body=new THREE.Group();[jar,inner,bandT,bandB,lid,...cracks].forEach(m=>body.add(m));
    const pel=[];for(let i=0;i<14;i++){const m=new THREE.Mesh(pelGeo,sol(i%3?SLEET:WHITE));m.userData={an:rnd(0,TAU),r:rnd(.05,.17),h:rnd(0,1),sp:rnd(5,9)};body.add(m);pel.push(m)}
    const prongs=[0,1,2].map(i=>({o:new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),w:new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9)),an:i/3*TAU,on:.1+i*.08}));
    let re=0;
    anim(CHARGE+.02,[body,...prongs.map(p=>p.o),...prongs.map(p=>p.w)],(t,dt)=>{
      const c=jarAt(o),k=Math.min(1,t/CHARGE);state.jar=c;
      // The jar grows in, then rattles harder and harder as it fills.
      const g=Math.min(1,t/.1),rat=k>.55?(k-.55)*.08:0;
      body.position.copy(c).add(new V(rnd(-rat,rat),rnd(-rat,rat),rnd(-rat,rat)));body.scale.setScalar(g*(1.5+.18*k));body.rotation.y=t*1.5;
      mixHex(jar.material,ICE,PALE,k);jar.material.opacity=.35+.3*k;inner.material.opacity=.15+.45*k*(Math.random()<.7?1:.5);
      // Sleet whirls inside, rising as the jar fills.
      pel.forEach(m=>{const u=m.userData;u.an+=dt*u.sp*(1+2*k);const lvl=-.22+.42*Math.min(1,k*1.1)*u.h;
        m.position.set(Math.sin(u.an)*u.r,lvl+Math.sin(t*20+u.an)*.03,Math.cos(u.an)*u.r);m.rotation.x+=dt*9});
      cracks.forEach(cr=>{const v=k>cr.userData.at?1:0;cr.material.opacity=v;cr.scale.y=v?Math.min(1,(k-cr.userData.at)*8):0});
      // Three prongs stab in one after another and stay, flickering.
      if((re-=dt)<=0){re=.05;
        prongs.forEach(p=>{const on=t>p.on&&Math.random()<.88;p.o.visible=p.w.visible=on;if(!on)return;
          const an=p.an+t*.8,top=c.clone().add(new V(Math.sin(an)*.9,1.2,Math.cos(an)*.9)),pts=jag(top,c.clone().add(new V(0,.45,0)),6,.12);
          setGeo(p.o,ribbon([pts],.09));setGeo(p.w,ribbon([pts],.03))})}
      if(Math.random()<dt*(6+20*k))puff(c.clone().add(new V(0,.32,0)),Math.random()<.5?GOLD:PALE,{n:1,spd:.8,life:.25,size:.05});
    });
    sfx('ice');later(.1,()=>sfx('zap'));later(.18,()=>sfx('zap'));later(.26,()=>sfx('zap'));later(.3,()=>sfx('windup'));
    later(CHARGE,()=>{const c=state.jar||jarAt(o);
      debris(c,10,shardGeo,[ICE,PALE,DEEP],3.4,.7,.4);debris(c,8,pelGeo,[SLEET,WHITE],2.6,.6,.3,1.3);
      burst(c,PALE,14,4.5,.1);burst(c,GOLD,8,4,.08);lightAt(c,ICE,6);sfx('crumble');sfx('zap');shake(.2)});
  }

  // ---------- a sleet stream: an arc with sleet pellets racing along it ----------
  function sleetStream(from,to){
    const n=10,base=jag(from,to,n,.38);
    const outer=new THREE.Mesh(new THREE.BufferGeometry(),sol(ICE,.85)),core=new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),hot=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9));
    const NP=12,pel=[];for(let i=0;i<NP;i++){const m=new THREE.Mesh(pelGeo,sol(i%3?SLEET:WHITE));m.scale.setScalar(1.6);m.userData={u:-i/NP,fell:false,v:new V()};pel.push(m)}
    const life=.5;let re=0,pts=base;
    anim(life,[outer,core,hot,...pel],(t,dt)=>{
      const f=Math.min(1,t/GROW),fade=Math.max(0,(t-GROW-.12)/(life-GROW-.12));
      if((re-=dt)<=0){re=.045;
        pts=base.map((p,i)=>i&&i<n?p.clone().add(new V(rnd(-.1,.1),rnd(-.1,.1),rnd(-.1,.1))):p.clone());
        const k=f*n,vis=[];for(let i=0;i<=Math.floor(k)&&i<=n;i++)vis.push(pts[i]);
        if(k<n){const i=Math.floor(k);vis.push(pts[i].clone().lerp(pts[i+1],k-i))}
        const on=fade<.01||Math.random()<.8;outer.visible=core.visible=hot.visible=on&&fade<1;
        setGeo(outer,ribbon([vis],.24*(1-.5*fade)));setGeo(core,ribbon([vis],.09));setGeo(hot,ribbon([vis],.035))}
      outer.material.opacity=.85*(1-fade);core.material.opacity=1-fade;hot.material.opacity=.9*(1-fade);
      // Pellets ride the arc while it is live, then fall out as sleet.
      pel.forEach(m=>{const u=m.userData;
        if(fade<.25){u.u+=dt*3.2;if(u.u>1)u.u-=1;m.visible=u.u>=0&&u.u<=f;if(m.visible)m.position.copy(along(pts,u.u))}
        else{if(!u.fell){u.fell=true;u.v.set(rnd(-.4,.4),rnd(0,.5),rnd(-.4,.4))}u.v.y-=9*dt;m.position.addScaledVector(u.v,dt);
          if(m.position.y<.04){m.position.y=.04;u.v.set(0,0,0)}}
        m.rotation.x+=dt*10;m.material.opacity=Math.min(1,(life-t)*5)});
      if(t<GROW+.02)puff(along(pts,f),PALE,{n:2,spd:1.4,life:.25,size:.06});
    });
    sfx('zap');sfx('ice');
  }

  // ---------- insulator cage round a struck creature ----------
  function cage(g,at,list,byG){
    const ctr=new V(at.x,0,at.z),R=g?Math.max(.65,(g.r||.6)+.3):.55,H=g&&g.T&&g.T.boss?1.8:1.3;
    const posts=[],a0=rnd(0,TAU);
    for(let i=0;i<3;i++){const an=a0+i/3*TAU,grp=new THREE.Group(),pole=new THREE.Mesh(poleGeo,sol(DEEP));pole.scale.y=H;grp.add(pole);
      const discs=[];for(let j=0;j<4;j++){const d=new THREE.Mesh(discGeo,sol(ICE,.85));d.position.y=H*(.32+j*.15);d.scale.setScalar(1-j*.08);grp.add(d);discs.push(d)}
      const term=new THREE.Mesh(termGeo,sol(GOLD));term.position.y=H+.05;grp.add(term);
      grp.position.set(Math.sin(an)*R,0,Math.cos(an)*R);grp.rotation.y=an;grp.scale.set(1,.01,1);
      posts.push({grp,pole,discs,term,d:i*.04})}
    const puddle=new THREE.Mesh(puddleGeo,sol(SLUSH,.75));puddle.position.y=.03;puddle.scale.setScalar(.01);
    const lying=[];for(let i=0;i<10;i++){const m=new THREE.Mesh(pelGeo,sol(i%2?SLEET:WHITE));const an=rnd(0,TAU),r=rnd(.1,R+.35);m.position.set(Math.sin(an)*r,.05,Math.cos(an)*r);m.scale.setScalar(rnd(1,1.6));m.rotation.set(rnd(0,3),rnd(0,3),0);m.visible=false;lying.push(m)}
    // Arc meshes: the triangle between terminals, and three down into the creature.
    const arcs=[0,1,2,3,4,5].map(()=>({o:new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),w:new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9))}));
    const F={breakAt:-1,t:0,charge:1,flashT:0};let re=0;
    const LIFE=6;
    anim(LIFE,[puddle,...lying,...posts.map(p=>p.grp),...arcs.map(a=>a.o),...arcs.map(a=>a.w)],(t,dt,grp,a)=>{
      F.t=t;F.area=a;F.flashT=Math.max(0,F.flashT-dt);
      const pk=Math.min(1,t/.35);puddle.scale.setScalar(.01+pk*(R+.55));lying.forEach((m,i)=>m.visible=t>.05+i*.02);
      const termW=p=>p.term.getWorldPosition(new V());
      if(F.breakAt<0){
        const live=g&&!g.dead&&g.stun>0,fl=F.flashT>0;
        posts.forEach(p=>{const u=Math.max(0,t-p.d),k=Math.min(1,u/.12),ov=k<1?k:1+Math.sin(Math.min(1,(u-.12)/.16)*Math.PI)*.15;
          p.grp.scale.set(1,Math.max(.01,ov),1);
          // Live: icy blue discs and a hot terminal. Dead: glazed white with frost.
          const gl=live?0:Math.min(1,(t-.4)*1.5);p.discs.forEach(d=>mixHex(d.material,fl?WHITE:ICE,PALE,gl));
          p.term.material.color.setHex(fl?WHITE:live?(Math.random()<.5?GOLD:AMBER):SLEET);p.term.rotation.y+=dt*6;
          if(!live&&Math.random()<dt*1.5)puff(termW(p),PALE,{n:1,spd:.2,up:.6,life:.5,size:.04})});
        if((re-=dt)<=0){re=.06;
          const tops=posts.map(termW),body=g&&!g.dead?bodyAt(g):null,w=.07+.03*Math.min(3,F.charge)+(fl?.06:0);
          arcs.forEach((ar,i)=>{let on=t>.14&&(live||fl)&&Math.random()<.82;
            if(i>=3)on=on&&!!body&&Math.random()<.55+.1*F.charge;
            ar.o.visible=ar.w.visible=on;if(!on)return;
            const A=tops[i%3],Bp=i<3?tops[(i+1)%3]:body,pts=jag(A,Bp,i<3?6:5,.16).map(p=>p.sub(ctr));
            ar.o.material.color.setHex(fl?WHITE:GOLD);setGeo(ar.o,ribbon([pts],w));setGeo(ar.w,ribbon([pts],w*.35))});
          if(live&&Math.random()<.25)sfx('zap')}
        if(t>LIFE-.5){const k=(t-(LIFE-.5))/.5;posts.forEach(p=>p.grp.scale.y=Math.max(.01,1-k));puddle.material.opacity=.75*(1-k)}
      }else{ // overload: flash white, discs pop off, poles slump into slush
        const u=t-F.breakAt;
        arcs.forEach(ar=>{ar.o.visible=ar.w.visible=u<.1;ar.o.material.color.setHex(WHITE)});
        if(u<.1&&(re-=dt)<=0){re=.03;const tops=posts.map(termW);arcs.forEach((ar,i)=>{const A=tops[i%3],Bp=tops[(i+1)%3];const pts=jag(A,Bp,6,.2).map(p=>p.sub(ctr));setGeo(ar.o,ribbon([pts],.18));setGeo(ar.w,ribbon([pts],.07))})}
        posts.forEach(p=>{p.discs.forEach(d=>{d.material.color.setHex(WHITE);d.visible=u<.1});p.term.material.color.setHex(WHITE);p.term.visible=u<.1;
          if(u>=.1)p.grp.scale.y=Math.max(.01,1-(u-.1)/.25)});
        if(u>=.1&&!F.broke){F.broke=true;
          posts.forEach(p=>{const q=termW(p);debris(q,4,discGeo,[ICE,PALE],2.8,.75,.8,.8);puff(q,WHITE,{n:6,spd:2.4,life:.35,size:.06})});
          const p=ctr.clone().setY(.4);debris(p,10,pelGeo,[SLEET,WHITE],3,.7,.6,1.4);
          puff(p,PALE,{n:12,spd:2.2,up:1.6,life:.6,size:.08,g:6});puff(p,GOLD,{n:8,spd:3,up:1,life:.35,size:.05,g:3});
          lightAt(p,ICE,5);sfx('crumble');sfx('zap')}
        puddle.material.opacity=.75*Math.max(0,1-Math.max(0,u-.3)/.6);lying.forEach(m=>m.visible=u<.6);
        if(u>.95)a.life=t;
      }
    },ctr);
    F.shatter=()=>{if(F.breakAt<0&&F.area&&areas.includes(F.area))F.breakAt=F.t};
    F.recharge=()=>{F.charge++;F.flashT=.14};
    list.push(F);if(g)byG.set(g,F);return F;
  }

  function strike(g,from,to,list,byG){
    sleetStream(from,to);
    later(GROW,()=>{
      const F=g&&byG.get(g);if(F&&F.breakAt<0&&areas.includes(F.area))F.recharge();else cage(g,to,list,byG);
      burst(to,PALE,10,3.5,.1);burst(to,GOLD,6,3,.07);lightAt(to,ICE,5);shake(.14);
      debris(to,6,pelGeo,[SLEET,WHITE],2.2,.55,.3,1.3);
    });
  }

  CAST[KEY]=function(o){
    const c={fire:0,ice:1,lightning:3,wind:0},col=EL.ice.css,state={},list=[],byG=new Map();
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14),hitS=new Set(),dmg=14*2.2,i=0,from=null;
    chargeJar(o,state);
    const overload=()=>later(MELT,()=>{list.forEach((F,j)=>later(j*.1,()=>F.shatter()))});
    later(CHARGE,()=>{
      from=state.jar||jarAt(o);
      if(!g){ // nothing to hit: the stream runs into the ground ahead
        const p=P.pos.clone().addScaledVector(o.dir,7);p.y=.1;strike(null,from,p,list,byG);later(GROW,overload);return}
      const hop=()=>{
        if(!g||i>=MAX){overload();return}
        const tg=g,to=bodyAt(tg);hitS.add(tg);
        strike(tg,from,to,list,byG);
        later(GROW,()=>{
          if(!tg.dead)applyFX(tg,dmg,c,col);
          dmg*=.88;i++;from=tg.dead?to:bodyAt(tg);
          let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const d=h.pos.distanceTo(tg.pos);if(d<nd){nd=d;nx=h}}
          if(!nx&&alive().includes(tg)&&i<MAX)nx=tg;g=nx;
          later(HOP-GROW,hop);
        });
      };
      hop();
    });
  };
})();
