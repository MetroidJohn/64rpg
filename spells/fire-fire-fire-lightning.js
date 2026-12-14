// Solar Flare (Fire + Fire + Fire + Lightning)
// Look: two dark sunspots open on the ground either side of the wizard and a coronal loop, an arch of
// fire beads laced with crackling arcs, climbs between them over the wizard's head. At the top of the
// wind-up the loop pinches and snaps with a white lightning crack, and the energy collapses into a
// plasmoid at the staff: a lumpy molten core wrapped in three spinning magnetic rings. It rushes low
// across the field shedding flame tongues, and lightning tendrils lash from it into the ground, leaving
// brief scorch marks. On impact a huge prominence erupts, two crossed arches of plasma that burst out
// of the ground and stretch with lightning running along them, while a ring of upright flame tongues,
// tied together by a band of electricity, rolls outward to the edge of the blast. A bolt jumps from the
// top of the arch to one more creature. Left behind is a sunspot: a dark umbra with flickering
// filaments, where small magnetic loops keep popping up and snapping. Burned creatures wear a tiny
// spinning loop of plasma over their heads.
// Gameplay matches the shared engine's fire orb for this mix: speed 9, life 2.4, blast radius 2.6,
// damage 44*(1-d/4.16), 4.5 s burn, 0.3 s stun, plus a 13.2 bolt to one more creature within 8.
// Only timing differs: a 0.5 s wind-up before the plasmoid leaves the staff.
(function(){
  const KEY='fire+fire+fire+lightning';
  const WHITE=0xfffbe8,HOT=0xfff0a0,GOLD=0xffc030,ORANGE=0xff7016,CRIM=0xd8260c,DARK=0x2a0a04,
    BOLT=EL.lightning.c,ICEW=0xfff8d0;
  const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
  const R=2.6,WU=.5,M=2.2,UP=new V(0,1,0);

  const beadGeo=new THREE.TetrahedronGeometry(.1,0),bigBeadGeo=new THREE.TetrahedronGeometry(.17,0),coreGeo=new THREE.DodecahedronGeometry(.3,0),
    shellGeo=new THREE.IcosahedronGeometry(.5,0),ringGeo=new THREE.TorusGeometry(.55,.035,3,10),
    archGeo=new THREE.TorusGeometry(1,.11,4,12,Math.PI),thinArchGeo=new THREE.TorusGeometry(1,.06,3,10,Math.PI),
    hexGeo=new THREE.CircleGeometry(1,6).rotateX(-Math.PI/2),hexRing=new THREE.RingGeometry(.8,1,6).rotateX(-Math.PI/2),
    smokeGeo=new THREE.IcosahedronGeometry(.3,0);
  // an upright flame tongue: flat triangle, hot base to crimson tip
  const tongueGeo=(()=>{const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([-.22,0,0, .22,0,0, 0,1,0],3));
    const a=new THREE.Color(HOT),b=new THREE.Color(CRIM);
    g.setAttribute('color',new THREE.Float32BufferAttribute([a.r,a.g,a.b,a.r,a.g,a.b,b.r,b.g,b.b],3));return g})();
  const tongueM=(glow=true)=>basic(0xffffff,glow?{vertexColors:true,side:THREE.DoubleSide,...add,opacity:1}:{vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:false,opacity:1});
  // 32px sunspot: black umbra, dark red penumbra with orange filaments, ragged rim
  const spotT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);const c=16;
    x.fillStyle='#5a1206';x.beginPath();for(let i=0;i<=14;i++){const a=i/14*TAU,r=13+((i*7)%3)-1;x.lineTo(c+Math.cos(a)*r,c+Math.sin(a)*r)}x.fill();
    for(let i=0;i<22;i++){const a=i/22*TAU;x.strokeStyle=i%2?'#ff8a20':'#c03a10';x.lineWidth=1;x.beginPath();
      x.moveTo(c+Math.cos(a)*6,c+Math.sin(a)*6);x.lineTo(c+Math.cos(a+.08)*(11+(i%3)),c+Math.sin(a+.08)*(11+(i%3)));x.stroke()}
    x.fillStyle='#120402';x.beginPath();for(let i=0;i<=9;i++){const a=i/9*TAU,r=5.5+(i%2);x.lineTo(c+Math.cos(a)*r,c+Math.sin(a)*r)}x.fill()});
  const planeGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);

  // one area per cast drives everything; all meshes live under its group so battle cleanup removes them
  function runner(life){
    const grp=new THREE.Group(),list=[];
    area({pos:new V(),r:0,life,every:99,obj:grp,onUpdate:(a,dt)=>{
      a.pos.set(0,0,0);
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){grp.remove(f.m);list.splice(i,1)}}
    }});
    return (m,lifeS,tick)=>{grp.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  // point on a vertical half-circle arch from footpoint a to footpoint b with height h
  const archPt=(a,b,h,k)=>a.clone().lerp(b,k).setY(a.y+Math.sin(k*Math.PI)*h);

  CAST[KEY]=function(o){
    const fx=runner(9),P0=P.pos.clone(),at0=()=>o.at.clone().add(P.pos).sub(P0);
    const side=new V(-o.dir.z,0,o.dir.x);
    sfx('fire');sfx('windup');
    // 1) wind-up: two sunspots, a coronal loop of beads climbing between them
    const feet=[-1,1].map(s=>{const sp=new THREE.Mesh(planeGeo,basic(0xffffff,{map:spotT,transparent:true,depthWrite:false}));
      fx(sp,WU+.35,f=>{const ft=P.pos.clone().addScaledVector(side,1.25*s).setY(.04);sp.position.copy(ft);sp.rotation.y=f.t*2*s;
        sp.scale.setScalar(.2+Math.min(1,f.t/.2)*.9);sp.material.opacity=f.t>WU?1-(f.t-WU)/.35:1});return sp});
    const N=24;
    for(let i=0;i<N;i++){const b=new THREE.Mesh(bigBeadGeo,basic([CRIM,ORANGE,GOLD,HOT][i%4]));
      fx(b,WU,f=>{const grow=Math.min(1,f.t/(WU*.8)),k=((i/N)+f.t*.9)%1,
          a=P.pos.clone().addScaledVector(side,-1.25).setY(.05),c=P.pos.clone().addScaledVector(side,1.25).setY(.05);
        b.position.copy(archPt(a,c,.4+grow*2.1,k));b.scale.setScalar(.6+grow*.9+.3*Math.sin(f.t*30+i));b.rotation.x+=.3;b.rotation.y+=.2})}
    let za=0;
    fx(new THREE.Group(),WU,(f,dt)=>{if((za+=dt)<.08)return;za=0;const grow=Math.min(1,f.t/(WU*.8)),
        a=P.pos.clone().addScaledVector(side,-1.25).setY(.05),c=P.pos.clone().addScaledVector(side,1.25).setY(.05),k=rnd(.1,.7);
      zap(archPt(a,c,.4+grow*2.1,k),archPt(a,c,.4+grow*2.1,k+.2),BOLT,.15)});
    // 2) the loop pinches at the top and snaps: a white crack, the energy drops into the staff
    later(WU,()=>{
      const a=P.pos.clone().addScaledVector(side,-1.25).setY(.05),c=P.pos.clone().addScaledVector(side,1.25).setY(.05),top=archPt(a,c,2.5,.5),st=at0().add(new V(0,.3,0));
      sfx('zap');zap(top,st,WHITE,.25);zap(top,a,BOLT,.4);zap(top,c,BOLT,.4);lightAt(top,WHITE,4);burst(top,HOT,14,4,.12);
      launch(o,fx,at0());
    });
  };

  function makePlasmoid(){
    const g=new THREE.Group(),core=new THREE.Mesh(coreGeo,lam(ORANGE)),shell=new THREE.Mesh(shellGeo,basic(CRIM,{...add,opacity:.45}));
    core.material.emissive=new THREE.Color(0xff5a10);
    const inner=new THREE.Mesh(new THREE.OctahedronGeometry(.2,0),basic(WHITE));
    const rings=[0,1,2].map(i=>{const r=new THREE.Mesh(ringGeo,basic(i===1?BOLT:GOLD,{...add,opacity:.95}));r.rotation.set(i*1.1,i*.7,0);g.add(r);return r});
    g.add(core,inner,shell);g.userData={core,shell,rings,inner};return g;
  }
  function animPlasmoid(s,t){const u=s.userData;
    u.core.rotation.x+=.11;u.core.rotation.y+=.07;u.core.scale.set(1+.15*Math.sin(t*19),1+.15*Math.sin(t*23+1),1+.15*Math.sin(t*17+2));
    u.shell.scale.setScalar(1+.18*Math.sin(t*31));u.shell.rotation.y-=.09;
    u.rings.forEach((r,i)=>{r.rotation.x+=.13+i*.05;r.rotation.y+=.09-i*.03;r.scale.setScalar(1+.1*Math.sin(t*13+i*2))});
  }

  function launch(o,fx,at){
    sfx('fire');lightAt(at,GOLD,3);
    const pl=makePlasmoid();pl.position.copy(at);pl.scale.setScalar(.2);
    const pf=fx(pl,3,()=>{});let ta=0,la=0,landed=false;
    proj({pos:at,dir:o.dir,speed:9,size:.4,color:ORANGE,core:WHITE,life:2.4,
      update:(p,dt)=>{
        p.m.visible=false;const q=p.m.position;
        pl.position.set(q.x,q.y-Math.min(.3,p.t*.8)+Math.sin(p.t*14)*.07,q.z);pl.scale.setScalar(Math.min(1.4,.2+p.t*6));animPlasmoid(pl,p.t);
        lightAt(pl.position,ORANGE,1.4);
        puff(pl.position,Math.random()<.5?ORANGE:CRIM,{n:1,spd:.6,life:.35,size:.1});
        // shed flame tongues that curl up and shrink behind it
        if((ta+=dt)>.045){ta=0;const tg=new THREE.Mesh(tongueGeo,tongueM()),v=new V(rnd(-.6,.6),rnd(.8,1.6),rnd(-.6,.6));
          tg.position.copy(pl.position).add(new V(rnd(-.2,.2),-.15,rnd(-.2,.2)));tg.rotation.y=rnd(0,TAU);tg.scale.set(1,.7,1);
          fx(tg,.45,(f,dt)=>{const k=f.t/.45;tg.position.addScaledVector(v,dt);tg.scale.set(1-k*.7,.7*(1-k)+.1,1);tg.rotation.y+=dt*6;tg.material.opacity=1-k})}
        // lightning tendrils lash into the ground beside the path
        if((la+=dt)>.13){la=0;const gp=pl.position.clone().add(new V(rnd(-1.2,1.2),0,rnd(-1.2,1.2))).setY(.03);zap(pl.position,gp,Math.random()<.6?BOLT:WHITE,.25);
          const sc=new THREE.Mesh(hexGeo,basic(ORANGE,{...add,opacity:.8}));sc.position.copy(gp);sc.scale.setScalar(.25);
          fx(sc,.7,f=>{const k=f.t/.7;sc.material.color.setHex(k<.3?HOT:ORANGE);sc.material.opacity=.8*(1-k);sc.scale.setScalar(.25+k*.15)})}
      },
      onHit:()=>{},
      onEnd:p=>{if(landed)return;landed=true;pf.life=0;impact(fx,p.clone().setY(0),o.dir)}});
  }

  // 3) impact: crossed prominence arches, an electrified ring of flame tongues; 4) linger: the sunspot
  function impact(fx,gp,dir){
    const p=gp.clone().setY(.5),c=countsOf(KEY);
    sfx('boom');sfx('zap');lightAt(p,WHITE,8);B.shake=Math.max(B.shake||0,.4);
    burst(p,WHITE,18,6,.18);burst(p,ORANGE,22,8,.22);burst(p,BOLT,10,7,.14);
    const hit=[];
    for(const g of alive()){const d=g.pos.distanceTo(gp);if(d<R){applyFX(g,20*M*(1-d/(R*1.6)),c,EL.fire.css);hit.push(g)}}
    // the prominence: two crossed arches erupt from the crater and stretch, lightning racing along them
    const ang0=Math.atan2(dir.x,dir.z);
    [0,1].forEach(j=>{const ar=new THREE.Group(),thick=new THREE.Mesh(archGeo,basic(j?ORANGE:CRIM,{transparent:true,opacity:1,side:THREE.DoubleSide})),
        thin=new THREE.Mesh(thinArchGeo,basic(HOT,{transparent:true,opacity:1}));ar.add(thick,thin);
      ar.position.copy(gp).setY(.02);ar.rotation.y=ang0+Math.PI/2+j*Math.PI/2+.35;
      fx(ar,1.1,f=>{const k=Math.min(1,f.t/.22),e=1-Math.pow(1-k,3),w=R*.9*e;ar.scale.set(w,(.5+e*1.25)*w*(1+.05*Math.sin(f.t*40)),1+e);
        thick.material.opacity=f.t<.6?.92:.92*(1-(f.t-.6)/.5);thin.material.opacity=thick.material.opacity*(.6+.4*Math.sin(f.t*50));ar.rotation.y+=.006;
        if(f.t>.15&&f.t<.85&&Math.random()<.45){const th=ar.rotation.y,ax=new V(Math.cos(th),0,-Math.sin(th)),
          kk=rnd(0,.85),pt=k2=>gp.clone().addScaledVector(ax,Math.cos(k2*Math.PI)*ar.scale.x).setY(Math.sin(k2*Math.PI)*ar.scale.y);
          zap(pt(kk),pt(kk+.15),Math.random()<.5?BOLT:WHITE,.12)}
        if(Math.random()<.5){const th=ar.rotation.y,ax=new V(Math.cos(th),0,-Math.sin(th)),k2=rnd(0,1);
          puff(gp.clone().addScaledVector(ax,Math.cos(k2*Math.PI)*ar.scale.x).setY(Math.sin(k2*Math.PI)*ar.scale.y),Math.random()<.5?GOLD:CRIM,{n:1,spd:.6,up:.5,life:.4,size:.09})}})});
    // a ring of upright flame tongues rolls outward, linked by a band of electricity
    const T=18,tongues=[];
    for(let i=0;i<T;i++){const tg=new THREE.Mesh(tongueGeo,tongueM(false)),a=i/T*TAU;tongues.push(tg);
      fx(tg,.75,f=>{const k=Math.min(1,f.t/.45),e=1-Math.pow(1-k,2),r=.4+e*(R-.4);
        tg.position.copy(gp).add(new V(Math.cos(a)*r,0,Math.sin(a)*r));tg.rotation.y=-a+Math.PI/2;
        const h=(1.5-e*.7)*(1+.25*Math.sin(f.t*35+i*2));tg.scale.set(1.3,h,1);tg.material.opacity=f.t<.45?1:1-(f.t-.45)/.3})}
    let ba=0;
    fx(new THREE.Group(),.5,(f,dt)=>{if((ba+=dt)<.05)return;ba=0;const k=Math.min(1,f.t/.45),r=.4+(1-Math.pow(1-k,2))*(R-.4),i=rnd(0,T)|0,
        a1=i/T*TAU,a2=(i+3)/T*TAU;
      zap(gp.clone().add(new V(Math.cos(a1)*r,.5,Math.sin(a1)*r)),gp.clone().add(new V(Math.cos(a2)*r,.5,Math.sin(a2)*r)),BOLT,.2)});
    // the hex shock floor flashes white then gold
    const floor=new THREE.Mesh(hexGeo,basic(WHITE,{...add,opacity:.6}));floor.position.copy(gp).setY(.05);floor.scale.setScalar(R);
    fx(floor,.4,f=>{const k=f.t/.4;floor.material.color.setHex(k<.3?WHITE:GOLD);floor.material.opacity=.6*(1-k)});
    const rim=new THREE.Mesh(hexRing,basic(BOLT,{...add,opacity:1,side:THREE.DoubleSide}));rim.position.copy(gp).setY(.07);
    fx(rim,.5,f=>{const k=f.t/.5;rim.scale.setScalar(.4+k*(R+.3));rim.material.opacity=1-k;rim.rotation.y=-k})
    // the arch top throws a bolt to one more creature
    if(c.lightning){let left=c.lightning;const top=gp.clone().setY(R*1.3);
      for(const g of alive()){if(left<=0)break;if(!hit.includes(g)&&g.pos.distanceTo(gp)<8){left--;
        later(.12,()=>{if(g.dead)return;zap(top,gpos(g),BOLT,.5);zap(top,gpos(g),WHITE,.3);burst(gpos(g),BOLT,10,4,.12);sfx('zap');applyFX(g,6*M,c,'#ffe14d')})}}}
    // dark smoke rising off the crater
    for(let i=0;i<4;i++){const s=new THREE.Mesh(smokeGeo,lam(0x34221a));s.material.transparent=true;s.material.depthWrite=false;
      const v=new V(rnd(-.3,.3),rnd(1,1.5),rnd(-.3,.3)),del=.25+i*.1;s.position.copy(gp).add(new V(rnd(-.5,.5),.4,rnd(-.5,.5)));s.visible=false;
      fx(s,1.5+del,(f,dt)=>{const t=f.t-del;if(t<0)return;s.visible=true;const k=t/1.5;s.position.addScaledVector(v,dt);s.scale.setScalar(.5+k*1.6);s.material.opacity=Math.min(1,t*6)*.6*(1-k);s.rotation.y+=dt})}
    // the sunspot left behind, with little magnetic loops popping up and snapping
    const spot=new THREE.Mesh(planeGeo,basic(0xffffff,{map:spotT,transparent:true,depthWrite:false}));spot.position.copy(gp).setY(.03);spot.rotation.y=rnd(0,TAU);
    let la=0;
    fx(spot,3.6,(f,dt)=>{const k=f.t/3.6,g=Math.min(1,f.t/.25);spot.scale.setScalar(R*1.5*(.4+.6*g));spot.rotation.y+=dt*.15;
      const fl=.85+.15*Math.sin(f.t*9);spot.material.color.setRGB(fl,fl*(.8+.2*(1-k)),fl*.8);spot.material.opacity=k>.75?1-(k-.75)/.25:1;
      if(f.t>.4&&k<.8&&(la+=dt)>.35){la=0;miniLoop(fx,gp,R*.55)}
      if(Math.random()<.3){const a=rnd(0,TAU),r=rnd(.3,R*.7);puff(gp.clone().add(new V(Math.cos(a)*r,.05,Math.sin(a)*r)),Math.random()<.6?ORANGE:GOLD,{n:1,spd:.15,up:1.6,life:.6,size:.05})}});
    // burned creatures wear a tiny spinning loop of plasma
    for(const g of hit){if(g.dead)continue;const h=new THREE.Group(),lp=new THREE.Mesh(thinArchGeo,basic(ORANGE,{...add,opacity:1,side:THREE.DoubleSide}));
      lp.scale.setScalar(.28);h.add(lp);const bd=new THREE.Mesh(beadGeo,basic(BOLT,{...add,opacity:1}));h.add(bd);
      fx(h,5,f=>{if(g.dead||g.burn<=0)return false;h.position.set(g.pos.x,(g.hy||.7)+.5,g.pos.z);h.rotation.y=f.t*4;
        const k=(f.t*1.6)%1;bd.position.set(Math.cos(k*Math.PI)*.28,Math.sin(k*Math.PI)*.28,0);h.scale.setScalar(Math.min(1,f.t*5)*(1+.12*Math.sin(f.t*14)))})}
  }

  function miniLoop(fx,gp,rr){
    const a=rnd(0,TAU),r=rnd(.2,rr),ctr=gp.clone().add(new V(Math.cos(a)*r,0,Math.sin(a)*r)),w=rnd(.35,.6),h=rnd(.5,.9),rot=rnd(0,Math.PI);
    const lp=new THREE.Mesh(thinArchGeo,basic(Math.random()<.5?ORANGE:GOLD,{...add,opacity:1,side:THREE.DoubleSide}));lp.position.copy(ctr);lp.rotation.y=rot;
    fx(lp,.55,f=>{const k=f.t/.55;lp.scale.set(w*(.4+.6*Math.min(1,k*3)),h*Math.sin(Math.min(1,k*1.4)*Math.PI*.5),1);lp.material.opacity=k<.7?1:1-(k-.7)/.3;
      if(k>.7&&!f.snap){f.snap=1;const ax=new V(Math.cos(rot),0,-Math.sin(rot));zap(ctr.clone().addScaledVector(ax,-w).setY(.05),ctr.clone().setY(h),BOLT,.1);puff(ctr.clone().setY(h),HOT,{n:3,spd:1,life:.25,size:.05})}});
  }
})();
