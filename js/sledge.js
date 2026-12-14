// Sledge, the boss: model and animation poses.
/* ---------- Sledge, the boss ---------- */
function makeHammer(){
  const ham=new THREE.Group(),wood=lam(0x7a4b25),iron=lam(0x6e717a),brass=lam(0xc9973a),grip=lam(0x3a2414);
  ham.add(fm(new THREE.CylinderGeometry(.045,.05,1.5,5).translate(0,-.45,0),wood,0,0,0));
  ham.add(fm(new THREE.CylinderGeometry(.065,.065,.34,5),grip,0,-.02,0));
  ham.add(fm(new THREE.BoxGeometry(.11,.08,.11),brass,0,.3,0));
  ham.add(fm(new THREE.BoxGeometry(.32,.3,.62),iron,0,-1.22,0));
  [-1,1].forEach(z=>{ham.add(fm(new THREE.BoxGeometry(.35,.33,.07),brass,0,-1.22,z*.2));ham.add(fm(new THREE.BoxGeometry(.26,.24,.06),lam(0x50535b),0,-1.22,z*.33))});
  return ham;
}
function buildSledge(){
  const o=new THREE.Group(),rig=new THREE.Group();o.add(rig);
  const skin=lam(0xc8875a),skinD=lam(0xa86a43),pants=lam(0x46752f),pantsD=lam(0x335a22),
    mane=new THREE.MeshLambertMaterial({color:0xcaa46a,side:DS}),maneD=new THREE.MeshLambertMaterial({color:0xa27c48,side:DS}),
    boot=lam(0x4a2e1a),belt=lam(0x3a2414),iron=lam(0x6e717a),wrap=lam(0xe6dcc4),hair=lam(0x2b1b12),ink=lam(0x2f5a6a),brass=lam(0xc9973a);
  const hips=new THREE.Group();hips.position.y=1.14;rig.add(hips);
  hips.add(fm(new THREE.CylinderGeometry(.4,.36,.34,6).rotateY(Math.PI/6),pants,0,0,0));
  hips.add(fm(new THREE.CylinderGeometry(.44,.44,.14,6).rotateY(Math.PI/6),belt,0,.2,0));
  hips.add(fm(new THREE.BoxGeometry(.24,.18,.06),brass,0,.2,.39));
  hips.add(fm(new THREE.BoxGeometry(.1,.07,.04),iron,0,.2,.43));
  const pouch=fm(new THREE.BoxGeometry(.15,.2,.13),belt,.36,.08,.16);pouch.rotation.y=.5;hips.add(pouch);
  hips.add(fm(new THREE.BoxGeometry(.05,.05,.03),brass,.41,.14,.23));
  const legs=[];
  [-1,1].forEach(s=>{const th=new THREE.Group();th.position.set(s*.2,-.1,0);hips.add(th);
    th.add(fm(new THREE.CylinderGeometry(.21,.16,.54,6).translate(0,-.27,0),pants,0,0,0));
    th.add(fm(new THREE.BoxGeometry(.03,.5,.03),pantsD,s*.17,-.27,0));
    const kn=new THREE.Group();kn.position.y=-.52;th.add(kn);
    kn.add(fm(new THREE.CylinderGeometry(.16,.12,.42,6).translate(0,-.21,0),pants,0,0,0));
    kn.add(fm(new THREE.CylinderGeometry(.175,.17,.09,6),wrap,0,-.03,0));
    kn.add(fm(new THREE.CylinderGeometry(.15,.15,.14,6),boot,0,-.36,0));
    kn.add(fm(new THREE.BoxGeometry(.27,.18,.42),boot,0,-.43,.06));
    kn.add(fm(new THREE.BoxGeometry(.28,.1,.12),iron,0,-.47,.24));
    th.userData.kn=kn;legs.push(th)});
  const torso=new THREE.Group();torso.position.y=.22;hips.add(torso);
  torso.add(fm(new THREE.CylinderGeometry(.43,.39,.36,6).rotateY(Math.PI/6),skin,0,.16,0));
  const chest=fm(new THREE.CylinderGeometry(.7,.46,.62,6).rotateY(Math.PI/6),skin,0,.62,0);chest.scale.z=.72;torso.add(chest);
  [-1,1].forEach(s=>{const pc=fm(new THREE.BoxGeometry(.36,.22,.1),skin,s*.19,.74,.38);pc.rotation.set(-.12,s*.2,s*-.06);torso.add(pc);
    torso.add(fm(new THREE.BoxGeometry(.04,.04,.02),skinD,s*.2,.68,.44));
    const lat=fm(new THREE.BoxGeometry(.12,.4,.34),skin,s*.5,.5,-.02);lat.rotation.z=s*.25;torso.add(lat)});
  for(let r=0;r<3;r++)[-1,1].forEach(s=>torso.add(fm(new THREE.BoxGeometry(.13,.09,.05),skin,s*.075,.05+r*.105,.35)));
  torso.add(fm(new THREE.BoxGeometry(.02,.32,.03),skinD,0,.16,.37));
  torso.add(fm(new THREE.CylinderGeometry(.17,.22,.22,6),skin,0,1.02,0));
  [-1,1].forEach(s=>{const tp=fm(new THREE.BoxGeometry(.34,.13,.3),skin,s*.27,.95,-.02);tp.rotation.z=s*-.42;torso.add(tp)});
  /* tan leather mane: back mantle with fringe, shaggy flaps around the neck, chest strap */
  const mant=fm(new THREE.CylinderGeometry(.68,.76,.95,8,1,true,Math.PI*.58,Math.PI*.84).translate(0,-.47,0),mane,0,.98,0);mant.scale.z=.85;torso.add(mant);
  for(let i=0;i<11;i++){const th=Math.PI*.6+i*(Math.PI*.8/10);const f=fm(new THREE.ConeGeometry(.06,.22,3),i%2?maneD:mane,Math.sin(th)*.76,-.06,Math.cos(th)*.76*.85);f.rotation.x=Math.PI;torso.add(f)}
  for(let i=0;i<5;i++){const th=Math.PI*.72+i*(Math.PI*.56/4);torso.add(fm(new THREE.BoxGeometry(.03,.5,.02),belt,Math.sin(th)*.71,.55,Math.cos(th)*.71*.85))}
  for(let i=0;i<11;i++){const th=Math.PI*.32+i*(Math.PI*1.36/10);const pv=new THREE.Group();pv.position.set(0,1.0,0);pv.rotation.y=th;torso.add(pv);
    const f=fm(new THREE.ConeGeometry(.13,.46,4),i%2?maneD:mane,0,0,.42);f.rotation.x=1.95+(i%3)*.12;pv.add(f)}
  for(let i=0;i<9;i++){const th=Math.PI*.66+i*(Math.PI*.68/8);const f=fm(new THREE.ConeGeometry(.1,.34,4),i%2?mane:maneD,Math.sin(th)*.79,.52,Math.cos(th)*.79*.85);f.rotation.set(Math.PI+Math.cos(th)*-.25,0,Math.sin(th)*.25);torso.add(f)}
  const strap=fm(new THREE.BoxGeometry(.11,1.05,.05),belt,0,.6,.47);strap.rotation.z=.72;torso.add(strap);
  const clasp=fm(new THREE.TorusGeometry(.07,.025,4,6),brass,0,.62,.5);torso.add(clasp);
  torso.add(fm(new THREE.OctahedronGeometry(.06,0),lam(0xefe6d2),.3,.95,.36));
  /* head: square jaw, heavy brow, beard, scar, topknot */
  const head=new THREE.Group();head.position.y=1.24;torso.add(head);
  head.add(fm(new THREE.CylinderGeometry(.19,.2,.34,6).rotateY(Math.PI/6),skin,0,.04,0));
  head.add(fm(new THREE.BoxGeometry(.35,.16,.27),skin,0,-.15,.04));
  head.add(fm(new THREE.BoxGeometry(.37,.1,.25),hair,0,-.21,.05));
  head.add(fm(new THREE.BoxGeometry(.17,.12,.1),hair,0,-.27,.15));
  head.add(fm(new THREE.BoxGeometry(.37,.065,.1),skinD,0,.075,.16));
  head.add(fm(new THREE.BoxGeometry(.13,.025,.03),lam(0x3a1a12),0,-.1,.18));
  [-1,1].forEach(s=>{head.add(fm(new THREE.BoxGeometry(.065,.035,.02),basic(0xffffff),s*.08,.025,.175));
    head.add(fm(new THREE.BoxGeometry(.03,.035,.02),basic(0x1a120c),s*.075,.025,.183));
    head.add(fm(new THREE.BoxGeometry(.06,.1,.09),skin,s*.21,.0,-.01));
    head.add(fm(new THREE.BoxGeometry(.04,.12,.06),hair,s*.19,-.07,.02))});
  head.add(fm(new THREE.ConeGeometry(.055,.15,4).rotateY(Math.PI/4).rotateX(Math.PI/2),skinD,0,-.03,.21));
  const scar=fm(new THREE.BoxGeometry(.022,.2,.02),lam(0x8f3b2b),.085,.04,.19);scar.rotation.z=.45;head.add(scar);
  head.add(fm(new THREE.CylinderGeometry(.06,.08,.12,5),hair,0,.25,-.07));
  head.add(fm(new THREE.CylinderGeometry(.085,.085,.04,5),brass,0,.22,-.07));
  const tail=fm(new THREE.ConeGeometry(.06,.32,4),hair,0,.15,-.24);tail.rotation.x=-2.5;head.add(tail);
  /* arms with faceted biceps, triceps, deltoids, tattoo bands and wrist wraps */
  const arms=[];
  [-1,1].forEach(s=>{const sh=new THREE.Group();sh.position.set(s*.68,.84,0);torso.add(sh);
    const dl=fm(new THREE.IcosahedronGeometry(.23,0),skin,s*.02,.02,0);dl.scale.set(1,.85,1);sh.add(dl);
    sh.add(fm(new THREE.CylinderGeometry(.15,.13,.52,6).translate(0,-.26,0),skin,0,0,0));
    const bi=fm(new THREE.IcosahedronGeometry(.15,0),skin,0,-.27,.08);bi.scale.set(.95,1.5,1);sh.add(bi);
    const tri=fm(new THREE.IcosahedronGeometry(.13,0),skin,0,-.2,-.08);tri.scale.set(.9,1.5,.9);sh.add(tri);
    const vein=fm(new THREE.BoxGeometry(.022,.22,.02),skinD,s*.03,-.28,.22);vein.rotation.z=s*.2;sh.add(vein);
    sh.add(fm(new THREE.CylinderGeometry(.168,.162,.06,6),ink,0,-.11,0));
    sh.add(fm(new THREE.CylinderGeometry(.168,.162,.025,6),ink,0,-.17,0));
    const el=new THREE.Group();el.position.y=-.52;sh.add(el);
    el.add(fm(new THREE.CylinderGeometry(.15,.11,.44,6).translate(0,-.22,0),skin,0,0,0));
    const fa=fm(new THREE.IcosahedronGeometry(.11,0),skin,0,-.1,.04);fa.scale.set(1,1.3,1);el.add(fa);
    el.add(fm(new THREE.CylinderGeometry(.125,.125,.13,6),wrap,0,-.38,0));
    el.add(fm(new THREE.BoxGeometry(.2,.19,.21),skin,0,-.52,0));
    el.add(fm(new THREE.BoxGeometry(.21,.05,.07),skinD,0,-.6,.07));
    sh.userData={el,bi,tri};arms.push(sh)});
  const ham=makeHammer();ham.position.y=-.52;arms[0].userData.el.add(ham);
  const rock=fm(new THREE.IcosahedronGeometry(.5,0),lam(0xffffff,stoneT),0,-.82,0);rock.visible=false;arms[1].userData.el.add(rock);
  o.add(blob(2.6));
  return {o,rig,hips,torso,head,arms,legs,ham,rock,mats:[skin,pants,mane,maneD],hy:1.6,barY:3.2,r:.9};
}
const ez=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},lp=(a,b,k)=>a+(b-a)*k;
function animSledge(g,dt){
  const t=g.t,m=g.mode,mt=g.mt,A=g.arms,L=g.legs;
  const b=Math.sin(t*2.1);
  g.rig.position.set(0,0,0);g.rig.rotation.set(0,0,0);g.hips.rotation.set(0,0,0);g.hips.position.y=1.14;g.torso.rotation.set(0,0,0);g.torso.position.y=.22+b*.012;g.head.rotation.set(0,0,0);
  /* stance: hammer arm hangs forward, hammer head resting by the foot */
  const pose={a0:[-.32,0,-.2],e0:[-.35,0,0],a1:[-.08,0,.22],e1:[-.3,0,0],h:.55,lean:0,dip:0,l0:[0,0,-.1],k0:0,l1:[0,0,.1],k1:0,pump:0,look:0};
  const setArm=(i,a)=>A[i].rotation.set(a[0],a[1],a[2]),setEl=(i,a)=>A[i].userData.el.rotation.set(a[0],a[1],a[2]);
  if(g.walking){const w=t*8;pose.l0=[Math.sin(w)*.5,0,-.06];pose.l1=[-Math.sin(w)*.5,0,.06];pose.k0=Math.max(0,Math.sin(w+1.4))*.8;pose.k1=Math.max(0,-Math.sin(w+1.4))*.8;
    pose.a1=[Math.sin(w)*.4,0,.22];pose.dip=Math.abs(Math.cos(w))*.06;pose.h=.9}
  const flex=k=>{pose.a0=[lp(pose.a0[0],-.1,k),0,lp(pose.a0[2],-1.45,k)];pose.a1=[lp(pose.a1[0],-.1,k),0,lp(pose.a1[2],1.45,k)];
    pose.e0=[0,0,lp(0,-2.05,k)];pose.e1=[0,0,lp(0,2.05,k)];pose.e0[0]=lp(-.35,0,k);pose.e1[0]=lp(-.3,0,k);pose.h=lp(pose.h,0,k);pose.pump=k};
  if(!m&&g.overworld){const p=(t+g.seed)%8;if(p>4.5&&p<7.3)flex(ez((p-4.5)/.4)*ez((7.3-p)/.4))}
  if(m==='slamUp'){const k=ez(mt/.55);pose.a0=[lp(-.32,-2.95,k),0,lp(-.2,.15,k)];pose.a1=[lp(-.08,-2.85,k),0,lp(.22,-.25,k)];pose.e0=[-.35,0,0];pose.e1=[-.5,0,0];
    pose.h=lp(.55,.15,k);pose.lean=-.28*k;pose.dip=.06*k;pose.k0=pose.k1=.25*k;pose.l0=[-.2*k,0,-.12];pose.l1=[-.2*k,0,.12];
    if(mt>.6){g.rig.position.x=Math.sin(t*60)*.025;pose.pump=.6}}
  else if(m==='slamDown'||m==='slamStuck'){
    const k=m==='slamDown'?ez(mt/.15):1;let back=0,tug=0;
    if(m==='slamStuck'){tug=mt<.75?Math.sin(mt*16)*.06:0;back=ez((mt-.75)/.35)}
    const sk=k*(1-back);
    pose.a0=[lp(-2.95,-1.05,sk)+tug,0,lp(.15,.12,sk)];pose.a1=[lp(-2.85,-1.0,sk)+tug,0,lp(-.25,-.3,sk)];pose.e0=[-.1,0,0];pose.e1=[-.15,0,0];
    if(back){pose.a0=[lp(-1.05,-.32,back),0,lp(.12,-.2,back)];pose.a1=[lp(-1,-.08,back),0,lp(-.3,.22,back)];}
    pose.h=lp(.15,1.05,sk);pose.lean=lp(-.28,.6,sk)-tug*.5;pose.dip=lp(.06,.3,sk);pose.k0=pose.k1=lp(.25,.8,sk);pose.l0=[lp(-.2,-.75,sk),0,-.15];pose.l1=[lp(-.2,-.3,sk),0,.15]}
  else if(m==='flex'){const k=ez(mt/.35);flex(k);pose.pump=k*(1+Math.sin(mt*20)*.15);pose.look=-.35*k;
    if(mt>.75){const q=ez((mt-.75)/.35);pose.l1=[-1.25*q,0,.12];pose.k1=1.5*q;pose.dip=-.03*q}}
  else if(m==='stomp'){const k=ez(mt/.12);pose.l1=[lp(-1.25,-.15,k),0,.18];pose.k1=lp(1.5,.15,k);pose.l0=[.15*k,0,-.18];pose.dip=.22*k;pose.lean=.2*k;
    pose.a0=[-.5,0,-.55];pose.a1=[-.5,0,.55];pose.e0=[-1.3,0,0];pose.e1=[-1.3,0,0];pose.h=.4;pose.pump=1;pose.look=.15}
  else if(m==='recover'){const k=1-ez((mt-.55)/.35);pose.look=0;g.head.rotation.z=Math.sin(mt*9)*.32*k;
    pose.a0=[-.32,0,-.2-.15*Math.sin(mt*7)*k];pose.a1=[-.08,0,.22+.15*Math.sin(mt*7)*k]}
  else if(m==='dig'){const k=ez(mt/.4);pose.lean=.95*k;pose.dip=.4*k;pose.k0=pose.k1=1.1*k;pose.l0=[-.7*k,0,-.16];pose.l1=[-.7*k,0,.16];
    pose.a1=[lp(-.08,-.55,k),0,lp(.22,.05,k)];pose.e1=[-.1,0,0];pose.h=lp(.55,1.0,k)}
  else if(m==='lift'){const k=ez(mt/.4);pose.lean=lp(.95,-.18,k);pose.dip=lp(.4,.05,k);pose.k0=pose.k1=lp(1.1,.2,k);pose.l0=[lp(-.7,-.1,k),0,-.16];pose.l1=[lp(-.7,-.1,k),0,.16];
    pose.a1=[lp(-.55,-3.05,k),0,lp(.05,-.1,k)];pose.e1=[lp(-.1,-.35,k),0,0];pose.pump=.7*k;if(mt>.45)g.rig.position.x=Math.sin(t*55)*.02}
  else if(m==='throw'){const k=ez(mt/.16);pose.a1=[lp(-3.05,-.55,k),0,lp(-.1,-.15,k)];pose.e1=[lp(-.35,-.05,k),0,0];pose.lean=lp(-.18,.45,k);pose.dip=.15*k;
    pose.l1=[-.6*k,0,.14];pose.k1=.5*k;pose.l0=[.3*k,0,-.14];pose.pump=.5}
  else if(m==='dust'){const k=1-ez((mt-.5)/.3),c=Math.abs(Math.sin(mt*14));pose.a0=[lp(-.32,-1.0,k),0,lp(-.2,.35*c-.1,k)];pose.a1=[lp(-.08,-1.0,k),0,lp(.22,-.35*c+.1,k)];
    pose.e0=[lp(-.35,-.6,k),0,0];pose.e1=[lp(-.3,-.6,k),0,0];pose.h=lp(.55,.0,k)}
  /* arc swing (sweepUp/sweep/sweepEnd) and the charge combo's back swing (backUp/back/backEnd) share one two-handed swing, mirrored by sd */
  const swingPose=(tw,k)=>{pose.a0=[lp(-.32,-1.45,k),0,lp(-.2,.2,k)];pose.a1=[lp(-.08,-1.4,k),0,lp(.22,-.25,k)];pose.e0=[lp(-.35,-.1,k),0,0];pose.e1=[lp(-.3,-.15,k),0,0];
    pose.h=lp(.55,.05,k);g.torso.rotation.y=tw;g.rig.rotation.y=tw*.35;pose.dip=.18*k;pose.k0=pose.k1=.35*k;pose.l0=[-.25*k,0,-.2];pose.l1=[.2*k,0,.2]};
  const sw=m&&/^(sweep|back)/.test(m)?(m.startsWith('back')?-1:1):0;
  if(m==='sweepUp'||m==='backUp'){const k=ez(mt/.5);swingPose(sw*1.45*k,k);pose.a0[0]=lp(-.32,-2.1,k);pose.a1[0]=lp(-.08,-2.05,k);pose.h=lp(.55,-.6,k);pose.lean=-.12*k;pose.pump=.6*k;if(mt>.6)g.rig.position.x=Math.sin(t*55)*.025}
  else if(m==='sweep'||m==='back'){const k=ez(mt/.28),q=ez(mt/.12);swingPose(sw*lp(1.45,-1.75,k),1);pose.a0[0]=lp(-2.1,-1.45,q);pose.a1[0]=lp(-2.05,-1.4,q);pose.h=lp(-.6,.05,q);pose.lean=.18;pose.pump=1}
  else if(m==='sweepEnd'||m==='backEnd'){const k=ez((mt-.45)/.45);swingPose(sw*lp(-1.75,0,k),1-k);pose.lean=.18*(1-k);g.head.rotation.z=0}
  else if(m==='chargeUp'||m==='charge'){const run=m==='charge',w=t*(run?17:0),scr=run?0:Math.max(0,Math.sin(mt*11));
    pose.lean=.55;pose.dip=.3;pose.look=.35;pose.a0=[-.9,0,.75];pose.a1=[-.85,0,-.75];pose.e0=[-1.05,0,0];pose.e1=[-1.05,0,0];pose.h=1.35;pose.pump=.8;
    if(run){pose.l0=[Math.sin(w)*.9-.2,0,-.1];pose.l1=[-Math.sin(w)*.9-.2,0,.1];pose.k0=Math.max(0,Math.sin(w+1.4))*1.2;pose.k1=Math.max(0,-Math.sin(w+1.4))*1.2;pose.dip=.3+Math.abs(Math.cos(w))*.08}
    else{pose.k0=.7;pose.l0=[-.45,0,-.16];pose.l1=[.25-scr*.55,0,.16];pose.k1=.4+scr*.6;g.rig.position.x=Math.sin(t*40)*.015}}
  setArm(0,pose.a0);setArm(1,pose.a1);setEl(0,pose.e0);setEl(1,pose.e1);g.ham.rotation.set(pose.h,0,0);
  L[0].rotation.set(pose.l0[0],pose.l0[1],pose.l0[2]);L[1].rotation.set(pose.l1[0],pose.l1[1],pose.l1[2]);L[0].userData.kn.rotation.x=pose.k0;L[1].userData.kn.rotation.x=pose.k1;
  g.torso.rotation.x=pose.lean;g.hips.position.y=1.14-pose.dip;g.head.rotation.x=pose.look-pose.lean*.4;
  const pm=pose.pump;A.forEach(a=>{a.userData.bi.scale.set(.95+.25*pm,1.5-.1*pm,1+.4*pm);a.userData.tri.scale.set(.9+.1*pm,1.5,.9+.1*pm)});
  g.rock.visible=(m==='dig'&&mt>.3)||m==='lift'||(m==='throw'&&mt<.1);if(m==='dig')g.rock.scale.setScalar(ez((mt-.3)/.3));else g.rock.scale.setScalar(1);
}
