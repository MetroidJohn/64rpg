// Cave creatures: Cave Bat, Burrow Mole and Goblin. They only appear in battles inside the cave (CAVE_TYPES).
// Models and idles are built in code like the field creatures; each has its own attack in ATTACK.
// Numbers (HP, damage) are first guesses.
const CAVE_TYPES=['bat','mole','goblin'];

/* ---------- Cave Bat: big ears, red eyes, leathery wings; screeches a ring of sound around itself ---------- */
function buildBat(){
  const o=new THREE.Group(),rig=new THREE.Group();o.add(rig);rig.position.y=1.6;
  const furM=lam(0x4a3448),skinM=new THREE.MeshLambertMaterial({color:0x6a4a5e,side:DS}),pinkM=lam(0xd88aa0),eyeM=basic(0xff3a3a),toothM=basic(0xffffff);
  const body=mesh(flat(new THREE.IcosahedronGeometry(.3,0)),furM);body.scale.set(1,1.15,.9);rig.add(body);
  const head=new THREE.Group();head.position.set(0,.3,.08);rig.add(head);
  head.add(mesh(flat(new THREE.IcosahedronGeometry(.22,0)),furM));
  head.add(mesh(flat(new THREE.ConeGeometry(.08,.14,4)),pinkM,0,-.03,.2)).rotation.x=Math.PI/2;
  const jaw=new THREE.Group();jaw.position.set(0,-.08,.1);head.add(jaw);jaw.add(mesh(new THREE.BoxGeometry(.16,.04,.12),basic(0x2a1020),0,0,.04));
  [-1,1].forEach(s=>{
    const ear=mesh(flat(new THREE.ConeGeometry(.1,.38,4)),furM,s*.13,.26,0);ear.rotation.z=-s*.35;head.add(ear);
    const inner=mesh(flat(new THREE.ConeGeometry(.05,.26,3)),pinkM,s*.13,.25,.05);inner.rotation.z=-s*.35;head.add(inner);
    head.add(mesh(flat(new THREE.OctahedronGeometry(.045,0)),eyeM,s*.09,.05,.18));
    const f=mesh(new THREE.ConeGeometry(.018,.07,3),toothM,s*.045,-.1,.17);f.rotation.x=Math.PI;head.add(f);
    const fl=mesh(new THREE.CylinderGeometry(.015,.01,.18,3),pinkM,s*.08,-.32,0);fl.rotation.z=s*.2;rig.add(fl);
  });
  /* each wing: an inner and an outer membrane panel, hinged at the shoulder and the wrist */
  const panel=(s,len,wid)=>{const sh=new THREE.Shape();sh.moveTo(0,.06);sh.lineTo(s*len,.12);sh.lineTo(s*len*.85,-wid*.5);sh.lineTo(s*len*.45,-wid*.25);sh.lineTo(s*len*.2,-wid*.6);sh.lineTo(0,-wid*.3);sh.lineTo(0,.06);return new THREE.ShapeGeometry(sh)};
  const wings=[-1,1].map(s=>{const sh=new THREE.Group();sh.position.set(s*.22,.12,0);rig.add(sh);sh.add(mesh(panel(s,.55,.5),skinM));
    const wr=new THREE.Group();wr.position.set(s*.55,.1,0);sh.add(wr);wr.add(mesh(panel(s,.55,.55),skinM));
    sh.add(mesh(new THREE.BoxGeometry(.55,.03,.03),furM,s*.27,.1,0));wr.add(mesh(new THREE.BoxGeometry(.5,.025,.025),furM,s*.25,.11,0));
    return {sh,wr,s}});
  o.add(blob(.8));
  return {o,rig,head,jaw,wings,mats:[furM,skinM],hy:1.6,barY:2.4,r:.45};
}
function animBat(g,dt){
  const t=g.t,m=g.mode,mt=g.mt;
  let y=1.6+Math.sin(t*4)*.12,flap=Math.sin(t*22)*.75,rx=0,rz=Math.sin(t*1.7)*.12,jaw=0;
  g.head.rotation.set(0,0,0);
  if(m==='windup'){const k=Math.min(1,mt/.7);y=1.6+k*.6;flap=-.25+Math.sin(mt*60)*.12;jaw=.6*k;g.head.rotation.x=-.4*k}
  else if(m==='cast'){y=2.2-Math.min(1,mt/.6)*.6;flap=-.4+Math.sin(mt*70)*.2;jaw=.75;g.head.rotation.x=-.4;g.rig.position.x=Math.sin(mt*80)*.04}
  else if(g.walking){flap=Math.sin(t*30)*.9;rx=.35}
  else{
    /* idle: flutter, and every few seconds a quick loop-the-loop, then a nervous look around */
    const C=6.5,ph=(t+g.seed)%C;
    if(ph<.8){const k=ph/.8;rx=-k*TAU;y+=Math.sin(k*Math.PI)*.5;flap=Math.sin(t*34)*.9}
    else if(ph<2){g.head.rotation.y=Math.sin((ph-.8)*9)*.6}
  }
  g.rig.position.y=y;g.rig.rotation.set(rx,0,rz);g.jaw.rotation.x=jaw;
  g.wings.forEach(w=>{w.sh.rotation.z=w.s*flap;w.wr.rotation.z=w.s*flap*.7})
}

/* ---------- Burrow Mole: velvety, a pink star nose, shovel claws; tunnels under you and bursts up ---------- */
function buildMole(){
  const o=new THREE.Group(),rig=new THREE.Group();o.add(rig);rig.position.y=.5;
  const furM=lam(0x5a4a44),bellyM=lam(0x8a786c),pinkM=lam(0xf08aa8),clawM=lam(0xf4e6d8),eyeM=basic(0x0a0a0a);
  const body=mesh(flat(new THREE.IcosahedronGeometry(.5,1)),furM);body.scale.set(1,.8,1.25);rig.add(body);
  const belly=mesh(flat(new THREE.IcosahedronGeometry(.4,0)),bellyM,0,-.14,.1);belly.scale.set(1,.6,1.2);rig.add(belly);
  const head=new THREE.Group();head.position.set(0,.08,.6);rig.add(head);
  const snout=mesh(flat(new THREE.ConeGeometry(.24,.5,6)),furM,0,0,.18);snout.rotation.x=Math.PI/2;head.add(snout);
  const star=new THREE.Group();star.position.set(0,0,.44);head.add(star);
  star.add(mesh(flat(new THREE.IcosahedronGeometry(.07,0)),pinkM));
  for(let i=0;i<10;i++){const a=i/10*TAU,c=mesh(new THREE.ConeGeometry(.03,.12,3),pinkM,Math.cos(a)*.07,Math.sin(a)*.07,0);c.rotation.z=a-Math.PI/2;star.add(c)}
  const eyes=[-1,1].map(s=>{const e=mesh(new THREE.BoxGeometry(.05,.03,.03),eyeM,s*.13,.12,.05);head.add(e);return e});
  /* front paws: big flat shovels with three claws, held out to the sides */
  const paws=[-1,1].map(s=>{const p=new THREE.Group();p.position.set(s*.42,-.12,.38);rig.add(p);
    const pad=mesh(flat(new THREE.BoxGeometry(.32,.08,.3)),pinkM,s*.08,0,.05);pad.rotation.z=s*.5;p.add(pad);
    for(let i=0;i<3;i++){const c=mesh(flat(new THREE.ConeGeometry(.04,.2,3)),clawM,s*.12+(i-1)*.06*s,-.02,.24);c.rotation.x=Math.PI/2;p.add(c)}
    return p});
  [-1,1].forEach(s=>{const f=mesh(flat(new THREE.BoxGeometry(.14,.06,.2)),pinkM,s*.3,-.36,-.45);rig.add(f)});
  rig.add(mesh(new THREE.CylinderGeometry(.03,.01,.22,3),pinkM,0,-.05,-.68)).rotation.x=-1.2;
  o.add(blob(1));
  return {o,rig,head,star,eyes,paws,mats:[furM,bellyM],hy:.5,barY:1.35,r:.6};
}
function animMole(g,dt){
  const t=g.t,m=g.mode,mt=g.mt;
  let y=.5,rx=0,dig=0;g.head.rotation.set(0,0,0);g.star.rotation.z=Math.sin(t*14)*.25;g.star.scale.setScalar(1+Math.sin(t*9)*.08);
  g.eyes.forEach(e=>e.scale.y=1);
  if(m==='dive'){const k=Math.min(1,mt/.5);y=.5-k*1.6;rx=k*.9;dig=Math.sin(mt*30)}
  else if(m==='under'){y=-1.4}
  else if(m==='erupt'){y=mt<.3?-1.1+mt/.3*1.9:Math.max(.5,.8-(mt-.3)*1.5);rx=-.5*(1-Math.min(1,mt/.6));g.paws.forEach(p=>p.rotation.x=-1.2*(1-Math.min(1,mt/.6)))}
  else if(g.walking){dig=Math.sin(t*20);y=.5+Math.abs(Math.sin(t*10))*.05}
  else{
    /* idle: sniff the air, squint, scratch the dirt with alternating claws */
    const C=7,ph=(t+g.seed)%C;
    if(ph<2.2){g.head.rotation.x=-.25+Math.sin(ph*10)*.08;g.head.rotation.y=Math.sin(ph*2.5)*.4;g.star.rotation.z=Math.sin(t*28)*.4}
    else if(ph<2.8){g.eyes.forEach(e=>e.scale.y=.2)}
    else if(ph<5){dig=Math.sin((ph-2.8)*16);rx=.15;if(Math.random()<dt*10)puff(g.pos.clone().add(new V(rnd(-.3,.3),.1,0)).addScaledVector(new V(Math.sin(g.face),0,Math.cos(g.face)),.7),0x6b5a48,{n:1,spd:.8,up:1.5,life:.4,size:.07})}
  }
  if(m!=='dive'&&m!=='under'&&m!=='erupt')g.paws.forEach((p,i)=>p.rotation.x=dig*(i?1:-1)*.6);
  g.rig.position.y=y;g.rig.rotation.x=rx;g.o.children.forEach(c=>{if(c!==g.rig)c.visible=y>-.2});
}

/* ---------- Goblin: green, all ears and nose, a sack of rocks; lobs three at once ---------- */
function buildGoblin(){
  const o=new THREE.Group(),rig=new THREE.Group();o.add(rig);
  const skinM=lam(0x6aa83a),tunicM=lam(0x7a5a34),beltM=lam(0x3a2a1a),eyeM=basic(0xffe14d),pupM=basic(0x111111),toothM=basic(0xf4f0d0),rockM=lam(0x8a8178,stoneT),sackM=lam(0xb39a6c);
  const hips=new THREE.Group();hips.position.y=.5;rig.add(hips);
  const legs=[-1,1].map(s=>{const l=new THREE.Group();l.position.set(s*.13,0,0);hips.add(l);l.add(mesh(flat(new THREE.BoxGeometry(.12,.42,.12)),skinM,0,-.21,0));l.add(mesh(flat(new THREE.BoxGeometry(.16,.08,.26)),beltM,0,-.44,.05));return l});
  const torso=new THREE.Group();torso.position.y=.05;hips.add(torso);
  const tun=mesh(flat(new THREE.CylinderGeometry(.24,.3,.55,6)),tunicM,0,.27,0);torso.add(tun);
  torso.add(mesh(flat(new THREE.CylinderGeometry(.27,.27,.07,6)),beltM,0,.08,0));
  const head=new THREE.Group();head.position.set(0,.72,.02);torso.add(head);
  const sk=mesh(flat(new THREE.IcosahedronGeometry(.27,0)),skinM);sk.scale.set(1.1,.95,1);head.add(sk);
  const nose=mesh(flat(new THREE.ConeGeometry(.06,.3,4)),skinM,0,-.02,.3);nose.rotation.x=Math.PI/2+.25;head.add(nose);
  head.add(mesh(new THREE.BoxGeometry(.24,.04,.04),basic(0x2a1010),0,-.13,.22));
  [-.08,-.02,.04,.1].forEach((x,i)=>head.add(mesh(new THREE.BoxGeometry(.03,.04,.02),toothM,x,-.11+(i%2)*.01,.24)));
  [-1,1].forEach(s=>{const ear=mesh(flat(new THREE.ConeGeometry(.08,.48,4)),skinM,s*.32,.08,-.02);ear.rotation.z=-s*(Math.PI/2-.35);head.add(ear);
    head.add(mesh(flat(new THREE.OctahedronGeometry(.055,0)),eyeM,s*.1,.07,.2));head.add(mesh(new THREE.BoxGeometry(.03,.03,.02),pupM,s*.1,.07,.25))});
  const arm=(s)=>{const a=new THREE.Group();a.position.set(s*.3,.45,0);torso.add(a);a.add(mesh(flat(new THREE.BoxGeometry(.1,.4,.1)),skinM,0,-.2,0));
    const hand=new THREE.Group();hand.position.y=-.42;a.add(hand);hand.add(mesh(flat(new THREE.IcosahedronGeometry(.07,0)),skinM));return {a,hand}};
  const R=arm(1),L=arm(-1);L.a.rotation.z=-.25;
  const sack=mesh(flat(new THREE.IcosahedronGeometry(.2,0)),sackM,0,-.18,0);sack.scale.set(1,1.2,.9);L.hand.add(sack);
  const rock=mesh(flat(new THREE.IcosahedronGeometry(.09,0)),rockM,0,-.06,.04);R.hand.add(rock);
  o.add(blob(.8));
  return {o,rig,hips,torso,head,legs,R,L,rock,mats:[skinM,tunicM],hy:0,barY:1.75,r:.45};
}
function animGoblin(g,dt){
  const t=g.t,m=g.mode,mt=g.mt;
  let lean=0,ra=-.2,rz=.25,hop=0;g.head.rotation.set(0,0,0);g.rock.position.y=-.06;g.rock.visible=true;
  g.legs.forEach(l=>l.rotation.x=0);
  if(m==='windup'){const k=Math.min(1,mt/.8);lean=-.3*k;ra=-2.6*k;rz=.4;hop=Math.abs(Math.sin(mt*14))*.06;g.head.rotation.z=Math.sin(mt*20)*.12}
  else if(m==='throw'){const k=Math.min(1,mt/.18);lean=-.3+.6*k;ra=-2.6+2.8*k;g.rock.visible=false}
  else if(g.walking){g.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*16+i*Math.PI)*.7);hop=Math.abs(Math.sin(t*16))*.07;ra=Math.sin(t*16)*.5}
  else{
    /* idle: toss a rock up and catch it, cackle, look around; scratch an ear now and then */
    const C=6,ph=(t+g.seed)%C;
    if(ph<1.6){const q=(ph%.8)/.8;ra=-.9;g.rock.position.y=-.06+Math.sin(q*Math.PI)*.55;g.head.rotation.x=-.2*Math.sin(q*Math.PI)}
    else if(ph<2.6){hop=Math.abs(Math.sin(ph*22))*.05;g.head.rotation.z=Math.sin(ph*22)*.12}
    else if(ph<4){g.head.rotation.y=Math.sin((ph-2.6)*4)*.6}
    else if(ph<5){ra=-2.4;rz=1;g.head.rotation.z=-.2}
  }
  g.torso.rotation.x=lean;g.R.a.rotation.x=ra;g.R.a.rotation.z=rz;g.rig.position.y=hop;
}

Object.assign(TYPES,{
  bat:{name:'Cave Bat',hp:30,dmg:[6,9],move:0,atk:'bat',range:99,build:buildBat,anim:animBat},
  mole:{name:'Burrow Mole',hp:50,dmg:[9,13],move:0,atk:'mole',range:99,build:buildMole,anim:animMole},
  goblin:{name:'Goblin',hp:45,dmg:[5,8],move:6,ranged:1,atk:'goblin',build:buildGoblin,anim:animGoblin}
});

/* a red ground circle of our own (the shared one only does one spot at a time) */
function redCircle(c,R,wu){const g=danger.clone(true);g.children.forEach(ch=>ch.material=ch.material.clone());g.position.set(c.x,.08,c.z);g.scale.setScalar(R);g.visible=true;scene.add(g);
  const fill=g.children[1];area({pos:c.clone(),r:0,life:wu,every:99,onUpdate:a=>{fill.scale.setScalar(Math.max(.02,Math.min(1,a.t/wu)));g.children[0].material.opacity=.65+Math.sin(a.t*25)*.35}});return g}

Object.assign(ATTACK,{
  bat(g){
    /* flits to about 3 away, then screeches: a ring of sound hurts from 1.9 to 4.6 out. Duck in close or get clear */
    const back=g.pos.clone().sub(P.pos).setY(0);if(back.lengthSq()<.01)back.set(0,0,1);back.setLength(3.1);
    g.from.copy(g.pos);g.to.copy(P.pos).setY(0).add(back);g.moveT=g.moveD=.35;
    later(.4,()=>{
      if(!okG(g))return nextEnemy();
      const c=g.pos.clone().setY(0),K=.85,rin=RIN*K,rout=ROUT*K,wu=1.1;
      startDodge(c,1,wu,`<b>${g.T.name}</b> sucks in a breath… get inside its ring or clear of it!`);danger.visible=false;
      dRing.position.set(c.x,.08,c.z);dRing.scale.setScalar(K);dRing.visible=true;setMode(g,'windup');sfx('windup');
      later(wu,()=>{
        if(!okG(g)){dRing.scale.setScalar(1);endDodge();return nextEnemy()}
        setMode(g,'cast');sfx('zap');sfx('whoosh');B.shake=.2;
        for(let i=0;i<3;i++)later(i*.08,()=>{const ring=mesh(new THREE.RingGeometry(.9,1,32).rotateX(-Math.PI/2),basic(0xffb0d0,{transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,side:DS}));
          area({pos:c.clone().setY(1.2),r:0,life:.45,every:99,obj:ring,onUpdate:a=>{const s=rin+(rout-rin+.4)*a.t/.45;ring.scale.setScalar(s);ring.material.opacity=.7*(1-a.t/.45)}})});
        const d=P.pos.clone().setY(0).distanceTo(c);
        if(B.state==='enemy'){if(d>rin-.3&&d<rout+.35){const dm=Math.round(rnd(...g.T.dmg));P.hp=Math.max(0,P.hp-dm);P.hurt=.25;floatText(dm,P.pos,'#ff5a5a');sfx('hit');burst(P.pos.clone().setY(1),0xff5a5a,8,3)}else{floatText('Dodged!',P.pos,'#9cffb0');sfx('pick')}}
        later(.6,()=>{dRing.scale.setScalar(1);endDodge();setMode(g,null);nextEnemy()});
      });
    });
  },
  mole(g){
    /* dives, tunnels toward you (the red circle follows you), then bursts up under the circle */
    const R=1.5,dive=.5,track=1.5,lock=.5;
    setMode(g,'dive');sfx('crumble');burst(g.pos.clone().setY(.2),0x6b5a48,14,3,.12);
    let c=P.pos.clone().setY(0);
    later(dive,()=>{
      if(!okG(g))return nextEnemy();
      setMode(g,'under');
      startDodge(c,R,track+lock,`<b>${g.T.name}</b> tunnels toward you… the circle follows until it stops!`);
      const start=g.pos.clone();const mound=mesh(flat(new THREE.IcosahedronGeometry(.45,0)),lam(0x6b5a48));mound.scale.set(1,.35,1);
      area({pos:start.clone(),r:0,life:track,every:99,obj:mound,onUpdate:a=>{
        if(B.state!=='enemy')return;
        c=P.pos.clone().setY(0);if(CAVE.on)caveCollide(c,.1);B.dz.c=c;danger.position.set(c.x,.08,c.z);
        const k=Math.min(1,a.t/track);a.pos.lerpVectors(start,c,k*.92);a.pos.y=.05;mound.rotation.y+=.2;
        if(Math.random()<.6)puff(a.pos.clone().setY(.15),0x6b5a48,{n:1,spd:.6,up:1.2,life:.4,size:.08});if(Math.random()<.1)sfx('crumble')}});
      later(track,()=>{
        if(!okG(g)){endDodge();return nextEnemy()}
        banner(`<b>${g.T.name}</b> stops… get out of the circle!`);sfx('windup');
        later(lock,()=>{
          if(!okG(g)){endDodge();return nextEnemy()}
          g.pos.copy(c);setMode(g,'erupt');sfx('thud');B.shake=.25;
          burst(c.clone().setY(.3),0x6b5a48,22,4.5,.14);for(let i=0;i<8;i++){const a=i/8*TAU;puff(c.clone().add(new V(Math.cos(a)*.8,.2,Math.sin(a)*.8)),0x8a786c,{n:1,spd:1.5,up:2.5,life:.6,size:.16})}
          endDodge();hitPlayer(c,R,g.T.dmg);
          /* don't stay on top of the wizard */
          const away=P.pos.clone().sub(g.pos).setY(0);if(away.length()<g.r+.6){away.lengthSq()<.01?away.set(0,0,1):0;P.pos.copy(g.pos).addScaledVector(away.normalize(),g.r+.65)}
          later(.9,()=>{setMode(g,null);nextEnemy()});
        });
      });
    });
  },
  goblin(g){
    /* winds up, then lobs three rocks at once: one at you, two beside you. Find the gap */
    const R=1.2,wu=.85,fl=.55,c0=P.pos.clone().setY(0);
    const f=c0.clone().sub(g.pos).setY(0).normalize(),sd=new V(f.z,0,-f.x),off=rnd(2,2.4),tw=rnd(-.6,.6);
    const spots=[c0.clone().addScaledVector(sd,tw*.5),c0.clone().addScaledVector(sd,off+tw*.5).addScaledVector(f,rnd(-.6,.6)),c0.clone().addScaledVector(sd,-off+tw*.5).addScaledVector(f,rnd(-.6,.6))];
    startDodge(c0,R,wu+fl,`<b>${g.T.name}</b> grabs three rocks… find the gap between the circles!`);danger.visible=false;
    const circles=spots.map(c=>redCircle(c,R,wu+fl));
    setMode(g,'windup');sfx('windup');
    later(wu,()=>{
      if(!okG(g)){circles.forEach(c=>scene.remove(c));endDodge();return nextEnemy()}
      setMode(g,'throw');sfx('whoosh');
      const from=g.pos.clone().setY(1.5);
      spots.forEach((c,i)=>{const r=mesh(flat(new THREE.IcosahedronGeometry(.16,0)),lam(0x8a8178,stoneT));
        area({pos:from.clone(),r:0,life:fl,every:99,obj:r,onUpdate:a=>{const k=Math.min(1,a.t/fl);a.pos.lerpVectors(from,c,k);a.pos.y=from.y*(1-k)+Math.sin(k*Math.PI)*(2+i*.3);r.rotation.x+=.3;r.rotation.z+=.2}})});
      later(fl,()=>{
        circles.forEach(c=>scene.remove(c));B.shake=.2;sfx('slam');
        spots.forEach(c=>burst(c.clone().setY(.2),0x8a8178,10,3,.1));
        if(B.state==='enemy'){const hit=spots.some(c=>P.pos.clone().setY(0).distanceTo(c)<R+.35);
          if(hit){const d=Math.round(rnd(...g.T.dmg));P.hp=Math.max(0,P.hp-d);P.hurt=.25;floatText(d,P.pos,'#ff5a5a');sfx('hit');burst(P.pos.clone().setY(1),0xff5a5a,8,3)}
          else{floatText('Dodged!',P.pos,'#9cffb0');sfx('pick')}}
        endDodge();later(.7,()=>{setMode(g,null);nextEnemy()});
      });
    });
  }
});
