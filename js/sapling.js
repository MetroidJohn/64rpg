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
    return {head,up,jaw,fangs,tongue,troot,tip,crown,ph:Math.random()*6};
  }
  /* long stalk: four bendy segments */
  const segs=[];let par=rig;
  [[.2,.16,.6],[.16,.13,.6],[.13,.11,.55],[.11,.09,.5]].forEach(([b,t,h],i)=>{const sg=new THREE.Group();sg.position.y=i?segs[i-1].h:0;par.add(sg);
    sg.add(mesh(flat(new THREE.CylinderGeometry(t,b,h,5)),stemM,0,h/2,0));sg.h=h;segs.push(sg);par=sg;
    [-1,1].forEach(s=>{if((i+(s>0))%2)return;const lf=mesh(flat(new THREE.ConeGeometry(.13,.45,4)),leafM,s*.2,h*.5,0);lf.scale.z=.3;lf.rotation.z=-s*1.1;sg.add(lf)})});
  /* heads: big one on top, three smaller ones on side branches */
  const heads=[];
  const top=makeHead(segs[3],1,true);top.head.position.y=.62;heads.push(top);
  [[0,-1,.5,.62],[1,1,.4,.6],[2,-1,.35,.55]].forEach(([si,s,y,sc])=>{
    const br=new THREE.Group();br.position.set(0,y,0);br.rotation.z=-s*.9;segs[si].add(br);
    br.add(mesh(flat(new THREE.CylinderGeometry(.06,.09,.55,5)),stemM,0,.27,0));
    const hd=makeHead(br,sc,false);hd.head.position.y=.6;hd.head.rotation.z=s*.9;heads.push(hd)});
  o.add(blob(1.3));
  return {o,rig,segs,heads,head:top.head,mats:[leafM,stemM,lipM],hy:1.8,barY:3.35,r:.6};
}
function animSapling(g,dt){
  const t=g.t,m=g.mode;
  /* grow out of the ground when the battle starts */
  g.age=(g.age||0)+dt;const gq=Math.min(1,g.age/1.3);
  if(!g.sprouted){g.sprouted=true;burst(g.pos.clone().setY(.2),0x7a5530,18,3,.14);sfx('crumble')}
  if(gq<1&&Math.random()<dt*25)puff(g.pos.clone().setY(.1),0x7a5530,{n:1,spd:1.2,up:1.5,life:.4,size:.08});
  const e=gq<1?1+2.2*Math.pow(gq-1,3)+1.2*Math.pow(gq-1,2):1;
  g.rig.scale.set(Math.max(.05,Math.min(1,gq*1.6))*1,Math.max(.02,e),Math.max(.05,Math.min(1,gq*1.6)));
  /* idle sway and big chomps; attacking: every mouth gapes, the spitting head lunges, tongues whirl in loops */
  const sway=Math.sin(t*1.6)*.07*(m?.4:1);
  let tilt=0,wild=0;
  if(m==='inhale'){const k=Math.min(1,g.mt/.4);tilt=-.35*k;wild=k}else if(m==='spit')wild=1;
  g.segs.forEach((sg,i)=>{sg.rotation.x=sway*(.5+i*.2)+tilt*.15;sg.rotation.z=Math.sin(t*1.1+i)*.04});
  g.heads.forEach((h,j)=>{
    const tt=t+h.ph;let open=.4+Math.sin(tt*2.3)*.22,cheek=1,lunge=0,ht=tilt;
    if(m==='inhale')open=.4+.75*wild+Math.sin(tt*9)*.08,cheek=1+.12*wild;
    else if(m==='spit'){const k=j===g.hi?Math.max(0,1-g.mt/.15):0;ht=.4*k-.3*(1-k);open=.95+.3*k+Math.sin(tt*11)*.07;lunge=.3*k;cheek=1.1-.1*k}
    h.head.rotation.x=ht*.5-open*.22;h.head.position.z=lunge;
    h.jaw.rotation.x=open;h.up.scale.set(1.05*cheek,.72*cheek,cheek);
    if(h.crown)h.crown.rotation.y=Math.sin(tt*.9)*.3+wild*t*4;
    h.fangs.forEach(f=>{f.rotation.z=Math.sin(tt*(5+wild*7)+f.userData.i*1.7)*(.35+wild*.25);f.rotation.x=Math.sin(tt*4.2+f.userData.i)*.25});
    const w=2.6+wild*6.5,amp=.55+wild*.5;
    h.troot.rotation.y=Math.sin(tt*w)*amp;h.troot.rotation.x=-.25-open*.35+Math.cos(tt*w)*amp*.7;h.troot.scale.setScalar(1+wild*.35);
    h.tongue.forEach((s,i)=>{if(!i)return;const ph=tt*w-i*.75;s.rotation.x=.25+Math.cos(ph)*(.3+wild*.2);s.rotation.y=Math.sin(ph)*(.4+wild*.3);s.rotation.z=Math.sin(tt*3.1-i*.8)*.35});
    if(Math.random()<dt*(3+wild*12)){const p=new V();h.tip.getWorldPosition(p);puff(p,0xcff4ff,{n:1,spd:.05+wild*.9,g:7,life:.7,size:.05})}
  });
  g.glowing=m==='inhale';
  if(g.glowing){const k=Math.min(1,g.mt/.5);g.mats[2].emissive.setRGB(.45*k,.1*k,.05*k)}
}
