// Wildfire Burst (Fire + Fire + Wind)
// Look: a tailwind sweeps past the wizard in pale gale streaks and whips up a swirl of dry grass
// blades and leaves, which catch fire as they fly in and knot together at the staff into a
// burning tumbleweed (wind-up). Blown loose, the tumbleweed bounds across the field in long hops,
// its twig ball rolling under wind-bent flames, embers streaming off the back and gale lines
// chasing it. Every place it lands is scorched and leaves a little grass fire behind (travel).
// When it reaches its mark it bursts in a gust: burning twigs are flung out spinning, gale
// crescents race over the ground, and the fire spreads like a real wildfire, in ragged fingers of
// flame racing outward through the grass and leaving black burnt streaks behind (impact). The
// scar then burns down in low, wind-bent flames while smoke columns lean away with the wind and
// sparks drift off downwind; burned targets smoulder with an ember stream blowing off them (linger).
// Gameplay matches the shared engine's fire orb with wind: speed 9, life 2.4, blast radius 3.2,
// damage 32*(1-d/5.12), 3.5 s burn. The only change is a 0.4 s wind-up before the tumbleweed leaves.
(function(){
  const KEY='fire+fire+wind';
  const HOT=0xfff2b0,GOLD=0xffd040,MID=0xffa030,DEEP=0xe2380e,GALE=0xc8ffd8,GALE2=0x9cffb0,
    TWIG=0x6a4424,CHAR=0x1c120a,SMOKE=0x6a625c,STRAW=0xd8c070;
  const add=o=>({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,...o});
  const UP=new V(0,1,0),ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const WU=.4,SPEED=9,LIFE=2.4,R=3.2,HOP=.3;

  // a flame tongue: base at y=0, vertex coloured deep red at the root to pale yellow at the tip
  function flameGeo(r,h,sides=4){
    const g=flat(new THREE.ConeGeometry(r,h,sides,1).translate(0,h/2,0));
    const pos=g.attributes.position,col=[],a=new THREE.Color(DEEP),b=new THREE.Color(HOT),c=new THREE.Color();
    for(let i=0;i<pos.count;i++){c.copy(a).lerp(b,Math.min(1,pos.getY(i)/h));col.push(c.r,c.g,c.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
  }
  const tongueGeo=flameGeo(.1,.48),grassFlameGeo=flameGeo(.12,.7),frontGeo=flameGeo(.2,1.1),smallGeo=flameGeo(.06,.3);
  const fireM=(o={})=>basic(0xffffff,{vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:false,...o});
  const twigGeo=new THREE.BoxGeometry(.06,.06,.8),bigTwigGeo=new THREE.BoxGeometry(.05,.05,.5),
    coreGeo=new THREE.IcosahedronGeometry(.18,0),glowGeo=new THREE.IcosahedronGeometry(.6,0),
    emberGeo=new THREE.TetrahedronGeometry(.05,0),smokeGeo=new THREE.IcosahedronGeometry(.3,0),
    charGeo=new THREE.CircleGeometry(.32,5).rotateX(-Math.PI/2),scorchGeo=new THREE.CircleGeometry(.45,6).rotateX(-Math.PI/2),
    streakGeo=new THREE.BoxGeometry(.04,.04,1),
    bladeGeo=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.05,0,0, .05,0,0, 0,.32,0],3));return g})();
  // a flat crescent of gale lying on the ground, centred on +z, radius 1
  const crescent=(arc,tube)=>{const g=new THREE.TorusGeometry(1,tube,3,10,arc);g.rotateZ(-Math.PI/2-arc/2);g.rotateX(-Math.PI/2);return g};
  const galeGeo=crescent(.5,.06);

  // one runner per cast drives every custom piece; areas don't hold up the turn
  function runner(life){
    const list=[];
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){scene.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>scene.remove(f.m));
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  const lean=(m,d,ang)=>m.quaternion.setFromUnitVectors(UP,new V(d.x*Math.sin(ang),Math.cos(ang),d.z*Math.sin(ang)).normalize());

  // the tumbleweed: a rolling knot of glowing twigs around a fire core, with a crown of wind-bent flames
  function makeWeed(){
    const g=new THREE.Group(),ball=new THREE.Group(),flames=new THREE.Group();
    const twM=lam(TWIG);twM.emissive=new THREE.Color(0x6a2008);
    for(let i=0;i<20;i++){const t=new THREE.Mesh(twigGeo,twM);t.rotation.set(rnd(0,TAU),rnd(0,TAU),rnd(0,TAU));t.position.set(rnd(-.08,.08),rnd(-.08,.08),rnd(-.08,.08));ball.add(t)}
    ball.add(new THREE.Mesh(coreGeo,basic(GOLD)));
    const glow=new THREE.Mesh(glowGeo,basic(DEEP,add({opacity:.16})));
    const spots=[];
    for(let i=0;i<6;i++){const m=new THREE.Mesh(tongueGeo,fireM({opacity:.95}));const a=i*TAU/6,y=rnd(.1,.3);
      const off=new V(Math.cos(a)*.2,y,Math.sin(a)*.2);m.position.copy(off);flames.add(m);spots.push(m)}
    g.add(ball,glow,flames);g.userData={ball,glow,flames,spots};return g;
  }
  // roll the ball along d, bend the flames back against d
  function animWeed(w,t,d,dt,roll=1){
    const u=w.userData,ax=new V(d.z,0,-d.x);
    u.ball.rotateOnWorldAxis(ax,dt*11*roll);u.glow.scale.setScalar(1+.15*Math.sin(t*25));u.glow.rotation.y+=dt*3;
    const back=d.clone().negate();
    u.spots.forEach((m,i)=>{lean(m,back,.7+.25*Math.sin(t*20+i));m.scale.set(1,.8+.45*Math.abs(Math.sin(t*17+i*2.1)),1)});
  }
  function ember(fx,pos,vel,life=.6,col){
    const e=new THREE.Mesh(emberGeo,basic(col||(Math.random()<.5?GOLD:MID),add({opacity:1})));e.position.copy(pos);
    fx(e,life,(f,dt)=>{e.position.addScaledVector(vel,dt);vel.y+=dt*.6;e.rotation.x+=dt*9;e.rotation.y+=dt*7;e.material.opacity=1-f.t/life});
  }
  // a little grass fire: a few low flames leaning downwind over a scorch, then burning down
  function grassFire(fx,pos,d,life,n=3,scale=1){
    const sc=new THREE.Mesh(scorchGeo,basic(CHAR,{transparent:true,depthWrite:false}));sc.position.copy(pos).setY(.025);sc.rotation.y=rnd(0,TAU);sc.scale.setScalar(scale);
    fx(sc,life+1.2,f=>{const k=f.t/(life+1.2);sc.material.opacity=.75*Math.min(1,f.t*8)*(k>.7?1-(k-.7)/.3:1)});
    for(let i=0;i<n;i++){const m=new THREE.Mesh(grassFlameGeo,fireM({opacity:1}));
      const p=pos.clone().add(new V(rnd(-.25,.25)*scale,0,rnd(-.25,.25)*scale)).setY(0),ph=rnd(0,TAU),l=life*rnd(.7,1);m.position.copy(p);
      fx(m,l,f=>{const k=f.t/l,grow=Math.min(1,f.t/.12);lean(m,d,.45+.15*Math.sin(f.t*9+ph));
        m.scale.set(scale*(1-k*.5),scale*grow*(1-k)*(.8+.35*Math.abs(Math.sin(f.t*15+ph))),scale*(1-k*.5));m.material.opacity=k>.8?1-(k-.8)/.2:1;
        if(Math.random()<.04)ember(fx,p.clone().setY(.4*scale),d.clone().multiplyScalar(rnd(1,2)).add(new V(0,rnd(.6,1.2),0)),.5)})}
  }

  CAST[KEY]=function(o){
    const fx=runner(8.5),P0=P.pos.clone(),at0=()=>o.at.clone().add(P.pos).sub(P0),d=o.dir.clone().setY(0).normalize();
    sfx('wind');sfx('windup');
    const side=new V(d.z,0,-d.x);
    // 1) wind-up: tailwind streaks sweep past from behind the wizard
    for(let i=0;i<6;i++){const s=new THREE.Mesh(streakGeo,basic(i%2?GALE:GALE2,add({opacity:0}))),del=i*.05,
        off=side.clone().multiplyScalar(rnd(-1.1,1.1)),h=rnd(.4,2);
      s.quaternion.setFromUnitVectors(new V(0,0,1),d);
      fx(s,.35+del,f=>{const t=f.t-del;if(t<0)return;const k=t/.35;
        s.position.copy(P.pos).add(off).addScaledVector(d,-2.2+k*4.4).setY(h);s.scale.set(1,1,.6+1.6*Math.sin(k*Math.PI));s.material.opacity=.8*Math.sin(k*Math.PI)})}
    // dry grass blades and leaves whirl up off the ground and catch fire on their way into the staff
    const cStraw=new THREE.Color(STRAW),cFire=new THREE.Color(MID),cHot=new THREE.Color(HOT);
    for(let i=0;i<12;i++){const b=new THREE.Mesh(bladeGeo,basic(STRAW,{side:THREE.DoubleSide})),a0=i*TAU/12+rnd(-.2,.2),r0=rnd(1.3,2.1),del=rnd(0,.08),spin=rnd(6,12);
      fx(b,WU,f=>{const k=Math.max(0,f.t-del)/(WU-del),e=k*k,tip=at0().add(new V(0,.45,0)),a=a0+k*3.2,r=r0*(1-e);
        const base=P.pos.clone().add(new V(Math.cos(a)*r,0,Math.sin(a)*r));
        b.position.copy(base).lerp(tip,e).setY(.05+(tip.y-.05)*Math.min(1,k*1.4)+Math.sin(k*Math.PI)*.4);
        b.rotation.set(f.t*spin,f.t*spin*.7,f.t*spin*.4);
        b.material.color.copy(cStraw).lerp(k<.6?cFire:cHot,Math.min(1,k*1.6));
        if(k>.4&&Math.random()<.35)puff(b.position,MID,{n:1,spd:.3,up:1,life:.2,size:.05})})}
    // the tumbleweed knots together at the staff tip and swells
    const weed=makeWeed();
    fx(weed,WU,(f,dt)=>{const k=f.t/WU;weed.position.copy(at0()).add(new V(0,.45,0));weed.scale.setScalar(.15+ease(k)*.9);animWeed(weed,f.t,d,dt,.4)});
    later(WU,()=>launch(o,fx,at0(),d));
  };

  // 2) travel: the burning tumbleweed bounds along the ground, starting grass fires where it lands
  function launch(o,fx,at,d){
    sfx('whoosh');sfx('fire');lightAt(at,MID,3);burst(at.clone().add(new V(0,.45,0)),MID,10,4,.12);
    const weed=makeWeed(),wf=fx(weed,LIFE+.3,()=>{});let lastHop=0,ea=0,la=0,done=false;
    const y0=at.y+.45;
    proj({pos:at,dir:d,speed:SPEED,size:.43,color:MID,core:HOT,life:LIFE,
      update:(p,dt)=>{
        p.m.visible=false;
        const q=p.m.position,hop=Math.floor(p.t/HOP),ph=(p.t%HOP)/HOP;
        // first hop falls from staff height, later hops bounce off the ground
        const ground=.38,hgt=hop===0?ground+(y0-ground)*(1-ph*ph)+Math.sin(ph*Math.PI)*.35:ground+Math.sin(ph*Math.PI)*.9;
        weed.position.set(q.x,hgt,q.z);
        const squash=ph<.12||ph>.9?.82:1;weed.scale.set(1.05/Math.sqrt(squash),1.05*squash,1.05/Math.sqrt(squash));
        animWeed(weed,p.t,d,dt);lightAt(weed.position,MID,1.5);
        if(hop>lastHop){lastHop=hop;const lp=q.clone().setY(0);
          grassFire(fx,lp,d,1.4,3,.8);burst(lp.clone().setY(.15),MID,6,2.5,.1);puff(lp.clone().setY(.1),0xb8a888,{n:4,spd:1.2,life:.4,size:.1});sfx('fire')}
        // embers stream off the back, gale lines chase it
        if((ea+=dt)>.025){ea=0;ember(fx,weed.position.clone().add(new V(rnd(-.2,.2),rnd(-.1,.3),rnd(-.2,.2))),d.clone().multiplyScalar(-rnd(1.5,3)).add(new V(rnd(-.4,.4),rnd(.3,1),rnd(-.4,.4))),.55)}
        if((la+=dt)>.07){la=0;const s=new THREE.Mesh(streakGeo,basic(GALE,add({opacity:.7}))),off=new V(d.z,0,-d.x).multiplyScalar(rnd(-.6,.6));
          s.quaternion.setFromUnitVectors(new V(0,0,1),d);const sp=weed.position.clone().add(off).addScaledVector(d,-.9).add(new V(0,rnd(-.3,.4),0));
          fx(s,.3,f=>{const k=f.t/.3;s.position.copy(sp).addScaledVector(d,k*1.2);s.scale.set(1,1,1.4*(1-k)+.2);s.material.opacity=.7*(1-k)})}
      },
      onHit:()=>{},
      onEnd:p=>{if(done)return;done=true;wf.life=0;impact(fx,p.clone().setY(0),weed.position.y,d)}});
  }

  // 3) impact: the weed bursts in a gust, gale crescents race out and fire spreads in ragged fingers;
  // 4) linger: the scar burns down, smoke leans downwind, burned targets smoulder
  function impact(fx,gp,hy,d){
    const c=countsOf(KEY),p=gp.clone().setY(Math.max(.4,hy));
    sfx('boom');sfx('fire');sfx('wind');lightAt(p,MID,7);B.shake=Math.max(B.shake||0,.35);
    burst(p,HOT,14,6,.16);burst(p,MID,18,7,.2);burst(p,DEEP,10,5,.18);
    const hit=[];
    for(const g of alive()){const dd=g.pos.distanceTo(gp);if(dd<R){applyFX(g,32*(1-dd/(R*1.6)),c,EL.fire.css);hit.push(g)}}
    // flash of wind-blown fire
    const fl=new THREE.Mesh(glowGeo,basic(MID,add({opacity:.9})));fl.position.copy(p);
    fx(fl,.35,f=>{const k=f.t/.35;fl.scale.set(1+k*3.4,1+k*1.6,1+k*3.4);fl.material.opacity=.9*(1-k)});
    // burning twigs flung outward, spinning, each starting a small fire where it lands
    const twM=lam(TWIG);twM.emissive=new THREE.Color(0x8a3008);
    for(let i=0;i<12;i++){const t=new THREE.Group(),bar=new THREE.Mesh(bigTwigGeo,twM),fl2=new THREE.Mesh(smallGeo,fireM({opacity:1}));
      fl2.position.z=.22;t.add(bar,fl2);
      const a=i*TAU/12+rnd(-.2,.2),out=new V(Math.cos(a),0,Math.sin(a)),dist=R*rnd(.7,1.15),h=rnd(.9,1.8),T=rnd(.45,.6),spin=new V(rnd(-14,14),rnd(-14,14),rnd(-14,14));
      fx(t,T,(f,dt)=>{const k=f.t/T;t.position.copy(gp).addScaledVector(out,dist*k).setY(p.y*(1-k)+Math.sin(k*Math.PI)*h+.05);
        t.rotation.x+=spin.x*dt;t.rotation.y+=spin.y*dt;t.rotation.z+=spin.z*dt;
        if(Math.random()<.5)puff(t.position,Math.random()<.5?MID:GOLD,{n:1,spd:.2,life:.25,size:.05});
        if(f.t+dt>=T){grassFire(fx,t.position.clone().setY(0),d,1.2,2,.6)}})}
    // gale crescents race across the ground ahead of the fire
    for(let i=0;i<10;i++){const m=new THREE.Mesh(galeGeo,basic(i%2?GALE:GALE2,add({opacity:.9}))),a=i*TAU/10+rnd(-.2,.2),del=(i%3)*.06,h=rnd(.15,.9),far=R*rnd(1,1.35);
      m.rotation.y=Math.PI/2-a;m.position.copy(gp).setY(h);m.visible=false;
      fx(m,.42+del,f=>{const t=f.t-del;if(t<0)return;m.visible=true;const k=ease(t/.42);m.scale.set(.4+k*far,1,.4+k*far);m.material.opacity=.9*(1-t/.42)})}
    // the wildfire: ragged fingers of flame race outward, each with a front and a black burnt streak
    const lobes=9;
    for(let i=0;i<lobes;i++){
      const a0=i*TAU/lobes+rnd(-.18,.18),L=R*rnd(.78,1.08),bend=rnd(-.35,.35),spd=rnd(.5,.7),step=.36,n=Math.ceil(L/step);
      for(let j=0;j<n;j++){const r=(j+1)*step,a=a0+bend*(r/L)*(r/L),out=new V(Math.cos(a),0,Math.sin(a)),del=spd*Math.pow(r/L,1.3);
        later(del,()=>{
          const pt=gp.clone().addScaledVector(out,r),w=new V(out.z,0,-out.x),front=j>=n-2;
          // charred streak stays on the ground
          const ch=new THREE.Mesh(charGeo,basic(CHAR,{transparent:true,depthWrite:false}));ch.position.copy(pt).setY(.02+j*.0004);ch.rotation.y=rnd(0,TAU);ch.scale.set(1.3,1,1.3);
          fx(ch,4.4-del,f=>{const k=f.t/(4.4-del);ch.material.opacity=.8*Math.min(1,f.t*10)*(k>.7?1-(k-.7)/.3:1)});
          // two or three tongues side by side, leaning outward with the fire's run
          const cnt=front?3:2;
          for(let s=0;s<cnt;s++){const m=new THREE.Mesh(j>=n-3?frontGeo:grassFlameGeo,fireM({opacity:1}));
            const fp=pt.clone().addScaledVector(w,(s-(cnt-1)/2)*.28+rnd(-.06,.06)),ph=rnd(0,TAU);m.position.copy(fp);
            const peak=.25,burn=rnd(1.4,2.4)+(1-r/L)*.6,size=(.7+.6*(r/L))*rnd(.85,1.1);
            fx(m,burn,f=>{const t=f.t;let h;
              if(t<peak)h=t/peak*1.25;else if(t<.6)h=1.25-(t-peak)/(.6-peak)*.45;else h=.8*(1-(t-.6)/(burn-.6));
              // the front leans outward, the burning leftovers lean downwind with the gust
              const dir=t<.6?out:d,lA=t<.6?.6:.35;lean(m,dir,lA+.15*Math.sin(t*10+ph));
              const fl3=.8+.35*Math.abs(Math.sin(t*16+ph));m.scale.set(size*(1-.4*Math.max(0,t-.6)/burn),Math.max(.01,h*size*fl3),size);
              m.material.opacity=t>burn*.8?1-(t-burn*.8)/(burn*.2):1})}
          if(front){burst(pt.clone().setY(.2),Math.random()<.5?MID:GOLD,5,2.4,.09);if(j===n-1&&i%3===0)sfx('fire')}
          else if(Math.random()<.4)puff(pt.clone().setY(.3),HOT,{n:1,spd:.4,up:1.2,life:.35,size:.06});
        })}
    }
    // a few bigger fires on the scar keep burning after the run
    for(let i=0;i<5;i++)later(.5+i*.08,()=>{const a=rnd(0,TAU),r=rnd(.4,R*.7);grassFire(fx,gp.clone().add(new V(Math.cos(a)*r,0,Math.sin(a)*r)),d,2.4,3,1)});
    // smoke columns lean away with the wind; sparks drift off downwind
    const vents=[];for(let i=0;i<5;i++){const a=rnd(0,TAU),r=rnd(.3,R*.75);vents.push(gp.clone().add(new V(Math.cos(a)*r,.4,Math.sin(a)*r)))}
    let sa=0;
    fx(new THREE.Group(),3.8,(f,dt)=>{
      if(f.t>.3&&(sa+=dt)>.08){sa=0;const v=vents[Math.random()*vents.length|0];
        const s=new THREE.Mesh(smokeGeo,lam(Math.random()<.5?SMOKE:0x3e3834));s.material.transparent=true;s.material.depthWrite=false;s.position.copy(v);s.rotation.set(rnd(0,3),rnd(0,3),0);
        const vel=new V(rnd(-.15,.15),rnd(.9,1.3),rnd(-.15,.15)),L2=rnd(1.4,1.9);
        fx(s,L2,(g,dt2)=>{const k=g.t/L2;vel.addScaledVector(d,dt2*1.6);s.position.addScaledVector(vel,dt2);s.scale.setScalar(.6+k*2);s.rotation.y+=dt2;
          s.material.opacity=Math.min(1,g.t*5)*.8*(1-k*k)})}
      if(Math.random()<.55){const a=rnd(0,TAU),r=rnd(0,R);ember(fx,gp.clone().add(new V(Math.cos(a)*r,rnd(.1,.6),Math.sin(a)*r)),d.clone().multiplyScalar(rnd(1.2,2.4)).add(new V(rnd(-.3,.3),rnd(.4,1),rnd(-.3,.3))),rnd(.6,1))}});
    // burned targets smoulder: little flames on the back, bent downwind, with an ember stream
    for(const g of hit){if(g.dead)continue;const grp=new THREE.Group(),fl4=[];
      for(let i=0;i<3;i++){const m=new THREE.Mesh(tongueGeo,fireM({opacity:1}));m.position.copy(new V(d.z,0,-d.x).multiplyScalar((i-1)*.18));grp.add(m);fl4.push(m)}
      fx(grp,5,f=>{if(g.dead||g.burn<=0)return false;grp.position.set(g.pos.x,(g.hy||.7)+.3,g.pos.z);
        fl4.forEach((m,i)=>{lean(m,d,.6+.2*Math.sin(f.t*12+i));const s=Math.min(1,f.t*4)*(.6+.3*Math.abs(Math.sin(f.t*14+i*2)));m.scale.set(.8,s,.8)});
        if(Math.random()<.3)ember(fx,grp.position.clone().add(new V(rnd(-.2,.2),.25,rnd(-.2,.2))),d.clone().multiplyScalar(rnd(1.4,2.4)).add(new V(0,rnd(.3,.8),0)),.5)})}
  }
})();
