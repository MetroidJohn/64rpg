// Wildfire Nova (Fire + Fire + Wind + Wind)
// Look: a dandelion clock made of fire. A breeze spirals in round the wizard carrying burning seeds,
// each a glowing ember hanging under a pale fluff parachute, and they knot together at the staff into a
// round seed head around a molten core (wind-up). The wizard blows: a puff of gale rings pushes the head
// off and it tumbles through the air, shedding burning seeds that drift away behind it, while a ring of
// breath swirls round it (travel).
// On impact the head blows apart in a nova: a pale shell of air and a flash of flame swell out, two gale
// rings race over the ground, and every seed is flung outward, opens its parachute and floats down,
// burning, across the whole blast. A soot print is left on the ground: a scorched heart ringed with a
// clock face of radial dashes (impact). Each seed that lands starts a little fire and its fluff blows
// away. Then the nova breathes in: wind rushes back to the middle, every little fire leans inward and a
// jet of flame shoots up, flinging a last handful of burning seeds high into the wind to sail off and
// spread the wildfire elsewhere. Burned creatures carry burning seeds stuck in their fur (linger).
// Gameplay matches the shared engine's orb with 2 fire + 2 wind: speed 9, life 2.4, blast radius 3.8,
// damage 44*(1-d/6.08), 3.5 s burn. The only change is a 0.45 s wind-up before the seed head leaves.
(function(){
  const KEY='fire+fire+wind+wind',C=countsOf(KEY),M=2.2,R=2.6+.6*C.wind,SPEED=9,LIFE=2.4,WU=.45,SIZE=.48;
  const HOT=0xfff2b0,GOLD=0xffd040,MID=0xffa030,DEEP=0xe2380e,GALE=0xc8ffd8,GALE2=0x9cffb0,
    FLUFF=0xfff0d4,STALK=0xd8b070,CHAR=0x1c120a,SMOKE=0x6a625c;
  const add=o=>({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,...o});
  const UP=new V(0,1,0),ZAX=new V(0,0,1),ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3),cl=x=>Math.min(1,Math.max(0,x));

  // a flame tongue, base at y=0, deep red root to pale yellow tip
  function flameGeo(r,h,sides=4){
    const g=flat(new THREE.ConeGeometry(r,h,sides,1).translate(0,h/2,0));
    const pos=g.attributes.position,col=[],a=new THREE.Color(DEEP),b=new THREE.Color(HOT),c=new THREE.Color();
    for(let i=0;i<pos.count;i++){c.copy(a).lerp(b,cl(pos.getY(i)/h));col.push(c.r,c.g,c.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
  }
  const fireM=(o={})=>basic(0xffffff,{vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:false,...o});
  // seed parts, built along +z (stalk) so a seed can be aimed with one quaternion
  const SL=.3;
  const stalkGeo=new THREE.BoxGeometry(.02,.02,SL).translate(0,0,SL/2);
  const bodyGeo=new THREE.OctahedronGeometry(.05,0);
  const seedFlameGeo=flameGeo(.05,.2).rotateX(Math.PI/2).translate(0,0,-.03);
  const pappusGeo=(()=>{const v=[],n=8,r=.15;for(let i=0;i<n;i++){const a=i/n*TAU,b=a+.18;
      v.push(0,0,0, Math.cos(a)*r,Math.sin(a)*r,.05, Math.cos(b)*r,Math.sin(b)*r,.05)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));return g})();
  const tipGeo=new THREE.OctahedronGeometry(.022,0);
  const stalkM=basic(STALK),bodyM=basic(GOLD),flameM=fireM({opacity:.95}),pappusM=basic(FLUFF,{side:THREE.DoubleSide,transparent:true,opacity:.92}),tipM=basic(HOT);
  const coreGeo=new THREE.IcosahedronGeometry(.2,0),glowGeo=new THREE.IcosahedronGeometry(.34,0),
    shellGeo=flat(new THREE.IcosahedronGeometry(1,1)),ringGeo=new THREE.TorusGeometry(1,.07,3,24).rotateX(Math.PI/2),
    breathGeo=new THREE.TorusGeometry(1,.04,3,16,TAU*.7),streakGeo=new THREE.BoxGeometry(.04,.04,1),
    emberGeo=new THREE.TetrahedronGeometry(.05,0),smokeGeo=new THREE.IcosahedronGeometry(.28,0),
    charGeo=new THREE.CircleGeometry(.7,7).rotateX(-Math.PI/2),scorchGeo=new THREE.CircleGeometry(.22,5).rotateX(-Math.PI/2),
    dashGeo=new THREE.PlaneGeometry(.09,.42).rotateX(-Math.PI/2),
    smallFlameGeo=flameGeo(.08,.42),jetGeo=flameGeo(.35,1,6);

  function makeSeed(){
    const s=new THREE.Group(),fl=new THREE.Mesh(seedFlameGeo,flameM),pp=new THREE.Mesh(pappusGeo,pappusM);
    pp.position.z=SL;s.add(new THREE.Mesh(stalkGeo,stalkM),new THREE.Mesh(bodyGeo,bodyM),fl,pp);
    for(let i=0;i<8;i+=2){const t=new THREE.Mesh(tipGeo,tipM);const a=(i+.5)/8*TAU;t.position.set(Math.cos(a)*.15,Math.sin(a)*.15,SL+.05);s.add(t)}
    s.userData={fl,pp};return s;
  }
  const flick=(s,t,ph)=>{s.userData.fl.scale.set(1,1,.7+.5*Math.abs(Math.sin(t*19+ph)));s.userData.pp.rotation.z+=.04};
  const aim=(s,d)=>s.quaternion.setFromUnitVectors(ZAX,d.clone().normalize());

  // the seed head: molten core, glow, and seeds on a fibonacci sphere pointing outward
  const NSEED=30,HS=1.35;
  function makeHead(){
    const h=new THREE.Group(),core=new THREE.Mesh(coreGeo,basic(HOT)),glow=new THREE.Mesh(glowGeo,basic(MID,add({opacity:.55})));
    h.add(core,glow);const seeds=[];
    for(let i=0;i<NSEED;i++){const y=1-2*(i+.5)/NSEED,r=Math.sqrt(1-y*y),a=i*2.39996;
      const d=new V(Math.cos(a)*r,y,Math.sin(a)*r),s=makeSeed();s.position.copy(d).multiplyScalar(.16);aim(s,d);s.userData.home=d;h.add(s);seeds.push(s)}
    h.userData={core,glow,seeds};return h;
  }

  // one runner per cast; all its meshes live under one group that is the area's obj, so victory clears them
  function runner(life){
    const grp=new THREE.Group(),list=[];
    area({pos:new V(),r:0,life,every:99,obj:grp,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){grp.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>grp.remove(f.m));
    }});
    const fx=(m,lifeS,tick)=>{grp.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
    return fx;
  }
  function ember(fx,pos,vel,life=.6,col){
    const e=new THREE.Mesh(emberGeo,basic(col||(Math.random()<.5?GOLD:MID),add({opacity:1})));e.position.copy(pos);
    fx(e,life,(f,dt)=>{e.position.addScaledVector(vel,dt);e.rotation.x+=dt*9;e.rotation.y+=dt*7;e.material.opacity=1-f.t/life});
  }
  function streak(fx,from,dir,len,spd,life,col=GALE){
    const s=new THREE.Mesh(streakGeo,basic(col,add({opacity:.8})));s.position.copy(from);s.lookAt(from.clone().add(dir));s.scale.set(1,1,.01);
    fx(s,life,f=>{const k=f.t/life;s.position.addScaledVector(dir,spd/60);s.scale.z=len*Math.sin(Math.PI*k)+.01;s.material.opacity=.8*(1-k)});
  }
  // a loose burning seed that drifts on the wind, parachute up, and optionally lands
  function driftSeed(fx,pos,vel,o={}){
    const {wind=new V(),life=2.2,land=null,scale=1,fall=-.8}=o;
    const s=makeSeed();s.position.copy(pos);s.scale.setScalar(scale);const ph=rnd(0,TAU),v=vel.clone();
    fx(s,life,(f,dt)=>{const t=f.t;v.multiplyScalar(Math.exp(-2.6*dt));
      const sink=fall*cl(t*1.2);
      s.position.addScaledVector(v,dt).addScaledVector(wind,dt*cl(t));s.position.y+=sink*dt;
      s.position.x+=Math.cos(t*3+ph)*.25*dt;s.position.z+=Math.sin(t*2.4+ph)*.25*dt;
      const up=v.clone().normalize().lerp(UP,cl(t*1.6)).add(new V(Math.sin(t*3+ph)*.25,0,Math.cos(t*2.6+ph)*.25));aim(s,up);
      flick(s,t,ph);const k=f.life-t;if(k<.3)s.scale.setScalar(scale*Math.max(.01,k/.3));
      if(land&&s.position.y<.12){land(s.position.clone().setY(0));return false}
    });
  }
  // a little fire where a seed lands: scorch, two flame tongues leaning with the wind, then the fluff blows off
  function seedFire(fx,pt,state,ctr,windDir){
    const life=rnd(2.2,3);
    const sc=new THREE.Mesh(scorchGeo,basic(CHAR,{transparent:true,depthWrite:false}));sc.position.copy(pt).setY(.024);sc.rotation.y=rnd(0,TAU);sc.scale.setScalar(rnd(.8,1.3));
    fx(sc,life+1.5,f=>{sc.material.opacity=.7*cl(f.t*8)*(1-cl((f.t-life)/1.5))});
    for(let i=0;i<2;i++){const m=new THREE.Mesh(smallFlameGeo,fireM({opacity:1}));const off=new V(rnd(-.1,.1),0,rnd(-.1,.1));m.position.copy(pt).add(off);const ph=rnd(0,TAU),h0=rnd(.7,1.2);
      fx(m,life,f=>{const k=f.t/life,grow=cl(f.t*5)*(1-cl((k-.6)/.4)),inh=state.inhale;
        const toC=ctr.clone().sub(m.position).setY(0).normalize(),d=windDir.clone().lerp(toC,inh).normalize(),ang=.35+.25*Math.sin(f.t*9+ph)+inh*.5;
        m.quaternion.setFromUnitVectors(UP,new V(d.x*Math.sin(ang),Math.cos(ang),d.z*Math.sin(ang)).normalize());
        m.scale.set(grow,Math.max(.01,grow*h0*(.75+.35*Math.abs(Math.sin(f.t*15+ph)))),grow)})}
    // the fluff tears loose and sails off downwind
    const pp=new THREE.Mesh(pappusGeo,pappusM);pp.position.copy(pt).setY(.25);pp.quaternion.setFromUnitVectors(ZAX,UP);const vel=windDir.clone().multiplyScalar(rnd(.8,1.4)).setY(rnd(.5,.8));
    fx(pp,1.6,(f,dt)=>{pp.position.addScaledVector(vel,dt);pp.rotation.z+=dt*3;pp.scale.setScalar(Math.max(.01,1-f.t/1.6))});
    const sm=new THREE.Mesh(smokeGeo,basic(SMOKE,{transparent:true,opacity:0,depthWrite:false}));sm.position.copy(pt).setY(.3);
    fx(sm,life,f=>{const k=f.t/life;sm.position.addScaledVector(windDir,.006);sm.position.y=.3+k*1.4;sm.scale.setScalar(.4+k*1.2);sm.material.opacity=.35*Math.sin(Math.PI*k)});
  }
  // burning seeds stuck in a burned creature, burning as long as the burn lasts
  function stuckSeeds(fx,g,dur){
    for(let i=0;i<3;i++){const s=makeSeed();s.scale.setScalar(1.1);const off=new V(rnd(-1,1),rnd(.2,1),rnd(-1,1)).normalize(),ph=rnd(0,TAU);
      const base=()=>g.abd?g.abd.getWorldPosition(new V()):gpos(g);
      s.position.copy(base()).addScaledVector(off,g.r*.75);aim(s,off);
      fx(s,dur,(f,dt)=>{if(g.dead||!g.o.parent)return false;s.position.copy(base()).addScaledVector(off,g.r*.75);flick(s,f.t,ph);
        if(Math.random()<dt*5)puff(s.position,Math.random()<.5?MID:DEEP,{n:1,spd:.4,up:1.2,life:.35,size:.06});
        if(f.life-f.t<.4)s.scale.setScalar(1.1*Math.max(.01,(f.life-f.t)/.4))})}
  }

  CAST[KEY]=function(o){
    const dir=o.dir.clone().setY(0).normalize(),side=new V(dir.z,0,-dir.x),at=o.at.clone();
    const fx=runner(WU+LIFE+7);const state={inhale:0};
    /* ---- wind-up: a breeze spirals in carrying burning seeds that knot into a seed head at the staff ---- */
    const head=makeHead();head.scale.setScalar(.01);
    const LIFT=.85,holder=new THREE.Group();holder.position.copy(at).setY(at.y+LIFT);holder.add(head);
    const hf=fx(holder,WU,f=>{const k=f.t/WU;head.scale.setScalar(HS*(.2+.8*ease(k*1.3)));head.rotation.y+=.05;head.userData.glow.scale.setScalar(.6+.6*k)});
    head.userData.seeds.forEach((s,i)=>{const a0=rnd(0,TAU),r0=rnd(1.6,2.6),y0=rnd(-.9,.6),delay=rnd(0,.18),spin=rnd(2,3.2),dur=WU-delay-.04;
      s.visible=false;
      later(delay,()=>{s.visible=true});
      const home=s.position.clone();s.userData.wu={a0,r0,y0,delay,spin,dur,home};});
    // animate incoming seeds inside the holder's tick by a separate entry (keeps one entry per mesh)
    fx(new THREE.Group(),WU,f=>{head.userData.seeds.forEach(s=>{const w=s.userData.wu,k=cl((f.t-w.delay)/w.dur),e=ease(k);
      const a=w.a0+(1-e)*w.spin,r=w.r0*(1-e)/Math.max(.2,head.scale.x);
      s.position.set(Math.cos(a)*r,w.y0*(1-e)/Math.max(.2,head.scale.x),Math.sin(a)*r).lerp(w.home,e*e);flick(s,f.t,w.a0)})});
    for(let j=0;j<3;j++){const ring=new THREE.Mesh(breathGeo,basic(j?GALE2:GALE,add({opacity:.7})));ring.position.copy(at);ring.rotation.x=Math.PI/2;
      fx(ring,WU,f=>{const k=f.t/WU,s=2.4*(1-ease(k))+.4;ring.scale.set(s,s,1);ring.position.y=at.y-.9+k*(.9+LIFT)+j*.15;ring.rotation.z=-f.t*(9+j*2)-j*2;ring.material.opacity=.7*Math.sin(Math.PI*k)})}
    sfx('wind');
    /* ---- the wizard blows: gale rings push the head off, then it tumbles through the air ---- */
    later(WU,()=>{
      holder.remove(head);
      for(let j=0;j<3;j++){const ring=new THREE.Mesh(breathGeo,basic(GALE,add({opacity:.8})));const st=at.clone().addScaledVector(dir,-.4);ring.position.copy(st);ring.lookAt(st.clone().add(dir));
        fx(ring,.4,f=>{const k=f.t/.4;ring.position.copy(st).addScaledVector(dir,k*(1.4+j*.5));ring.scale.setScalar(.3+k*(.6+j*.25));ring.rotation.z+=.3;ring.material.opacity=.8*(1-k)})}
      sfx('whoosh');
      let shed=0,acc=0,shedAcc=0;const breath=new THREE.Mesh(breathGeo,basic(GALE2,add({opacity:.6})));
      fx(breath,LIFE+.1,f=>{if(!p||p.done)return false});
      head.position.set(0,LIFT,0);
      const p=proj({pos:at,dir,speed:SPEED,size:SIZE,color:MID,core:HOT,life:LIFE,extra:head,
        update:(p,dt)=>{p.m.children[0].visible=p.m.children[1].visible=false;
          head.position.set(0,0,0);const dn=LIFT*(1-ease(p.t/.18));p.m.updateMatrixWorld();head.position.copy(p.m.worldToLocal(p.m.position.clone().setY(p.m.position.y+dn)));
          const pos=p.m.position;head.userData.glow.scale.setScalar(1+.15*Math.sin(p.t*30));
          breath.position.copy(pos).addScaledVector(dir,-.2);breath.lookAt(pos.clone().add(dir));breath.rotation.z=p.t*14;breath.scale.setScalar(.9+.15*Math.sin(p.t*12));
          shedAcc+=dt;if(shedAcc>.08&&shed<12){shedAcc=0;const s=head.userData.seeds.find(s=>s.visible);if(s){s.visible=false;shed++;
            const wp=s.getWorldPosition(new V()),v=dir.clone().multiplyScalar(-rnd(1,2)).add(side.clone().multiplyScalar(rnd(-1,1))).setY(rnd(.3,1));
            driftSeed(fx,wp,v,{life:rnd(1.4,2),scale:1.3})}}
          acc+=dt;if(acc>.05){acc=0;puff(pos,Math.random()<.5?MID:DEEP,{n:1,spd:.5,life:.35,size:.12});
            streak(fx,pos.clone().add(side.clone().multiplyScalar(rnd(-.5,.5))).setY(pos.y+rnd(-.4,.4)),dir.clone().negate(),.9,3,.3,Math.random()<.5?GALE:GALE2)}},
        onHit:()=>{},
        onEnd:pos=>nova(pos)});
    });
    /* ---- impact: the head blows apart into a nova of burning seeds ---- */
    function nova(pos){
      const c0=pos.clone().setY(0);sfx('boom');sfx('wind');B.shake=.35;lightAt(pos,MID,7);
      burst(pos,GOLD,16,6,.2);burst(pos,DEEP,14,5,.22);
      // damage: identical to the shared engine's orb
      const hit=[];for(const g of alive()){const d=g.pos.distanceTo(c0);if(d<R){applyFX(g,20*M*(1-d/(R*1.6)),C,EL.fire.css);hit.push(g)}}
      hit.forEach(g=>{if(!g.dead)stuckSeeds(fx,g,1.5+C.fire)});
      // air shell and flame flash
      const air=new THREE.Mesh(shellGeo,basic(GALE,{transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));air.position.copy(pos);air.scale.setScalar(.3);
      fx(air,.45,f=>{const k=f.t/.45;air.scale.setScalar(.3+ease(k)*R);air.rotation.y+=.05;air.material.opacity=.22*(1-k)});
      const fl=new THREE.Mesh(shellGeo,basic(MID,{transparent:true,opacity:.7,depthWrite:false}));fl.position.copy(pos);fl.scale.setScalar(.3);
      fx(fl,.3,f=>{const k=f.t/.3;fl.scale.setScalar(.3+ease(k)*R*.45);fl.material.opacity=.7*(1-k);fl.material.color.setHex(k<.4?HOT:MID)});
      for(let j=0;j<2;j++){const r=new THREE.Mesh(ringGeo,basic(j?GALE2:GALE,add({opacity:.85})));r.position.copy(c0).setY(.12+j*.1);r.scale.set(.3,1,.3);
        fx(r,.55+j*.15,f=>{const k=f.t/f.life;r.scale.set(.3+ease(k)*R*(1+j*.12),1,.3+ease(k)*R*(1+j*.12));r.rotation.y+=(j?-1:1)*.08;r.material.opacity=.85*(1-k)})}
      // soot print: a scorched heart and a clock face of radial dashes
      const ch=new THREE.Mesh(charGeo,basic(CHAR,{transparent:true,depthWrite:false,opacity:0}));ch.position.copy(c0).setY(.026);
      fx(ch,5.5,f=>{ch.material.opacity=.75*cl(f.t*6)*(1-cl((f.t-4.3)/1.2));ch.scale.setScalar(.6+.4*ease(f.t*3))});
      for(let i=0;i<24;i++){const a=i/24*TAU,rr=R*(i%2?.78:.9),dsh=new THREE.Mesh(dashGeo,basic(CHAR,{transparent:true,depthWrite:false,opacity:0}));
        dsh.position.set(c0.x+Math.cos(a)*rr,.025,c0.z+Math.sin(a)*rr);dsh.rotation.y=-a+Math.PI/2;dsh.scale.z=i%2?.7:1.1;const tIn=.25*rr/R;
        fx(dsh,5.5,f=>{dsh.material.opacity=.65*cl((f.t-tIn)*8)*(1-cl((f.t-4.3)/1.2))})}
      // every seed flies outward, opens its parachute and floats down burning
      const seeds=head.userData.seeds;
      for(let i=0;i<44;i++){const a=i/44*TAU+rnd(-.08,.08),out=new V(Math.cos(a),0,Math.sin(a)),dist=R*rnd(.3,1);
        const v=out.clone().multiplyScalar(dist*2.6).setY(rnd(1.5,3.2));
        driftSeed(fx,pos.clone().addScaledVector(out,.2),v,{life:4,fall:-1.1,scale:rnd(1.4,1.7),wind:dir.clone().multiplyScalar(.25),
          land:pt=>{if(pt.distanceTo(c0)<R*1.15)seedFire(fx,pt,state,c0,dir)}})}
      seeds.forEach(s=>s.visible=false);
      for(let i=0;i<10;i++){const a=rnd(0,TAU);ember(fx,pos.clone(),new V(Math.cos(a)*rnd(2,4),rnd(1,3),Math.sin(a)*rnd(2,4)),rnd(.4,.7))}
      /* ---- linger: the nova breathes in, the fires lean inward and a jet throws seeds into the wind ---- */
      const IN=2.3;
      // cues run off the runner clock so they never hold up the enemy turn
      const cue=(t,fn)=>fx(new THREE.Group(),t+1,f=>{if(f.t>=t){fn();return false}});
      fx(new THREE.Group(),IN+1.4,f=>{const t=f.t;state.inhale=t<IN?0:t<IN+.5?ease((t-IN)/.4):1-cl((t-IN-.5)/.8)});
      cue(IN,()=>{sfx('wind');
        for(let i=0;i<16;i++){const a=i/16*TAU+rnd(-.1,.1),st=c0.clone().add(new V(Math.cos(a)*R*1.1,rnd(.15,.9),Math.sin(a)*R*1.1));
          streak(fx,st,c0.clone().setY(st.y).sub(st).normalize(),1.2,R*1.6,.5,i%2?GALE:GALE2)}
        for(let i=0;i<12;i++){const a=rnd(0,TAU),st=c0.clone().add(new V(Math.cos(a)*R,.2,Math.sin(a)*R));ember(fx,st,c0.clone().sub(st).multiplyScalar(1.9).setY(.4),.5)}
      });
      cue(IN+.45,()=>{sfx('fire');sfx('whoosh');lightAt(c0,MID,4);
        const jet=new THREE.Mesh(jetGeo,fireM({opacity:.95}));jet.position.copy(c0);jet.scale.setScalar(.01);
        fx(jet,.9,f=>{const k=f.t/.9;jet.scale.set(1.7*(1-k*.6),Math.max(.01,Math.sin(Math.PI*Math.min(1,k*1.3))*3.2),1.7*(1-k*.6));jet.rotation.y+=.2;jet.material.opacity=.95*(1-k*k)});
        const jr=new THREE.Mesh(ringGeo,basic(GALE,add({opacity:.8})));jr.position.copy(c0).setY(.1);jr.scale.set(.3,1,.3);
        fx(jr,.5,f=>{const k=f.t/.5;jr.scale.set(.3+k*1.6,1,.3+k*1.6);jr.position.y=.1+k*2.4;jr.material.opacity=.8*(1-k)});
        for(let i=0;i<12;i++){const a=rnd(0,TAU);
          driftSeed(fx,c0.clone().setY(.5),new V(Math.cos(a)*rnd(.8,1.6),rnd(4.5,6.5),Math.sin(a)*rnd(.8,1.6)),
            {life:rnd(2.4,3),scale:1.6,fall:.4,wind:dir.clone().multiplyScalar(rnd(1.6,2.4)).add(side.clone().multiplyScalar(rnd(-.6,.6)))})}
      });
    }
  };
})();
