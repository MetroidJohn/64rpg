// The player wizard, built procedurally, and the player state P.
/* ---------- the wizard (all procedural) ---------- */
const SKIN=0xf0bf92;
const wiz=new THREE.Group();
const fm=(geo,mat,x,y,z)=>mesh(flat(geo),mat,x,y,z);
const robeM=lam(0xffffff,robeT),capeM=new THREE.MeshLambertMaterial({color:0xa3243a,side:THREE.DoubleSide}),goldM=lam(0xd9a531),leatherM=lam(0x5a3620),skinM=lam(SKIN),hairM=lam(0xdcd8e6);
/* body: six flat sides, flared robe, cape, collar, belt */
wiz.add(fm(new THREE.CylinderGeometry(.28,.6,1.1,6).rotateY(Math.PI/6),robeM,0,.58,0));
wiz.add(fm(new THREE.CylinderGeometry(.22,.3,.46,6).rotateY(Math.PI/6),robeM,0,1.1,0));
wiz.add(fm(new THREE.CylinderGeometry(.2,.37,.24,6).rotateY(Math.PI/6),capeM,0,1.3,0));
[-1,1].forEach(s=>wiz.add(fm(new THREE.OctahedronGeometry(.055,0),goldM,s*.15,1.25,.27)));
wiz.add(fm(new THREE.CylinderGeometry(.32,.32,.09,6).rotateY(Math.PI/6),leatherM,0,.86,0));
wiz.add(fm(new THREE.BoxGeometry(.13,.12,.05),goldM,0,.86,.29));
const bag=fm(new THREE.BoxGeometry(.12,.2,.22),leatherM,-.34,.72,.02);bag.rotation.z=.12;wiz.add(bag);
const cape=fm(new THREE.CylinderGeometry(.32,.74,1.13,6,1,true,Math.PI*.68,Math.PI*.64).translate(0,-.565,0),capeM,0,1.24,-.02);wiz.add(cape);
/* head: hexagonal block with a tapered jaw */
const head=new THREE.Group();head.position.y=1.56;wiz.add(head);
head.add(fm(new THREE.CylinderGeometry(.2,.14,.42,6).rotateY(Math.PI/6),skinM,0,0,0));
head.add(fm(new THREE.BoxGeometry(.3,.16,.16),hairM,0,.04,-.1));
[-1,1].forEach(s=>{
  const ear=fm(new THREE.ConeGeometry(.05,.16,3),skinM,s*.19,.02,-.02);ear.rotation.z=-s*Math.PI/2;head.add(ear);
  head.add(fm(new THREE.BoxGeometry(.065,.05,.02),basic(0xffffff),s*.07,.04,.168));
  head.add(fm(new THREE.BoxGeometry(.03,.04,.02),basic(0x1b2a6b),s*.065,.035,.178));
  const brow=fm(new THREE.BoxGeometry(.1,.035,.05),hairM,s*.075,.095,.16);brow.rotation.z=-s*.28;head.add(brow);
  const mus=fm(new THREE.BoxGeometry(.13,.045,.05),hairM,s*.065,-.085,.15);mus.rotation.z=s*.35;head.add(mus);
});
const nose=fm(new THREE.ConeGeometry(.05,.15,4).rotateY(Math.PI/4).rotateX(Math.PI/2),lam(0xe0a07e),0,-.02,.2);head.add(nose);
const beard=fm(new THREE.ConeGeometry(.17,.55,4).rotateY(Math.PI/4).rotateX(Math.PI),hairM,0,-.3,.17);beard.rotation.x=-.35;head.add(beard);
/* hat: wide flat brim, gold band, bent tip */
head.add(fm(new THREE.CylinderGeometry(.44,.48,.05,8),robeM,0,.21,0));
head.add(fm(new THREE.CylinderGeometry(.25,.26,.08,6).rotateY(Math.PI/6),goldM,0,.27,0));
const hat=fm(new THREE.CylinderGeometry(.08,.25,.62,6).rotateY(Math.PI/6),robeM,0,.54,0);hat.rotation.z=.06;head.add(hat);
const bend=new THREE.Group();bend.position.y=.3;bend.rotation.z=.75;hat.add(bend);
bend.add(fm(new THREE.ConeGeometry(.08,.42,5),robeM,0,.2,0));
const hatTip=bend;
/* arms: square flared sleeves, gold cuffs, blocky hands */
function arm(side){
  const p=new THREE.Group();p.position.set(side*.31,1.29,0);
  p.add(fm(new THREE.BoxGeometry(.2,.12,.22),capeM,0,.02,0));
  p.add(fm(new THREE.CylinderGeometry(.08,.16,.48,4).rotateY(Math.PI/4),robeM,0,-.24,0));
  p.add(fm(new THREE.CylinderGeometry(.17,.17,.06,4).rotateY(Math.PI/4),goldM,0,-.48,0));
  p.add(fm(new THREE.BoxGeometry(.11,.12,.11),skinM,0,-.56,0));
  p.rotation.z=side*.18;wiz.add(p);return p;
}
const armL=arm(-1),armR=arm(1);
const staff=new THREE.Group();staff.position.set(0,-.56,0);armR.add(staff);
staff.add(fm(new THREE.CylinderGeometry(.035,.045,1.7,5),lam(0x7a4b25),0,.25,0));
[0,1,2].forEach(i=>{const c=fm(new THREE.ConeGeometry(.04,.22,3),goldM,Math.sin(i*TAU/3)*.11,1.06,Math.cos(i*TAU/3)*.11);c.rotation.set(Math.cos(i*TAU/3)*-.5,0,Math.sin(i*TAU/3)*.5);staff.add(c)});
const gemMat=basic(0xffffff);const gem=mesh(new THREE.OctahedronGeometry(.11,0),gemMat,0,1.14,0);staff.add(gem);
const gemGlow=mesh(new THREE.OctahedronGeometry(.22,0),basic(0xffffff,{transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}),0,1.14,0);staff.add(gemGlow);
/* pointed boots */
[-.14,.14].forEach(x=>wiz.add(fm(new THREE.ConeGeometry(.09,.32,4).rotateY(Math.PI/4).rotateX(Math.PI/2),leatherM,x,.07,.16)));
wiz.add(blob(1.3));
scene.add(wiz);
const P={pos:new V(0,0,5),face:Math.PI,walk:0,cast:0,swing:0,mana:100,spd:5.2};

