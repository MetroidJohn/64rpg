// Phoenix Burst (Fire + Fire + Fire + Wind)
// Look: a ring of pale wind lifts burning feathers off the ground and spirals them into the staff,
// where they knot into a faceted ember egg. The egg throbs, cracks, and a firebird bursts out with a
// cry, its flat feather wings snapping open (wind-up). The phoenix flies at the target in a long
// weaving glide, banking into each turn, wings beating, three tail streamers rippling behind it. It
// sheds burning feathers that flutter down on the wind, spinning, and spark where they land, while
// pale wind trails peel off its wingtips (travel). At its mark it climbs, folds its wings and dives
// into the ground. On impact its spread-winged silhouette is burned into the field, a giant fan of
// fire feathers that unfurls across the blast; a whirling updraft of feathers and wind spirals up out
// of it and the ground ripples with a pale gust ring (impact). The burned imprint cools to char.
// In its centre an ash nest holds a glowing ember egg that pulses, cracks, and a small phoenix chick
// hatches and spirals away into the sky. Burned targets have a lone flame feather circling them
// (linger, rebirth).
// Gameplay matches the shared engine's fire orb with wind: speed 9, life 2.4, blast radius 3.2,
// damage 44*(1-d/5.12), 4.5 s burn. The phoenix hatches over a 0.5 s wind-up and the blast lands
// 0.24 s after it reaches its mark (the dive).
(function(){
  const KEY='fire+fire+fire+wind';
  const WHITE=0xfff8e0,HOT=0xfff2b0,GOLD=0xffd040,MID=0xffa030,DEEP=0xe2380e,CRIM=0xa8160a,
    GALE=0xd8ffe8,ASH=0x3a2c24,TWIG=0x4a3020;
  const add=o=>({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,...o});
  const UP=new V(0,1,0),ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const WU=.5,SPEED=9,LIFE=2.4,R=3.2,DIVE=.24,FLY=1.15;

  // a flat feather lying in the xz plane, quill at the origin, pointing along +x; vertex coloured root to tip
  function featherGeo(L,w,root=HOT,mid=GOLD,tip=DEEP){
    const g=new THREE.BufferGeometry(),s=L*.35;
    g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0, s,0,w/2, L,0,0,  0,0,0, L,0,0, s,0,-w/2],3));
    const a=new THREE.Color(root),b=new THREE.Color(mid),c=new THREE.Color(tip),v=[];
    [a,b,c,a,c,b].forEach(k=>v.push(k.r,k.g,k.b));
    g.setAttribute('color',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();return g;
  }
  const fM=(o={})=>basic(0xffffff,{vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:false,...o});
  const wingF=[featherGeo(.95,.28),featherGeo(.85,.26),featherGeo(.72,.24),featherGeo(.6,.22),featherGeo(.48,.2)];
  const tailGeo=featherGeo(.5,.16,GOLD,MID,CRIM),crestGeo=featherGeo(.26,.08,HOT,GOLD,DEEP),
    looseGeo=featherGeo(.3,.12),bigF=featherGeo(1,.34,WHITE,GOLD,DEEP),
    bodyGeo=flat(new THREE.OctahedronGeometry(.2,0)),headGeo=flat(new THREE.OctahedronGeometry(.11,0)),
    beakGeo=flat(new THREE.ConeGeometry(.04,.14,4).rotateX(Math.PI/2)),glowGeo=new THREE.IcosahedronGeometry(.55,0),
    eggGeo=flat(new THREE.OctahedronGeometry(.22,0)),shardGeo=new THREE.TetrahedronGeometry(.07,0),
    twigGeo=new THREE.BoxGeometry(.05,.05,.55),sparkGeo=new THREE.TetrahedronGeometry(.05,0),
    ringGeo=new THREE.RingGeometry(.9,1,24).rotateX(-Math.PI/2),
    swirlGeo=(()=>{const g=new THREE.TorusGeometry(1,.05,3,12,Math.PI*.7);g.rotateX(-Math.PI/2);return g})();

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

  // the phoenix: faceted body and head facing +z, two fanned feather wings, crest and three tail streamers
  function makeBird(){
    const g=new THREE.Group(),body=new THREE.Group();g.add(body);
    const core=new THREE.Mesh(bodyGeo,basic(GOLD));core.scale.set(.85,.75,2);body.add(core);
    const belly=new THREE.Mesh(bodyGeo,basic(HOT));belly.scale.set(.6,.5,1.6);belly.position.set(0,-.05,.05);body.add(belly);
    const head=new THREE.Mesh(headGeo,basic(HOT));head.position.set(0,.13,.42);body.add(head);
    const beak=new THREE.Mesh(beakGeo,basic(DEEP));beak.position.set(0,.11,.55);body.add(beak);
    const crest=new THREE.Group();crest.position.set(0,.2,.4);body.add(crest);
    for(let i=0;i<3;i++){const c=new THREE.Mesh(crestGeo,fM());c.rotation.set(0,Math.PI/2,0);c.rotateZ(.5+i*.35);c.position.z=-i*.03;crest.add(c)}
        const wings=[];
    for(const side of [1,-1]){
      const pivot=new THREE.Group();pivot.position.set(.1*side,.05,.08);body.add(pivot);
      const fan=new THREE.Group();fan.scale.x=side;pivot.add(fan);
      wingF.forEach((geo,i)=>{const f=new THREE.Mesh(geo,fM({opacity:.97}));f.rotation.y=i*.26;f.position.z=-i*.04;fan.add(f)});
      wings.push({pivot,fan,side});
    }
    const tail=[];
    for(let i=0;i<3;i++){const st=new THREE.Group();st.position.set(0,0,-.32);body.add(st);const segs=[];
      let par=st;for(let j=0;j<3;j++){const s=new THREE.Group(),m=new THREE.Mesh(tailGeo,fM());m.rotation.y=Math.PI/2;s.add(m);
        if(j)s.position.z=-.42;par.add(s);segs.push(s);par=s}
      st.rotation.y=(i-1)*.32;tail.push(segs)}
    g.userData={body,wings,tail,crest};return g;
  }
  // flap: amplitude 0..1, fold 0..1 sweeps the wings back along the body
  function animBird(b,t,flap=1,fold=0,bank=0){
    const u=b.userData,beat=Math.sin(t*15);
    u.wings.forEach(w=>{w.pivot.rotation.z=w.side*(beat*.75*flap*(1-fold)+.15+fold*.2);w.pivot.rotation.y=-w.side*fold*1.25;
      w.fan.children.forEach((f,i)=>f.rotation.y=i*(.26-fold*.18)+(fold?0:.06*Math.sin(t*15-i*.6)))});
    u.tail.forEach((segs,i)=>segs.forEach((s,j)=>{s.rotation.x=.18*Math.sin(t*9-j*1.1+i);s.rotation.y=(j?.22*Math.sin(t*7-j*.9+i*2):0)}));
    u.body.rotation.z=bank;u.body.position.y=-beat*.05*flap*(1-fold);
    u.crest.rotation.x=.15*Math.sin(t*11);
  }
  // a burning feather that flutters down on the wind, spinning, and sparks where it lands
  function looseFeather(fx,pos,drift,life=1.6,sc=1){
    const m=new THREE.Mesh(looseGeo,fM());m.position.copy(pos);m.rotation.set(rnd(0,TAU),rnd(0,TAU),rnd(0,TAU));m.scale.setScalar(sc);
    const ph=rnd(0,TAU),spin=rnd(5,9);
    fx(m,life,(f,dt)=>{const k=f.t/life;m.position.addScaledVector(drift,dt);m.position.y-=dt*(.7+.4*Math.sin(f.t*6+ph));
      m.position.x+=Math.cos(f.t*5+ph)*dt*.8;m.position.z+=Math.sin(f.t*5+ph)*dt*.8;m.rotation.y+=dt*spin;m.rotation.x=Math.sin(f.t*4+ph)*.8;
      const h=1-k*.7;m.material.color.setRGB(h,h*h,h*h);
      if(m.position.y<.06){burst(m.position,MID,5,1.5,.06);return false}});
  }
  const lookAlong=(m,d)=>m.lookAt(m.position.clone().add(d));

  CAST[KEY]=function(o){
    const fx=runner(9.5),P0=P.pos.clone(),at0=()=>o.at.clone().add(P.pos).sub(P0);
    sfx('wind');sfx('windup');sfx('fire');
    // 1) wind-up: a ring of wind lifts burning feathers off the ground and spirals them into an ember egg
    const ring=new THREE.Mesh(ringGeo,basic(GALE,add({opacity:.7})));
    fx(ring,WU,f=>{const k=f.t/WU;ring.position.copy(P.pos).setY(.05);ring.scale.setScalar(1.8-k*1.2);ring.material.opacity=.7*Math.sin(k*Math.PI)});
    for(let i=0;i<10;i++){const m=new THREE.Mesh(looseGeo,fM()),a0=i*TAU/10,del=i*.02;
      fx(m,WU,f=>{const k=ease(Math.max(0,f.t-del)/(WU-del-.05)),a=a0+k*5,r=1.7*(1-k)+.08,tip=at0().add(new V(0,.55,0));
        m.position.set(P.pos.x+Math.cos(a)*r,.1+(tip.y-.1)*k,P.pos.z+Math.sin(a)*r).lerp(tip,k*k);m.rotation.set(0,-a,.6);m.scale.setScalar(1-k*.5)})}
    for(let i=0;i<3;i++){const s=new THREE.Mesh(swirlGeo,basic(GALE,add({opacity:.5})));
      fx(s,WU,f=>{const k=f.t/WU;s.position.copy(P.pos).setY(.2+k*1.2+i*.25);s.rotation.y=f.t*9+i*2.1;s.scale.setScalar(1.4-k*.9);s.material.opacity=.5*Math.sin(k*Math.PI)})}
    const egg=new THREE.Mesh(eggGeo,basic(GOLD)),eggG=new THREE.Mesh(glowGeo,basic(DEEP,add({opacity:.2})));
    fx(egg,WU,f=>{const k=f.t/WU,p=at0().add(new V(0,.55,0));egg.position.copy(p);eggG.position.copy(p);
      const thr=1+.15*Math.sin(f.t*(20+k*30));egg.scale.set(.5+k*.6,(.7+k*.8)*thr,.5+k*.6);egg.rotation.y=f.t*4;
      egg.material.color.setHex(k>.7&&Math.sin(f.t*60)>0?WHITE:GOLD);eggG.scale.setScalar((.3+k*.7)*thr)});
    fx(eggG,WU,()=>{});
    later(WU,()=>hatch(o,fx,at0()));
  };

  // 2) the egg cracks, the phoenix bursts out with its wings snapping open, then flies a weaving glide
  function hatch(o,fx,at){
    const top=at.clone().add(new V(0,.55,0));
    sfx('fire');sfx('whoosh');lightAt(top,GOLD,4);burst(top,HOT,14,4,.12);B.shake=Math.max(B.shake||0,.15);
    for(let i=0;i<8;i++){const s=new THREE.Mesh(shardGeo,basic(i%2?GOLD:MID)),v=new V(rnd(-2,2),rnd(.5,3),rnd(-2,2));s.position.copy(top);
      fx(s,.6,(f,dt)=>{s.position.addScaledVector(v,dt);v.y-=dt*9;s.rotation.x+=dt*10;s.rotation.z+=dt*8})}
    const bird=makeBird(),side=new V(o.dir.z,0,-o.dir.x);let prev=top.clone(),fa=0,ga=0,landed=false,bank=0;
    const bf=fx(bird,LIFE+.2,()=>{});
    // invisible tracer keeps the shared engine's flight and hit rules; the phoenix weaves around it
    proj({pos:at,dir:o.dir,speed:SPEED,size:.48,color:MID,core:WHITE,life:LIFE,
      update:(p,dt)=>{
        p.m.visible=false;
        const q=p.m.position,open=Math.min(1,p.t/.18),rise=ease(p.t/.35),env=Math.min(1,p.t/.3)*Math.max(0,1-Math.max(0,p.t-LIFE+.4)/.4);
        const w=Math.sin(p.t*4.2)*.75*env,pos=new V(q.x,top.y+(.7+.2*Math.sin(p.t*3))*rise,q.z).addScaledVector(side,w);
        bird.position.copy(pos);bird.scale.setScalar(.5+open*1.5);
        const vel=pos.clone().sub(prev);if(vel.lengthSq()>1e-6)lookAlong(bird,vel.normalize());prev.copy(pos);
        bank+=((-Math.cos(p.t*4.2)*.6*env)-bank)*Math.min(1,dt*8);animBird(bird,p.t,open,0,bank);
        lightAt(pos.clone().setY(1.2),MID,1.8);
        if((fa+=dt)>.09){fa=0;looseFeather(fx,pos.clone().add(new V(rnd(-.2,.2),-.1,rnd(-.2,.2))).addScaledVector(o.dir,-.45),o.dir.clone().multiplyScalar(-.6),rnd(1.3,1.9),rnd(.7,1.1))}
        if((ga+=dt)>.03){ga=0;for(const wg of bird.userData.wings){const tipW=new V(.95*wg.side,0,-.3).applyMatrix4(wg.pivot.matrixWorld);puff(tipW,GALE,{n:1,spd:.25,life:.4,size:.05})}
          puff(pos.clone().addScaledVector(o.dir,-1),Math.random()<.5?GOLD:DEEP,{n:1,spd:.5,life:.45,size:.09})}
      },
      onHit:()=>{},
      onEnd:p=>{if(landed)return;landed=true;bf.life=0;dive(fx,bird.position.clone(),p.clone().setY(0),o.dir,bank)}});
  }

  // 3) the dive: the phoenix climbs a touch, folds its wings and plunges into the mark
  function dive(fx,from,gp,dir,bank){
    sfx('whoosh');
    const bird=makeBird(),peak=from.clone().add(new V(0,.5,0)).addScaledVector(dir,-.2);bird.scale.setScalar(2);let prev=from.clone();
    fx(bird,DIVE,f=>{const k=Math.min(1,f.t/DIVE),pos=k<.35?from.clone().lerp(peak,ease(k/.35)):peak.clone().lerp(gp.clone().setY(.3),Math.pow((k-.35)/.65,2));
      bird.position.copy(pos);const v=pos.clone().sub(prev);if(v.lengthSq()>1e-6)lookAlong(bird,v.normalize());prev.copy(pos);
      animBird(bird,f.t,1,Math.min(1,k*2),bank*(1-k));puff(pos,Math.random()<.5?HOT:MID,{n:2,spd:.4,life:.3,size:.1})});
    later(DIVE,()=>impact(fx,gp,dir));
  }

  // 4) impact: the spread-winged imprint, an updraft of feathers, a gust ring; 5) linger: ash nest and rebirth
  function impact(fx,gp,dir){
    const p=gp.clone().setY(.4),c=countsOf(KEY),yaw=Math.atan2(dir.x,dir.z);
    sfx('boom');sfx('fire');sfx('wind');lightAt(p,GOLD,8);B.shake=Math.max(B.shake||0,.45);
    burst(p,WHITE,16,6,.18);burst(p,GOLD,20,8,.22);burst(p,DEEP,14,5,.2);
    const hit=[];
    for(const g of alive()){const d=g.pos.distanceTo(gp);if(d<R){applyFX(g,44*(1-d/(R*1.6)),c,EL.fire.css);hit.push(g)}}
    // the flash
    const fl=new THREE.Mesh(glowGeo,basic(WHITE,add({opacity:1})));fl.position.copy(p);
    fx(fl,.3,f=>{const k=f.t/.3;fl.scale.setScalar(1+k*4);fl.material.opacity=1-k});
    // the burned imprint: two huge feather wings unfurl across the ground, a fanned tail behind, then cool to char
    const imp=new THREE.Group();imp.position.copy(gp).setY(.05);imp.rotation.y=yaw;
    const spans=[];
    for(const side of [1,-1]){const fan=new THREE.Group();fan.scale.x=side;imp.add(fan);
      for(let i=0;i<7;i++){const m=new THREE.Mesh(bigF,fM({opacity:1}));m.position.y=i*.002;m.userData.L=R*(1.05-i*.09);fan.add(m);spans.push({m,i,side})}}
    for(let i=0;i<5;i++){const m=new THREE.Mesh(bigF,fM({opacity:1}));m.position.y=.012;m.userData.L=R*(.55+(i%2?0:.15));imp.add(m);spans.push({m,i,tail:1})}
    const headM=new THREE.Mesh(bigF,fM({opacity:1}));headM.rotation.y=-Math.PI/2;headM.position.y=.015;imp.add(headM);
    fx(imp,4.6,f=>{const out=ease(f.t/.3),k=f.t/4.6;
      for(const s of spans){const L=s.m.userData.L;
        if(s.tail){s.m.rotation.y=Math.PI/2+(s.i-2)*.2*out;s.m.scale.set(L*out,1,1)}
        else{s.m.rotation.y=(-.35+s.i*.27)*out;s.m.scale.set(L*out*(1+.05*Math.sin(f.t*30+s.i)),1,1+out)}}
      headM.scale.set(.9*out,1,1.4);
      const heat=f.t<1.2?1:Math.max(0,1-(f.t-1.2)/2.4),h=.2+.8*heat;
      imp.children.forEach(ch=>{const ms=ch.isMesh?[ch]:ch.children;ms.forEach(m=>{m.material.color.setRGB(h+.05*Math.sin(f.t*7),h*h*.9+.05,h*h*h*.8+.05);m.material.opacity=k>.7?1-(k-.7)/.3:1})})});
    // a whirling updraft of burning feathers and wind spirals out of the imprint
    for(let i=0;i<22;i++){const m=new THREE.Mesh(looseGeo,fM()),a0=i*TAU/22,r0=rnd(.6,R*.85),del=rnd(0,.25),h=rnd(2.8,4.2);
      fx(m,1.5+del,f=>{const t=f.t-del;if(t<0){m.visible=false;return}m.visible=true;const k=t/1.5,a=a0+k*7,r=r0*(1-k*.65);
        m.position.set(gp.x+Math.cos(a)*r,.1+ease(k)*h,gp.z+Math.sin(a)*r);m.rotation.set(.6,-a,Math.sin(t*9)*.5);m.scale.setScalar(1.6*(1-k*.6));
        const hh=1-k*.6;m.material.color.setRGB(1,hh,hh*hh);m.material.opacity=k>.7?1-(k-.7)/.3:1})}
    for(let i=0;i<4;i++){const s=new THREE.Mesh(swirlGeo,basic(GALE,add({opacity:.6})));
      fx(s,1.1,f=>{const k=f.t/1.1;s.position.copy(gp).setY(.2+k*3+i*.3);s.rotation.y=-f.t*8-i*1.6;s.scale.setScalar(R*(.95-k*.55)*(1-i*.12));s.material.opacity=.6*(1-k)})}
    // a pale gust ring ripples out across the ground
    const gust=new THREE.Mesh(ringGeo,basic(GALE,add({opacity:.8})));gust.position.copy(gp).setY(.07);
    fx(gust,.5,f=>{const k=f.t/.5;gust.scale.setScalar(.4+ease(k)*R*1.15);gust.material.opacity=.8*(1-k)});
    rebirth(fx,gp,yaw);
    // a lone flame feather circles each burned target
    for(const g of hit){if(g.dead)continue;const m=new THREE.Mesh(crestGeo,fM());m.scale.setScalar(1.4);const ph=rnd(0,TAU);
      fx(m,5,f=>{if(g.dead||g.burn<=0)return false;const a=ph+f.t*3;
        m.position.set(g.pos.x+Math.cos(a)*.5,(g.hy||.7)+.25+.12*Math.sin(f.t*5),g.pos.z+Math.sin(a)*.5);m.rotation.set(Math.sin(f.t*6)*.4,-a,.3);
        m.scale.setScalar(1.4*Math.min(1,f.t*5));if(Math.random()<.2)puff(m.position,Math.random()<.5?GOLD:MID,{n:1,spd:.2,up:1.2,life:.35,size:.04})})}
  }

  // 5) rebirth: an ash nest with an ember egg; the egg cracks and a small chick spirals away into the sky
  function rebirth(fx,gp,yaw){
    const HATCH=2.4;
    const nest=new THREE.Group();nest.position.copy(gp).setY(.06);
    const twM=lam(TWIG);twM.emissive=new THREE.Color(0x3a1004);twM.transparent=true;
    for(let i=0;i<12;i++){const t=new THREE.Mesh(twigGeo,twM),a=i*TAU/12;t.position.set(Math.cos(a)*.3,(i%3)*.04,Math.sin(a)*.3);t.rotation.set(rnd(-.3,.3),-a+Math.PI/2+rnd(-.4,.4),rnd(-.2,.2));nest.add(t)}
    const ash=new THREE.Mesh(new THREE.CircleGeometry(.42,6).rotateX(-Math.PI/2),basic(ASH,{transparent:true,depthWrite:false}));nest.add(ash);
    nest.scale.setScalar(.01);
    fx(nest,5.2,f=>{nest.scale.setScalar(Math.min(1,Math.max(.01,(f.t-.3)*4)));const o=f.t>4.4?1-(f.t-4.4)/.8:1;twM.opacity=o;ash.material.opacity=.8*o;
      if(Math.random()<.15)puff(gp.clone().add(new V(rnd(-.3,.3),.15,rnd(-.3,.3))),MID,{n:1,spd:.15,up:1.5,life:.6,size:.04})});
    const egg=new THREE.Mesh(eggGeo,basic(GOLD)),glow=new THREE.Mesh(glowGeo,basic(DEEP,add({opacity:.3})));
    egg.position.copy(gp).setY(.32);glow.position.copy(egg.position);
    fx(egg,HATCH,f=>{const s=Math.min(1,Math.max(0,(f.t-.4)*3)),k=f.t/HATCH,thr=1+(.06+.14*k)*Math.sin(f.t*(6+k*26));
      egg.scale.set(.85*s*thr,1.2*s*thr,.85*s*thr);egg.rotation.y=f.t*.8;egg.rotation.z=k>.8?.15*Math.sin(f.t*40):0;
      egg.material.color.setHex(Math.sin(f.t*(4+k*20))>.3?HOT:GOLD);glow.scale.setScalar(s*(.5+.25*thr))});
    fx(glow,HATCH,()=>{});
    const chick=makeBird();chick.visible=false;let prev=null;
    fx(chick,HATCH+FLY+.1,f=>{const t=f.t-HATCH;if(t<0)return;
      if(!chick.visible){chick.visible=true;sfx('fire');sfx('shine');burst(egg.position,HOT,12,3,.1);lightAt(egg.position,GOLD,3);
        for(let i=0;i<6;i++){const s=new THREE.Mesh(shardGeo,basic(i%2?GOLD:MID)),v=new V(rnd(-1.5,1.5),rnd(1,2.5),rnd(-1.5,1.5));s.position.copy(egg.position);
          fx(s,.5,(g,dt)=>{s.position.addScaledVector(v,dt);v.y-=dt*9;s.rotation.x+=dt*10})}}
      const k=t/FLY,a=yaw+k*5,r=.3+k*1.6,pos=new V(gp.x+Math.sin(a)*r,.35+ease(k)*5.5,gp.z+Math.cos(a)*r);
      chick.position.copy(pos);if(prev){const v=pos.clone().sub(prev);if(v.lengthSq()>1e-6)lookAlong(chick,v.normalize())}prev=pos.clone();
      chick.scale.setScalar(.45+.45*Math.min(1,k*4));animBird(chick,f.t*1.3,1,0,.5);
      chick.traverse(m=>{if(m.material){m.material.transparent=true;if(k>.7)m.material.opacity=Math.min(m.material.opacity,1-(k-.7)/.3)}});
      if(Math.random()<.6)puff(pos,Math.random()<.5?GOLD:HOT,{n:1,spd:.3,life:.5,size:.06})});
  }
})();
