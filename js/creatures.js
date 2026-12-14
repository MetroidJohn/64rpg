// Regular creatures: Dustwing Moth and Fangcat (models and idle animations).
/* ---------- creatures ---------- */
const golems=[];
const DS=THREE.DoubleSide;
function wingGeo(s,len,wid){const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(s*len,wid*.35);sh.lineTo(s*len*.8,-wid*.6);sh.lineTo(0,-wid*.25);sh.lineTo(0,0);return new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2)}
function buildMoth(){
  const o=new THREE.Group(),rig=new THREE.Group();o.add(rig);rig.position.y=1.25;rig.scale.setScalar(.72);
  const furM=lam(0xffffff,mothT),fuzzM=lam(0xf2ead8),darkM=lam(0x4a3320),wingM=new THREE.MeshLambertMaterial({color:0xa87e4e,side:DS}),eyeM=basic(0x15101c);
  const bandM=lam(0x7a5530);
  const abd=new THREE.Group();abd.position.set(0,.02,-.05);abd.rotation.x=.3;rig.add(abd);
  [[.42,.56],[.56,.62],[.62,.56],[.56,.42],[.42,.2]].forEach(([a,b],i)=>{const c=mesh(flat(new THREE.CylinderGeometry(a,b,.3,7)),i%2?bandM:furM,0,0,-.15-i*.29);c.rotation.x=Math.PI/2;abd.add(c)});
  rig.add(mesh(flat(new THREE.IcosahedronGeometry(.42,0)),fuzzM,0,.12,.25));
  const head=new THREE.Group();head.position.set(0,.18,.62);rig.add(head);
  head.add(mesh(flat(new THREE.IcosahedronGeometry(.22,0)),fuzzM,0,0,0));
  [-1,1].forEach(s=>{
    head.add(mesh(flat(new THREE.OctahedronGeometry(.12,0)),eyeM,s*.15,.04,.1));
    head.add(mesh(new THREE.BoxGeometry(.03,.03,.02),basic(0xffffff),s*.17,.09,.2));
    const an=new THREE.Group();an.position.set(s*.07,.17,.08);an.rotation.set(-.55,0,-s*.45);head.add(an);
    an.add(mesh(new THREE.CylinderGeometry(.012,.02,.42,3),darkM,0,.21,0));
    const fe=mesh(flat(new THREE.ConeGeometry(.09,.26,3)),fuzzM,0,.42,0);fe.rotation.x=Math.PI;an.add(fe);
  });
  for(let i=0;i<3;i++)[-1,1].forEach(s=>{const l=mesh(new THREE.CylinderGeometry(.02,.015,.3,3),darkM,s*.16,-.24,.32-i*.14);l.rotation.z=s*.3;rig.add(l)});
  const wings=[];
  [[.42,.3,.4,.36],[.32,.12,.27,.24]].forEach(([y,z,len,wid],k)=>[-1,1].forEach(s=>{
    const pv=new THREE.Group();pv.position.set(s*.3,y,z);rig.add(pv);
    const w=mesh(wingGeo(s,len,wid),wingM);pv.add(w);pv.userData.s=s;pv.userData.k=k;wings.push(pv)}));
  o.add(blob(1.05));
  return {o,rig,abd,head,wings,mats:[furM,fuzzM,wingM],hy:1.25,barY:1.95,r:.5};
}
function animMoth(g,dt){
  const t=g.t,m=g.mode,k=m==='windup'?Math.min(1,g.mt/.9):0,c=m==='cast'?Math.max(0,1-g.mt/.5):0;
  g.head.rotation.x=0;
  let sp=m==='windup'?70:46,ty=1.25+Math.sin(t*6)*.1+k*.4,rz=0,snap=false,amp=.75;
  if(!m&&!g.walking){
    /* idle: float, sprinkle powder on itself, shake, lose balance, drop, slowly float back up */
    const C=7.5,ph=(t+g.seed)%C;
    if(ph<2.4){g.landed=false}
    else if(ph<4.5){const q=(ph-2.4)/2.1;
      if(Math.random()<dt*28){const o=g.pos.clone();o.x+=rnd(-.35,.35);o.z+=rnd(-.35,.35);o.y=g.rig.position.y+.75;const pp=parts[pIdx++%parts.length];pp.m.visible=true;pp.m.position.copy(o);pp.v.set(rnd(-.15,.15),-1.1,rnd(-.15,.15));pp.life=pp.max=.9;pp.g=0;pp.s=.06;pp.m.material.color.setHex(Math.random()<.5?0xfff0c0:0xe6c8ff)}
      g.head.rotation.x=-.3*(1-q);rz=Math.sin(t*38)*.3*q;g.rig.rotation.y=Math.sin(t*31)*.15*q;sp=46+q*30;amp=.75+q*.2;
      if(Math.random()<dt*12*q)puff(g.pos.clone().setY(g.rig.position.y),0xfff0c0,{n:1,spd:1,life:.4,size:.05})}
    else if(ph<5){const q=(ph-4.5)/.5;ty=1.25-(1.25-.32)*q*q;rz=.3+q*.7;sp=22;amp=.4;snap=true}
    else if(ph<5.6){ty=.32+Math.abs(Math.sin((ph-5)*12))*.06*(1-(ph-5)/.6);rz=1;sp=8;amp=.25;snap=true;
      if(!g.landed){g.landed=true;burst(g.pos.clone().setY(.15),0xd8c8a8,12,2.2,.1);if(B.state!=='field')sfx('crumble')}}
    else{const q=(ph-5.6)/(C-5.6),e=q*q*(3-2*q);ty=.32+(1.25-.32)*e+Math.sin(t*6)*.1*e;rz=1-e;sp=30+e*16;snap=true}
    if(ph<2.4||ph>=5.6)g.rig.rotation.y*=.9;
  }else g.rig.rotation.y=0;
  g.wings.forEach(w=>{w.rotation.z=w.userData.s*(.45+Math.sin(t*sp+w.userData.k*1.3)*amp);w.rotation.y=w.userData.s*.15});
  g.rig.position.y=snap?ty:g.rig.position.y+(ty-g.rig.position.y)*Math.min(1,dt*10);
  g.rig.rotation.z=rz;
  g.rig.rotation.x=-k*.25+c*.5;g.rig.position.z=c*.3;
  g.abd.scale.setScalar(1+k*.1*Math.sin(t*30));
  g.glowing=m==='windup';
  if(g.glowing){g.mats[0].emissive.setRGB(.35*k,.12*k,.45*k);if(Math.random()<dt*30)puff(g.pos.clone().setY(g.rig.position.y-.3),0xd9a8ff,{n:1,spd:.6,up:-.8,life:.6,size:.08})}
  else if(Math.random()<dt*4)puff(g.pos.clone().setY(g.rig.position.y-.4),0xf2e6c8,{n:1,spd:.3,up:-.6,life:.7,size:.05});
}
function buildCat(){
  const o=new THREE.Group(),rig=new THREE.Group();o.add(rig);
  const furM=lam(0xffffff,catT),creamM=lam(0xf6e2c0),pawM=lam(0xf6e2c0),pinkM=lam(0xf28aa0),fangM=lam(0xfffbf0),eyeM=basic(0xffe04a);
  const body=mesh(flat(new THREE.CylinderGeometry(.3,.35,1.1,6)),furM,0,.78,0);body.rotation.x=Math.PI/2;rig.add(body);
  rig.add(mesh(flat(new THREE.BoxGeometry(.34,.2,.5)),creamM,0,.6,.1));
  const neck=new THREE.Group();neck.position.set(0,.9,.45);rig.add(neck);
  const nm=mesh(flat(new THREE.BoxGeometry(.26,.3,.24)),furM,0,.1,.06);nm.rotation.x=-.5;neck.add(nm);
  const head=new THREE.Group();head.position.set(0,.18,.2);neck.add(head);
  head.add(mesh(flat(new THREE.BoxGeometry(.52,.42,.42)),furM,0,0,0));
  head.add(mesh(flat(new THREE.BoxGeometry(.32,.18,.2)),creamM,0,-.1,.26));
  head.add(mesh(flat(new THREE.BoxGeometry(.08,.06,.05)),pinkM,0,-.02,.37));
  const eyes=[];
  [-1,1].forEach(s=>{
    const ear=mesh(flat(new THREE.ConeGeometry(.12,.24,4)),furM,s*.17,.28,-.04);ear.rotation.set(0,Math.PI/4,-s*.2);head.add(ear);
    const e=new THREE.Group();e.position.set(s*.13,.06,.215);head.add(e);eyes.push(e);
    e.add(mesh(new THREE.BoxGeometry(.11,.08,.02),eyeM));e.add(mesh(new THREE.BoxGeometry(.025,.08,.025),basic(0x111111),0,0,.01));
    const f=mesh(flat(new THREE.ConeGeometry(.055,.42,4)),fangM,s*.08,-.38,.31);f.rotation.x=Math.PI+.12;head.add(f);
    for(let i=0;i<2;i++){const w=mesh(new THREE.BoxGeometry(.22,.012,.012),creamM,s*.27,-.08-i*.05,.3);w.rotation.z=s*(.15-i*.25);head.add(w)}
  });
  const tongue=new THREE.Group();tongue.position.set(0,-.17,.34);head.add(tongue);tongue.visible=false;
  tongue.add(mesh(flat(new THREE.BoxGeometry(.13,.035,.22)),pinkM,0,0,.11));
  const legs=[];
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([x,z])=>{
    const pv=new THREE.Group();pv.position.set(x*.2,.66,z*.38);rig.add(pv);
    pv.add(mesh(flat(new THREE.BoxGeometry(.16,.36,.16)),furM,0,-.15,0));
    const el=new THREE.Group();el.position.y=-.32;pv.add(el);
    el.add(mesh(flat(new THREE.BoxGeometry(.12,.3,.12)),furM,0,-.15,0));
    const paw=mesh(flat(new THREE.BoxGeometry(.17,.09,.21)),x>0&&z>0?pawM:creamM,0,-.32,.03);el.add(paw);
    if(z>0)for(let i=-1;i<=1;i++){const cl=mesh(new THREE.ConeGeometry(.018,.07,3),fangM,i*.05,-.01,.12);cl.rotation.x=Math.PI/2;paw.add(cl)}
    pv.userData={el,paw};legs.push(pv)});
  const glint=mesh(new THREE.OctahedronGeometry(.13,0),basic(0xffffff,{transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}),0,0,.08);glint.visible=false;legs[1].userData.paw.add(glint);
  const tail=new THREE.Group();tail.position.set(0,.9,-.55);tail.rotation.x=-.9;rig.add(tail);
  let seg=tail;const segs=[];
  for(let i=0;i<4;i++){const n=new THREE.Group();n.position.y=i?.3:0;seg.add(n);n.add(mesh(flat(new THREE.CylinderGeometry(.05,.065,.32,5)),i==3?creamM:furM,0,.15,0));segs.push(n);seg=n}
  const food=new THREE.Group();food.position.set(.2,.06,1.1);o.add(food);food.visible=false;const foods=[];
  {const f=new THREE.Group();const b=mesh(flat(new THREE.OctahedronGeometry(.13,0)),lam(0x9fc4d8),0,0,0);b.scale.set(.6,.5,1.3);f.add(b);
   const tl=mesh(flat(new THREE.ConeGeometry(.08,.12,3)),lam(0x7ea4bb),0,0,-.2);tl.rotation.x=-Math.PI/2;f.add(tl);f.add(mesh(new THREE.BoxGeometry(.02,.02,.02),basic(0x111111),.05,.02,.1));foods.push(f)}
  {const f=new THREE.Group();f.add(mesh(flat(new THREE.IcosahedronGeometry(.1,0)),lam(0xb5652a),0,0,.04));const bn=mesh(new THREE.CylinderGeometry(.025,.025,.14,4),lam(0xf4ecd8),0,0,-.1);bn.rotation.x=Math.PI/2;f.add(bn);[-1,1].forEach(s=>f.add(mesh(new THREE.BoxGeometry(.04,.04,.04),lam(0xf4ecd8),s*.025,0,-.18)));foods.push(f)}
  {const f=new THREE.Group();[[0,0,0],[.07,.02,.05],[-.06,.01,.06]].forEach(([x,y,z])=>f.add(mesh(flat(new THREE.IcosahedronGeometry(.06,0)),lam(0x8a3cc8),x,y,z)));f.add(mesh(new THREE.BoxGeometry(.08,.015,.04),lam(0x4f8a3a),0,.06,.03));foods.push(f)}
  foods.forEach(f=>{f.visible=false;food.add(f)});
  o.add(blob(1.6));
  return {o,rig,neck,head,eyes,tongue,legs,food,foods,paw:legs[1],pawMesh:legs[1].userData.paw,segs,pawM,glint,mats:[furM,creamM,pawM],hy:.8,barY:1.75,r:.6};
}
function animCat(g,dt){
  const t=g.t,m=g.mode,mt=g.mt,L=g.legs,el=i=>L[i].userData.el;
  g.segs.forEach((n,i)=>{n.rotation.x=.25+Math.sin(t*3+i*.7)*.15;n.rotation.z=Math.sin(t*2.2+i)*.12});
  g.neck.rotation.set(0,0,0);g.head.rotation.set(0,0,0);g.tongue.visible=true;g.tongue.rotation.set(1.15+Math.sin(t*(g.walking?16:2.5))*(g.walking?.25:.08),0,Math.sin(t*1.7)*.12);g.tongue.scale.set(1.25,1,1.9);g.rig.position.set(0,0,0);g.rig.rotation.x=0;g.rig.rotation.z=0;g.glowing=false;
  g.eyes.forEach(e=>e.scale.y=1);g.glint.visible=m==='glimmer';
  L.forEach((l,i)=>{l.rotation.set(0,0,0);el(i).rotation.set(0,0,0)});
  if(g.walking){L.forEach((l,i)=>{const ph=t*18+(i===0||i===3?0:Math.PI);l.rotation.x=Math.sin(ph)*.7;el(i).rotation.x=(i<2?-1:1)*Math.max(0,Math.sin(ph+1.2))*.6});g.rig.position.y=Math.abs(Math.sin(t*18))*.06}
  else if(m==='lick'){
    const b=Math.sin(mt*13),lk=Math.abs(b);
    g.rig.rotation.x=-.38;g.rig.position.y=.08;
    L[2].rotation.x=.75;el(2).rotation.x=-.9;L[3].rotation.x=.75;el(3).rotation.x=-.9;
    L[0].rotation.x=.25;el(0).rotation.x=-.2;
    L[1].rotation.x=-1+Math.sin(mt*6.5)*.15;el(1).rotation.x=-.4;
    g.neck.rotation.set(.3,.25,0);
    g.head.rotation.set(.5+b*.3,.15,Math.sin(mt*6.5)*.22);
    g.tongue.visible=true;g.tongue.rotation.set(lk*.25,0,0);g.tongue.scale.set(1.3,1,.6+lk*1.6);
    g.eyes.forEach(e=>e.scale.y=.18);
    if(lk>.9&&Math.random()<.5){g.pawMesh.getWorldPosition(tmp);puff(tmp.clone(),0xbfe8ff,{n:2,spd:1.4,up:1,life:.4,size:.05,g:5})}
  }
  else if(m==='glimmer'){L[1].rotation.x=-2.3;L[1].rotation.z=.1;el(1).rotation.x=-.5;g.neck.rotation.x=-.2;g.head.rotation.x=-.15;g.glowing=true;
    const f=.5+.5*Math.sin(mt*40);g.pawM.emissive.setRGB(f,f*.9,f*.5);g.glint.scale.set(1+f*2.5,1+f*2.5,.4+f);g.glint.rotation.z+=dt*8;
    g.pawMesh.getWorldPosition(tmp);if(Math.random()<dt*40)puff(tmp.clone(),Math.random()<.5?0xffffff:0xffe680,{n:1,spd:1.2,life:.35,size:.07})}
  else if(m==='swipe'){const k=Math.min(1,mt/.26);L[1].rotation.x=-2.1+Math.sin(k*Math.PI)*2.6;L[1].rotation.z=.2-k*.5;el(1).rotation.x=-.6+k*.6;g.rig.position.z=Math.sin(k*Math.PI)*.35;g.rig.rotation.x=.1;g.neck.rotation.x=.2}
  else{
    /* idle: rake a random snack toward itself, lean down and sniff it, repeat */
    const C=6,T=t+g.seed,ph=T%C,cyc=Math.floor(T/C);
    g.foods.forEach((f,i)=>f.visible=i===cyc%3);g.food.visible=true;
    let fz=1.1,fs=1;
    if(ph<2.4){
      const u=(ph%.8)/.8,n=Math.floor(ph/.8);g.rig.rotation.x=.08;g.neck.rotation.x=.55;g.head.rotation.x=.2;
      let a,b;
      if(u<.3){const q=u/.3;a=-.1-.95*q;b=-.9*Math.sin(q*Math.PI)}
      else if(u<.75){const q=(u-.3)/.45;a=-1.05+.95*q;b=-.15*Math.sin(q*Math.PI);
        if(Math.random()<dt*30){g.pawMesh.getWorldPosition(tmp);const pp=parts[pIdx++%parts.length];pp.m.visible=true;pp.m.position.copy(tmp).setY(.08);pp.v.set(rnd(-1,1),rnd(1.5,3),rnd(-1,1)).applyAxisAngle(new V(0,1,0),0);pp.life=pp.max=.5;pp.g=8;pp.s=.06;pp.m.material.color.setHex(Math.random()<.5?0x7a5a32:0x9b7a4a)}}
      else{const q=(u-.75)/.25;a=-.1;b=-.9*q}
      L[1].rotation.x=a;el(1).rotation.x=b;L[0].rotation.x=-.05;
      fz=1.1-.06*(n+(u>.3&&u<.75?(u-.3)/.45:u>=.75?1:0));
    }else if(ph<2.7){const q=(ph-2.4)/.3;g.rig.rotation.x=.08+.27*q;g.neck.rotation.x=.55+.45*q;g.head.rotation.x=.2+.3*q;fz=.92;
      L[0].rotation.x=L[1].rotation.x=-.3*q;el(0).rotation.x=el(1).rotation.x=-.25*q;L[2].rotation.x=L[3].rotation.x=-.32*q}
    else if(ph<4.6){g.rig.rotation.x=.35;g.rig.position.y=-.04;g.neck.rotation.x=1;g.head.rotation.x=.5+Math.sin(t*26)*.06;g.head.rotation.y=Math.sin(t*2.2)*.25;fz=.92;
      L[0].rotation.x=L[1].rotation.x=-.3;el(0).rotation.x=el(1).rotation.x=-.25;L[2].rotation.x=L[3].rotation.x=-.32;
      g.eyes.forEach(e=>e.scale.y=.5);
      if(Math.random()<dt*6){g.head.getWorldPosition(tmp);puff(tmp.clone().setY(Math.max(.15,tmp.y-.25)),0xeef4ff,{n:1,spd:.4,life:.35,size:.04})}}
    else{const q=Math.min(1,(ph-4.6)/.5);g.rig.rotation.x=.35*(1-q);g.neck.rotation.x=1-.75*q;g.head.rotation.x=.5-.3*q;fz=.92;fs=1-Math.min(1,(ph-4.6)/1.2);
      L[0].rotation.x=L[1].rotation.x=-.3*(1-q);el(0).rotation.x=el(1).rotation.x=-.25*(1-q);L[2].rotation.x=L[3].rotation.x=-.32*(1-q)}
    g.food.position.z=fz;g.food.scale.setScalar(Math.max(.01,fs));
  }
  if(m||g.walking)g.food.visible=false;
  if(m!=='glimmer')g.pawM.emissive.setHex(0);
}
function setMode(g,m){g.mode=m;g.mt=0}
