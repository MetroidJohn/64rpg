// Spitting Sapling: a rooted plant creature. Grows out of the ground when battle starts,
// never moves, and spits 8 seeds in a row at the player (ATTACK.sap in battle.js).
function buildSapling(){
  const o=new THREE.Group(),rig=new THREE.Group();o.add(rig);
  const leafM=lam(0x5fae3c),stemM=lam(0x6b8a2e),lipM=lam(0x3f7d2a),mouthM=lam(0x5a0f1e),tongueM=lam(0xff6f9a),fangM=lam(0xfffbe6),dirtM=lam(0x5a3d22),eyeM=basic(0xfff06a),pupM=basic(0x15101c);
  /* dirt mound and roots */
  o.add(mesh(flat(new THREE.CylinderGeometry(.42,.7,.16,7)),dirtM,0,.06,0));
  for(let i=0;i<5;i++){const a=i/5*TAU+.3,r=mesh(flat(new THREE.ConeGeometry(.07,.6,4)),stemM,Math.sin(a)*.38,.08,Math.cos(a)*.38);r.rotation.set(Math.cos(a)*1.25,0,-Math.sin(a)*1.25);rig.add(r)}
  /* stem: two bendy segments */
  const s1=new THREE.Group();rig.add(s1);s1.add(mesh(flat(new THREE.CylinderGeometry(.11,.17,.6,5)),stemM,0,.3,0));
  const s2=new THREE.Group();s2.position.y=.6;s1.add(s2);s2.add(mesh(flat(new THREE.CylinderGeometry(.09,.11,.5,5)),stemM,0,.25,0));
  [-1,1].forEach(s=>{const lf=mesh(flat(new THREE.ConeGeometry(.14,.5,4)),leafM,s*.22,.3,0);lf.scale.z=.3;lf.rotation.z=-s*1.1;s1.add(lf)});
  /* head: upper skull + hinged lower jaw, big mouth facing +z */
  const head=new THREE.Group();head.position.y=.62;s2.add(head);
  const up=mesh(flat(new THREE.IcosahedronGeometry(.52,0)),leafM,0,.2,0);up.scale.set(1.05,.72,1);head.add(up);
  head.add(mesh(flat(new THREE.CylinderGeometry(.5,.5,.06,9)),lipM,0,-.02,.02));
  const inner=mesh(flat(new THREE.IcosahedronGeometry(.42,0)),mouthM,0,-.04,.1);inner.scale.set(1,.55,1);head.add(inner);
  const jaw=new THREE.Group();jaw.position.set(0,-.02,-.3);head.add(jaw);
  const lo=mesh(flat(new THREE.IcosahedronGeometry(.47,0)),leafM,0,-.12,.3);lo.scale.set(1,.4,1);jaw.add(lo);
  /* tiny limp fangs hanging off the upper lip */
  const fangs=[];[-.27,-.1,.1,.27].forEach((x,i)=>{const p=new THREE.Group();p.position.set(x,-.05,.42-Math.abs(x)*.35);head.add(p);
    const f=mesh(flat(new THREE.ConeGeometry(.035,.13,3)),fangM,0,-.065,0);f.rotation.x=Math.PI;p.add(f);p.userData.i=i;fangs.push(p)});
  /* cartoon tongue: a chain of segments that twirls */
  const tongue=[];let par=new THREE.Group();par.position.set(0,-.06,.25);jaw.add(par);const troot=par;
  for(let i=0;i<6;i++){const sg=new THREE.Group();sg.position.z=i?.13:0;par.add(sg);const m=mesh(new THREE.BoxGeometry(.17-i*.015,.05,.15),tongueM,0,0,.07);sg.add(m);tongue.push(sg);par=sg}
  const tip=new THREE.Object3D();tip.position.z=.15;par.add(tip);
  /* beady eyes on top and a leafy sprout */
  [-1,1].forEach(s=>{head.add(mesh(flat(new THREE.OctahedronGeometry(.1,0)),eyeM,s*.2,.42,.22));head.add(mesh(new THREE.BoxGeometry(.04,.08,.03),pupM,s*.2,.43,.31))});
  const crown=new THREE.Group();crown.position.y=.52;head.add(crown);
  for(let i=0;i<3;i++){const lf=mesh(flat(new THREE.ConeGeometry(.13,.55,4)),leafM,0,.25,0);lf.scale.z=.3;const p=new THREE.Group();p.rotation.set(-.5,i/3*TAU,0);p.add(lf);crown.add(p)}
  o.add(blob(1.1));
  return {o,rig,s1,s2,head,jaw,up,fangs,tongue,troot,tip,crown,mats:[leafM,stemM,lipM],hy:1.3,barY:2.35,r:.55};
}
function animSapling(g,dt){
  const t=g.t,m=g.mode;
  /* grow out of the ground when the battle starts */
  g.age=(g.age||0)+dt;const gq=Math.min(1,g.age/1.3);
  if(!g.sprouted){g.sprouted=true;burst(g.pos.clone().setY(.2),0x7a5530,18,3,.14);sfx('crumble')}
  if(gq<1&&Math.random()<dt*25)puff(g.pos.clone().setY(.1),0x7a5530,{n:1,spd:1.2,up:1.5,life:.4,size:.08});
  const e=gq<1?1+2.2*Math.pow(gq-1,3)+1.2*Math.pow(gq-1,2):1;
  g.rig.scale.set(Math.max(.05,Math.min(1,gq*1.6))*1,Math.max(.02,e),Math.max(.05,Math.min(1,gq*1.6)));
  /* idle sway and big chomps; attacking: mouth gapes wide, tongue whirls in circles */
  let sway=Math.sin(t*1.6)*.08,tilt=0,open=.4+Math.sin(t*2.3)*.22,cheek=1,lunge=0,wild=0;
  if(m==='inhale'){const k=Math.min(1,g.mt/.5);tilt=-.5*k;open=.4+.75*k+Math.sin(t*9)*.08;cheek=1+.12*k;sway*=.3;wild=k}
  else if(m==='spit'){const k=Math.max(0,1-g.mt/.18);tilt=.4*k-.3*(1-k);open=.95+.3*k+Math.sin(t*11)*.07;lunge=.3*k;cheek=1.1-.1*k;wild=1}
  g.s1.rotation.x=sway*.6+tilt*.3;g.s2.rotation.x=sway+tilt*.6;g.s1.rotation.z=Math.sin(t*1.1)*.05;
  g.head.rotation.x=tilt*.4-open*.22;g.head.position.z=lunge;
  g.jaw.rotation.x=open;g.up.scale.set(1.05*cheek,.72*cheek,cheek);
  g.crown.rotation.y=Math.sin(t*.9)*.3+wild*t*4;
  /* limp little fangs dangle and wobble */
  g.fangs.forEach(f=>{f.rotation.z=Math.sin(t*(5+wild*7)+f.userData.i*1.7)*(.35+wild*.25);f.rotation.x=Math.sin(t*4.2+f.userData.i)*.25});
  /* tongue swirls in loops out of the mouth; faster, longer and wilder when attacking */
  const w=2.6+wild*6.5,amp=.55+wild*.5;
  g.troot.rotation.y=Math.sin(t*w)*amp;g.troot.rotation.x=-.25-open*.35+Math.cos(t*w)*amp*.7;g.troot.scale.setScalar(1+wild*.35);
  g.tongue.forEach((s,i)=>{if(!i)return;const ph=t*w-i*.75;s.rotation.x=.25+Math.cos(ph)*(.3+wild*.2);s.rotation.y=Math.sin(ph)*(.4+wild*.3);s.rotation.z=Math.sin(t*3.1-i*.8)*.35});
  /* saliva drips from the tongue */
  if(Math.random()<dt*(6+wild*22)){const p=new V();g.tip.getWorldPosition(p);puff(p,0xcff4ff,{n:1,spd:.05+wild*.9,g:7,life:.7,size:.05})}
  g.glowing=m==='inhale';
  if(g.glowing){const k=Math.min(1,g.mt/.5);g.mats[2].emissive.setRGB(.45*k,.1*k,.05*k)}
}
