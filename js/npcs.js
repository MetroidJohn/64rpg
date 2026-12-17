// Town NPC models, built in code: peasants (P-), guards (G-), royalty (R-), nobles (N-), casters (C-).
// NPC.list holds 84 designs, each with an id like "P-07", a category k, a short role/note and make(),
// which returns a rig {root, torso, head, L, R, anims...}. NPC.idle(p,t) plays the shared idle.
// Concept page: https://claude.ai/artifact/6G1YWSUmNYkNXtvfBN1MM2 (same code).
const NPC=(()=>{
/* greyscale cloth textures, tinted by material colour */
const clothT=tex(16,(x,s)=>noise(x,s,'#ffffff',['#e6e6e6','#f2f2f2','#d8d8d8']));
const checkT=tex(16,(x,s)=>{noise(x,s,'#ffffff',['#eeeeee']);x.fillStyle='rgba(0,0,0,.22)';for(let i=0;i<s;i+=4){x.fillRect(i,0,1,s);x.fillRect(0,i,s,1)}});
const mailT=tex(16,(x,s)=>{x.fillStyle='#9a9a9a';x.fillRect(0,0,s,s);for(let y=0;y<s;y+=3)for(let i=(y/3%2)*2;i<s;i+=4){x.fillStyle='#e8e8e8';x.fillRect(i,y,2,1);x.fillStyle='#5a5a5a';x.fillRect(i,y+1,2,1)}});
const strawT=tex(16,(x,s)=>{noise(x,s,'#e3c36a',['#d4b055','#efd585','#c9a24a']);x.fillStyle='rgba(120,80,20,.35)';for(let i=0;i<s;i+=3)x.fillRect(0,i,s,1)});
const rivetT=tex(16,(x,s)=>{noise(x,s,'#7a2a2a',['#6a2222','#8a3232']);x.fillStyle='#e8c25a';for(let y=2;y<s;y+=4)for(let i=2;i<s;i+=4)x.fillRect(i,y,1,1)});
const woodT=tex(16,(x,s)=>{noise(x,s,'#7a4b25',['#6a3f1e','#865631']);x.fillStyle='rgba(40,20,5,.35)';for(let i=0;i<s;i+=5)x.fillRect(i,0,1,s)});
/* town crest (original): gold star over a white tower on teal */
const crestT=tex(32,(x,s)=>{x.fillStyle='#1f6a72';x.fillRect(0,0,s,s);x.fillStyle='#d9a531';x.fillRect(0,0,s,2);x.fillRect(0,s-2,s,2);x.fillRect(0,0,2,s);x.fillRect(s-2,0,2,s);
  x.fillStyle='#efe8d8';x.fillRect(11,14,10,12);[11,15,19].forEach(a=>x.fillRect(a,11,2,3));x.fillStyle='#1f6a72';x.fillRect(14,20,4,6);
  x.fillStyle='#ffd65a';x.beginPath();for(let i=0;i<10;i++){const a=i*TAU/10-Math.PI/2,r=i%2?2:5;x[i?'lineTo':'moveTo'](16+Math.cos(a)*r,7+Math.sin(a)*r)}x.fill()});
const G=()=>new THREE.Group();
const kid=p=>{p.root.scale.setScalar(.62);p.head.scale.setScalar(1.35);p.head.position.y=.92},old=(p,h=.25)=>{p.torso.rotation.x=h;p.head.rotation.x=-h*.8};
const cyl=(rt,rb,h,n=6)=>new THREE.CylinderGeometry(rt,rb,h,n).rotateY(Math.PI/n);
const box=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
const cone=(r,h,n=4)=>new THREE.ConeGeometry(r,h,n);
const dome=(r,n=6)=>new THREE.SphereGeometry(r,n,3,0,TAU,0,Math.PI/2);
const cl=(c,t)=>lam(c,t||clothT);
const STEEL=0xb4b8c2,IRON=0x6e717a,GOLD=0xd9a531,LEATHER=0x5a3620,WOOD=0x7a4b25;
const steel=lam(STEEL),iron=lam(IRON),gold=lam(GOLD),leather=lam(LEATHER),wood=lam(0xffffff,woodT);
/* ---------- base body: hips, two-part legs and arms, hex head ---------- */
function person(o){
  const w=o.w||1,f=o.sex=='f',root=G(),rig=G();root.add(rig);
  const sk=lam(o.skin),shirt=cl(o.shirt,o.shirtT),pants=cl(o.pants||0x5a4632,o.pantsT),boot=lam(o.boots||0x4a2e1a),hair=lam(o.hair||0x3a2414);
  const sleeve=o.sleeve?cl(o.sleeve,o.sleeveT):shirt;
  const hips=G();hips.position.y=.8;rig.add(hips);
  const legs=[];
  [-1,1].forEach(s=>{const th=G();th.position.set(s*.12*w,0,0);hips.add(th);
    th.add(fm(cyl(.11*w,.09,.42,5).translate(0,-.21,0),pants));
    const kn=G();kn.position.y=-.4;th.add(kn);
    kn.add(fm(cyl(.09,.075,.32,5).translate(0,-.16,0),o.greave||pants));
    kn.add(fm(cyl(.088,.088,.12,5),boot,0,-.29,0));
    kn.add(fm(box(.15,.09,.26),boot,0,-.355,.04));legs.push(th)});
  const torso=G();torso.position.y=.02;hips.add(torso);
  const sh=f?.26:.31;
  if(f){torso.add(fm(cyl(.21*w,.23*w,.26),shirt,0,.14,0));const ch=fm(cyl(.26*w,.21*w,.32),shirt,0,.43,0);ch.scale.z=.9;torso.add(ch)}
  else{torso.add(fm(cyl(.27*w,.26*w,.28),shirt,0,.14,0));const ch=fm(cyl(.31*w,.27*w,.34),shirt,0,.44,0);ch.scale.z=.85;torso.add(ch)}
  if(o.belly)torso.add(fm(new THREE.IcosahedronGeometry(.27*w,0),shirt,0,.18,.07));
  torso.add(fm(cyl(.07,.085,.14,5),sk,0,.65,0));
  if(o.tunic)hips.add(fm(cyl(.27*w,.33*w,o.tunic),o.tunicM||shirt,0,-o.tunic/2+.06,0));
  if(o.dress)hips.add(fm(cyl(.23*w,.46*w,.74),cl(o.dress,o.dressT),0,-.31,0));
  if(o.belt){hips.add(fm(cyl((f?.235:.28)*w,(f?.235:.28)*w,.07),lam(o.belt),0,.07,0));if(o.buckle)hips.add(fm(box(.08,.07,.03),gold,0,.07,(f?.215:.255)*w))}
  /* head */
  const head=G();head.position.y=.86;torso.add(head);
  const hr=f?.18:.19,fz=hr*.866+.004;
  head.add(fm(cyl(hr,f?.13:.15,.38),sk));
  const eye=o.eye||0x1b2a6b;
  [-1,1].forEach(s=>{
    head.add(fm(box(.065,.05,.02),basic(0xffffff),s*.07,.03,fz));
    head.add(fm(box(.03,.04,.02),basic(eye),s*.065,.025,fz+.01));
    const br=fm(box(.1,f?.025:.04,.04),hair,s*.075,.09,fz-.005);br.rotation.z=-s*(o.frown?.32:.12);head.add(br);
    if(f)head.add(fm(box(.08,.015,.02),basic(0x1a1020),s*.075,.06,fz+.005));
    head.add(fm(box(.04,.09,.06),sk,s*(hr*.92),.0,-.01));
  });
  head.add(fm(cone(.045,.13,4).rotateY(Math.PI/4).rotateX(Math.PI/2),lam(o.nose||0xe0a07e),0,-.03,fz+.03));
  head.add(fm(box(.09,.022,.02),basic(f?0xb2495a:0x6b3a32),0,-.11,fz-.01));
  if(o.cheeks)[-1,1].forEach(s=>head.add(fm(box(.05,.03,.01),basic(0xe58a8a),s*.11,-.05,fz-.008)));
  /* arms */
  function arm(s){const a=G();a.position.set(s*sh*w,.56,0);torso.add(a);
    a.add(fm(cyl(.075,.085,.3,5).translate(0,-.15,0),sleeve));
    const el=G();el.position.y=-.3;a.add(el);
    el.add(fm(cyl(.07,.06,.26,5).translate(0,-.13,0),o.bare?sk:(o.fore?cl(o.fore,o.foreT):sleeve)));
    if(o.cuff)el.add(fm(cyl(.08,.08,.06,5),lam(o.cuff),0,-.22,0));
    const hand=G();hand.position.y=-.3;el.add(hand);
    hand.add(fm(box(.09,.11,.09),o.glove?lam(o.glove):sk));
    a.rotation.z=s*.12;return{a,el,hand}}
  const p={root,rig,hips,torso,head,legs,L:arm(-1),R:arm(1),f,w,fz,hr,sk,hair,shirt,o,anims:[]};
  root.add(blob(1.1*w));
  return p;
}
/* arm pose: [forward(-)/back(+), out, elbow] ; held props keep a fixed world tilt */
function pose(p,side,x,z,e){const A=p[side];A.a.rotation.x=x;A.a.rotation.z=(side=='R'?1:-1)*z;A.el.rotation.x=e;A.base=[x,A.a.rotation.z,e]}
function hold(p,side,obj,rx=0,y=0,rz=0){const A=p[side];obj.rotation.x=rx-(A.a.rotation.x+A.el.rotation.x);obj.rotation.z=rz-A.a.rotation.z;obj.position.y+=y;A.hand.add(obj);return obj}

/* ---------- hair, hats, faces ---------- */
const H={
  cap(p,c){const m=lam(c);p.head.add(fm(cyl(p.hr+.02,p.hr+.01,.1),m,0,.2,-.005));p.head.add(fm(box(p.hr*1.75,.24,.12),m,0,.06,-.12));return m},
  short(p,c){const m=H.cap(p,c);[-1,0,1].forEach(i=>{const t=fm(cone(.05,.12,4),m,i*.08,.27,.06);t.rotation.x=.6;p.head.add(t)})},
  messy(p,c){const m=H.cap(p,c);for(let i=0;i<7;i++){const a=i/7*TAU,t=fm(cone(.05,.14,3),m,Math.sin(a)*.12,.27,Math.cos(a)*.1-.02);t.rotation.set(Math.cos(a)*.6,0,-Math.sin(a)*.6);p.head.add(t)}},
  fringe(p,c){const m=lam(c);p.head.add(fm(box(p.hr*1.8,.14,.1),m,0,-.01,-.13));[-1,1].forEach(s=>p.head.add(fm(box(.05,.16,.12),m,s*p.hr*.95,.04,-.06)))},
  bun(p,c){const m=H.cap(p,c);p.head.add(fm(new THREE.OctahedronGeometry(.1,0),m,0,.18,-.18))},
  braids(p,c,rib=0xc23b3b){const m=H.cap(p,c);[-1,1].forEach(s=>{for(let i=0;i<4;i++)p.head.add(fm(new THREE.OctahedronGeometry(.055,0),m,s*(.17+i*.01),-.06-i*.085,-.05+i*.01));p.head.add(fm(box(.06,.04,.06),lam(rib),s*.21,-.4,-.02))})},
  braidBack(p,c){const m=H.cap(p,c);for(let i=0;i<6;i++)p.head.add(fm(new THREE.OctahedronGeometry(.06-i*.004,0),m,0,.0-i*.09,-.2-i*.012))},
  pony(p,c){const m=H.cap(p,c);p.head.add(fm(box(.08,.06,.08),lam(0x8a2020),0,.12,-.21));const t=fm(cone(.08,.42,5),m,0,-.08,-.26);t.rotation.x=Math.PI-.25;p.head.add(t)},
  long(p,c){const m=H.cap(p,c);p.head.add(fm(box(p.hr*1.9,.55,.09),m,0,-.15,-.15));[-1,1].forEach(s=>p.head.add(fm(box(.06,.4,.1),m,s*p.hr*.98,-.08,.0)))},
  beard(p,c,len=.3){const b=fm(cone(.15,len,4).rotateY(Math.PI/4).rotateX(Math.PI),lam(c),0,-.12-len/2+.06,p.fz-.03);b.rotation.x=-.25;p.head.add(b)},
  stache(p,c,big){[-1,1].forEach(s=>{const m=fm(box(big?.16:.1,big?.06:.04,.05),lam(c),s*(big?.08:.055),-.08,p.fz+.01);m.rotation.z=s*(big?.45:.3);p.head.add(m)})},
  stubble(p,c){p.head.add(fm(box(p.hr*1.55,.1,.02),lam(c),0,-.13,p.fz-.012))},
  straw(p){const m=lam(0xffffff,strawT);p.head.add(fm(cyl(.44,.46,.035,8),m,0,.2,0));p.head.add(fm(cyl(.17,.23,.2,6),m,0,.31,0));p.head.add(fm(cyl(.235,.235,.05,6),lam(0x8a2f2f),0,.23,0))},
  hood(p,c){const m=new THREE.MeshLambertMaterial({color:c,map:clothT,side:DS});
    p.head.add(fm(new THREE.CylinderGeometry(.24,.27,.46,6,1,true,Math.PI*.3,Math.PI*1.4),m,0,.03,-.01));
    p.head.add(fm(cone(.25,.22,6),m,0,.37,-.02));
    const tail=fm(cone(.06,.55,4),m,0,.2,-.4);tail.rotation.x=-2.1;p.head.add(tail);
    p.torso.add(fm(cyl(.2,.38,.2,6),m,0,.62,0))},
  kerchief(p,c){const m=cl(c,checkT);p.head.add(fm(dome(p.hr+.03),m,0,.1,-.02));const k=fm(cone(.09,.16,3),m,0,.0,-.22);k.rotation.x=-2.4;p.head.add(k)},
  bonnet(p,c){const m=new THREE.MeshLambertMaterial({color:c,map:clothT,side:DS});
    p.head.add(fm(dome(p.hr+.04),m,0,.08,-.03));
    const fr=fm(new THREE.CylinderGeometry(.27,.27,.12,8,1,true),m,0,.05,.03);fr.rotation.x=Math.PI/2-.3;p.head.add(fr);
    [-1,1].forEach(s=>{const r=fm(box(.03,.24,.03),m,s*.15,-.16,.06);r.rotation.z=s*.35;p.head.add(r)})},
};

/* ---------- clothing and armour ---------- */
const A={
  apron(p,c,len=.62){const m=cl(c);p.hips.add(fm(box(.34*p.w,len,.03),m,0,.06-len/2,(p.f?.24:.3)*p.w));p.torso.add(fm(box(.22,.22,.03),m,0,.44,.255*p.w))},
  shawl(p,c){const m=cl(c,checkT);p.torso.add(fm(cyl(.2,.36*p.w,.22,6),m,0,.56,0));const t=fm(cone(.14,.22,3),m,0,.4,-.25);t.rotation.x=Math.PI+.2;p.torso.add(t)},
  cape(p,c,len=1.05){const m=new THREE.MeshLambertMaterial({color:c,map:clothT,side:DS});
    const cp=fm(new THREE.CylinderGeometry(.3*p.w,.6*p.w,len,6,1,true,Math.PI*.68,Math.PI*.64).translate(0,-len/2,0),m,0,.62,-.03);p.torso.add(cp);
    p.torso.add(fm(cyl(.2,.36*p.w,.18,6),m,0,.6,0));[-1,1].forEach(s=>p.torso.add(fm(new THREE.OctahedronGeometry(.045,0),gold,s*.14,.58,.24)));return cp},
  tabard(p,len=.82){const front=lam(0xffffff,crestT),plain=cl(0x1f6a72),z=(p.f?.25:.29)*p.w;
    p.torso.add(fm(box(.34*p.w,len,.03),front,0,.6-len/2,z));p.torso.add(fm(box(.34*p.w,len,.03),plain,0,.6-len/2,-z+.02));
    [-1,1].forEach(s=>p.torso.add(fm(box(.12,.04,.5*p.w),lam(GOLD),s*.1,.61,0)))},
  plate(p){const ch=fm(cyl((p.f?.28:.34)*p.w,(p.f?.23:.29)*p.w,.36),steel,0,.44,0);ch.scale.z=.92;p.torso.add(ch);p.torso.add(fm(box(.04,.3,.04),lam(0xd8dce4),0,.45,(p.f?.24:.29)*p.w))},
  mailSkirt(p,len=.34){p.hips.add(fm(cyl(.29*p.w,.34*p.w,len),lam(0xc8ccd6,mailT),0,-len/2+.05,0))},
  gorget(p){p.torso.add(fm(cyl(.13,.2,.1),steel,0,.63,0))},
  pauldrons(p,m=steel){[-1,1].forEach(s=>{const A=s<0?p.L:p.R;const d=fm(dome(.14),m,0,.0,0);d.rotation.z=s*-.25;A.a.add(d);A.a.add(fm(dome(.12),m,0,-.06,0))})},
  brig(p){const ch=fm(cyl(.34*p.w,.29*p.w,.4),lam(0xffffff,rivetT),0,.42,0);ch.scale.z=.92;p.torso.add(ch)},
  sallet(p){p.head.add(fm(dome(.22),steel,0,.1,0));const t=fm(box(.36,.04,.24),steel,0,.08,-.2);t.rotation.x=-.35;p.head.add(t);p.head.add(fm(cyl(.225,.225,.04,8),iron,0,.11,0))},
  veilHat(p){p.head.add(fm(cyl(.36,.38,.03,8),lam(0xe8e0c8),0,.2,0));p.head.add(fm(cyl(.17,.2,.16,6),lam(0xe8e0c8),0,.28,0));
    p.head.add(mesh(new THREE.CylinderGeometry(.34,.36,.42,8,1,true),new THREE.MeshLambertMaterial({color:0x2a2a2a,transparent:true,opacity:.35,side:DS,depthWrite:false}),0,-.01,0))},
  specs(p){[-1,1].forEach(s=>p.head.add(mesh(new THREE.TorusGeometry(.04,.008,3,6),lam(GOLD),s*.07,.03,p.fz+.02)));p.head.add(fm(box(.05,.008,.008),lam(GOLD),0,.035,p.fz+.02))},
  monocle(p){p.head.add(mesh(new THREE.TorusGeometry(.045,.009,3,6),lam(GOLD),.07,.03,p.fz+.02));const c=fm(box(.006,.3,.006),lam(GOLD),.1,-.12,p.fz);c.rotation.z=.3;p.head.add(c)},
  featherHat(p,c,fc){const b=fm(cyl(.26,.26,.07,8),cl(c),0,.2,0);b.rotation.z=.18;p.head.add(b);p.head.add(fm(cyl(.2,.24,.08,8),cl(c),.03,.25,0));
    const f=fm(cone(.04,.5,4),lam(fc),-.2,.38,-.05);f.rotation.set(-.4,0,.9);p.head.add(f)},
  kettle(p){p.head.add(fm(dome(.225),steel,0,.1,0));p.head.add(fm(new THREE.CylinderGeometry(.25,.4,.09,8),steel,0,.12,0));p.head.add(fm(cyl(.235,.235,.04,8),iron,0,.16,0))},
  great(p){p.head.add(fm(cyl(.235,.235,.5,6),steel,0,.03,0));p.head.add(fm(cyl(.2,.235,.08,6),steel,0,.32,0));
    p.head.add(fm(box(.3,.035,.02),basic(0x0a0a12),0,.04,.21));p.head.add(fm(box(.04,.3,.02),lam(GOLD),0,-.02,.215));
    for(let i=0;i<3;i++)[-1,1].forEach(s=>p.head.add(fm(box(.02,.02,.02),basic(0x0a0a12),s*(.07+i*.035),-.1,.208)))},
  plumed(p,c=0xc23b3b){p.head.add(fm(new THREE.CylinderGeometry(.06,.235,.3,6),steel,0,.22,0));p.head.add(fm(cyl(.24,.24,.06,6),lam(GOLD),0,.1,0));
    p.head.add(fm(box(.04,.2,.03),steel,0,-.02,.2));
    const pm=lam(c);for(let i=0;i<6;i++){const q=fm(box(.06,.1,.1),pm,0,.38+Math.sin(i*.6)*.06,.05-i*.07);q.rotation.x=-.3*i;p.head.add(q)}},
  openHelm(p){p.head.add(fm(dome(.215),steel,0,.09,0));p.head.add(fm(cyl(.22,.22,.06,6),lam(GOLD),0,.1,0));
    [-1,1].forEach(s=>{const c=fm(box(.04,.22,.16),steel,s*.19,-.02,.07);c.rotation.z=s*.1;p.head.add(c);const wg=fm(cone(.06,.2,3),lam(0xefe8d8),s*.21,.24,-.02);wg.rotation.z=-s*.6;p.head.add(wg)})},
  leatherCap(p){p.head.add(fm(dome(.215),leather,0,.08,0));p.head.add(fm(cyl(.22,.22,.05,6),lam(0x3a2414),0,.09,0))},
};

/* ---------- props ---------- */
const PR={
  pitchfork(){const g=G();g.add(fm(cyl(.025,.025,1.7,5),wood));g.add(fm(box(.26,.035,.035),iron,0,.85,0));[-.11,0,.11].forEach(x=>g.add(fm(cone(.014,.32,3),iron,x,1.02,0)));return g},
  sack(){const g=G(),m=lam(0xc9b48a,clothT);const s=fm(new THREE.IcosahedronGeometry(.26,0),m);s.scale.set(1,.8,1.5);g.add(s);g.add(fm(box(.1,.06,.06),lam(0x8a6a3a),0,0,.38));return g},
  axe(){const g=G();g.add(fm(cyl(.025,.03,.85,5),wood,0,.12,0));const h=fm(box(.03,.16,.2),iron,0,.48,.1);g.add(h);g.add(fm(box(.032,.2,.03),lam(0xd8dce4),0,.48,.21));return g},
  sticks(){const g=G();for(let i=0;i<6;i++){const s=fm(cyl(.03,.035,.8,4),wood,(i%3-1)*.06,0,(i>2?.06:0));s.rotation.z=(i-2.5)*.06;g.add(s)}[-.2,.2].forEach(y=>g.add(fm(cyl(.12,.12,.04,6),lam(0x8a6a3a),0,y,.03)));return g},
  bucket(){const g=G();g.add(fm(new THREE.CylinderGeometry(.15,.12,.22,7,1,true),new THREE.MeshLambertMaterial({color:0xffffff,map:woodT,side:DS}),0,-.2,0));
    g.add(fm(new THREE.CircleGeometry(.14,7).rotateX(-Math.PI/2),basic(0xf4f0e6),0,-.13,0));[-.27,-.13].forEach(y=>g.add(fm(cyl(.152,.152,.025,7),iron,0,y,0)));
    const hd=mesh(new THREE.TorusGeometry(.15,.012,3,8,Math.PI),iron,0,-.11,0);g.add(hd);return g},
  basket(){const g=G();g.add(fm(new THREE.CylinderGeometry(.2,.14,.16,8,1,true),new THREE.MeshLambertMaterial({color:0xffffff,map:strawT,side:DS}),0,-.28,0));
    g.add(fm(new THREE.CircleGeometry(.14,8).rotateX(-Math.PI/2),lam(0xffffff,strawT),0,-.35,0));
    [[0,0],[.08,.05],[-.08,.04],[.02,-.09],[-.06,-.06],[.09,-.05]].forEach(([x,z],i)=>g.add(fm(new THREE.IcosahedronGeometry(.055,0),lam(i==3?0x8fbf3a:0xc8302a),x,-.2,z)));
    g.add(mesh(new THREE.TorusGeometry(.19,.015,3,8,Math.PI),lam(0xffffff,strawT),0,-.2,0));return g},
  flowers(){const g=G();for(let i=0;i<5;i++){const a=i/5*TAU,s=fm(cyl(.008,.008,.3,3),lam(0x3e7a2c),Math.sin(a)*.03,.12,Math.cos(a)*.03);s.rotation.set(Math.cos(a)*.3,0,-Math.sin(a)*.3);g.add(s);
    g.add(fm(new THREE.OctahedronGeometry(.04,0),lam([0xe8a3d9,0xf2e37a,0xffffff,0x9a7cf0,0xe8a3d9][i]),Math.sin(a)*.08,.28,Math.cos(a)*.08))}return g},
  satchel(p,c=0x8a5a30){const m=lam(c);const b=fm(box(.1,.2,.24),m,-.3*p.w,-.04,.04);p.hips.add(b);const st=fm(box(.04,.7,.03),m,0,.36,.0);st.rotation.z=.75;p.torso.add(st);p.hips.add(fm(box(.11,.08,.25),lam(0x6a4020),-.305*p.w,.04,.04))},
  spear(len=2.1,tassel=0xc23b3b){const g=G();g.add(fm(cyl(.025,.03,len,5),wood,0,.25,0));g.add(fm(cone(.05,.26,4),lam(0xd8dce4),0,.25+len/2+.12,0));
    g.add(fm(cyl(.04,.04,.05,5),lam(GOLD),0,.25+len/2-.02,0));g.add(fm(cone(.05,.14,5),lam(tassel),0,.25+len/2-.1,0));return g},
  halberd(){const g=G();g.add(fm(cyl(.028,.03,2.1,5),wood,0,.3,0));const t=1.35;
    const bl=new THREE.Shape([[0,.18],[.3,.24],[.36,0],[.3,-.24],[0,-.12]].map(a=>new THREE.Vector2(...a)));
    const ax=fm(new THREE.ExtrudeGeometry(bl,{depth:.025,bevelEnabled:false}).rotateY(-Math.PI/2).translate(.012,0,0),lam(0xd8dce4),0,t-.06,0);g.add(ax);
    const hk=fm(cone(.04,.18,3),lam(0xd8dce4),0,t,-.1);hk.rotation.x=-Math.PI/2-.4;g.add(hk);g.add(fm(cone(.04,.32,4),lam(0xd8dce4),0,t+.32,0));g.add(fm(cyl(.04,.04,.06,5),lam(GOLD),0,t-.24,0));return g},
  sword(){const g=G();g.add(fm(box(.06,.72,.016),lam(0xe2e6ee),0,.48,0));g.add(fm(cone(.03,.08,4),lam(0xe2e6ee),0,.88,0));g.add(fm(box(.26,.035,.06),lam(GOLD),0,.1,0));
    g.add(fm(cyl(.025,.025,.18,5),leather,0,0,0));g.add(fm(new THREE.OctahedronGeometry(.04,0),lam(GOLD),0,-.1,0));return g},
  scabbard(p,side=-1){const g=G();g.add(fm(box(.08,.62,.04),leather,0,-.3,0));g.add(fm(box(.22,.035,.05),lam(GOLD),0,.02,0));g.add(fm(cyl(.025,.025,.14,5),leather,0,.1,0));
    g.position.set(side*.3*p.w,.04,.08);g.rotation.set(-.35,0,side*.15);p.hips.add(g)},
  round(){const g=G();g.add(fm(new THREE.CylinderGeometry(.34,.34,.05,10).rotateX(Math.PI/2),iron));g.add(fm(new THREE.CylinderGeometry(.3,.3,.03,10).rotateX(Math.PI/2),lam(0xffffff,crestT),0,0,.022));
    g.add(fm(new THREE.OctahedronGeometry(.06,0),lam(GOLD),0,0,.05));return g},
  kite(){const g=G();const s=new THREE.Shape([[0,.42],[.26,.3],[.24,-.08],[0,-.5],[-.24,-.08],[-.26,.3]].map(a=>new THREE.Vector2(...a)));
    g.add(fm(new THREE.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}),lam(0x1f6a72)));
    const b=new THREE.Shape([[0,.36],[.2,.27],[.19,-.06],[0,-.42],[-.19,-.06],[-.2,.27]].map(a=>new THREE.Vector2(...a)));
    g.add(fm(new THREE.ExtrudeGeometry(b,{depth:.01,bevelEnabled:false}),lam(GOLD),0,0,.05));
    g.add(fm(new THREE.ExtrudeGeometry(new THREE.Shape([[0,.3],[.15,.22],[.14,-.04],[0,-.34],[-.14,-.04],[-.15,.22]].map(a=>new THREE.Vector2(...a))),{depth:.012,bevelEnabled:false}),lam(0x1f6a72),0,0,.055));
    g.add(fm(box(.14,.14,.02),lam(0xefe8d8),0,.03,.07));const st=fm(new THREE.OctahedronGeometry(.05,0),lam(0xffd65a),0,.17,.075);g.add(st);return g},
  bow(){const o=G(),g=G(),m=lam(0x8a5a2a);o.add(g);g.position.x=-.5;const a=mesh(new THREE.TorusGeometry(.5,.022,3,10,Math.PI*.7),m);a.rotation.z=-Math.PI*.35;g.add(a);
    const ch=2*.5*Math.sin(Math.PI*.35);g.add(fm(cyl(.004,.004,ch,3),basic(0xe8e0c8),.5*Math.cos(Math.PI*.35),0,0));g.add(fm(cyl(.03,.03,.12,5),leather,.5,0,0));o.rotation.y=-Math.PI/2;return o},
  quiver(p){const g=G();g.add(fm(cyl(.08,.07,.5,6),leather));for(let i=0;i<4;i++){g.add(fm(cyl(.008,.008,.18,3),wood,(i%2-.5)*.06,.32,(i>1?.03:-.03)));g.add(fm(box(.01,.08,.05),lam(0xefe8d8),(i%2-.5)*.06,.42,(i>1?.03:-.03)))}
    g.position.set(.12,.42,-.3*p.w);g.rotation.z=-.45;p.torso.add(g);const st=fm(box(.04,.75,.03),leather,0,.38,0);st.rotation.z=-.75;p.torso.add(st)},
  crook(){const g=G();g.add(fm(cyl(.025,.028,1.7,5),wood));const h=mesh(new THREE.TorusGeometry(.12,.025,4,8,Math.PI*1.3),wood,.12,.85,0);h.rotation.z=-.2;g.add(h);return g},
  lamb(){const g=G(),wl=lam(0xf4f0e6,checkT),bk=lam(0x2a2226);const b=fm(new THREE.IcosahedronGeometry(.2,0),wl,0,.3,0);b.scale.set(.85,.8,1.25);g.add(b);
    const hd=G();hd.position.set(0,.4,.24);g.add(hd);hd.add(fm(box(.12,.13,.16),bk,0,0,.04));[-1,1].forEach(s=>{const e=fm(box(.1,.03,.05),bk,s*.09,.03,0);e.rotation.z=s*-.4;hd.add(e);hd.add(fm(box(.025,.025,.01),basic(0xffffff),s*.04,.02,.125))});
    hd.add(fm(dome(.08),wl,0,.05,0));[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([a,c])=>g.add(fm(cyl(.025,.02,.2,4),bk,a*.09,.1,c*.14)));g.add(blob(.5));return g},
  hammer(){const g=G();g.add(fm(cyl(.025,.03,.7,5),wood,0,.18,0));g.add(fm(box(.12,.12,.26),iron,0,.5,.04));return g},
  rod(){const g=G();g.add(fm(cyl(.012,.02,1.7,4).translate(0,.75,0),wood));const ln=G();ln.position.y=1.6;ln.rotation.x=.9;g.add(ln);
    ln.add(fm(cyl(.003,.003,.7,3).translate(0,-.35,0),basic(0xe8e0c8)));const fish=fm(cone(.06,.3,4).rotateZ(Math.PI/2),lam(0x8ab0c8),0,-.75,0);fish.scale.y=.6;ln.add(fish);
    ln.add(fm(cone(.05,.08,3),lam(0x8ab0c8),.18,-.75,0));g.userData.f=ln;return g},
  tray(){const g=G();g.add(fm(box(.55,.03,.32),wood));[[-.15,0],[.05,-.04],[.18,.06],[-.02,.08]].forEach(([x,z],i)=>{const l=fm(new THREE.IcosahedronGeometry(.08,0),lam(0xc88a3a),x,.06,z);l.scale.set(1.5,.75,1);l.rotation.y=i;g.add(l)});return g},
  toySword(){const g=G();g.add(fm(box(.06,.5,.02),lam(0xd8b878),0,.3,0));g.add(fm(box(.18,.035,.04),lam(0x8a5a2a),0,.06,0));g.add(fm(cyl(.022,.022,.1,4),lam(0x8a5a2a)));return g},
  goose(){const g=G(),wt=lam(0xf4f2ee);const b=fm(new THREE.IcosahedronGeometry(.16,0),wt);b.scale.set(.85,.75,1.3);g.add(b);g.add(fm(cone(.08,.16,3).rotateX(-Math.PI/2),wt,0,.06,-.22));
    const n=G();n.position.set(0,.05,.17);g.add(n);n.add(fm(cyl(.035,.045,.28,5).translate(0,.14,0),wt));n.add(fm(box(.08,.08,.12),wt,0,.3,.02));
    n.add(fm(cone(.03,.1,4).rotateX(Math.PI/2),lam(0xf08a2a),0,.29,.12));[-1,1].forEach(s=>n.add(fm(box(.015,.02,.02),basic(0x111111),s*.042,.32,.05)));
    [-1,1].forEach(s=>g.add(fm(box(.03,.08,.06),lam(0xf08a2a),s*.06,-.14,.05)));g.userData.neck=n;return g},
  mace(){const g=G();g.add(fm(cyl(.025,.03,.6,5),leather,0,.15,0));g.add(fm(new THREE.OctahedronGeometry(.09,0),iron,0,.5,0));
    for(let i=0;i<4;i++){const f=fm(box(.02,.16,.1),iron,0,.5,0);f.rotation.y=i*Math.PI/4;g.add(f)}g.add(fm(cone(.03,.1,4),iron,0,.62,0));return g},
  buckler(){const g=G();g.add(fm(new THREE.CylinderGeometry(.2,.2,.04,8).rotateX(Math.PI/2),steel));g.add(fm(cyl(.2,.2,.02,8).rotateX(Math.PI/2),lam(0x7a2a2a),0,0,.02));g.add(fm(dome(.07).rotateX(Math.PI/2),lam(GOLD),0,0,.03));return g},
  greatsword(){const g=G();g.add(fm(box(.09,.86,.022),lam(0xe2e6ee),0,-.45,0));g.add(fm(cone(.045,.1,4),lam(0xe2e6ee),0,-.93,0).rotateX(Math.PI));
    g.add(fm(box(.38,.045,.07),lam(GOLD),0,.0,0));g.add(fm(cyl(.03,.03,.26,5),leather,0,.15,0));g.add(fm(new THREE.OctahedronGeometry(.055,0),lam(GOLD),0,.3,0));return g},
  crossbow(){const g=G();g.add(fm(box(.07,.07,.62),wood,0,0,0));const a=mesh(new THREE.TorusGeometry(.32,.02,3,10,Math.PI*.6),iron,0,0,.24);a.rotation.set(Math.PI/2,0,Math.PI*.2);g.add(a);
    g.add(fm(box(.52,.006,.006),basic(0xe8e0c8),0,.02,.15));g.add(fm(box(.02,.02,.4),lam(0xd8dce4),0,.05,.12));return g},
  horn(){const g=G(),br=lam(0xd9a531);const h=fm(cone(.13,.55,8).rotateX(-Math.PI/2),br,0,0,.28);g.add(h);
    g.add(mesh(new THREE.TorusGeometry(.13,.02,3,8),br,0,0,.55));g.position.set(.04,-.1,.12);g.rotation.set(-.2,1.15,0);return g},
  dagger(){const g=G();g.add(fm(box(.04,.3,.012),lam(0xe2e6ee),0,.22,0));g.add(fm(box(.13,.025,.04),lam(GOLD),0,.06,0));g.add(fm(cyl(.02,.02,.1,4),leather));return g},
  cane(){const g=G();g.add(fm(cyl(.02,.025,.8,5).translate(0,-.38,0),wood));const h=fm(box(.16,.04,.04),wood,.06,.02,0);g.add(h);return g},
  doll(){const g=G();g.add(fm(cone(.08,.18,5),cl(0x6a8ac8,checkT),0,.12,0));g.add(fm(dome(.06,5),lam(0xf0d8c0),0,.21,0));g.add(fm(new THREE.IcosahedronGeometry(.055,0),lam(0xf0d8c0),0,.24,0));g.add(fm(box(.12,.04,.06),lam(0xc8602a),0,.27,-.01));return g},
  broom(){const g=G();g.add(fm(cyl(.02,.02,1.3,5),wood));g.add(fm(cone(.13,.3,6).rotateX(Math.PI),lam(0xffffff,strawT),0,-.72,0));g.add(fm(cyl(.04,.04,.05,5),lam(0x8a2f2f),0,-.56,0));return g},
  pack(p){const g=G();g.add(fm(box(.5,.65,.32),lam(0x7a5a3a,woodT),0,.0,0));g.add(fm(new THREE.CylinderGeometry(.16,.16,.5,8).rotateZ(Math.PI/2),cl(0xc8b080),0,.4,0));
    [[-.3,.1],[.3,-.05],[-.28,-.25],[.28,.2]].forEach(([x,y],i)=>{const pt=fm(cyl(.09,.07,.12,7),i%2?lam(0xb87333):iron,x,y,.05);g.add(pt)});
    const pan=fm(new THREE.CylinderGeometry(.13,.11,.03,8).rotateX(Math.PI/2),iron,0,-.2,.18);g.add(pan);g.position.set(0,.42,-.38*p.w);p.torso.add(g);
    [-1,1].forEach(s=>{const st=fm(box(.05,.05,.5),leather,s*.15,.6,-.1);st.rotation.x=.3;p.torso.add(st)})},
  baby(){const g=G();const b=fm(new THREE.IcosahedronGeometry(.13,0),cl(0xf0ead8,checkT));b.scale.set(1.6,.9,.9);g.add(b);g.add(fm(new THREE.IcosahedronGeometry(.07,0),lam(0xd9a07a),.2,.02,.03));g.add(fm(dome(.075,5),cl(0xe8a0b0),.21,.04,0));return g},
  hive(){const g=G(),m=lam(0xffffff,strawT);[0,1,2,3].forEach(i=>g.add(fm(cyl(.2-i*.045,.22-i*.045,.1,8),m,0,i*.09,0)));g.add(fm(box(.06,.05,.02),basic(0x2a1a10),0,.02,.2));
    const bees=[0,1,2].map(i=>{const b=fm(new THREE.OctahedronGeometry(.025,0),basic(0xf2c830));g.add(b);return b});
    g.userData.buzz=t=>bees.forEach((b,i)=>b.position.set(Math.sin(t*3+i*2)*.3,.2+Math.sin(t*5+i)*.1,Math.cos(t*2.5+i*2)*.3));return g},
  laundry(){const g=G(),m=lam(0xffffff,strawT);const b=fm(new THREE.CylinderGeometry(.28,.22,.18,8,1,true),new THREE.MeshLambertMaterial({color:0xffffff,map:strawT,side:DS}));b.scale.z=.7;g.add(b);
    [0xf0ece0,0x9ab8d8,0xe8b0b0,0xf0ece0].forEach((c,i)=>{const c2=fm(new THREE.IcosahedronGeometry(.1,0),cl(c),(i-1.5)*.1,.08,(i%2-.5)*.08);c2.scale.y=.6;g.add(c2)});return g},
  chicken(){const g=G(),w=lam(0xb8682a);const b=fm(new THREE.IcosahedronGeometry(.12,0),w);b.scale.set(.9,.85,1.2);g.add(b);g.add(fm(cone(.06,.12,3).rotateX(-Math.PI/2-.6),w,0,.08,-.14));
    const h=G();h.position.set(0,.1,.1);g.add(h);h.add(fm(box(.08,.09,.08),w,0,.03,0));h.add(fm(box(.02,.05,.06),lam(0xd82a2a),0,.1,0));h.add(fm(cone(.02,.05,4).rotateX(Math.PI/2),lam(0xf0a02a),0,.03,.06));
    [-1,1].forEach(s=>h.add(fm(box(.012,.015,.01),basic(0x111111),s*.04,.05,.03)));g.userData.h=h;return g},
  scythe(){const g=G();g.add(fm(cyl(.025,.025,1.6,5),wood,0,.3,0));const sh=new THREE.Shape([[0,0],[.15,.04],[.5,.02],[.75,-.1],[.5,-.03],[.15,-.03],[0,-.05]].map(a=>new THREE.Vector2(...a)));
    g.add(fm(new THREE.ExtrudeGeometry(sh,{depth:.015,bevelEnabled:false}),lam(0xd8dce4),.0,1.08,0));g.add(fm(cyl(.018,.018,.18,4).rotateZ(Math.PI/2),wood,.08,.5,0));return g},
  knit(){const g=G();g.add(fm(new THREE.IcosahedronGeometry(.07,0),lam(0xd84a6a),.15,-.12,.0));[-1,1].forEach(s=>{const n=fm(cyl(.006,.006,.3,3),lam(0xd8dce4),s*.06,.05,0);n.rotation.z=s*.6;g.add(n)});
    for(let i=0;i<6;i++)g.add(fm(box(.14,.1,.02),lam(i%2?0xd84a6a:0xf0ece0),0,-.05-i*.1,.02+i*.012));return g},
  lute(){const g=G();const b=fm(new THREE.SphereGeometry(.16,6,4),wood);b.scale.set(1,1.3,.45);g.add(b);g.add(fm(new THREE.CircleGeometry(.04,6),basic(0x1a1010),0,.05,.08));
    g.add(fm(box(.06,.4,.03),lam(0x4a2a14),0,.4,.02));const hd=fm(box(.07,.12,.03),lam(0x4a2a14),0,.62,-.02);hd.rotation.x=-.6;g.add(hd);return g},
  yoke(p){const y=fm(box(1.2,.06,.08),wood,0,.66,-.04);p.torso.add(y);[-1,1].forEach(s=>{p.torso.add(fm(cyl(.006,.006,.4,3),basic(0x8a6a3a),s*.56,.46,-.04));const b=PR.bucket();b.position.set(s*.56,.3,-.04);b.children.slice(-1)[0].visible=false;p.torso.add(b)})},
  drum(){const g=G();g.add(fm(new THREE.CylinderGeometry(.18,.18,.2,8),lam(0xffffff,crestT)));[-.1,.1].forEach(y=>g.add(fm(new THREE.CylinderGeometry(.19,.19,.03,8),lam(0xc23b3b),0,y,0)));
    g.add(fm(new THREE.CircleGeometry(.18,8).rotateX(-Math.PI/2),lam(0xf0e8d8),0,.115,0));g.rotation.x=.3;return g},
  stick(){const g=G();g.add(fm(cyl(.012,.015,.3,4),wood,0,.12,0));g.add(fm(new THREE.OctahedronGeometry(.025,0),lam(0xf0e8d8),0,.28,0));return g},
  banner(){const g=G();g.add(fm(cyl(.022,.025,2.4,5),wood,0,.6,0));g.add(fm(new THREE.OctahedronGeometry(.05,0),lam(GOLD),0,1.83,0));g.add(fm(box(.6,.03,.03),lam(GOLD),.28,1.75,0));
    const f=mesh(new THREE.PlaneGeometry(.55,.75,3,1),new THREE.MeshLambertMaterial({map:crestT,side:DS}),.28,1.36,0);g.add(f);const pa=f.geometry.attributes.position,b0=pa.array.slice();
    g.userData.wave=t=>{for(let i=0;i<pa.count;i++){const x=b0[i*3];pa.array[i*3+2]=Math.sin(t*3+x*6)*.06*(x+.28)}pa.needsUpdate=true;f.geometry.computeVertexNormals()};return g},
  tower(){const g=G();g.add(fm(box(.55,1.05,.06),lam(0x1f6a72)));g.add(fm(box(.6,1.1,.04),lam(GOLD),0,0,-.02));g.add(fm(box(.34,.42,.02),lam(0xffffff,crestT),0,.1,.04));return g},
  pike(){return PR.spear(3.0,0xd84a3a)},
  hound(c){const g=G(),f=lam(c||0x8a6a4a),d=lam(c?c-0x101010:0x4a3a2a);const b=fm(box(.24,.24,.6),f,0,.48,0);g.add(b);g.add(fm(box(.25,.12,.5),d,0,.62,-.02));
    const hd=G();hd.position.set(0,.66,.32);g.add(hd);hd.add(fm(box(.2,.2,.2),f));hd.add(fm(box(.12,.1,.18),f,0,-.04,.16));hd.add(fm(box(.05,.04,.03),basic(0x111111),0,-.0,.26));
    [-1,1].forEach(s=>{const e=fm(box(.05,.18,.1),d,s*.11,-.02,-.02);e.rotation.z=s*.2;hd.add(e);hd.add(fm(box(.03,.03,.01),basic(0x111111),s*.05,.04,.1))});
    hd.add(fm(box(.04,.02,.12),lam(0xd86a7a),0,-.09,.2));g.add(fm(cyl(.12,.12,.04,6).rotateX(Math.PI/2.4),lam(0xc23b3b),0,.6,.24));
    [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([a,c])=>g.add(fm(cyl(.04,.035,.4,4),f,a*.08,.2,c*.22)));const tl=G();tl.position.set(0,.58,-.3);g.add(tl);const tt=fm(cone(.04,.32,4),f,0,.15,0);tl.add(tt);
    g.add(blob(.8));g.userData.wag=t=>{tl.rotation.z=Math.sin(t*10)*.5;tl.rotation.x=-.6;hd.rotation.x=Math.sin(t*.7)*.15};return g},
  sling(){const g=G();g.add(fm(cyl(.018,.02,.12,4),wood,0,.06,0));[-1,1].forEach(s=>{const a=fm(cyl(.015,.015,.12,4),wood,s*.04,.16,0);a.rotation.z=-s*.4;g.add(a)});
    g.add(fm(box(.004,.004,.25),basic(0xb85a3a),.0,.21,-.12));return g},
  glaive(){const g=G();g.add(fm(cyl(.026,.03,2.0,5),wood,0,.3,0));const sh=new THREE.Shape([[0,0],[.1,.05],[.12,.4],[.02,.65],[-.03,.4],[-.04,0]].map(a=>new THREE.Vector2(...a)));
    g.add(fm(new THREE.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:false}).rotateY(Math.PI/2),lam(0xe2e6ee),0,1.28,0));g.add(fm(cyl(.045,.045,.06,5),lam(GOLD),0,1.28,0));g.add(fm(cone(.06,.14,5),lam(0x1f6a72),0,1.18,0));return g},
  bell(){const g=G();g.add(fm(cyl(.025,.025,.14,5),wood,0,.1,0));g.add(fm(new THREE.CylinderGeometry(.05,.13,.18,8),lam(GOLD),0,-.04,0));g.add(fm(new THREE.OctahedronGeometry(.03,0),iron,0,-.14,0));g.rotation.x=Math.PI;return g},
  keys(){const g=G();g.add(mesh(new THREE.TorusGeometry(.08,.012,3,8),iron));[-.4,0,.4].forEach((a,i)=>{const k=fm(box(.02,.16,.01),lam(0xb8a060),Math.sin(a)*.1,-.12,0);k.rotation.z=a;g.add(k);g.add(fm(box(.04,.025,.01),lam(0xb8a060),Math.sin(a)*.15,-.19,0))});return g},
  club(){const g=G();g.add(fm(cyl(.035,.08,.7,6),wood,0,.28,0));g.add(fm(cyl(.04,.04,.12,5),leather,0,0,0));return g},
  lantern(){const g=G();g.add(fm(cyl(.012,.012,.12,3),iron,0,-.06,0));const l=G();l.position.y=-.12;g.add(l);
    l.add(fm(cyl(.04,.1,.06,4),iron,0,-.03,0));l.add(fm(box(.13,.15,.13),basic(0xffc85a,{transparent:true,opacity:.85}),0,-.14,0));
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>l.add(fm(box(.02,.16,.02),iron,a*.07,-.14,b*.07)));l.add(fm(box(.15,.03,.15),iron,0,-.23,0));
    l.add(mesh(new THREE.OctahedronGeometry(.25,0),basic(0xffb84a,{transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false}),0,-.14,0));
    const pl=new THREE.PointLight(0xffb060,1.3,4);pl.position.y=-.14;l.add(pl);g.userData.swing=l;return g},
};

/* ---------- royalty / noble / caster extras ---------- */
const ermineT=tex(16,(x,s)=>{noise(x,s,'#f8f6f0',['#eeeae0']);x.fillStyle='#111';[[3,3],[11,5],[6,11],[13,13],[1,9]].forEach(([a,b])=>{x.fillRect(a,b,1,2)})});
const X={
  crown(p,c=GOLD,n=5,h=.12,r=.2,y=.2,gem=0xc23b3b){const g=G();g.position.y=y;p.head.add(g);const m=lam(c);g.add(fm(cyl(r,r,.06,8),m));
    for(let i=0;i<n;i++){const a=i/n*TAU;g.add(fm(cone(.035,h,4),m,Math.sin(a)*r*.95,.03+h/2,Math.cos(a)*r*.95));}
    g.add(fm(new THREE.OctahedronGeometry(.035,0),basic(gem),0,.0,r+.01));return g},
  ermine(p,r){p.torso.add(fm(cyl(.2,r*p.w,.16,8),lam(0xffffff,ermineT),0,.6,0))},
  chain(p){for(let i=0;i<9;i++){const a=(i/8-.5)*2.2;p.torso.add(fm(box(.04,.04,.02),lam(GOLD),Math.sin(a)*.2,.56-Math.cos(a)*.14,(p.f?.23:.27)*p.w+.02))}p.torso.add(fm(new THREE.CylinderGeometry(.06,.06,.02,6).rotateX(Math.PI/2),lam(GOLD),0,.4,(p.f?.24:.29)*p.w))},
  scepter(len=.7){const g=G();g.add(fm(cyl(.022,.022,len,5),lam(GOLD),0,len/2-.12,0));g.add(fm(new THREE.OctahedronGeometry(.06,0),basic(0xc23b3b),0,len-.06,0));
    [0,1,2,3].forEach(i=>{const c=fm(cone(.02,.09,3),lam(GOLD),Math.sin(i*Math.PI/2)*.05,len-.02,Math.cos(i*Math.PI/2)*.05);g.add(c)});return g},
  wand(c){const g=G();g.add(fm(cyl(.012,.016,.32,4),lam(0xf0ece0),0,.12,0));const st=mesh(new THREE.OctahedronGeometry(.05,0),basic(c),0,.3,0);g.add(st);
    g.add(mesh(new THREE.OctahedronGeometry(.11,0),basic(c,{transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false}),0,.3,0));return g},
  orb(){const g=G();g.add(fm(new THREE.IcosahedronGeometry(.09,0),lam(GOLD),0,.06,0));g.add(fm(box(.02,.1,.02),lam(GOLD),0,.18,0));g.add(fm(box(.07,.02,.02),lam(GOLD),0,.19,0));g.add(fm(cyl(.095,.095,.02,8),basic(0xc23b3b),0,.06,0));return g},
  wimple(p){const m=new THREE.MeshLambertMaterial({color:0xf8f6f0,map:clothT,side:DS});p.head.add(fm(new THREE.CylinderGeometry(.22,.25,.5,8,1,true,Math.PI*.25,Math.PI*1.5),m,0,-.02,-.01));
    p.head.add(fm(dome(.215),m,0,.12,-.01));p.head.add(fm(box(.36,.5,.03),m,0,-.05,-.22))},
  fan(){const g=G();const f=fm(new THREE.CircleGeometry(.22,6,0,Math.PI),new THREE.MeshLambertMaterial({color:0xf0d0e8,map:checkT,side:DS}),0,.04,0);g.add(f);return g},
  book(c){const g=G();g.add(fm(box(.26,.04,.2),lam(c)));g.add(fm(box(.24,.03,.19),lam(0xf4f0e0),0,.03,0));return g},
  falcon(){const g=G(),m=lam(0x6a4a2a);const b=fm(new THREE.IcosahedronGeometry(.08,0),m,0,.1,0);b.scale.set(.9,1.3,.9);g.add(b);g.add(fm(box(.08,.07,.08),lam(0xe8dcc0),0,.22,.02));
    g.add(fm(cone(.02,.05,3).rotateX(Math.PI/2+.5),lam(0xe8c040),0,.2,.07));const w=[-1,1].map(s=>{const pv=G();pv.position.set(s*.06,.14,0);g.add(pv);pv.add(fm(box(.2,.025,.1),m,s*.1,0,0));return pv});g.userData.w=w;return g},
  goblet(){const g=G(),m=lam(GOLD);g.add(fm(new THREE.CylinderGeometry(.07,.03,.1,6),m,0,.1,0));g.add(fm(cyl(.012,.012,.08,4),m,0,.02,0));g.add(fm(cyl(.04,.04,.015,6),m,0,-.02,0));g.add(fm(cyl(.065,.065,.01,6),basic(0x6a1020),0,.15,0));return g},
  ruff(p){for(let i=0;i<10;i++){const a=i/10*TAU;p.torso.add(fm(new THREE.OctahedronGeometry(.07,0),lam(0xffffff),Math.sin(a)*.12,.66,Math.cos(a)*.12))}},
  parasol(c){const g=G();g.add(fm(cyl(.012,.012,.7,4),lam(0xf0ece0),0,.3,0));g.add(fm(new THREE.ConeGeometry(.36,.18,8,1,true),new THREE.MeshLambertMaterial({color:c,map:checkT,side:DS}),0,.62,0));return g},
  hennin(p,c){const h=fm(cone(.17,.75,6),cl(c),0,.5,-.08);h.rotation.x=-.35;p.head.add(h);p.head.add(fm(cyl(.2,.21,.07,6),lam(GOLD),0,.16,-.02));
    const v=mesh(new THREE.PlaneGeometry(.3,.9,1,3),new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.55,side:DS,depthWrite:false}),0,.25,-.42);v.rotation.x=.5;p.head.add(v);p.head.add(fm(box(.33,.12,.08),lam(0x6a3a1a),0,.06,-.13))},
  lorgnette(){const g=G();g.add(fm(cyl(.01,.01,.18,4),lam(GOLD),0,.06,0));[-1,1].forEach(s=>g.add(mesh(new THREE.TorusGeometry(.035,.008,3,6),lam(GOLD),s*.04,.18,0)));return g},
  hobby(){const g=G();const st=fm(cyl(.02,.02,1.0,4),wood,0,.1,0);st.rotation.x=-1.1;g.add(st);const h=G();h.position.set(0,.32,.42);g.add(h);
    h.add(fm(box(.1,.16,.22),lam(0xe8dcc0),0,0,.04));h.add(fm(box(.09,.09,.12),lam(0xe8dcc0),0,-.05,.18));h.add(fm(box(.03,.18,.12),lam(0x6a3a1a),0,.04,-.06));return g},
  cat(c){const g=G(),m=lam(c);const b=fm(box(.14,.14,.3),m,0,0,0);g.add(b);g.add(fm(box(.15,.13,.12),m,0,.08,.18));[-1,1].forEach(s=>{g.add(fm(cone(.03,.07,3),m,s*.05,.18,.18));g.add(fm(box(.03,.02,.01),basic(0xd8e040),s*.035,.1,.245))});
    const t=G();t.position.set(0,.03,-.15);g.add(t);const tt=fm(cyl(.015,.015,.25,4),m,0,.12,0);t.add(tt);t.rotation.x=-.4;g.userData.t=t;return g},
  crop(){const g=G();g.add(fm(cyl(.01,.015,.6,4),lam(0x2a1a10),0,.25,0));g.add(fm(box(.04,.06,.01),lam(0x2a1a10),0,.56,0));return g},
  scroll(){const g=G();g.add(fm(box(.34,.3,.01),lam(0xf0e4c0)));[-1,1].forEach(s=>g.add(fm(cyl(.025,.025,.38,6).rotateZ(Math.PI/2),wood,0,s*.15,0)));g.rotation.x=-.5;return g},
  turban(p,c){const m=cl(c,checkT);[0,1,2].forEach(i=>p.head.add(fm(cyl(.22-i*.03,.23-i*.03,.12,8),m,0,.2+i*.1,-.01)));p.head.add(fm(new THREE.OctahedronGeometry(.045,0),basic(0x3ad0a0),0,.25,.21));
    const f=fm(cone(.025,.22,4),lam(0xf0ece0),.06,.48,.08);f.rotation.z=-.3;p.head.add(f)},
  floppyHat(p,c){const m=cl(c);p.head.add(fm(cyl(.34,.36,.04,8),m,0,.2,0));const h=fm(cyl(.1,.25,.45,6),m,0,.43,0);p.head.add(h);const t=fm(cone(.1,.35,5),m,.15,.66,0);t.rotation.z=-1.3;p.head.add(t);
    [0,1].forEach(i=>p.head.add(fm(new THREE.OctahedronGeometry(.03,0),basic(0xffe070),-.1+i*.18,.35+i*.12,.17)))},
  glow(c,r){const g=G();const core=mesh(new THREE.IcosahedronGeometry(r,0),basic(c));g.add(core);const h=mesh(new THREE.IcosahedronGeometry(r*2.2,0),basic(c,{transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false}));g.add(h);
    const pl=new THREE.PointLight(c,.9,2.5);g.add(pl);g.userData.pulse=t=>{const k=1+Math.sin(t*6)*.15;h.scale.setScalar(k);core.rotation.y=t*2;pl.intensity=.7+Math.sin(t*6)*.2};return g},
  motes(c,n,r,y,leaf){const g=G(),ms=[];for(let i=0;i<n;i++){const m=leaf?fm(box(.06,.01,.04),lam(c)):mesh(new THREE.OctahedronGeometry(.035,0),basic(c));g.add(m);ms.push(m)}
    g.userData.go=t=>ms.forEach((m,i)=>{const a=t*.8+i/n*TAU;m.position.set(Math.cos(a)*r,y+Math.sin(t*1.5+i)*.15,Math.sin(a)*r);m.rotation.set(t*2+i,t*3,0)});return g},
  staff(c,top){const g=G();g.add(fm(cyl(.026,.032,1.8,5),wood,0,.3,0));const tp=G();tp.position.y=1.25;g.add(tp);let spin;
    if(top=='crystal'){spin=fm(new THREE.OctahedronGeometry(.1,0),lam(0xc8f0ff),0,.12,0);spin.scale.y=1.8;tp.add(spin);[0,1,2].forEach(i=>{const p2=fm(cone(.03,.16,3),lam(0xc8f0ff),Math.sin(i*TAU/3)*.07,0,Math.cos(i*TAU/3)*.07);tp.add(p2)})}
    if(top=='branch'){[-1,1,0].forEach((s,i)=>{const b=fm(cyl(.015,.025,.3,4),wood,s*.06,.12,0);b.rotation.z=-s*.5;tp.add(b);tp.add(fm(new THREE.IcosahedronGeometry(.06,0),lam(0x6aa04a),s*.13,.26,0))});spin=G();tp.add(spin)}
    if(top=='stone'){[-1,1].forEach(s=>{const f=fm(cone(.025,.2,3),wood,s*.06,.08,0);f.rotation.z=-s*.4;tp.add(f)});spin=fm(new THREE.OctahedronGeometry(.08,0),lam(0x8a8a9a),0,.28,0);tp.add(spin)}
    if(top=='sun'){spin=G();spin.position.y=.18;tp.add(spin);spin.add(fm(new THREE.CylinderGeometry(.08,.08,.03,8).rotateX(Math.PI/2),lam(GOLD)));for(let i=0;i<8;i++){const r=fm(cone(.025,.1,3),lam(GOLD),Math.sin(i/8*TAU)*.13,Math.cos(i/8*TAU)*.13,0);r.rotation.z=-i/8*TAU;spin.add(r)}}
    const gl=X.glow(c,.04);gl.position.y=top=='stone'?.28:.15;tp.add(gl);g.userData.anim=t=>{spin.rotation.y=t*1.5;if(top=='stone')spin.position.y=.28+Math.sin(t*2)*.04;gl.userData.pulse(t)};return g},
  antlers(p){const m=lam(0xe8dcc0);[-1,1].forEach(s=>{const a=fm(cyl(.02,.03,.35,4),m,s*.15,.35,0);a.rotation.z=-s*.5;p.head.add(a);[.1,.2].forEach((y,i)=>{const t=fm(cyl(.012,.018,.15,3),m,s*(.2+i*.05),.32+y,.03);t.rotation.z=s*.4;p.head.add(t)})});
    p.head.add(fm(cyl(.21,.21,.06,6),lam(0x3a6a2a),0,.16,0))},
  goggles(p,y){[-1,1].forEach(s=>p.head.add(fm(new THREE.CylinderGeometry(.05,.05,.05,6).rotateX(Math.PI/2),lam(0xb8803a),s*.075,y,p.fz+.02)));[-1,1].forEach(s=>p.head.add(fm(new THREE.CircleGeometry(.035,6),basic(0x8ad0e8),s*.075,y,p.fz+.046)));
    p.head.add(fm(cyl(p.hr+.015,p.hr+.015,.035,6),lam(0x3a2414),0,y,0))},
  jar(c){const g=G();g.add(mesh(new THREE.CylinderGeometry(.08,.08,.2,8),new THREE.MeshLambertMaterial({color:0xd8f0ff,transparent:true,opacity:.35,depthWrite:false}),0,.1,0));g.add(fm(cyl(.085,.085,.04,8),wood,0,.21,0));
    const bolts=[0,1,2].map(i=>{const b=mesh(box(.015,.15,.015),basic(c));g.add(b);return b});const gl=X.glow(c,.03);gl.position.y=.1;g.add(gl);
    g.userData.zap=t=>{bolts.forEach((b,i)=>{b.position.set(Math.sin(t*13+i*2)*.04,.1,Math.cos(t*11+i)*.04);b.rotation.z=Math.sin(t*17+i)*.8;b.visible=Math.sin(t*23+i*3)>-.3});gl.userData.pulse(t*3)};return g},
  pinwheel(){const g=G();g.add(fm(cyl(.01,.01,.4,4),wood,0,.12,0));const s=G();s.position.set(0,.32,.03);g.add(s);[0xe84a4a,0xf2e37a,0x4a8ae8,0x6ac85a].forEach((c,i)=>{const b=fm(new THREE.CircleGeometry(.09,3),new THREE.MeshLambertMaterial({color:c,side:DS}),0,0,0);b.rotation.z=i*Math.PI/2;b.position.set(Math.cos(i*Math.PI/2)*.05,Math.sin(i*Math.PI/2)*.05,0);s.add(b)});g.userData.s=s;return g},
  potion(c){const g=G();g.add(mesh(new THREE.IcosahedronGeometry(.06,0),new THREE.MeshLambertMaterial({color:c,transparent:true,opacity:.85})));g.add(fm(cyl(.02,.025,.06,5),lam(0xd8f0ff),0,.07,0));g.add(fm(cyl(.022,.022,.03,5),wood,0,.11,0));
    const bb=[0,1].map(i=>{const b=mesh(new THREE.OctahedronGeometry(.012,0),basic(c));g.add(b);return b});g.userData.bub=t=>bb.forEach((b,i)=>{const k=(t*.8+i*.5)%1;b.position.set(Math.sin(i*3)*.01,.12+k*.2,0);b.visible=k<.9});return g},
};
/* ---------- the twelve concepts ---------- */
const SK=[0xf0bf92,0xd9a07a,0xa86a43,0x7a4a2c,0xf5d0b0,0xc58c5f];
const CH=[
 {k:'p',role:'Peasant, male',note:'Straw hat, rolled sleeves, rope belt and a pitchfork. The classic field worker.',
  make(){const p=person({skin:SK[1],shirt:0xd8c59a,sleeve:0xd8c59a,bare:1,pants:0x6a5a3a,belt:0xc9b06a,tunic:.2,frown:1});H.fringe(p,0x5a3a1a);H.straw(p);H.stubble(p,0x9a6a48);
   pose(p,'R',-.25,.08,-1.05);hold(p,'R',PR.pitchfork(),0,.1);pose(p,'L',.05,.1,-.15);return p}},
 {k:'p',role:'Peasant, male (elder)',note:'Bald with a white fringe and a huge moustache, flour-dusted apron, hunched under a grain sack.',
  make(){const p=person({skin:SK[4],shirt:0x8a7a9a,pants:0x4a4038,w:1.1,belt:0x5a3620,tunic:.22,cheeks:1});p.torso.rotation.x=.22;p.head.rotation.x=-.18;
   H.fringe(p,0xe8e6ee);H.stache(p,0xe8e6ee,1);A.apron(p,0xf0ece0,.5);const s=PR.sack();s.position.set(.2,.72,-.12);s.rotation.z=-.4;p.torso.add(s);
   pose(p,'R',.0,.55,-2.2);pose(p,'L',-.2,.05,-.5);return p}},
 {k:'p',role:'Peasant, male (young)',note:'Green hood with a long tail, short beard, firewood strapped to his back and a hatchet.',
  make(){const p=person({skin:SK[2],shirt:0x8a5a30,pants:0x3e4a2a,belt:0x3a2414,buckle:1,tunic:.24,hair:0x2a1a10});H.beard(p,0x2a1a10,.18);H.hood(p,0x4f8a3a);
   const st=PR.sticks();st.position.set(0,.36,-.32);st.rotation.z=1.35;p.torso.add(st);pose(p,'R',-.1,.12,-.35);hold(p,'R',PR.axe(),.0);pose(p,'L',.08,.1,-.1);return p}},
 {k:'p',role:'Peasant, female (young)',note:'Checked kerchief, blonde braids with ribbons, blue dress and apron, a pail of milk.',
  make(){const p=person({sex:'f',skin:SK[0],shirt:0xf2ead8,sleeve:0xf2ead8,dress:0x3f6ac0,hair:0xe8c25a,cheeks:1});H.braids(p,0xe8c25a);H.kerchief(p,0xc23b3b);A.apron(p,0xf6f2ea,.56);
   p.torso.add(fm(cyl(.265,.215,.22),cl(0x2c4a8a),0,.36,0));pose(p,'R',-.05,.18,-.1);hold(p,'R',PR.bucket());pose(p,'L',.0,.15,-1.9);return p}},
 {k:'p',role:'Peasant, female (elder)',note:'Stout and cheerful, bonnet over a grey bun, plaid shawl, a basket of apples on her arm.',
  make(){const p=person({sex:'f',skin:SK[5],shirt:0x9a4a6a,dress:0x7a3a5a,dressT:checkT,hair:0xb8b4c0,w:1.22,belly:1,cheeks:1});H.bun(p,0xb8b4c0);H.bonnet(p,0xf2ead8);A.shawl(p,0x5a7a3a);A.apron(p,0xe8dcc0,.5);
   pose(p,'L',-.55,.15,-1.5);const b=hold(p,'L',PR.basket(),0,.12);b.position.z=.02;pose(p,'R',-.1,.1,-.6);return p}},
 {k:'p',role:'Peasant, female',note:'Hair in a bun, ochre dress, short cape, satchel of herbs and a bunch of wildflowers.',
  make(){const p=person({sex:'f',skin:SK[3],shirt:0xc99a3a,dress:0xb8842a,hair:0x1a1010,eye:0x3a2410});H.bun(p,0x1a1010);A.cape(p,0x3e6a4a,.5);PR.satchel(p);
   pose(p,'R',-.7,.1,-1.0);hold(p,'R',PR.flowers(),0);pose(p,'L',.05,.1,-.2);return p}},
 {k:'g',role:'Guard, male',note:'Kettle helmet, mail sleeves, the town tabard (gold star over a white tower), spear and round shield.',
  make(){const p=person({skin:SK[0],shirt:0x8a8f9a,sleeve:0xc8ccd6,sleeveT:mailT,pants:0x3a3a4a,boots:0x3a2414,belt:LEATHER,glove:0x5a3620,hair:0x6a3a1a});H.stubble(p,0x8a5a38);A.kettle(p);A.tabard(p);A.mailSkirt(p,.28);
   pose(p,'R',-.35,.1,-1.0);hold(p,'R',PR.spear(),0,.05);pose(p,'L',-.45,.25,-1.2);const s=hold(p,'L',PR.round(),0,0);s.rotation.y=-.3;s.position.set(-.06,0,.12);return p}},
 {k:'g',role:'Guard officer, male',note:'Plumed helmet, polished breastplate and pauldrons, red cape, big moustache, sword on his shoulder.',
  make(){const p=person({skin:SK[2],shirt:0x1f6a72,pants:0x2a2a3a,boots:0x2a1a10,belt:LEATHER,buckle:1,glove:0x3a2414,tunic:.26,tunicM:cl(0x1f6a72),hair:0x1a1010,frown:1});
   H.stache(p,0x1a1010,1);A.cape(p,0xa3243a,1.0);A.plate(p);A.pauldrons(p);A.plumed(p);A.gorget(p);PR.scabbard(p);
   pose(p,'R',-.4,.22,-2.1);hold(p,'R',PR.sword(),.95,0,.0);pose(p,'L',.05,.32,-1.2);return p}},
 {k:'g',role:'Guard, male (heavy)',note:'Big and slow: great helm with a gold cross, full mail, round belly, a tall halberd.',
  make(){const p=person({skin:SK[4],shirt:0xc8ccd6,shirtT:mailT,sleeve:0xc8ccd6,sleeveT:mailT,pants:0x3a3a4a,boots:0x3a2414,belt:LEATHER,buckle:1,glove:STEEL,w:1.2,belly:1,greave:steel});
   A.great(p);A.tabard(p,.7);A.mailSkirt(p,.36);A.pauldrons(p);pose(p,'R',-.3,.12,-1.0);hold(p,'R',PR.halberd(),0,.0);pose(p,'L',.05,.2,-.2);return p}},
 {k:'g',role:'Guard, female',note:'Leather cap, red-tied ponytail, tabard over a padded jerkin, longbow and quiver.',
  make(){const p=person({sex:'f',skin:SK[1],shirt:0x6a5a40,sleeve:0x6a5a40,pants:0x3a3a4a,boots:0x3a2414,belt:LEATHER,glove:0x5a3620,hair:0x8a3a1a,eye:0x2a5a2a});
   H.pony(p,0x8a3a1a);A.leatherCap(p);A.tabard(p,.7);PR.quiver(p);pose(p,'L',-.15,.1,-.3);const b=hold(p,'L',PR.bow(),0,0);b.position.x=.0;pose(p,'R',.05,.1,-.15);return p}},
 {k:'g',role:'Guard, female',note:'Open helm with cheek guards and little wings, long braid, breastplate, kite shield and sword.',
  make(){const p=person({sex:'f',skin:SK[4],shirt:0x1f6a72,sleeve:0xc8ccd6,sleeveT:mailT,pants:0x2a2a3a,boots:0x2a1a10,belt:LEATHER,buckle:1,glove:STEEL,hair:0xd88a3a,greave:steel,dress:0x1f6a72,dressT:clothT});
   H.braidBack(p,0xd88a3a);A.openHelm(p);A.plate(p);A.pauldrons(p);
   pose(p,'L',-.5,.25,-1.1);const s=hold(p,'L',PR.kite(),0,0);s.position.set(-.08,0,.1);s.rotation.y=-.25;pose(p,'R',-.2,.15,-.7);hold(p,'R',PR.sword(),-.15);return p}},
 {k:'g',role:'Guard, female',note:'Hooded watch cloak over a kettle helm, raised lantern that really lights her up, short spear.',
  make(){const p=person({sex:'f',skin:SK[2],shirt:0x2a3a5a,pants:0x2a2a3a,boots:0x2a1a10,belt:LEATHER,glove:0x3a2414,hair:0x1a1010,dress:0x2a3a5a});
   H.cap(p,0x1a1010);A.kettle(p);A.cape(p,0x1f3a4a,1.0);A.tabard(p,.6);
   pose(p,'R',-2.5,.15,-.2);const l=hold(p,'R',PR.lantern(),0,0);p.anims.push((t)=>{l.userData.swing.rotation.z=Math.sin(t*1.7)*.12;l.userData.swing.rotation.x=Math.cos(t*1.3)*.08});
   pose(p,'L',-.3,.1,-.9);hold(p,'L',PR.spear(1.6,0x1f6a72),0,-.1);return p}},
 /* ----- batch 2 ----- */
 {k:'p',b:2,role:'Peasant, male',note:'Felt hat, sheepskin vest, hooked crook, and a little lamb at his feet.',
  make(){const p=person({skin:SK[0],shirt:0x7a8a5a,pants:0x5a4a3a,belt:0x3a2414,tunic:.22,hair:0x8a5a2a});H.short(p,0x8a5a2a);H.beard(p,0x8a5a2a,.22);
   p.head.add(fm(cyl(.32,.32,.03,8),lam(0x5a4a3a),0,.2,0));p.head.add(fm(cyl(.16,.2,.16,6),lam(0x5a4a3a),0,.28,0));
   const vest=cl(0xf0ead8,checkT);p.torso.add(fm(cyl(.335,.3,.4),vest,0,.42,-.02));
   pose(p,'R',-.3,.1,-1.0);hold(p,'R',PR.crook(),0,.2);pose(p,'L',.05,.1,-.2);const l=PR.lamb();l.position.set(-.55,0,.35);l.rotation.y=.6;p.root.add(l);
   p.anims.push(t=>{l.children[1].rotation.y=Math.sin(t*1.3)*.4});return p}},
 {k:'p',b:2,role:'Peasant, female',note:'Broad shouldered, bare arms, soot-smudged leather apron, cropped hair, forge hammer.',
  make(){const p=person({sex:'f',skin:SK[1],shirt:0x9a3a2a,bare:1,pants:0x3a3430,boots:0x2a1a10,belt:0x2a1a10,w:1.12,hair:0x2a1a10,frown:1});H.messy(p,0x2a1a10);
   A.apron(p,0x5a3620,.66);   p.head.add(fm(box(.08,.04,.01),basic(0x3a3030),.09,-.06,p.fz-.004));
   pose(p,'R',-.15,.12,-.9);hold(p,'R',PR.hammer(),-.2);pose(p,'L',.05,.15,-.25);return p}},
 {k:'p',b:2,role:'Peasant, male (elder)',note:'Yellow rain hat and oilskin coat, grey sea beard, fishing rod with the day\'s catch.',
  make(){const p=person({skin:SK[5],shirt:0xe3b52a,pants:0x3a4a5a,boots:0x2a2a2a,tunic:.42,cheeks:1,hair:0xb8b4c0});H.fringe(p,0xb8b4c0);H.beard(p,0xb8b4c0,.26);
   const y=lam(0xe3b52a);p.head.add(fm(dome(.22),y,0,.1,0));const br=fm(new THREE.CylinderGeometry(.24,.36,.08,8,1,false,Math.PI*.5,Math.PI),y,0,.06,-.04);p.head.add(br);
   p.head.add(fm(cyl(.26,.28,.04,8),y,0,.11,.02));
   pose(p,'R',-.5,.15,-.8);const r=hold(p,'R',PR.rod(),-.9);pose(p,'L',-.3,.1,-.9);p.anims.push(t=>{r.userData.f.rotation.z=Math.sin(t*1.8)*.25});return p}},
 {k:'p',b:2,role:'Peasant, female',note:'Puffy white cap, rosy cheeks, flour-dusted apron, a tray of fresh loaves.',
  make(){const p=person({sex:'f',skin:SK[4],shirt:0xd87a6a,dress:0xc8604a,hair:0x6a3a1a,cheeks:1,w:1.05});H.long(p,0x6a3a1a);
   const w=lam(0xfaf6ee);p.head.add(fm(new THREE.IcosahedronGeometry(.22,0),w,0,.25,-.02));p.head.add(fm(cyl(.2,.2,.07,8),w,0,.16,0));A.apron(p,0xfaf6ee,.6);
   pose(p,'R',-.9,.05,-.7);pose(p,'L',-.9,.05,-.7);const t=PR.tray();t.position.set(0,.33,.38);p.torso.add(t);return p}},
 {k:'p',b:2,role:'Peasant child, male',note:'Village kid: big head, patched shorts, one sock down, waving a wooden toy sword.',
  make(){const p=person({skin:SK[2],shirt:0x4a7ac0,pants:0x8a6a3a,boots:0x5a3620,belt:0x5a3620,w:.9,cheeks:1,hair:0x1a1010});H.messy(p,0x1a1010);
   p.root.scale.setScalar(.62);p.head.scale.setScalar(1.35);p.head.position.y=.92;p.hips.add(fm(box(.08,.08,.02),cl(0xc8a060),.13,-.1,.115));
   pose(p,'R',-2.4,.2,-.5);const s=hold(p,'R',PR.toySword(),0);pose(p,'L',.1,.2,-.2);p.anims.push(t=>{p.R.a.rotation.x=-2.4+Math.sin(t*5)*.35});return p}},
 {k:'p',b:2,role:'Peasant, female (young)',note:'Long loose hair with a flower, green smock, and a grumpy goose tucked under her arm.',
  make(){const p=person({sex:'f',skin:SK[0],shirt:0x6aa04a,dress:0x4a7a3a,dressT:checkT,hair:0xa04a2a,cheeks:1});H.long(p,0xa04a2a);
   p.head.add(fm(new THREE.OctahedronGeometry(.05,0),lam(0xf2e37a),.15,.18,.06));p.head.add(fm(new THREE.OctahedronGeometry(.05,0),lam(0xffffff),.19,.15,.02));
   pose(p,'L',-.5,.2,-1.3);const g=PR.goose();g.position.set(-.3,.33,.18);g.rotation.y=.5;p.torso.add(g);pose(p,'R',.05,.1,-.15);
   p.anims.push(t=>{g.userData.neck.rotation.x=Math.sin(t*2.2)*.25;g.userData.neck.rotation.z=Math.sin(t*1.1)*.3});return p}},
 {k:'g',b:2,role:'Guard, male',note:'Bald and scarred with an eyepatch, studded brigandine, flanged mace and a small round buckler.',
  make(){const p=person({skin:SK[0],shirt:0x7a2a2a,sleeve:0xc8ccd6,sleeveT:mailT,pants:0x3a3a4a,boots:0x2a1a10,belt:LEATHER,buckle:1,glove:0x3a2414,tunic:.24,tunicM:lam(0xc8ccd6,mailT),frown:1,hair:0x6a4a2a});
   H.stubble(p,0x8a6a48);p.head.add(fm(box(.08,.07,.02),basic(0x111111),-.07,.03,p.fz+.012));const st=fm(box(.32,.02,.01),basic(0x111111),0,.07,p.fz+.01);st.rotation.z=-.3;p.head.add(st);
   p.head.add(fm(box(.015,.1,.01),basic(0xa04040),.08,-.02,p.fz+.002));
   A.brig(p);A.gorget(p);pose(p,'R',-.35,.15,-.9);hold(p,'R',PR.mace(),.15);pose(p,'L',-.4,.3,-1.0);const b=hold(p,'L',PR.buckler(),0);b.rotation.y=-.4;b.position.z=.1;return p}},
 {k:'g',b:2,role:'Guard, male (young)',note:'Scrawny new recruit, helmet two sizes too big and tipped over his eyes, wooden practice spear.',
  make(){const p=person({skin:SK[4],shirt:0x8a8f9a,pants:0x3a3a4a,boots:0x5a3620,belt:0x8a6a3a,w:.85,cheeks:1,hair:0xe8c25a});H.short(p,0xe8c25a);A.tabard(p,.66);
   const hg=G();hg.position.set(0,.14,.02);hg.rotation.set(.32,0,.18);p.head.add(hg);hg.add(fm(dome(.29),steel,0,0,0));hg.add(fm(new THREE.CylinderGeometry(.3,.44,.08,8),steel,0,.02,0));
   pose(p,'R',-.3,.12,-1.0);hold(p,'R',PR.spear(1.7,0xe8dcc0),.12,0,.1);pose(p,'L',.0,.12,-.2);p.anims.push(t=>{hg.rotation.z=.18+Math.sin(t*.9)*.08});return p}},
 {k:'g',b:2,role:'Guard leader, female',note:'Full plate armour, white cape, short silver hair, a greatsword planted point-down in front of her.',
  make(){const p=person({sex:'f',skin:SK[3],shirt:0xb4b8c2,shirtT:null,sleeve:0xb4b8c2,pants:0x2a2a3a,boots:0x6e717a,belt:LEATHER,buckle:1,glove:STEEL,greave:steel,hair:0xdcd8e6,eye:0x3a2410});
   H.short(p,0xdcd8e6);A.cape(p,0xf0ece0,1.05);A.plate(p);A.pauldrons(p,lam(0xd8dce4));A.gorget(p);A.mailSkirt(p,.32);p.head.add(fm(cyl(.2,.2,.04,6),lam(GOLD),0,.16,0));
   pose(p,'R',-.55,.05,-.25);pose(p,'L',-.55,.05,-.25);const gs=PR.greatsword();gs.position.set(0,.04,.48);p.torso.add(gs);return p}},
 {k:'g',b:2,role:'Guard, female',note:'Sallet helmet with a long tail, quilted gambeson, crossbow held across her chest, bolt case on the hip.',
  make(){const p=person({sex:'f',skin:SK[1],shirt:0xd8c8a0,shirtT:checkT,sleeve:0xd8c8a0,sleeveT:checkT,pants:0x3a3a4a,boots:0x3a2414,belt:LEATHER,glove:0x5a3620,hair:0x3a2414,dress:0x1f6a72,dressT:clothT});
   H.cap(p,0x3a2414);A.sallet(p);A.tabard(p,.5);const bc=fm(box(.1,.24,.14),leather,.29,-.06,.05);p.hips.add(bc);
   pose(p,'R',-.7,.1,-1.1);pose(p,'L',-.9,.2,-1.0);const cb=PR.crossbow();cb.position.set(0,.36,.33);cb.rotation.set(0,-.2,.5);p.torso.add(cb);return p}},
 {k:'g',b:2,role:'Guard, male',note:'Round-bellied wall watchman with a rosy nose, mail coif, and a big brass alarm horn at his lips.',
  make(){const p=person({skin:SK[4],shirt:0x1f6a72,pants:0x3a3a4a,boots:0x3a2414,belt:LEATHER,buckle:1,w:1.2,belly:1,nose:0xe07a6a,cheeks:1,hair:0x6a3a1a,tunic:.26,tunicM:cl(0x1f6a72)});
   p.head.add(fm(new THREE.CylinderGeometry(.23,.25,.42,6,1,true,Math.PI*.3,Math.PI*1.4),new THREE.MeshLambertMaterial({color:0xc8ccd6,map:mailT,side:DS}),0,.03,-.01));p.head.add(fm(dome(.23),lam(0xc8ccd6,mailT),0,.22,-.03));A.tabard(p,.6);PR.scabbard(p);
   pose(p,'R',-1.3,.2,-1.6);p.head.add(PR.horn());pose(p,'L',.05,.25,-.3);
   p.anims.push(t=>{p.torso.scale.x=1+Math.max(0,Math.sin(t*1.2))*.03});return p}},
 {k:'g',b:2,role:'Guard, female',note:'Light scout: deep hood and short cloak, face scarf, leather vambraces, a dagger in each hand.',
  make(){const p=person({sex:'f',skin:SK[3],shirt:0x3a4a3a,pants:0x2a3a2a,boots:0x2a1a10,belt:LEATHER,fore:0x5a3620,hair:0x1a1010,eye:0x7a5a10});
   H.hood(p,0x2f4a3a);p.head.add(fm(box(.3,.1,.03),cl(0x1f6a72),0,-.1,p.fz+.005));A.cape(p,0x2f4a3a,.55);
   pose(p,'R',-.4,.2,-.8);hold(p,'R',PR.dagger(),-.5,0,-.3);pose(p,'L',-.4,.2,-.8);hold(p,'L',PR.dagger(),-.5,0,.3);return p}},
 /* ----- batch 3 ----- */
 {k:'p',b:3,role:'Peasant, female (elder)',note:'Tiny hunched grandmother: long grey hair, dark shawl, walking cane, apron pocket full of sweets.',
  make(){const p=person({sex:'f',skin:SK[4],shirt:0x5a4a6a,dress:0x4a3a5a,hair:0xd8d4e0,cheeks:1,w:.95});old(p,.35);H.long(p,0xd8d4e0);A.shawl(p,0x2a2a3a);A.apron(p,0xd8c8a0,.4);
   p.root.scale.setScalar(.9);pose(p,'R',-.35,.15,-.35);hold(p,'R',PR.cane(),.08);pose(p,'L',.3,.05,-.9);return p}},
 {k:'p',b:3,role:'Peasant child, female',note:'Little girl with bouncy pigtails and a patched rag doll held up to show you.',
  make(){const p=person({sex:'f',skin:SK[1],shirt:0xe8a0b0,dress:0xc85a7a,dressT:checkT,hair:0x6a3a1a,cheeks:1,w:.9});kid(p);H.braids(p,0x6a3a1a,0xf2e37a);
   pose(p,'R',-1.2,.1,-.6);hold(p,'R',PR.doll(),0);pose(p,'L',.1,.2,-.2);p.anims.push(t=>{p.head.rotation.z=Math.sin(t*2.4)*.1});return p}},
 {k:'p',b:3,role:'Peasant, male (teen)',note:'Lanky stable boy, freckles and a cowlick, sweeping with a straw broom.',
  make(){const p=person({skin:SK[0],shirt:0xb8a070,sleeve:0xb8a070,bare:1,pants:0x5a6a7a,belt:0x8a6a3a,w:.88,cheeks:1,hair:0xc8602a});H.messy(p,0xc8602a);
   p.root.scale.setScalar(.92);pose(p,'R',-.6,.1,-.6);pose(p,'L',-.9,.1,-.6);const b=PR.broom();b.position.set(.05,.28,.38);b.rotation.set(.5,0,.25);p.torso.add(b);
   p.anims.push(t=>{b.rotation.z=.25+Math.sin(t*3)*.2});return p}},
 {k:'p',b:3,role:'Peasant, male',note:'Travelling peddler: huge pack of clanking pots and pans, wide grin, coin purse on his belt.',
  make(){const p=person({skin:SK[2],shirt:0x8a3a6a,pants:0x4a4a3a,belt:0x3a2414,buckle:1,tunic:.26,w:1.12,belly:1,hair:0x1a1010,cheeks:1});H.short(p,0x1a1010);H.stache(p,0x1a1010);
   PR.pack(p);p.hips.add(fm(new THREE.IcosahedronGeometry(.07,0),lam(GOLD),.15,.0,.3));pose(p,'R',-.4,.3,-1.2);pose(p,'L',-.4,.3,-1.2);return p}},
 {k:'p',b:3,role:'Peasant, female',note:'Young mother with a swaddled baby in her arms, hair tied back, plain brown dress.',
  make(){const p=person({sex:'f',skin:SK[3],shirt:0x8a6a4a,dress:0x6a4a3a,hair:0x1a1010,eye:0x3a2410});H.pony(p,0x1a1010);
   pose(p,'R',-.9,.1,-1.3);pose(p,'L',-.9,.1,-1.3);const b=PR.baby();b.position.set(0,.36,.3);b.rotation.z=.5;p.torso.add(b);p.anims.push(t=>{b.rotation.z=.5+Math.sin(t*1.6)*.12});return p}},
 {k:'p',b:3,role:'Peasant, male (elder)',note:'Old beekeeper in a veiled hat, carrying a straw hive with a few bees buzzing around it.',
  make(){const p=person({skin:SK[0],shirt:0xe8e0c8,pants:0x8a7a5a,tunic:.3,belt:0x8a6a3a,hair:0xd8d4e0});old(p,.15);H.fringe(p,0xd8d4e0);H.beard(p,0xd8d4e0,.3);A.veilHat(p);
   pose(p,'R',-.8,.12,-1.0);pose(p,'L',-.8,.12,-1.0);const h=PR.hive();h.position.set(0,.2,.42);p.torso.add(h);p.anims.push(h.userData.buzz);return p}},
 /* ----- batch 4 ----- */
 {k:'p',b:4,role:'Peasant, female',note:'Washerwoman: sleeves rolled, headscarf, red hands, basket of laundry on her hip.',
  make(){const p=person({sex:'f',skin:SK[5],shirt:0xd8d0c0,bare:1,dress:0x5a6a8a,hair:0x3a2414,w:1.1,cheeks:1});H.kerchief(p,0x6a8a5a);A.apron(p,0xe8e0d0,.5);
   pose(p,'L',-.2,.5,-1.6);const l=PR.laundry();l.position.set(-.38,.06,.08);l.rotation.z=.3;p.torso.add(l);pose(p,'R',.1,.15,-.5);return p}},
 {k:'p',b:4,role:'Peasant child, male',note:'Farm boy in dungarees and a too-big straw hat, hugging a hen.',
  make(){const p=person({skin:SK[4],shirt:0xd84a3a,pants:0x3a5a8a,boots:0x5a3620,w:.9,cheeks:1,hair:0xe8c25a});kid(p);H.short(p,0xe8c25a);H.straw(p);
   p.torso.add(fm(box(.3,.24,.03),cl(0x3a5a8a),0,.4,.25));pose(p,'R',-.9,.2,-1.2);pose(p,'L',-.9,.2,-1.2);const c=PR.chicken();c.position.set(0,.3,.3);p.torso.add(c);
   p.anims.push(t=>{c.userData.h.rotation.x=Math.max(0,Math.sin(t*3))*.5});return p}},
 {k:'p',b:4,role:'Peasant, male',note:'Tall, thin farmhand with a sunburnt face and a long scythe over his shoulder.',
  make(){const p=person({skin:SK[1],shirt:0xa8b878,sleeve:0xa8b878,pants:0x6a5a4a,belt:0x8a6a3a,w:.85,hair:0x3a2414,frown:1,nose:0xd0705a});
   p.root.scale.set(1,1.1,1);H.short(p,0x3a2414);H.stubble(p,0x6a4a38);pose(p,'R',-.2,.55,-2.4);const s=hold(p,'R',PR.scythe(),-.3,0,.5);pose(p,'L',.05,.1,-.2);return p}},
 {k:'p',b:4,role:'Peasant, female (elder)',note:'Plump grandma in spectacles, knitting a long striped scarf that trails to the ground.',
  make(){const p=person({sex:'f',skin:SK[2],shirt:0x8a5a9a,dress:0x6a4a8a,hair:0xe8e6ee,w:1.15,belly:1,cheeks:1});old(p,.12);H.bun(p,0xe8e6ee);A.specs(p);
   pose(p,'R',-.8,.1,-1.1);pose(p,'L',-.8,.1,-1.1);const k=PR.knit();k.position.set(0,.3,.33);p.torso.add(k);p.anims.push(t=>{p.R.el.rotation.x=-1.1+Math.sin(t*6)*.08;p.L.el.rotation.x=-1.1-Math.sin(t*6)*.08});return p}},
 {k:'p',b:4,role:'Peasant, male',note:'Wandering minstrel: feathered cap, bright two-tone outfit, strumming a lute.',
  make(){const p=person({skin:SK[3],shirt:0xd8a03a,sleeve:0x2a6ab8,pants:0x2a6ab8,boots:0x5a3620,belt:0x5a3620,tunic:.2,hair:0x1a1010,eye:0x3a2410});H.short(p,0x1a1010);A.featherHat(p,0x8a2a6a,0xf2e37a);
   pose(p,'R',-.5,.1,-1.3);pose(p,'L',-1.0,.3,-1.0);const l=PR.lute();l.position.set(.02,.3,.3);l.rotation.set(0,0,-.9);p.torso.add(l);p.anims.push(t=>{p.R.el.rotation.x=-1.3+Math.sin(t*9)*.12});return p}},
 {k:'p',b:4,role:'Peasant, female (teen)',note:'Water carrier with a wooden yoke across her shoulders and a bucket on each end.',
  make(){const p=person({sex:'f',skin:SK[0],shirt:0xe8dcc0,dress:0x8a6a3a,hair:0x8a5a2a,w:.9,cheeks:1});H.braidBack(p,0x8a5a2a);p.root.scale.setScalar(.94);PR.yoke(p);
   pose(p,'R',-.2,.6,-1.7);pose(p,'L',-.2,.6,-1.7);return p}},
 /* ----- guards batch 3 ----- */
 {k:'g',b:3,role:'Guard child, male (drummer)',note:'Little drummer boy in a tabard that reaches his knees, crest drum on a strap, two sticks.',
  make(){const p=person({skin:SK[1],shirt:0x1f6a72,pants:0x2a2a3a,boots:0x3a2414,w:.9,cheeks:1,hair:0x6a3a1a});kid(p);H.short(p,0x6a3a1a);A.tabard(p,.6);
   p.head.add(fm(cyl(.2,.22,.12,8),lam(0x1f6a72),0,.2,0));p.head.add(fm(cyl(.23,.23,.03,8),lam(GOLD),0,.15,0));
   const d=PR.drum();d.position.set(0,.05,.32);p.torso.add(d);pose(p,'R',-.7,.15,-.8);pose(p,'L',-.7,.15,-.8);hold(p,'R',PR.stick(),-1.3);hold(p,'L',PR.stick(),-1.3);
   p.anims.push(t=>{p.R.a.rotation.x=-.7-Math.max(0,Math.sin(t*8))*.3;p.L.a.rotation.x=-.7-Math.max(0,-Math.sin(t*8))*.3});return p}},
 {k:'g',b:3,role:'Guard, male (elder)',note:'Old veteran: long white beard tucked in his belt, dented helmet, leaning on his spear like a walking stick.',
  make(){const p=person({skin:SK[4],shirt:0xc8ccd6,shirtT:mailT,sleeve:0xc8ccd6,sleeveT:mailT,pants:0x3a3a4a,boots:0x3a2414,belt:LEATHER,buckle:1,w:1.08,belly:1,hair:0xe8e6ee,frown:1,cheeks:1});
   old(p,.2);H.beard(p,0xe8e6ee,.55);A.tabard(p,.64);const h=fm(dome(.225),lam(0x8a8e98),0,.1,0);h.rotation.z=.15;p.head.add(h);p.head.add(fm(box(.06,.04,.02),basic(0x4a4e58),.08,.25,.15));
   pose(p,'R',-.3,.2,-.8);hold(p,'R',PR.spear(2.0,0x8a8e98),.1,.0,.12);pose(p,'L',.2,.1,-.8);return p}},
 {k:'g',b:3,role:'Guard child, female (squire)',note:'Small squire girl proudly carrying the town banner, which is far too tall for her.',
  make(){const p=person({sex:'f',skin:SK[3],shirt:0x1f6a72,pants:0x2a2a3a,boots:0x3a2414,belt:LEATHER,w:.9,cheeks:1,hair:0x1a1010,eye:0x3a2410});kid(p);H.bun(p,0x1a1010);A.tabard(p,.66);
   pose(p,'R',-.7,.15,-1.0);pose(p,'L',-.5,.1,-.9);const b=hold(p,'R',PR.banner(),0,.1);p.anims.push(b.userData.wave);return p}},
 {k:'g',b:3,role:'Guard officer, female (elder)',note:'Silver-haired old marshal with a monocle, fur-collared long coat, hand resting on her sword hilt.',
  make(){const p=person({sex:'f',skin:SK[0],shirt:0x1f3a4a,sleeve:0x1f3a4a,pants:0x2a2a3a,boots:0x1a1010,belt:LEATHER,buckle:1,dress:0x1f3a4a,glove:0x2a1a10,hair:0xdcd8e6,frown:1});old(p,.08);
   H.bun(p,0xdcd8e6);A.monocle(p);p.torso.add(fm(cyl(.2,.33,.14,8),lam(0xe8e0d0,checkT),0,.6,0));p.torso.add(fm(box(.04,.5,.02),lam(GOLD),0,.35,.24));
   PR.scabbard(p,1);pose(p,'R',.0,.2,-.4);pose(p,'L',.25,.1,-1.3);return p}},
 {k:'g',b:3,role:'Guard, female (heavy)',note:'Big broad gate warden: square helm with a crest, huge tower shield, spiked mace.',
  make(){const p=person({sex:'f',skin:SK[2],shirt:0xc8ccd6,shirtT:mailT,sleeve:0xc8ccd6,sleeveT:mailT,pants:0x2a2a3a,boots:0x2a1a10,belt:LEATHER,buckle:1,glove:STEEL,w:1.25,greave:steel,hair:0x1a1010});
   A.plate(p);A.pauldrons(p);p.head.add(fm(cyl(.23,.23,.2,4),steel,0,.14,0));p.head.add(fm(box(.05,.1,.3),lam(0xc23b3b),0,.29,0));
   pose(p,'L',-.4,.25,-1.0);const s=hold(p,'L',PR.tower(),0,0);s.position.set(-.06,-.05,.14);s.rotation.y=-.2;pose(p,'R',-.25,.15,-.6);hold(p,'R',PR.mace(),.1);return p}},
 {k:'g',b:3,role:'Guard, male',note:'Young pikeman with a slashed sleeve doublet, floppy feathered beret and a very long pike.',
  make(){const p=person({skin:SK[5],shirt:0xd84a3a,shirtT:checkT,sleeve:0xf2e37a,sleeveT:checkT,pants:0xd84a3a,pantsT:checkT,boots:0x2a1a10,belt:LEATHER,buckle:1,hair:0xa04a2a});H.short(p,0xa04a2a);A.featherHat(p,0x1f6a72,0xffffff);A.gorget(p);
   pose(p,'R',-.4,.12,-1.0);hold(p,'R',PR.pike(),0,.1);pose(p,'L',.05,.15,-.2);return p}},
 /* ----- guards batch 4 ----- */
 {k:'g',b:4,role:'Guard, male (dog handler)',note:'Kennel guard in a leather jerkin and kettle helm, holding a big hound on a leash.',
  make(){const p=person({skin:SK[3],shirt:0x6a4a2a,sleeve:0x6a4a2a,pants:0x3a3a4a,boots:0x2a1a10,belt:LEATHER,buckle:1,glove:0x3a2414,hair:0x1a1010,eye:0x3a2410});H.beard(p,0x1a1010,.16);A.kettle(p);A.tabard(p,.6);
   pose(p,'L',-.5,.2,-.6);pose(p,'R',.05,.12,-.2);const d=PR.hound();d.position.set(-.7,0,.45);d.rotation.y=.25;p.root.add(d);
   const lead=fm(cyl(.006,.006,.75,3),basic(0x3a2414),-.45,.55,.32);lead.rotation.set(.4,0,1.0);p.root.add(lead);p.anims.push(d.userData.wag);return p}},
 {k:'g',b:4,role:'Guard child, female (cadet)',note:'Cheeky cadet girl in a leather cap with ear flaps, oversized boots, slingshot ready.',
  make(){const p=person({sex:'f',skin:SK[0],shirt:0x8a6a4a,pants:0x3a4a5a,boots:0x3a2414,belt:LEATHER,w:.9,cheeks:1,hair:0xd88a3a});kid(p);H.braids(p,0xd88a3a,0x1f6a72);A.leatherCap(p);
   [-1,1].forEach(s=>p.head.add(fm(box(.04,.14,.1),leather,s*.21,.0,0)));A.tabard(p,.4);pose(p,'R',-1.4,.1,-.3);hold(p,'R',PR.sling(),0);pose(p,'L',-1.3,-.05,-.4);return p}},
 {k:'g',b:4,role:'Guard, male (elder)',note:'Grizzled old bowman, bald with a drooping white moustache, longbow taller than he is.',
  make(){const p=person({skin:SK[1],shirt:0x4a5a3a,sleeve:0x4a5a3a,pants:0x3a3a4a,boots:0x3a2414,belt:LEATHER,glove:0x5a3620,hair:0xe8e6ee,frown:1});old(p,.12);H.fringe(p,0xe8e6ee);H.stache(p,0xe8e6ee,1);
   A.tabard(p,.6);PR.quiver(p);pose(p,'L',-.15,.1,-.2);const b=hold(p,'L',PR.bow(),0,0);b.scale.setScalar(1.35);pose(p,'R',.05,.1,-.15);return p}},
 {k:'g',b:4,role:'Guard, female',note:'Tall glaive-wielder with a winged helm, braided crown of hair and a sweeping long blade on a pole.',
  make(){const p=person({sex:'f',skin:SK[3],shirt:0x1f6a72,sleeve:0xc8ccd6,sleeveT:mailT,pants:0x2a2a3a,boots:0x2a1a10,belt:LEATHER,buckle:1,glove:STEEL,greave:steel,hair:0x1a1010,eye:0x3a2410});
   p.root.scale.set(1,1.06,1);H.braidBack(p,0x1a1010);A.openHelm(p);A.plate(p);A.mailSkirt(p,.4);pose(p,'R',-.3,.12,-1.0);hold(p,'R',PR.glaive(),0,0);pose(p,'L',.05,.15,-.2);return p}},
 {k:'g',b:4,role:'Guard, female (elder)',note:'Old night bell-ringer in a mail hood and spectacles, ringing a big brass hand bell.',
  make(){const p=person({sex:'f',skin:SK[5],shirt:0x2a3a5a,pants:0x2a2a3a,boots:0x2a1a10,belt:LEATHER,dress:0x2a3a5a,hair:0xb8b4c0,cheeks:1});old(p,.22);
   p.head.add(fm(new THREE.CylinderGeometry(.23,.25,.42,6,1,true,Math.PI*.3,Math.PI*1.4),new THREE.MeshLambertMaterial({color:0xc8ccd6,map:mailT,side:DS}),0,.03,-.01));p.head.add(fm(dome(.23),lam(0xc8ccd6,mailT),0,.18,-.01));
   A.specs(p);A.tabard(p,.6);pose(p,'R',-1.6,.3,-.6);const b=hold(p,'R',PR.bell(),0);pose(p,'L',.2,.1,-.6);p.anims.push(t=>{b.rotation.z=Math.sin(t*7)*.4});return p}},
 {k:'g',b:4,role:'Guard, male (jailer)',note:'Hulking hooded jailer, bare arms, leather straps, big ring of keys and a cudgel.',
  make(){const p=person({skin:SK[4],shirt:0x3a3430,bare:1,pants:0x3a3430,boots:0x1a1010,belt:0x2a1a10,buckle:1,w:1.3,belly:1,frown:1,hair:0x1a1010});H.hood(p,0x2a2a2a);H.stubble(p,0x4a3a30);
   const st=fm(box(.06,.75,.03),leather,0,.36,.0);st.rotation.z=-.7;p.torso.add(st);const k=PR.keys();k.position.set(.3,-.05,.18);p.hips.add(k);
   pose(p,'R',-.3,.18,-.7);hold(p,'R',PR.club(),.2);pose(p,'L',.05,.2,-.3);p.anims.push(t=>{k.rotation.z=Math.sin(t*1.5)*.15});return p}},
 /* ----- royalty ----- */
 {k:'r',b:1,role:'Royalty child, male (prince)',note:'Young prince: gold circlet, blue velvet tunic with an ermine collar, little toy sceptre.',
  make(){const p=person({skin:SK[0],shirt:0x2a4ab0,pants:0xf0ece0,boots:0x5a2a6a,belt:GOLD,w:.9,cheeks:1,hair:0xe8c25a,tunic:.2});kid(p);H.short(p,0xe8c25a);X.crown(p,GOLD,6,.07,.2);X.ermine(p,.32);
   pose(p,'R',-.6,.15,-.8);hold(p,'R',X.scepter(.45),0);pose(p,'L',.05,.15,-.2);return p}},
 {k:'r',b:1,role:'Royalty child, female (princess)',note:'Little princess in a pink gown and tiara, twirling a star-tipped wand.',
  make(){const p=person({sex:'f',skin:SK[3],shirt:0xe88ab0,dress:0xe88ab0,hair:0x1a1010,w:.9,cheeks:1,eye:0x3a2410});kid(p);H.long(p,0x1a1010);X.crown(p,0xe8e0f0,5,.08,.19,.2,0x6ab0f0);
   p.hips.add(fm(cyl(.3,.4,.08,6),cl(0xf0c0d8),0,-.25,0));pose(p,'R',-1.6,.2,-.4);const w=hold(p,'R',X.wand(0xffe070),0);pose(p,'L',.1,.3,-.3);p.anims.push(t=>{p.R.a.rotation.z=.2+Math.sin(t*3)*.25});return p}},
 {k:'r',b:1,role:'Royalty, male (king)',note:'The king: pointed gold crown, red ermine-trimmed robe and long train, golden sceptre, short beard.',
  make(){const p=person({skin:SK[1],shirt:0x8a1a2a,dress:0x8a1a2a,pants:0x2a2a3a,belt:GOLD,buckle:1,hair:0x6a3a1a,frown:1});H.short(p,0x6a3a1a);H.beard(p,0x6a3a1a,.22);X.crown(p,GOLD,6,.14,.22);
   A.cape(p,0xa3243a,1.3);X.ermine(p,.4);X.chain(p);pose(p,'R',-.5,.15,-.9);hold(p,'R',X.scepter(.75),0);pose(p,'L',.05,.15,-.25);return p}},
 {k:'r',b:1,role:'Royalty, female (queen)',note:'The queen: tall crown, long dark hair, violet gown with gold trim, holding the royal orb.',
  make(){const p=person({sex:'f',skin:SK[4],shirt:0x5a2a8a,dress:0x5a2a8a,hair:0x2a1a10,eye:0x2a5a2a});H.long(p,0x2a1a10);X.crown(p,GOLD,7,.18,.2,.22,0xc23b3b);
   A.cape(p,0x3a1a5a,1.25);p.hips.add(fm(box(.08,.7,.03),lam(GOLD),0,-.3,.33));pose(p,'L',-.9,.1,-.7);const o=hold(p,'L',X.orb(),0,.1);pose(p,'R',.05,.15,-.25);return p}},
 {k:'r',b:1,role:'Royalty, male (elder king)',note:'The old king: huge white beard, heavy fur-lined robe, crown slipping a little, leaning on his sceptre.',
  make(){const p=person({skin:SK[4],shirt:0x2a3a8a,dress:0x2a3a8a,hair:0xe8e6ee,w:1.1,belly:1,cheeks:1});old(p,.25);H.fringe(p,0xe8e6ee);H.beard(p,0xe8e6ee,.6);H.stache(p,0xe8e6ee,1);
   const c=X.crown(p,GOLD,6,.13,.22);c.rotation.z=.15;A.cape(p,0x8a1a2a,1.2);X.ermine(p,.42);pose(p,'R',-.35,.15,-.35);hold(p,'R',X.scepter(.9),.06);pose(p,'L',.2,.1,-.7);return p}},
 {k:'r',b:1,role:'Royalty, female (queen mother)',note:'Grandmother queen: white wimple and veil under a small crown, dark green gown, folding fan.',
  make(){const p=person({sex:'f',skin:SK[0],shirt:0x1f4a3a,dress:0x1f4a3a,hair:0xd8d4e0,cheeks:1});old(p,.18);X.wimple(p);X.crown(p,GOLD,5,.08,.19,.24);
   A.cape(p,0x2a2a3a,1.1);pose(p,'R',-1.2,.1,-1.0);hold(p,'R',X.fan(),0);pose(p,'L',.05,.1,-.5);return p}},
 {k:'r',b:2,role:'Royalty child, male (young knight prince)',note:'Small prince in shiny play-armour with a crown-shaped helmet and a wooden shield.',
  make(){const p=person({skin:SK[2],shirt:0xd8dce4,pants:0x2a4ab0,boots:0x3a2414,belt:GOLD,w:.92,cheeks:1,hair:0x1a1010,glove:STEEL});kid(p);A.plate(p);p.head.add(fm(dome(.22),steel,0,.1,0));X.crown(p,GOLD,5,.08,.225,.16);
   pose(p,'L',-.45,.25,-1.1);const s=hold(p,'L',PR.buckler(),0);s.position.z=.1;s.rotation.y=-.3;pose(p,'R',-.3,.15,-.7);hold(p,'R',PR.toySword(),0);return p}},
 {k:'r',b:2,role:'Royalty child, female (bookish princess)',note:'Princess with glasses and a slightly crooked crown, nose in a big storybook.',
  make(){const p=person({sex:'f',skin:SK[1],shirt:0x3a7a6a,dress:0x3a7a6a,hair:0xc8602a,w:.9,cheeks:1});kid(p);H.braids(p,0xc8602a,GOLD);A.specs(p);const c=X.crown(p,GOLD,5,.07,.19);c.rotation.z=-.2;
   pose(p,'R',-1.1,.1,-.9);pose(p,'L',-1.1,.1,-.9);const b=X.book(0x8a1a2a);b.position.set(0,.35,.3);b.rotation.x=-.6;p.torso.add(b);p.head.rotation.x=.25;return p}},
 {k:'r',b:2,role:'Royalty, male (crown prince)',note:'Dashing heir: slim gold circlet, white doublet, blue half-cape on one shoulder, rapier at his hip.',
  make(){const p=person({skin:SK[3],shirt:0xf0ece0,pants:0x2a4ab0,boots:0x2a1a10,belt:GOLD,buckle:1,hair:0x1a1010,eye:0x3a2410,tunic:.16});H.short(p,0x1a1010);X.crown(p,GOLD,3,.05,.2);
   const cp=A.cape(p,0x2a4ab0,.7);cp.rotation.y=.6;PR.scabbard(p);pose(p,'L',.0,.25,-.4);pose(p,'R',.05,.2,-.3);return p}},
 {k:'r',b:2,role:'Royalty, female (falconer princess)',note:'Princess in a hunting gown with braided hair and a jewelled band, a falcon on her gloved fist.',
  make(){const p=person({sex:'f',skin:SK[0],shirt:0x2a6a4a,dress:0x2a6a4a,hair:0xe8c25a,glove:0x6a3a1a});H.braidBack(p,0xe8c25a);p.head.add(fm(cyl(.2,.2,.04,6),lam(GOLD),0,.14,0));p.head.add(fm(new THREE.OctahedronGeometry(.035,0),basic(0x3ad0a0),0,.15,.18));
   pose(p,'L',-1.0,.2,-1.2);const f=X.falcon();f.position.y=.05;hold(p,'L',f,0,.05);pose(p,'R',.05,.15,-.2);p.anims.push(t=>{f.userData.w.forEach((w,i)=>w.rotation.z=(i?-1:1)*(.3+Math.max(0,Math.sin(t*2))*.8))});return p}},
 {k:'r',b:2,role:'Royalty, male (retired king)',note:'Sleepy old king in a nightcap with his crown perched on top, dressing gown, goblet in hand.',
  make(){const p=person({skin:SK[5],shirt:0x8a1a4a,dress:0x8a1a4a,hair:0xd8d4e0,w:1.15,belly:1,cheeks:1,nose:0xe07a6a});old(p,.15);H.fringe(p,0xd8d4e0);H.stache(p,0xd8d4e0,1);
   const nc=fm(cone(.22,.5,6),cl(0xf0ece0,checkT),0,.38,-.05);nc.rotation.x=-.5;p.head.add(nc);X.crown(p,GOLD,5,.08,.17,.26);
   pose(p,'R',-1.0,.1,-1.0);hold(p,'R',X.goblet(),0);pose(p,'L',.05,.15,-.3);return p}},
 {k:'r',b:2,role:'Royalty, female (dowager queen)',note:'Tiny old dowager with an enormous crown, long purple train and a fluffy white lapdog.',
  make(){const p=person({sex:'f',skin:SK[2],shirt:0x4a2a6a,dress:0x4a2a6a,hair:0xe8e6ee,cheeks:1});old(p,.22);p.root.scale.setScalar(.9);H.bun(p,0xe8e6ee);X.crown(p,GOLD,8,.24,.22,.22,0x3ad0a0);A.cape(p,0x6a2a8a,1.25);A.specs(p);
   pose(p,'L',.0,.15,-.4);pose(p,'R',-.35,.15,-.35);hold(p,'R',PR.cane(),.06);const d=PR.hound(0xf4f0e6);d.scale.setScalar(.38);d.position.set(.5,0,.4);d.rotation.y=-.5;p.root.add(d);p.anims.push(d.userData.wag);return p}},
 /* ----- nobles ----- */
 {k:'n',b:1,role:'Noble child, male',note:'Little lordling in a stiff white ruff and black doublet, clutching a lesson book.',
  make(){const p=person({skin:SK[4],shirt:0x2a2a3a,pants:0x2a2a3a,boots:0x1a1010,belt:GOLD,w:.9,cheeks:1,hair:0x8a5a2a,tunic:.18});kid(p);H.short(p,0x8a5a2a);X.ruff(p);
   pose(p,'L',-.8,.1,-1.0);const b=X.book(0x2a4a8a);hold(p,'L',b,0);pose(p,'R',.05,.15,-.2);return p}},
 {k:'n',b:1,role:'Noble child, female',note:'Noble girl in a lace-trimmed peach dress, ringlet curls and a tiny parasol.',
  make(){const p=person({sex:'f',skin:SK[1],shirt:0xf0b090,dress:0xf0b090,hair:0xe8c25a,w:.9,cheeks:1});kid(p);H.braids(p,0xe8c25a,0xffffff);p.hips.add(fm(cyl(.36,.47,.06,6),lam(0xffffff),0,-.66,0));
   pose(p,'R',-.9,.1,-1.0);hold(p,'R',X.parasol(0xffffff),0,0,.2);pose(p,'L',.05,.2,-.2);return p}},
 {k:'n',b:1,role:'Noble, male (lord)',note:'Lord in a slashed doublet, plumed hat, short cape, rapier, and a pointy goatee.',
  make(){const p=person({skin:SK[0],shirt:0x6a1a3a,shirtT:checkT,pants:0x2a2a3a,boots:0x1a1010,belt:GOLD,buckle:1,hair:0x2a1a10,tunic:.18});H.short(p,0x2a1a10);H.beard(p,0x2a1a10,.12);H.stache(p,0x2a1a10);
   A.featherHat(p,0x2a2a3a,0xf0ece0);A.cape(p,0x2a2a3a,.55);PR.scabbard(p);pose(p,'L',.0,.25,-.4);pose(p,'R',.1,.3,-1.6);return p}},
 {k:'n',b:1,role:'Noble, female (lady)',note:'Lady in a tall cone hennin with a floating veil, emerald gown, holding a painted fan.',
  make(){const p=person({sex:'f',skin:SK[4],shirt:0x1a6a4a,dress:0x1a6a4a,hair:0x6a3a1a});X.hennin(p,0x1a6a4a);p.torso.add(fm(box(.2,.06,.03),lam(GOLD),0,.54,.24));
   pose(p,'R',-1.2,.1,-1.0);hold(p,'R',X.fan(),0);pose(p,'L',.05,.1,-.4);return p}},
 {k:'n',b:1,role:'Noble, male (elder lord)',note:'Old lord in a fur-collared coat, monocle and mutton-chop whiskers, silver-topped cane.',
  make(){const p=person({skin:SK[1],shirt:0x3a2a1a,dress:0x3a2a1a,pants:0x2a2a3a,boots:0x1a1010,belt:GOLD,hair:0xc8c4d0,w:1.05,frown:1});old(p,.15);H.fringe(p,0xc8c4d0);
   [-1,1].forEach(s=>p.head.add(fm(box(.06,.18,.08),lam(0xc8c4d0),s*.17,-.08,.07)));A.monocle(p);p.torso.add(fm(cyl(.22,.36,.16,8),lam(0x6a4a2a,checkT),0,.6,0));
   pose(p,'R',-.35,.15,-.35);hold(p,'R',PR.cane(),.06);pose(p,'L',.05,.1,-.3);return p}},
 {k:'n',b:1,role:'Noble, female (elder lady)',note:'Grand old lady with a towering grey hairdo, pearl necklace, and spectacles on a stick.',
  make(){const p=person({sex:'f',skin:SK[0],shirt:0x8a7aaa,dress:0x8a7aaa,hair:0xd8d4e0,cheeks:1});old(p,.1);const m=H.cap(p,0xd8d4e0);[0,1,2].forEach(i=>p.head.add(fm(new THREE.IcosahedronGeometry(.17-i*.035,0),m,0,.3+i*.15,-.03)));
   for(let i=0;i<9;i++){const a=(i/8-.5)*2.4;p.torso.add(fm(new THREE.OctahedronGeometry(.025,0),lam(0xf8f4ff),Math.sin(a)*.17,.55-Math.cos(a)*.08,.2+Math.cos(a)*.05))}
   pose(p,'R',-1.5,.1,-.8);const lg=X.lorgnette();hold(p,'R',lg,0);pose(p,'L',.05,.1,-.4);return p}},
 {k:'n',b:2,role:'Noble child, male',note:'Rich little boy in a sailor-style coat and cap, riding a wooden hobby horse.',
  make(){const p=person({skin:SK[2],shirt:0x2a3a6a,pants:0xf0ece0,boots:0x1a1010,belt:GOLD,w:.9,cheeks:1,hair:0x1a1010});kid(p);H.short(p,0x1a1010);p.head.add(fm(cyl(.21,.22,.08,8),lam(0x2a3a6a),0,.2,0));p.head.add(fm(box(.22,.02,.1),lam(0x1a1a2a),0,.17,.16));
   p.torso.add(fm(box(.3,.12,.03),lam(0xffffff),0,.56,.25));pose(p,'R',-.6,.1,-.8);pose(p,'L',-.6,.1,-.8);const h=X.hobby();h.position.set(0,-.25,.2);p.hips.add(h);p.anims.push(t=>{p.rig.position.y=Math.abs(Math.sin(t*4))*.06});return p}},
 {k:'n',b:2,role:'Noble child, female',note:'Noble girl with a huge hair bow, blue silk dress, and a pampered cat in her arms.',
  make(){const p=person({sex:'f',skin:SK[3],shirt:0x5a9ad8,dress:0x5a9ad8,hair:0x1a1010,w:.9,cheeks:1,eye:0x3a2410});kid(p);H.long(p,0x1a1010);[-1,1].forEach(s=>{const b=fm(cone(.08,.16,3),lam(0xe84a8a),s*.09,.26,-.1);b.rotation.z=s*Math.PI/2;p.head.add(b)});
   pose(p,'R',-.9,.2,-1.2);pose(p,'L',-.9,.2,-1.2);const c=X.cat(0xe8a060);c.position.set(0,.3,.28);p.torso.add(c);p.anims.push(t=>{c.userData.t.rotation.z=Math.sin(t*2)*.5});return p}},
 {k:'n',b:2,role:'Noble, male (baron)',note:'Wealthy baron: round as a barrel, chain of office, ringed fingers, fat coin purse.',
  make(){const p=person({skin:SK[4],shirt:0x8a5a1a,pants:0x3a2a1a,boots:0x1a1010,belt:GOLD,buckle:1,w:1.3,belly:1,hair:0x8a3a1a,cheeks:1,nose:0xe07a6a,tunic:.24});H.fringe(p,0x8a3a1a);H.stache(p,0x8a3a1a,1);
   X.chain(p);p.head.add(fm(cyl(.22,.24,.1,8),lam(0x5a1a2a),0,.2,0));const pu=fm(new THREE.IcosahedronGeometry(.1,0),lam(0x6a3a1a),.34,-.12,.12);p.hips.add(pu);
   pose(p,'R',-.25,.35,-1.3);pose(p,'L',-.25,.35,-1.3);return p}},
 {k:'n',b:2,role:'Noble, female (duchess)',note:'Sharp duchess in a riding coat and tricorn-style hat, high boots, riding crop under her arm.',
  make(){const p=person({sex:'f',skin:SK[1],shirt:0x8a1a2a,pants:0xf0ece0,boots:0x1a1010,belt:GOLD,buckle:1,hair:0x6a3a1a,tunic:.34,tunicM:cl(0x8a1a2a),frown:1});H.pony(p,0x6a3a1a);
   const h=fm(cyl(.26,.26,.06,3),lam(0x1a1a2a),0,.21,0);p.head.add(h);p.head.add(fm(cyl(.17,.2,.14,6),lam(0x1a1a2a),0,.27,0));
   pose(p,'R',-.6,.2,-1.4);const c=hold(p,'R',X.crop(),1.1);pose(p,'L',.0,.15,-.3);return p}},
 {k:'n',b:2,role:'Noble, male (elder magistrate)',note:'Ancient magistrate in a long black robe, square cap and chain of office, reading a scroll.',
  make(){const p=person({skin:SK[3],shirt:0x1a1a22,dress:0x1a1a22,hair:0xe8e6ee,frown:1,eye:0x3a2410});old(p,.18);H.fringe(p,0xe8e6ee);H.beard(p,0xe8e6ee,.32);
   p.head.add(fm(box(.4,.05,.4),lam(0x1a1a22),0,.25,0));p.head.add(fm(box(.25,.1,.25),lam(0x1a1a22),0,.2,0));X.chain(p);A.specs(p);
   pose(p,'R',-1.0,.1,-.8);pose(p,'L',-1.0,.1,-.8);const sc=X.scroll();sc.position.set(0,.33,.33);p.torso.add(sc);return p}},
 {k:'n',b:2,role:'Noble, female (elder dame)',note:'Elderly dame in a tall wrapped turban with a jewel, layered shawls, and a sleek black cat at her feet.',
  make(){const p=person({sex:'f',skin:SK[3],shirt:0xc8602a,dress:0x8a3a1a,hair:0x1a1010,eye:0x3a2410});old(p,.12);X.turban(p,0xe8b030);A.shawl(p,0x2a6a5a);
   pose(p,'L',.05,.1,-.5);pose(p,'R',-.3,.15,-.4);hold(p,'R',PR.cane(),.06);const c=X.cat(0x1a1a22);c.position.set(-.5,.18,.4);c.rotation.y=.6;p.root.add(c);p.root.add(blob(.4).translateX(-.5).translateZ(.4));
   p.anims.push(t=>{c.userData.t.rotation.z=Math.sin(t*2)*.5});return p}},
 /* ----- casters ----- */
 {k:'c',b:1,role:'Caster child, male (apprentice)',note:'Apprentice boy in a floppy oversized hat and patched robe, a spark fizzing on his fingertip.',
  make(){const p=person({skin:SK[4],shirt:0x6a5aa8,dress:0x6a5aa8,hair:0xc8602a,w:.9,cheeks:1});kid(p);H.messy(p,0xc8602a);X.floppyHat(p,0x4a3a8a);
   pose(p,'R',-1.7,.2,-.3);const g=X.glow(0xffe070,.05);g.position.y=-.1;p.R.hand.add(g);p.anims.push(g.userData.pulse);pose(p,'L',-.6,.1,-.8);hold(p,'L',X.book(0x8a5a2a),0);return p}},
 {k:'c',b:1,role:'Caster child, female (apprentice)',note:'Apprentice girl with a short wand and a trail of floating sparkles, star clips in her hair.',
  make(){const p=person({sex:'f',skin:SK[2],shirt:0x2a8a8a,dress:0x2a8a8a,hair:0x1a1010,w:.9,cheeks:1,eye:0x3a2410});kid(p);H.pony(p,0x1a1010);
   [-1,1].forEach(s=>p.head.add(fm(new THREE.OctahedronGeometry(.04,0),basic(0xffe070),s*.15,.18,.08)));pose(p,'R',-1.2,.2,-.5);hold(p,'R',X.wand(0x8af0ff),0);pose(p,'L',.05,.2,-.2);
   const sp=X.motes(0x8af0ff,5,.45,.9);p.root.add(sp);p.anims.push(sp.userData.go);return p}},
 {k:'c',b:1,role:'Caster, male (pyromancer)',note:'Fire mage: red hooded robe with ember hem, bare scarred forearms, a fireball in his open hand.',
  make(){const p=person({skin:SK[2],shirt:0x9a1a1a,dress:0x9a1a1a,bare:1,hair:0x1a1010,eye:0xd84a1a,frown:1});H.hood(p,0x6a1010);H.beard(p,0x1a1010,.14);p.hips.add(fm(cyl(.45,.47,.06,6),lam(0xf08a2a),0,-.66,0));
   pose(p,'R',-1.1,.2,-.7);const f=X.glow(0xff7a2a,.11);f.position.set(0,-.08,.06);p.R.hand.add(f);p.anims.push(f.userData.pulse);pose(p,'L',.05,.15,-.3);return p}},
 {k:'c',b:1,role:'Caster, female (frost sorceress)',note:'Ice sorceress: pale blue gown, crown of ice crystals, long white hair, crystal-topped staff.',
  make(){const p=person({sex:'f',skin:SK[4],shirt:0x8ac8e8,dress:0x8ac8e8,hair:0xf0f4ff,eye:0x4ab0e8});H.long(p,0xf0f4ff);
   for(let i=0;i<7;i++){const a=(i/6-.5)*2.2,c=fm(cone(.035,.18+((i+1)%2)*.1,4),lam(0xc8f0ff),Math.sin(a)*.17,.25,Math.cos(a)*.12);c.rotation.z=-Math.sin(a)*.3;p.head.add(c)}A.cape(p,0xe8f4ff,1.1);
   pose(p,'R',-.35,.12,-.9);const s=hold(p,'R',X.staff(0x8ac8e8,'crystal'),0,.1);pose(p,'L',.05,.15,-.3);p.anims.push(s.userData.anim);return p}},
 {k:'c',b:1,role:'Caster, male (old druid)',note:'Old druid: antler headdress, leaf-green cloak, mossy beard to his belt, gnarled living staff.',
  make(){const p=person({skin:SK[1],shirt:0x5a4a2a,dress:0x5a4a2a,hair:0x8a9a6a,frown:1});old(p,.2);H.long(p,0x8a9a6a);H.beard(p,0x8a9a6a,.55);X.antlers(p);A.cape(p,0x3a6a2a,1.1);
   pose(p,'R',-.4,.15,-.8);const s=hold(p,'R',X.staff(0x6aa04a,'branch'),0,.1);pose(p,'L',.1,.1,-.4);p.anims.push(s.userData.anim);return p}},
 {k:'c',b:1,role:'Caster, female (hedge witch)',note:'Hunched old hedge witch with a crooked nose, patched shawl and a glowing green crystal ball.',
  make(){const p=person({sex:'f',skin:SK[0],shirt:0x3a2a3a,dress:0x3a2a3a,hair:0x8a8a9a,nose:0xc8a070,cheeks:1});old(p,.35);H.long(p,0x8a8a9a);A.shawl(p,0x5a3a4a);
   const nz=fm(cone(.05,.22,4).rotateX(Math.PI/2+.4),lam(0xd8a888),0,-.05,p.fz+.08);p.head.add(nz);p.head.add(fm(new THREE.OctahedronGeometry(.02,0),lam(0x6a8a4a),.04,-.09,p.fz+.1));
   pose(p,'R',-1.0,.15,-.9);pose(p,'L',-1.0,.15,-.9);const g=X.glow(0x7af07a,.12);g.position.set(0,.3,.38);p.torso.add(g);p.anims.push(g.userData.pulse);return p}},
 {k:'c',b:2,role:'Caster child, male (storm-caller)',note:'Wild-haired boy with goggles on his forehead, holding up a jar full of crackling lightning.',
  make(){const p=person({skin:SK[3],shirt:0x3a3a6a,pants:0x5a4a3a,boots:0x3a2414,belt:0x5a3620,w:.9,cheeks:1,hair:0xf0f0f0,eye:0x3a2410});kid(p);H.messy(p,0xf0f0f0);X.goggles(p,.16);
   pose(p,'R',-2.0,.15,-.6);const j=X.jar(0xa8b8ff);hold(p,'R',j,0);p.anims.push(j.userData.zap);pose(p,'L',.05,.2,-.2);return p}},
 {k:'c',b:2,role:'Caster child, female (wind-caller)',note:'Light-footed girl in a flowing scarf, a pinwheel in hand and leaves swirling around her.',
  make(){const p=person({sex:'f',skin:SK[0],shirt:0xd8e8c8,dress:0x9ac88a,hair:0xa8d0e8,w:.9,cheeks:1});kid(p);H.pony(p,0xa8d0e8);const sc=fm(box(.5,.06,.04),cl(0x4ab0a0),.2,.6,-.18);sc.rotation.z=.3;p.torso.add(sc);
   pose(p,'R',-1.4,.15,-.4);const w=X.pinwheel();hold(p,'R',w,0);pose(p,'L',.1,.4,-.2);const l=X.motes(0x8ac85a,6,.55,1.0,1);p.root.add(l);p.anims.push(t=>{w.userData.s.rotation.z=t*6;l.userData.go(t)});return p}},
 {k:'c',b:2,role:'Caster, male (battle mage)',note:'Battle mage: half-plate over a violet robe, glowing rune tattoos, rune-carved staff with a floating stone.',
  make(){const p=person({skin:SK[5],shirt:0x5a2a8a,dress:0x5a2a8a,bare:1,glove:STEEL,hair:0x2a1a10,frown:1});H.short(p,0x2a1a10);H.stubble(p,0x6a4a38);A.plate(p);A.pauldrons(p);
   [-1,1].forEach(s=>{const A2=s<0?p.L:p.R;A2.el.add(fm(box(.02,.16,.02),basic(0x9a7aff),0,-.12,.065))});
   pose(p,'R',-.35,.12,-.9);const s=hold(p,'R',X.staff(0x9a7aff,'stone'),0,.1);pose(p,'L',-.6,.2,-1.2);const g=X.glow(0x9a7aff,.07);g.position.y=-.1;p.L.hand.add(g);p.anims.push(t=>{s.userData.anim(t);g.userData.pulse(t)});return p}},
 {k:'c',b:2,role:'Caster, female (seer)',note:'Blindfolded seer in layered white and gold, with glowing runes slowly orbiting her.',
  make(){const p=person({sex:'f',skin:SK[3],shirt:0xf0ece0,dress:0xf0ece0,hair:0x1a1010,eye:0x3a2410});H.long(p,0x1a1010);p.head.add(fm(box(.4,.07,.02),lam(GOLD),0,.035,p.fz+.02));
   p.hips.add(fm(cyl(.3,.4,.4),cl(0xd9a531),0,-.1,0));pose(p,'R',-.4,.35,-.6);pose(p,'L',-.4,.35,-.6);const r=X.motes(0xffd65a,6,.65,1.1);p.root.add(r);p.anims.push(r.userData.go);return p}},
 {k:'c',b:2,role:'Caster, male (elder alchemist)',note:'Old alchemist with brass goggles, a belt of potion bottles, singed coat, holding up a bubbling flask.',
  make(){const p=person({skin:SK[0],shirt:0x6a4a2a,dress:0x6a4a2a,hair:0xe8e6ee,cheeks:1,nose:0xe07a6a});old(p,.15);H.messy(p,0xe8e6ee);H.stache(p,0xe8e6ee,1);X.goggles(p,.04);
   [0,1,2,3].forEach(i=>{const a=(i-1.5)*.45,b=X.potion([0x7af07a,0xff6ab0,0x6ab0ff,0xffd65a][i]);b.position.set(Math.sin(a)*.3,.02,Math.cos(a)*.3);b.scale.setScalar(.7);p.hips.add(b)});
   pose(p,'R',-1.5,.15,-.7);const f=X.potion(0x7af07a);f.scale.setScalar(1.3);hold(p,'R',f,0);pose(p,'L',.05,.15,-.4);p.anims.push(f.userData.bub);return p}},
 {k:'c',b:2,role:'Caster, female (elder priestess)',note:'White-robed old priestess with a golden halo disc, sun-topped staff and a calm smile.',
  make(){const p=person({sex:'f',skin:SK[2],shirt:0xf4f2ee,dress:0xf4f2ee,hair:0xd8d4e0,cheeks:1});old(p,.12);X.wimple(p);const h=mesh(new THREE.TorusGeometry(.3,.025,3,12),basic(0xffd65a),0,.12,-.2);p.head.add(h);
   p.torso.add(fm(box(.08,.8,.02),lam(GOLD),0,.2,.25));pose(p,'R',-.35,.12,-.9);const s=hold(p,'R',X.staff(0xffd65a,'sun'),0,.1);pose(p,'L',-.6,.1,-.8);p.anims.push(s.userData.anim);return p}},
];
{const n={p:0,g:0,r:0,n:0,c:0};CH.forEach(d=>{d.b=d.b||1;d.id=d.k.toUpperCase()+'-'+String(++n[d.k]).padStart(2,'0')})}
function idle(p,t){p.torso.scale.y=1+Math.sin(t*2)*.012;p.head.rotation.y=Math.sin(t*.45)*.35;p.hips.position.y=.8+Math.sin(t*2)*.006;
  ['L','R'].forEach(s=>{const A=p[s];if(A.base)A.a.rotation.x=A.base[0]+Math.sin(t*2+1)*.025});p.anims.forEach(a=>a(t))}
return{list:CH,idle};
})();
