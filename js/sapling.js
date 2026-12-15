// Spitting Sapling: a rooted plant creature. Grows out of the ground when battle starts,
// never moves, and spits 8 seeds in a row at the player (ATTACK.sap in battle.js).
function buildSapling(){
  const o=new THREE.Group(),rig=new THREE.Group();o.add(rig);
  const leafM=lam(0x5fae3c),stemM=lam(0x6b8a2e),lipM=lam(0x3f7d2a),mouthM=lam(0x5a0f1e),tongueM=lam(0xff6f9a),fangM=lam(0xfffbe6),dirtM=lam(0x5a3d22),eyeM=basic(0xfff06a),pupM=basic(0x15101c);
  /* dirt mound and roots */
  o.add(mesh(flat(new THREE.CylinderGeometry(.5,.8,.18,7)),dirtM,0,.07,0));
  for(let i=0;i<6;i++){const a=i/6*TAU+.3,r=mesh(flat(new THREE.ConeGeometry(.08,.7,4)),stemM,Math.sin(a)*.42,.08,Math.cos(a)*.42);r.rotation.set(Math.cos(a)*1.25,0,-Math.sin(a)*1.25);rig.add(r)}
  /* one head: upper skull + hinged lower jaw (mouth faces +z), limp fangs, twirling tongue, eyes */
  function makeHead(parent,sc,crownOn){
    const head=new THREE.Group();head.scale.setScalar(sc);parent.add(head);
    const up=mesh(flat(new THREE.IcosahedronGeometry(.52,0)),leafM,0,.2,0);up.scale.set(1.05,.72,1);head.add(up);
    head.add(mesh(flat(new THREE.CylinderGeometry(.5,.5,.06,9)),lipM,0,-.02,.02));
    const inner=mesh(flat(new THREE.IcosahedronGeometry(.42,0)),mouthM,0,-.04,.1);inner.scale.set(1,.55,1);head.add(inner);
    const jaw=new THREE.Group();jaw.position.set(0,-.02,-.3);head.add(jaw);
    const lo=mesh(flat(new THREE.IcosahedronGeometry(.47,0)),leafM,0,-.12,.3);lo.scale.set(1,.4,1);jaw.add(lo);
    const fangs=[];[-.27,-.1,.1,.27].forEach((x,i)=>{const p=new THREE.Group();p.position.set(x,-.05,.42-Math.abs(x)*.35);head.add(p);
      const f=mesh(flat(new THREE.ConeGeometry(.035,.13,3)),fangM,0,-.065,0);f.rotation.x=Math.PI;p.add(f);p.userData.i=i;fangs.push(p)});
    const tongue=[];let par=new THREE.Group();par.position.set(0,-.06,.25);jaw.add(par);const troot=par;
    for(let i=0;i<6;i++){const sg=new THREE.Group();sg.position.z=i?.13:0;par.add(sg);sg.add(mesh(new THREE.BoxGeometry(.17-i*.015,.05,.15),tongueM,0,0,.07));tongue.push(sg);par=sg}
    const tip=new THREE.Object3D();tip.position.z=.15;par.add(tip);
    [-1,1].forEach(s=>{head.add(mesh(flat(new THREE.OctahedronGeometry(.1,0)),eyeM,s*.2,.42,.22));head.add(mesh(new THREE.BoxGeometry(.04,.08,.03),pupM,s*.2,.43,.31))});
    let crown=null;if(crownOn){crown=new THREE.Group();crown.position.y=.52;head.add(crown);
      for(let i=0;i<3;i++){const lf=mesh(flat(new THREE.ConeGeometry(.13,.55,4)),leafM,0,.25,0);lf.scale.z=.3;const p=new THREE.Group();p.rotation.set(-.5,i/3*TAU,0);p.add(lf);crown.add(p)}}
    return {head,up,jaw,fangs,tongue,troot,tip,crown,ph:Math.random()*6,sp:.6+Math.random()*.9};
  }
  /* long, very bendy stalk: eighteen short jointed segments (knuckles hide the seams) with a built-in S-curve */
  const NS=18,segs=[];let par=rig;
  for(let i=0;i<NS;i++){const f=i/NS,b=.19-.1*f,t=.19-.1*(i+1)/NS,h=.27,sg=new THREE.Group();sg.position.y=i?h:0;sg.base=Math.sin(f*TAU*2)*.03;par.add(sg);
    sg.add(mesh(flat(new THREE.CylinderGeometry(t,b,h,6)),stemM,0,h/2,0));sg.add(mesh(flat(new THREE.IcosahedronGeometry(t*1.08,0)),stemM,0,h,0));sg.h=h;segs.push(sg);par=sg;
    if(i%2){const s=i%4===1?1:-1,lf=mesh(flat(new THREE.ConeGeometry(.1,.34,4)),leafM,-s*.15,h*.4,0);lf.scale.z=.3;lf.rotation.z=s*1.1;sg.add(lf)}}
  /* eight small heads, one per seed: seven on little side branches spiralling up the stalk, one on top */
  const heads=[],branches=[];
  [3,5,7,9,11,13,15].forEach((si,k)=>{const y=.14;
    const s=k%2?1:-1,yaw=(k%4<2?.45:-.45),len=.45+(k%3)*.08;
    const spin=new THREE.Group();spin.position.y=y;spin.rotation.y=yaw;segs[si].add(spin);
    const br=new THREE.Group();br.base=-s*.95;br.rotation.z=br.base;spin.add(br);branches.push(br);
    br.add(mesh(flat(new THREE.CylinderGeometry(.04,.06,len,5)),stemM,0,len/2,0));
    const un=new THREE.Group();un.position.y=len;un.rotation.z=s*.95;br.add(un);
    const face=new THREE.Group();face.rotation.y=-yaw;un.add(face);
    const hd=makeHead(face,.36+(k%2)*.04,false);hd.head.position.y=.08;heads.push(hd)});
  const top=makeHead(segs[NS-1],.5,true);top.head.position.y=.4;heads.push(top);
  o.add(blob(1.3));
  return {o,rig,segs,heads,branches,head:top.head,mats:[leafM,stemM,lipM],hy:2.3,barY:5.8,r:.6};
}
function animSapling(g,dt){
  const t=g.t,m=g.mode;
  /* grow out of the ground when the battle starts */
  g.age=(g.age||0)+dt;const gq=Math.min(1,g.age/1.3);
  if(!g.sprouted){g.sprouted=true;burst(g.pos.clone().setY(.2),0x7a5530,18,3,.14);sfx('crumble')}
  if(gq<1&&Math.random()<dt*25)puff(g.pos.clone().setY(.1),0x7a5530,{n:1,spd:1.2,up:1.5,life:.4,size:.08});
  const e=gq<1?1+2.2*Math.pow(gq-1,3)+1.2*Math.pow(gq-1,2):1;
  g.rig.scale.set(Math.max(.05,Math.min(1,gq*1.6))*1,Math.max(.02,e),Math.max(.05,Math.min(1,gq*1.6)));
  /* idle: the whole stalk weaves and dances in place (a wave rolls up it, hips twist, little bobs);
     attacking: the dance calms, every mouth gapes, the spitting head lunges, tongues whirl in loops */
  const d=m?.35:1;
  let tilt=0,wild=0;
  if(m==='inhale'){const k=Math.min(1,g.mt/.4);tilt=-.35*k;wild=k}else if(m==='spit')wild=1;
  /* bounce: roots stay planted; the stalk springs like a coil, stretching up then squashing down on each beat */
  const dn=t*.25,hp=(dn*1.6)%1,air=hp<.55?Math.sin(hp/.55*Math.PI):0,land=hp>=.55?Math.sin((hp-.55)/.45*Math.PI):0;
  g.rig.rotation.y=Math.sin(dn*.8)*.5*d+air*Math.sin(dn*1.6*Math.PI)*.25*d;
  if(gq>=1){const sq=1+air*.16*d-land*.2*d;g.rig.scale.set(1+(1-sq)*.5,sq,1+(1-sq)*.5)}
  /* slinky weave: S-bends ripple up the stalk, trading between forward/back and side to side.
     Each bend spans the whole stalk so the curves mostly cancel out, plus a gentle drifting lean (half the old one) */
  const lx=Math.sin(dn*1.1)*.03+Math.sin(dn*2.7)*.015,lz=Math.cos(dn*.9)*.03+Math.sin(dn*2.2)*.015;
  const mx=Math.sin(dn*.8),fb=.14*(.55+.45*mx)*d,sd=.14*(.55-.45*mx)*d,K=1.6*TAU/g.segs.length;
  g.segs.forEach((sg,i)=>{
    sg.rotation.x=Math.sin(dn*2.6-i*K)*fb+lx*d*.5+tilt*.05;
    sg.rotation.z=sg.base*(1+.35*Math.sin(dn*1.3))+Math.sin(dn*3.1-i*K+1.3)*sd+lz*d*.5-land*sg.base*.6*d});
  g.branches.forEach((br,j)=>{br.rotation.z=br.base+Math.sin(dn*2.6+j*1.3)*.18*d;br.rotation.x=Math.cos(dn*2.1+j)*.12*d});
  g.heads.forEach((h,j)=>{
    /* idle: every head lives on its own clock. Random-interval chomps, its own look-around, and lick bursts */
    const tt=t*h.sp+h.ph;
    if(h.cn==null){h.cn=t+Math.random()*2.5;h.ln=t+Math.random()*3;h.lk=0;h.ck=9}
    if(t>h.cn){h.ck=0;h.cn=t+.8+Math.random()*2.8}h.ck+=dt;
    if(t>h.ln){h.lk=1.2+Math.random();h.ln=t+1.5+Math.random()*3.5}h.lk=Math.max(0,h.lk-dt);
    const ch=h.ck<.45?(h.ck<.18?h.ck/.18*.9:.9*(1-(h.ck-.18)/.27)-.25*Math.sin((h.ck-.18)/.27*Math.PI)):0;
    let open=.2+Math.sin(tt*1.7)*.1+ch+(h.lk>0?.35:0),cheek=1,lunge=ch*.15,ht=tilt;
    const look=m?0:1;h.head.rotation.y=(Math.sin(tt*.9+j)*.55+Math.sin(tt*2.3)*.15)*look;h.head.rotation.z=Math.sin(tt*1.3+j*2)*.25*look;
    if(m==='inhale')open=.4+.75*wild+Math.sin(tt*9)*.08,cheek=1+.12*wild;
    else if(m==='spit'){const k=j===g.hi?Math.max(0,1-g.mt/.15):0;ht=.4*k-.3*(1-k);open=.95+.3*k+Math.sin(tt*11)*.07;lunge=.3*k;cheek=1.1-.1*k}
    h.head.rotation.x=ht*.5-open*.22;h.head.position.z=lunge;
    h.jaw.rotation.x=open;h.up.scale.set(1.05*cheek,.72*cheek,cheek);
    if(h.crown)h.crown.rotation.y=Math.sin(tt*.9)*.3+wild*t*4;
    h.fangs.forEach(f=>{f.rotation.z=Math.sin(tt*(5+wild*7)+f.userData.i*1.7)*(.35+wild*.25);f.rotation.x=Math.sin(tt*4.2+f.userData.i)*.25});
    const lick=Math.min(1,h.lk*3),w=1.2+lick*5+wild*6.5,amp=.25+lick*.5+wild*.5;h.tp=(h.tp||h.ph)+dt*h.sp*w;
    h.troot.rotation.y=Math.sin(h.tp)*amp;h.troot.rotation.x=-.25-open*.35+Math.cos(h.tp)*amp*.7;h.troot.scale.setScalar(1+wild*.35);
    h.tongue.forEach((s,i)=>{if(!i)return;const ph=h.tp-i*.75;s.rotation.x=.25+Math.cos(ph)*(.3+wild*.2);s.rotation.y=Math.sin(ph)*(.4+wild*.3);s.rotation.z=Math.sin(tt*3.1-i*.8)*.35});
    if(Math.random()<dt*(1+lick*6+wild*12)){const p=new V();h.tip.getWorldPosition(p);puff(p,0xcff4ff,{n:1,spd:.05+wild*.9,g:7,life:.7,size:.05})}
  });
  g.glowing=m==='inhale';
  if(g.glowing){const k=Math.min(1,g.mt/.5);g.mats[2].emissive.setRGB(.45*k,.1*k,.05*k)}
}
