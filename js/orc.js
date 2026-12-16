// Orc Brute: a pot-bellied orc with a huge spiked club. Idle: pounds the club's head on the ground in
// front of him, then throws his head back and roars (sfx 'roar'). Attacks live in js/orc-attacks.js.
function makeClub(){
  const club=new THREE.Group(),wood=lam(0x7a5230),woodD=lam(0x5a3a1e),iron=lam(0x75787f),wrap=lam(0x4a2e1a);
  club.add(fm(new THREE.CylinderGeometry(.06,.07,.5,5).translate(0,-.15,0),wrap,0,0,0));
  club.add(fm(new THREE.CylinderGeometry(.075,.075,.06,5),woodD,0,.12,0));
  /* the thick end tapers out away from the hand; its top is what he pounds into the ground */
  club.add(fm(new THREE.CylinderGeometry(.11,.27,1.15,7).translate(0,-.98,0),wood,0,0,0));
  club.add(fm(new THREE.CylinderGeometry(.27,.22,.14,7),woodD,0,-1.62,0));
  [[.24,-1.0,.6],[-.2,-1.3,2.4],[.05,-.75,4.1],[-.06,-1.45,.2]].forEach(([x,y,a])=>{const k=fm(new THREE.IcosahedronGeometry(.08,0),woodD,Math.sin(a)*x*1.1,y,Math.cos(a)*Math.abs(x)*1.1);club.add(k)});
  for(let r=0;r<2;r++)for(let i=0;i<6;i++){const a=i/6*TAU+r*.5,y=-1.25-r*.25,rad=.21+r*.04;
    const sp=fm(new THREE.ConeGeometry(.045,.16,4),iron,Math.sin(a)*rad,y,Math.cos(a)*rad);sp.rotation.set(Math.cos(a)*Math.PI/2,0,-Math.sin(a)*Math.PI/2);club.add(sp)}
  club.add(fm(new THREE.CylinderGeometry(.18,.18,.05,7),iron,0,-1.55,0));
  const tip=new THREE.Object3D();tip.position.y=-1.68;club.add(tip);club.userData.tip=tip;
  return club;
}
function buildOrc(){
  const o=new THREE.Group(),rig=new THREE.Group();o.add(rig);
  const skin=lam(0x6f9a3c),skinD=lam(0x557a2c),belly=lam(0x86ab52),pants=lam(0x6b4a2a),pantsD=lam(0x4e341c),
    rope=lam(0xb89a5e),boot=lam(0x3a2616),tusk=lam(0xf2ead2),hair=lam(0x1d1a16),mouth=lam(0x4a0f14),iron=lam(0x75787f),
    eyeM=basic(0xffd23a),pupM=basic(0x2a0606);
  const hips=new THREE.Group();hips.position.y=.92;rig.add(hips);
  hips.add(fm(new THREE.CylinderGeometry(.46,.42,.36,7),pants,0,0,0));
  /* rope belt slung under the belly, with a knot and a flap of hide */
  const bl=fm(new THREE.TorusGeometry(.47,.045,4,10).rotateX(Math.PI/2),rope,0,.13,0);bl.rotation.x=-.18;hips.add(bl);
  hips.add(fm(new THREE.OctahedronGeometry(.08,0),rope,.16,.12,.46));
  hips.add(fm(new THREE.BoxGeometry(.3,.38,.05),pantsD,0,-.12,.45));
  /* short, bowed, stumpy legs */
  const legs=[];
  [-1,1].forEach(s=>{const th=new THREE.Group();th.position.set(s*.25,-.08,0);th.rotation.z=s*.12;hips.add(th);
    th.add(fm(new THREE.CylinderGeometry(.22,.17,.44,6).translate(0,-.22,0),pants,0,0,0));
    const kn=new THREE.Group();kn.position.y=-.42;th.add(kn);
    kn.add(fm(new THREE.CylinderGeometry(.17,.13,.32,6).translate(0,-.16,0),skin,0,0,0));
    kn.add(fm(new THREE.CylinderGeometry(.15,.15,.12,6),boot,0,-.33,0));
    kn.add(fm(new THREE.BoxGeometry(.3,.15,.42),boot,0,-.4,.07));
    kn.add(fm(new THREE.CylinderGeometry(.18,.18,.05,6),pantsD,0,-.27,0));
    th.userData.kn=kn;legs.push(th)});
  const torso=new THREE.Group();torso.position.y=.14;hips.add(torso);
  /* the beer belly: big, round, hanging over the belt, with a navel and a few hairs */
  const bellyG=new THREE.Group();bellyG.position.set(0,.36,.14);torso.add(bellyG);
  const bm=fm(new THREE.IcosahedronGeometry(.62,1),belly,0,0,0);bm.scale.set(1,.92,.92);bellyG.add(bm);
  bellyG.add(fm(new THREE.CylinderGeometry(.05,.04,.03,5).rotateX(Math.PI/2),skinD,0,-.06,.58));
  for(let i=0;i<5;i++){const h=fm(new THREE.BoxGeometry(.012,.07,.012),hair,(i-2)*.06,.18+Math.abs(i-2)*-.03,.55-Math.abs(i-2)*.03);h.rotation.z=(i-2)*.3;bellyG.add(h)}
  /* barrel chest, huge hunched shoulders */
  const chest=fm(new THREE.CylinderGeometry(.66,.5,.6,7),skin,0,.82,-.04);chest.scale.z=.78;torso.add(chest);
  [-1,1].forEach(s=>{const pc=fm(new THREE.BoxGeometry(.34,.2,.1),skin,s*.2,.88,.36);pc.rotation.set(-.2,s*.2,0);torso.add(pc)});
  const hump=fm(new THREE.IcosahedronGeometry(.4,0),skinD,0,1.08,-.2);hump.scale.set(1.5,.7,1);torso.add(hump);
  const strap=fm(new THREE.BoxGeometry(.1,1.05,.05),pantsD,0,.82,.4);strap.rotation.z=-.7;torso.add(strap);
  torso.add(fm(new THREE.TorusGeometry(.06,.02,4,6),iron,-.16,.95,.44));
  /* head: low and forward, heavy brow, underbite with big tusks, pointed ears, hinged jaw for roaring */
  const neck=new THREE.Group();neck.position.set(0,1.08,.2);torso.add(neck);
  const head=new THREE.Group();head.position.set(0,.12,.04);neck.add(head);
  head.add(fm(new THREE.CylinderGeometry(.22,.25,.32,6),skin,0,.08,0));
  head.add(fm(new THREE.BoxGeometry(.46,.09,.14),skinD,0,.17,.17));
  head.add(fm(new THREE.ConeGeometry(.07,.13,4).rotateX(Math.PI/2),skinD,0,.06,.27));
  [-1,1].forEach(s=>{head.add(fm(new THREE.BoxGeometry(.08,.04,.02),eyeM,s*.1,.11,.235));head.add(fm(new THREE.BoxGeometry(.03,.04,.02),pupM,s*.1,.11,.245));
    const ear=fm(new THREE.ConeGeometry(.08,.34,4),skin,s*.3,.12,-.02);ear.rotation.set(0,0,-s*1.25);ear.scale.z=.45;head.add(ear)});
  for(let i=0;i<5;i++){const m=fm(new THREE.ConeGeometry(.05,.18,4),hair,0,.28,.12-i*.09);m.rotation.x=-.3-i*.15;head.add(m)}
  head.add(fm(new THREE.BoxGeometry(.3,.1,.16),mouth,0,-.05,.1));
  [-.06,.06].forEach(x=>head.add(fm(new THREE.BoxGeometry(.04,.05,.03),tusk,x,-.03,.2)));
  const jaw=new THREE.Group();jaw.position.set(0,-.06,-.08);head.add(jaw);
  const jm=fm(new THREE.BoxGeometry(.44,.16,.36),skin,0,-.06,.17);jaw.add(jm);
  jaw.add(fm(new THREE.BoxGeometry(.32,.03,.2),mouth,0,.03,.2));
  [-1,1].forEach(s=>{const tk=fm(new THREE.ConeGeometry(.045,.2,4),tusk,s*.15,.1,.3);tk.rotation.set(-.15,0,s*.25);jaw.add(tk)});
  [-.05,.05].forEach(x=>jaw.add(fm(new THREE.BoxGeometry(.035,.04,.03),tusk,x,.05,.34)));
  /* long, thick arms with big fists */
  const arms=[];
  [-1,1].forEach(s=>{const sh=new THREE.Group();sh.position.set(s*.68,1.0,0);torso.add(sh);
    const dl=fm(new THREE.IcosahedronGeometry(.25,0),skin,s*.02,.02,0);sh.add(dl);
    sh.add(fm(new THREE.CylinderGeometry(.17,.14,.5,6).translate(0,-.25,0),skin,0,0,0));
    const el=new THREE.Group();el.position.y=-.5;sh.add(el);
    el.add(fm(new THREE.CylinderGeometry(.16,.12,.44,6).translate(0,-.22,0),skin,0,0,0));
    el.add(fm(new THREE.CylinderGeometry(.14,.14,.1,6),pantsD,0,-.34,0));
    el.add(fm(new THREE.BoxGeometry(.24,.22,.24),skinD,0,-.5,0));
    sh.userData={el};arms.push(sh)});
  const club=makeClub();club.position.y=-.5;arms[0].userData.el.add(club);
  o.add(blob(2.2));
  return {o,rig,hips,torso,head,neck,jaw,belly:bellyG,arms,legs,club,mats:[skin,pants,belly,skinD],hy:1.4,barY:3.0,r:.85};
}
/* idle beat: P seconds per loop; four pounds, then a roar, then a short breather */
/* idle timeline (seconds): raise club, slam, hold, roar, then a long belly scratch until the loop restarts */
const ORC_IDLE={up:.53,hit:.76,hold:1.25,roar:[1.6,3.35],rest:3.8,P:10.3};
function animOrc(g,dt){
  const t=g.t,m=g.mode,mt=g.mt,A=g.arms,L=g.legs;
  const br=Math.sin(t*2.4);
  g.rig.position.set(0,0,0);g.rig.rotation.set(0,0,0);g.hips.position.y=.92;g.torso.rotation.set(0,0,0);g.neck.rotation.set(0,0,0);g.head.rotation.set(0,0,0);
  const pose={a0:[-.25,0,-.25],e0:[-.45,0,0],a1:[-.12,0,.3],e1:[-.35,0,0],h:0,lean:0,dip:0,l0:[0,0,0],k0:0,l1:[0,0,0],k1:0,look:0,jaw:.08,tw:0};
  g.jig=Math.max(0,(g.jig||0)-dt*2.5);
  /* one overhead pound/chop of the club, k: 0 = raised over his head, 1 = club head on the ground */
  const chop=(k,sd=0)=>{pose.a0=[lp(-2.75,-.95,k),0,lp(-.05,.18,k)];pose.a1=[lp(-2.65,-.92,k),0,lp(.05,-.3,k)];pose.e0=[lp(-.35,-.15,k),0,0];pose.e1=[lp(-.45,-.2,k),0,0];
    pose.h=lp(.1,-.15,k);pose.lean=lp(-.22,.42,k);pose.dip=lp(0,.16,k);pose.k0=pose.k1=lp(.05,.45,k);pose.l0=[lp(0,-.35,k),0,0];pose.l1=[lp(0,.1,k),0,0];pose.tw=sd*lp(.55,-.4,k)};
  /* idle pound: both hands on the handle; the club starts cocked up and back over his shoulder, then he brings it down in front of him */
  const pound=k=>{chop(k);pose.a0=[lp(-1.08,-.98,k),lp(.32,-.1,k),lp(.71,.42,k)];pose.e0=[lp(-1.7,-.17,k),0,0];
    pose.a1=[lp(-3.04,-.38,k),lp(-.34,.35,k),lp(-1.15,-1.05,k)];pose.e1=[lp(0,-.23,k),0,0];
    pose.h=lp(-.66,-.13,k);pose.hz=lp(.71,-.88,k);pose.ty=lp(-.09,.37,k);pose.lean=lp(-.08,.42,k)};
  const roarPose=k=>{pose.a0=[lp(-.25,-2.55,k),0,lp(-.25,-.55,k)];pose.e0=[lp(-.45,-.5,k),0,0];pose.h=lp(0,.25,k);
    pose.a1=[lp(-.12,-.55,k),0,lp(.3,1.25,k)];pose.e1=[lp(-.35,-1.6,k),0,0];pose.lean=-.38*k;pose.look=-.55*k;pose.jaw=lp(.08,.85,k);pose.dip=.1*k;pose.k0=pose.k1=.2*k};
  const ring=(c,n=1)=>{for(let i=0;i<14*n;i++){const a=rnd(0,TAU),r=rnd(.1,.7*n);puff(c.clone().add(new V(Math.cos(a)*r,.12,Math.sin(a)*r)),i%3?0xb8a27a:0x6b5a44,{n:1,spd:.8,up:1.8,life:.6,size:.13})}};
  if(g.walking&&!m){const w=t*9;pose.l0=[Math.sin(w)*.55,0,0];pose.l1=[-Math.sin(w)*.55,0,0];pose.k0=Math.max(0,Math.sin(w+1.4))*.7;pose.k1=Math.max(0,-Math.sin(w+1.4))*.7;
    pose.a1=[Math.sin(w)*.45,0,.3];pose.dip=Math.abs(Math.cos(w))*.07;g.rig.rotation.z=Math.sin(w)*.07;g.jig=Math.max(g.jig,.35)}
  else if(!m){
    /* idle: one big pound of the club, a ROAR, then a long, lazy belly scratch */
    const I=ORC_IDLE,p=(t+g.seed)%I.P,pv=g.lastP??p;g.lastP=p;
    const crossed=th=>pv===p?false:pv<p?(pv<th&&p>=th):(th>pv||p>=th);
    const base=JSON.stringify(pose),make=f=>{const sv=JSON.stringify(pose);Object.assign(pose,JSON.parse(base));f();const r=JSON.parse(JSON.stringify(pose));Object.assign(pose,JSON.parse(sv));return r};
    const mix=(A,B,k)=>{for(const key in B)pose[key]=Array.isArray(B[key])?B[key].map((v,i)=>lp(A[key]?.[i]??0,v,k)):lp(A[key]??0,B[key],k)};
    const stand=JSON.parse(base),up=make(()=>{pound(0);pose.jaw=.3}),hit=make(()=>{pound(1);pose.jaw=.45;pose.look=.25}),roarP=make(()=>roarPose(1));
    const scratch=q=>{const w=Math.sin(q*13),sigh=Math.max(0,Math.sin(q*.9));
      pose.a1=[-.62+w*.1,0,-.12];pose.e1=[-1.15,0,w*.28];pose.look=.18+.06*Math.sin(q*.7);pose.jaw=.12+.1*sigh;pose.dip=.02*Math.sin(q*2.2);
      pose.lean=-.06*sigh;if(p>=I.roar[1]){g.head.rotation.z=Math.sin(q*.6)*.12;if(Math.abs(w)>.97)g.jig=Math.max(g.jig,.25)}};
    const sc=make(()=>scratch(p-I.rest));
    if(p<I.up)mix(stand,up,ez(p/I.up));
    else if(p<I.hit)mix(up,hit,ez((p-I.up)/(I.hit-I.up)));
    else if(p<I.hold){mix(hit,hit,1);if(p<I.hit+.12)g.rig.position.x=Math.sin(t*70)*.02}
    else if(p<I.roar[0])mix(hit,roarP,ez((p-I.hold)/(I.roar[0]-I.hold)));
    else if(p<I.roar[1]){mix(roarP,roarP,1);g.head.rotation.y=Math.sin(t*38)*.09;g.head.rotation.z=Math.sin(t*23)*.06;pose.jaw+=Math.sin(t*45)*.05;g.jig=Math.max(g.jig,.5);
      if(Math.random()<dt*14){const c=new V();g.head.getWorldPosition(c);c.add(new V(Math.sin(g.face),.05,Math.cos(g.face)).multiplyScalar(.35));puff(c,0xe8f4e0,{n:1,spd:1.4,g:-.5,life:.4,size:.06})}}
    else if(p<I.rest)mix(roarP,sc,ez((p-I.roar[1])/(I.rest-I.roar[1])));
    else mix(sc,stand,ez((p-(I.P-.5))/.5));
    if(crossed(I.hit)){const c=new V();g.club.userData.tip.getWorldPosition(c);c.y=.05;ring(c);sfx('thud');g.jig=1}
    if(crossed(I.roar[0]-.1))sfx('roar');
  }
  /* attacks (see js/orc-attacks.js) */
  else if(m==='smashUp'){const k=ez(mt/.6);chop(1-k);pose.a0[0]=lp(-.25,-2.95,k);pose.a1[0]=lp(-.12,-2.85,k);pose.lean=-.3*k;pose.jaw=.25+.45*k;pose.look=-.3*k;
    if(mt>.65){g.rig.position.x=Math.sin(t*60)*.03;pose.jaw+=Math.sin(t*40)*.06}}
  else if(m==='smash'){chop(ez(mt/.13));pose.jaw=.6}
  else if(m==='smashEnd'){chop(1-ez((mt-.5)/.4)*.25);pose.jaw=.3;if(mt>.5){const k=ez((mt-.5)/.4);pose.lean=lp(.42,0,k);pose.a0=[lp(-.95,-.25,k),0,lp(.18,-.25,k)];pose.a1=[lp(-.92,-.12,k),0,lp(-.3,.3,k)];pose.h=lp(-.15,0,k);pose.dip=lp(.16,0,k)}}
  else if(m==='bellyUp'){/* crouch and slap the belly with both hands */const k=ez(mt/.3),slap=Math.max(0,Math.sin(mt*13));
    pose.dip=.25*k;pose.k0=pose.k1=.6*k;pose.l0=[-.35*k,0,0];pose.l1=[-.35*k,0,0];pose.lean=.15*k;pose.jaw=.3+.3*slap;
    pose.a0=[-.35-.5*slap*k,0,-.25];pose.e0=[-.5,0,0];pose.h=.9;pose.a1=[lp(-.12,-.75,k)+.3*slap,0,lp(.3,-.25,k)];pose.e1=[lp(-.35,-1.3,k),0,0];if(slap>.95)g.jig=1}
  else if(m==='bellyAir'){const k=Math.min(1,mt/g.airT),arc=Math.sin(k*Math.PI);g.rig.position.y=arc*1.6;g.rig.rotation.x=lp(-.2,1.25,ez(k));
    pose.a0=[-2.6,0,-.7];pose.a1=[-2.6,0,.7];pose.e0=pose.e1=[0,0,0];pose.h=.2;pose.l0=pose.l1=[.5*k,0,0];pose.k0=pose.k1=.6;pose.jaw=.8;pose.look=-.6*k}
  else if(m==='bellyLand'){const k=ez(mt/.1);g.rig.rotation.x=1.25+.2*k;g.rig.position.y=.55*k;pose.a0=[-2.9,0,-.9];pose.a1=[-2.9,0,.9];pose.e0=pose.e1=[0,0,0];pose.h=.3;pose.l0=pose.l1=[.8,0,0];pose.k0=pose.k1=.3;pose.jaw=.5;pose.look=-.9;
    g.belly.scale.set(1+.18*k,1-.22*k,1-.1*k);if(mt<.6)pose.k0=pose.k1=.3+Math.abs(Math.sin(mt*20))*.6*(1-mt/.6)}
  else if(m==='bellyGetUp'){const k=ez(mt/.7);g.rig.rotation.x=lp(1.45,0,k);g.rig.position.y=lp(.55,0,k)+Math.sin(k*Math.PI)*.25;
    pose.a0=[lp(-2.9,-.25,k),0,lp(-.9,-.25,k)];pose.a1=[lp(-2.9,-.12,k),0,lp(.9,.3,k)];pose.e0=[lp(0,-.45,k),0,0];pose.e1=[lp(0,-.35,k),0,0];pose.h=lp(.3,0,k);pose.l0=pose.l1=[lp(.8,0,k),0,0];pose.k0=pose.k1=lp(.3,.8*Math.sin(k*Math.PI),k);pose.look=lp(-.9,0,k)}
  else if(m==='frUp'){roarPose(ez(mt/.25)*(1-ez((mt-.85)/.2)*.6));if(mt>.2&&mt<.9){g.head.rotation.y=Math.sin(t*38)*.09;pose.jaw+=Math.sin(t*45)*.05;g.jig=Math.max(g.jig,.5)}
    if(mt>.85){const k=ez((mt-.85)/.2);pose.a0=[lp(-2.55,-2.6,k),0,lp(-.55,-.1,k)];pose.tw=g.side*.55*k}}
  else if(m==='frAim'){const k=ez(mt/.22);chop(0,g.side);pose.tw=lp(-g.side*.4,g.side*.55,k);pose.a0[0]=lp(-.95,-2.75,k);pose.a1[0]=lp(-.92,-2.65,k);pose.h=lp(-.15,.1,k);pose.jaw=.4;if(mt>.3)g.rig.position.x=Math.sin(t*50)*.015}
  else if(m==='frHit'){chop(ez(mt/.12),g.side);pose.jaw=.65}
  else if(m==='frEnd'){/* winded: hunched over, panting, club dragging */const k=ez(mt/.3)*(1-ez((mt-1.1)/.4));chop(1-.3*(1-k));pose.lean=.42*k+.1;pose.jaw=.35+.25*Math.abs(Math.sin(mt*9));pose.dip=.1*k+Math.sin(mt*9)*.02;
    if(mt>1.1){const q=ez((mt-1.1)/.4);pose.a0=[lp(-.95,-.25,q),0,lp(.18,-.25,q)];pose.a1=[lp(-.92,-.12,q),0,lp(-.3,.3,q)];pose.h=lp(-.15,0,q);pose.lean*=1-q}}
  /* apply pose */
  A[0].rotation.set(pose.a0[0],pose.a0[1],pose.a0[2]);A[1].rotation.set(pose.a1[0],pose.a1[1],pose.a1[2]);
  A[0].userData.el.rotation.set(pose.e0[0],pose.e0[1],pose.e0[2]);A[1].userData.el.rotation.set(pose.e1[0],pose.e1[1],pose.e1[2]);
  g.club.rotation.set(pose.h,0,pose.hz||0);
  L[0].rotation.set(pose.l0[0],0,-.12+pose.l0[2]);L[1].rotation.set(pose.l1[0],0,.12+pose.l1[2]);L[0].userData.kn.rotation.x=pose.k0;L[1].userData.kn.rotation.x=pose.k1;
  g.torso.rotation.set(pose.lean,pose.tw+(pose.ty||0),0);if(pose.tw)g.rig.rotation.y=pose.tw*.3;
  g.hips.position.y=.92-pose.dip;g.torso.position.y=.14+br*.012;
  g.neck.rotation.x=pose.look-pose.lean*.5;g.jaw.rotation.x=pose.jaw;
  /* belly jiggle after every impact, plus breathing */
  if(m!=='bellyLand'){const j=g.jig*Math.sin(t*26)*.07;g.belly.scale.set(1+j*.6,1-j+br*.015,1+br*.02)}
}
