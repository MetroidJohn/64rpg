// Landmarks on the way to Sledge: the winding dirt path, three abandoned houses, the well,
// and Sledge's homestead (his shed of smithing and hunting supplies, campfire, firewood, hide frame).
/* ---------- landmarks ---------- */
/* Sledge's homestead sits in the north-west corner. It was first built around (7,-58) facing south-east;
   HT() turns those original spots a quarter turn and moves them to the new corner, so the layout of the yard is unchanged. */
const HOME={x:-58.5,z:-63.6},HA=Math.PI/2;
function HT(x,z){const dx=x-7,dz=z+58,c=Math.cos(HA),s=Math.sin(HA);return[HOME.x+dx*c+dz*s,HOME.z-dx*s+dz*c]}
const BOSS_AT=new V(...(([x,z])=>[x,0,z])(HT(4,-56)));
const FIRE_AT=HT(1,-61.5);
function seeded(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const LR=seeded(7);const lr=(a,b)=>a+LR()*(b-a);
/* materials */
const woodGreyT=tex(16,(x,s)=>{noise(x,s,'#7d7468',['#6e665b','#8a8276','#5f584f','#746a5c']);x.fillStyle='#4f4940';for(let i=1;i<s;i+=5)x.fillRect(i,0,1,s)});
const woodT=tex(16,(x,s)=>{noise(x,s,'#8a5a32',['#7a4e2a','#966540','#6e4424']);x.fillStyle='#5a3820';for(let i=2;i<s;i+=5)x.fillRect(i,0,1,s)});
const roofT=tex(16,(x,s)=>{noise(x,s,'#5a4232',['#4c372a','#68503c','#3f2e22']);x.fillStyle='#2e2219';for(let i=3;i<s;i+=4)x.fillRect(0,i,s,1)});
const barkT=tex(16,(x,s)=>{noise(x,s,'#5e4128',['#4e3520','#6e4e32','#3e2a18']);x.fillStyle='#33231a';for(let i=0;i<s;i+=3)x.fillRect(i,0,1,s)});
const mossT=tex(16,(x,s)=>{noise(x,s,'#7c8070',['#6a7a52','#8a8678','#58703e','#9a9488'])});
const greyM=[lam(0xffffff,woodGreyT),lam(0xc9c2b8,woodGreyT),lam(0xa89e92,woodGreyT)];
const woodM=[lam(0xffffff,woodT),lam(0xe0cdb8,woodT)];
const roofM=lam(0xffffff,roofT),barkM=lam(0xffffff,barkT),stoneM=lam(0xffffff,stoneT),mossM=lam(0xffffff,mossT);
const ironM=lam(0x5d6068),rustM=lam(0x7a4a30),ropeM=lam(0xc9b088),furM=lam(0x7a5a3c),furD=lam(0x5a3f28),hideM=lam(0xd6b486),burlapM=lam(0xb39a6c),weedM=lam(0x5d8f3f),waterM=lam(0x1c3550);
const emberM=basic(0xff7a2a),coalM=basic(0xffb347),flameM=basic(0xffa030,{transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});
/* little builders */
function bx(par,w,h,d,mat,x,y,z,rx=0,ry=0,rz=0){const m=mesh(flat(new THREE.BoxGeometry(w,h,d)),mat,x,y,z);m.rotation.set(rx,ry,rz);par.add(m);return m}
function cy(par,rt,rb,h,seg,mat,x,y,z,rx=0,ry=0,rz=0){const m=mesh(flat(new THREE.CylinderGeometry(rt,rb,h,seg)),mat,x,y,z);m.rotation.set(rx,ry,rz);par.add(m);return m}
function solid(x,z,r){obst.push({x,z,r})}
function local(g,lx,lz){const c=Math.cos(g.rotation.y),s=Math.sin(g.rotation.y);return[g.position.x+lx*c+lz*s,g.position.z-lx*s+lz*c]}
function barrel(par,x,y,z,s=1,mat=woodM[0],broken=false){const b=new THREE.Group();b.position.set(x,y,z);b.scale.setScalar(s);par.add(b);
  if(!broken){cy(b,.3,.3,.8,8,mat,0,.4,0);cy(b,.34,.34,.82,8,mat,0,.4,0).scale.set(1,.6,1)}
  else for(let i=0;i<8;i++){if(i%3===1)continue;const a=i/8*TAU,h=lr(.3,.8);bx(b,.22,h,.05,mat,Math.cos(a)*.3,h/2,Math.sin(a)*.3,0,-a+Math.PI/2,lr(-.15,.15))}
  [.12,.68].forEach(y=>{const r=mesh(new THREE.TorusGeometry(.33,.025,3,8).rotateX(Math.PI/2),broken?rustM:ironM,0,y,0);if(!broken||y<.3)b.add(r)});return b}
function crate(par,x,y,z,s,ry){const c=new THREE.Group();c.position.set(x,y,z);c.rotation.y=ry;par.add(c);bx(c,s,s,s,woodM[1],0,s/2,0);
  [-1,1].forEach(k=>{bx(c,s*1.02,.07,s*1.02,woodM[0],0,k>0?s-.04:.04,0);bx(c,.07,s,s*1.03,woodM[0],k*s/2,s/2,0)});return c}
function sack(par,x,y,z,s){const m=mesh(flat(new THREE.IcosahedronGeometry(.35,0)),burlapM,x,y+.28*s,z);m.scale.set(s,s*1.15,s*.9);m.rotation.y=lr(0,3);par.add(m);bx(par,.08*s,.12*s,.08*s,ropeM,x,y+.66*s,z);return m}
function weeds(par,x,z,n=4){for(let i=0;i<n;i++){const m=mesh(new THREE.ConeGeometry(.1,lr(.3,.6),3),weedM,x+lr(-.3,.3),.15,z+lr(-.3,.3));m.rotation.z=lr(-.3,.3);par.add(m)}}

/* ---------- abandoned houses: broken, worn, weathered ---------- */
function brokenHouse(x,z,rot,v,seed=0){
  const R=seeded(31+v*977+seed*131),r=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0];
  const g=new THREE.Group();g.rotation.y=rot;place(g,x,z,0);
  const body=new THREE.Group();g.add(body);if(v===2){body.rotation.z=.08;body.position.x=-.1}
  const W=4.2,D=3.4,H=2.1,RH=1.3,OV=.35,miss=[.12,.2,.16][v],brk=[.2,.35,.28][v];
  const lying=[];
  /* stone footing, half sunk */
  for(let i=0;i<14;i++){const a=i/14*TAU,px=Math.max(-1,Math.min(1,Math.cos(a)*1.5))*W/2,pz=Math.max(-1,Math.min(1,Math.sin(a)*1.5))*D/2;bx(body,.55,.35,.45,R()<.4?mossM:stoneM,px,.02,pz,0,r(-.3,.3),r(-.08,.08))}
  /* corner posts */
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b],i)=>{const h=(v===1&&i===3)?1.1:H+.05;bx(body,.2,h,.2,greyM[2],a*W/2,h/2,b*D/2,r(-.03,.03),0,r(-.03,.03))});
  /* plank walls; the two x-ends rise into gables */
  const wall=(len,along,off,gable,door,win)=>{const n=Math.round(len/.42);
    for(let i=0;i<n;i++){const u=-len/2+(i+.5)*len/n;
      if(R()<miss){if(R()<.5)lying.push(u);continue}
      if(door!==null&&Math.abs(u-door)<.55)continue;
      let top=H+(gable?RH*Math.max(0,1-Math.abs(u)/(len/2+OV)):0);
      if(R()<brk)top*=r(.35,.8);
      const segs=(win!==null&&Math.abs(u-win)<.45)?[[0,.85],[1.6,top]]:[[0,top]];
      for(const[a,b]of segs){if(b-a<.15)continue;const m=mesh(flat(new THREE.BoxGeometry(.4,b-a,.08)),pick(greyM));m.position.y=(a+b)/2;m.rotation.z=r(-.04,.04);
        if(along==='x')m.position.set(u,m.position.y,off);else{m.position.set(off,m.position.y,u);m.rotation.y=Math.PI/2}body.add(m)}}};
  wall(W,'x',D/2,false,-.6,v===1?null:1.1);wall(W,'x',-D/2,false,null,.6);wall(D,'z',-W/2,true,null,v===0?.2:null);wall(D,'z',W/2,true,null,null);
  /* top plates (one snapped and hanging) */
  bx(body,W+.3,.16,.16,greyM[2],0,H,D/2);
  if(v===1){bx(body,W*.55,.16,.16,greyM[2],-W*.22,H,-D/2);bx(body,W*.5,.16,.16,greyM[2],W*.3,H-.55,-D/2,0,0,.5)}else bx(body,W+.3,.16,.16,greyM[2],0,H,-D/2);
  bx(body,.18,.14,1.25,greyM[1],-.6,1.85,D/2+.02,0,Math.PI/2,.08);
  /* roof: two slopes of boards over rafters, with holes and a sag */
  const L=Math.hypot(D/2+OV,RH),ang=Math.atan2(RH,D/2+OV);
  if(v!==1)bx(body,W+.6,.14,.14,greyM[2],0,H+RH,0);else{bx(body,W*.45,.14,.14,greyM[2],-W*.3,H+RH,0);bx(body,W*.45,.14,.14,greyM[2],W*.15,H+RH*.45,0,0,.2,-.55)}
  [1,-1].forEach(s=>{const sl=new THREE.Group();sl.position.set(0,H+RH,0);sl.rotation.x=s*ang;body.add(sl);
    if(v===2&&s>0){sl.rotation.x+=.22;sl.rotation.z=.06}
    for(const rx of[-W/2,-W/4,0,W/4,W/2]){if(v===1&&rx>0&&s<0)continue;bx(sl,.1,.1,L,greyM[2],rx,-.08,s*L/2)}
    const n=Math.round((W+2*OV)/.5);
    for(let i=0;i<n;i++){const u=-(W/2+OV)+(i+.5)*(W+2*OV)/n;
      if(v===1&&R()<.82)continue;
      if(v===0&&s<0&&u>-.6&&u<1.7)continue;
      if(R()<.12)continue;
      const len=R()<.25?L*r(.4,.8):L;bx(sl,.5,.06,len,pick([roofM,greyM[1]]),u,0,s*(L-len/2+.05),0,0,r(-.04,.04))}});
  if(v===0)for(let i=0;i<3;i++)bx(body,.5,.06,r(1.4,2.2),roofM,r(.1,1.4),r(.4,1.1),r(-1.2,-.2),r(.5,1),r(-.3,.3),r(-.3,.3));
  /* door: hanging off one hinge, or flat on the ground */
  const door=new THREE.Group();for(let i=0;i<3;i++)bx(door,.34,1.75,.07,pick(greyM),.18+i*.34,.875,0);bx(door,.95,.12,.1,greyM[2],.52,.5,.03,0,0,.8);
  if(v===1){door.rotation.set(-Math.PI/2+.06,.4,0);door.position.set(-1.4,.1,D/2+1.9)}else{door.position.set(-1.1,.05,D/2+.04);door.rotation.set(0,v===0?-1.25:-.6,v===0?.12:-.18)}
  body.add(door);
  /* chimney, its top fallen */
  const ch=v===1?3:5;for(let i=0;i<ch;i++)bx(body,.62,.5,.62,i%2?mossM:stoneM,W/2+.38+(i>2?r(-.06,.06):0),.25+i*.5,0,0,r(-.1,.1),0);
  for(let i=0;i<3;i++)bx(g,.55,.4,.5,stoneM,W/2+r(1,1.9),.12,r(-1,1),r(-.4,.4),r(0,3),r(-.4,.4));
  /* lying planks and clutter */
  for(const u of lying.slice(0,6))bx(g,.38,.06,r(1.2,2.1),pick(greyM),r(-W/2-1,W/2+1),.06,(R()<.5?1:-1)*(D/2+r(.5,1.3)),0,r(0,3),r(-.08,.08));
  if(v===0){barrel(g,1.2,0,D/2+.9,.9,greyM[1],true);weeds(g,.4,-.4,6)}
  if(v===1){const wh=mesh(new THREE.TorusGeometry(.55,.06,3,10),greyM[2],-W/2-.25,.55,.8);wh.rotation.set(0,Math.PI/2,.3);g.add(wh);for(let i=0;i<5;i++)bx(wh,.06,1.05,.05,greyM[2],0,0,0,0,0,i/5*Math.PI);weeds(g,-.5,.3,7);crate(g,1.1,0,-.8,.6,.5)}
  if(v===2){barrel(g,-W/2-.6,0,-.7,.85,greyM[0]);sack(g,1.5,0,-1,.7);weeds(g,0,0,5)}
  const[c1x,c1z]=local(g,-W/4,0),[c2x,c2z]=local(g,W/4,0);solid(c1x,c1z,1.9);solid(c2x,c2z,1.9);const[cx,cz]=local(g,W/2+.4,0);solid(cx,cz,.5);
  dirtBlob(x,z,2.8,.45);
  return g;
}

/* ---------- the well ---------- */
const WELL={x:55.1,z:54.9,r:3.1};
function buildWell(){
  const g=new THREE.Group();place(g,WELL.x,WELL.z,0);g.rotation.y=.35;
  for(let L=0;L<3;L++)for(let i=0;i<11;i++){const a=(i+(L%2)*.5)/11*TAU;bx(g,.58,.32,.36,(i*7+L*3)%5===0?mossM:stoneM,Math.cos(a)*1,.16+L*.31,Math.sin(a)*1,0,-a+Math.PI/2,0)}
  for(let i=0;i<11;i++){const a=(i+.25)/11*TAU;bx(g,.62,.1,.42,stoneM,Math.cos(a)*1,.98,Math.sin(a)*1,0,-a+Math.PI/2,0)}
  const shaft=mesh(new THREE.CylinderGeometry(.82,.82,1.1,11,1,true),basic(0x0d0f14,{side:THREE.BackSide}),0,.45,0);g.add(shaft);
  g.add(mesh(new THREE.CircleGeometry(.82,11).rotateX(-Math.PI/2),waterM,0,.25,0));
  [-1,1].forEach(s=>{bx(g,.17,2.45,.17,woodM[0],s*1.08,1.2,0);bx(g,.4,.12,.17,woodM[0],s*1.08,1.95,0,0,0,s*.6)});
  cy(g,.06,.06,2.4,6,woodM[1],0,1.9,0,0,0,Math.PI/2);cy(g,.15,.15,.7,7,ropeM,0,1.9,0,0,0,Math.PI/2);
  bx(g,.06,.42,.06,ironM,1.28,1.72,0);bx(g,.07,.07,.3,woodM[1],1.32,1.5,.12);
  cy(g,.025,.025,.75,4,ropeM,0,1.45,0);
  const bucket=new THREE.Group();bucket.position.set(0,.98,0);g.add(bucket);cy(bucket,.19,.15,.32,8,woodM[1],0,0,0);[-.1,.1].forEach(y=>bucket.add(mesh(new THREE.TorusGeometry(.18,.02,3,8).rotateX(Math.PI/2),ironM,0,y,0)));
  const bail=mesh(new THREE.TorusGeometry(.18,.015,3,8,Math.PI),ironM,0,.16,0);bucket.add(bail);
  [1,-1].forEach(s=>{const sl=new THREE.Group();sl.position.set(0,2.72,0);sl.rotation.x=s*.62;g.add(sl);for(let i=0;i<5;i++)bx(sl,.52,.06,1.05,i%2?roofM:greyM[0],-1.05+i*.525,0,s*.5,0,0,lr(-.03,.03))});
  bx(g,2.8,.12,.12,woodM[0],0,2.74,0);
  barrel(g,1.6,0,.9,.6,woodM[1]);const b2=cy(g,.2,.16,.34,8,woodM[0],-1.55,.17,-.6);b2.rotation.z=1.4;
  solid(WELL.x,WELL.z,1.35);
  return {g,bucket};
}

/* ---------- Sledge's shed: big enough for him, stocked for a smith and hunter living alone ---------- */
const HIDE_OLD=[15.2,-54.5];
function buildShed(){
  const g=new THREE.Group();g.rotation.y=-.62+HA;place(g,...HT(10.5,-60),0);
  const W=7,D=5,HF=4.3,HB=3.5,DOOR=3.2,DH=3.7;
  const roofH=z=>HB+(HF-HB)*(z+D/2)/D;
  for(let i=0;i<20;i++){const t=i/20,px=t<.5?-W/2+t*2*W:W/2-(t-.5)*2*W;bx(g,.6,.3,.5,stoneM,Math.max(-W/2,Math.min(W/2,px)),.1,i%10<5?-D/2:-D/2,0,lr(-.2,.2),0)}
  /* log posts */
  [[-W/2,-D/2],[W/2,-D/2],[-W/2,D/2],[W/2,D/2],[-DOOR/2-.1,D/2],[DOOR/2+.1,D/2]].forEach(([x,z])=>cy(g,.19,.22,roofH(z)+.1,6,barkM,x,(roofH(z)+.1)/2,z));
  /* back wall: stacked horizontal boards */
  for(let y=.17;y<HB;y+=.35)bx(g,W,.34,.12,woodM[(y*3|0)%2],0,y,-D/2+.02,0,0,lr(-.008,.008));
  /* side walls: vertical boards up to the roof line */
  [-1,1].forEach(s=>{for(let z=-D/2+.22;z<D/2;z+=.44){const h=roofH(z);bx(g,.12,h,.42,woodM[(z*5|0)&1],s*W/2,h/2,z,0,0,lr(-.01,.01))}});
  /* front: boards beside the doorway and above it, with a shuttered window on the right */
  for(let x=-W/2+.22;x<W/2;x+=.44){if(Math.abs(x)<DOOR/2+.05)continue;
    if(x>1.9&&x<3.1){bx(g,.42,1.15,.12,woodM[1],x,.575,D/2);bx(g,.42,HF-2.45,.12,woodM[1],x,(HF+2.45)/2,D/2);continue}
    bx(g,.42,HF,.12,woodM[(x*5|0)&1],x,HF/2,D/2)}
  bx(g,1.4,.1,.5,woodM[0],2.5,1.16,D/2+.2);const shut=bx(g,1.3,1.25,.08,woodM[1],2.5,2.45+.62,D/2+.35,-1.1,0,0);shut.position.y=2.75;
  bx(g,DOOR+.5,.3,.3,barkM,0,DH,D/2+.05);for(let x=-DOOR/2+.2;x<DOOR/2;x+=.44)bx(g,.42,HF-DH,.12,woodM[1],x,(HF+DH)/2+.1,D/2);
  /* the two door leaves, swung wide open */
  [-1,1].forEach(s=>{const lf=new THREE.Group();lf.position.set(s*DOOR/2,0,D/2+.08);lf.rotation.y=s*-1.85;g.add(lf);
    for(let i=0;i<4;i++)bx(lf,.4,DH-.15,.09,woodM[i&1],-s*(.2+i*.4),(DH-.15)/2+.03,0);
    [.6,DH-.7].forEach(y=>bx(lf,1.6,.16,.1,woodM[0],-s*.8,y,.06));bx(lf,.12,2.4,.1,woodM[0],-s*.8,DH/2,.07,0,0,s*.6);
    [.6,DH-.7].forEach(y=>bx(lf,.4,.08,.11,ironM,-s*.15,y,.07))});
  /* roof: one slope, front high, back low, with an overhang */
  {const L=Math.hypot(D+1.2,HF-HB),a=Math.atan2(HF-HB,D+1.2);const rf=new THREE.Group();rf.position.set(0,(HF+HB)/2+.18,.1);rf.rotation.x=-a;g.add(rf);
   for(let i=0;i<16;i++)bx(rf,.52,.09,L,i%3?roofM:woodM[1],-W/2-.5+i*(W+1)/15,0,0,0,0,lr(-.015,.015));
   for(let i=0;i<5;i++)bx(rf,W+1.1,.06,.3,roofM,0,.07,-L/2+.3+i*(L-.6)/4)}
  /* antlers over the door */
  {const an=new THREE.Group();an.position.set(0,DH+.42,D/2+.2);g.add(an);bx(an,.34,.18,.12,hideM,0,0,0);
   [-1,1].forEach(s=>{const b=cy(an,.04,.06,.9,4,hideM,s*.35,.32,0,0,0,-s*.6);[.3,.6].forEach((k,i)=>cy(an,.025,.04,.38,4,hideM,s*(.2+k*.55),.15+k*.7,.03,0,0,s*(.3+i*.4)));b.userData.k=1})}
  /* lantern by the door */
  {const ln=new THREE.Group();ln.position.set(DOOR/2+.55,2.6,D/2+.32);g.add(ln);bx(ln,.06,.08,.3,ironM,0,.32,-.12);bx(ln,.22,.3,.22,ironM,0,0,0);bx(ln,.16,.22,.24,basic(0xffd27a),0,0,0);bx(ln,.24,.22,.16,basic(0xffd27a),0,0,0)}
  /* inside: forge with glowing coals and a chimney through the roof, bellows, anvil on a stump */
  const fx=-W/2+1.1,fz=-D/2+1;
  bx(g,1.6,1,1.3,stoneM,fx,.5,fz);bx(g,1.3,.12,1,coalM,fx,1.02,fz);for(let i=0;i<7;i++)bx(g,.2,.12,.18,i%2?emberM:basic(0x3a2a22),fx+lr(-.5,.5),1.08,fz+lr(-.35,.35),0,lr(0,3),0);
  for(let i=0;i<7;i++)bx(g,.85,.5,.85,i%2?stoneM:mossM,fx-.1,1.35+i*.5,fz-.15,0,i*.2,0);
  const bel=new THREE.Group();bel.position.set(fx+1.15,.75,fz+.2);g.add(bel);bx(bel,.5,.08,.9,woodM[0],0,.12,0);bx(bel,.5,.08,.9,woodM[0],0,-.12,0,.2,0,0);bx(bel,.46,.22,.8,hideM,0,0,0);cy(bel,.05,.05,.4,5,ironM,0,0,-.6,Math.PI/2);
  cy(g,.38,.44,.7,7,barkM,.2,.35,-.4);
  {const av=new THREE.Group();av.position.set(.2,.7,-.4);g.add(av);bx(av,.36,.22,.3,ironM,0,.11,0);bx(av,.2,.18,.22,ironM,0,.31,0);bx(av,.95,.2,.36,ironM,.08,.5,0);const h=mesh(flat(new THREE.ConeGeometry(.17,.5,4).rotateZ(Math.PI/2)),ironM,.75,.5,0);av.add(h);
   bx(av,.08,.06,.5,woodM[0],-.05,.64,.1,0,.5,0);bx(av,.16,.12,.12,ironM,-.05,.66,-.15,0,.5,0)}
  /* tool rack on the back wall: hammers, tongs, files */
  bx(g,2.6,.12,.12,woodM[0],1.6,2.3,-D/2+.18);
  for(let i=0;i<5;i++){const x=.6+i*.5,len=lr(.6,.9);bx(g,.05,len,.05,woodM[1],x,2.3-len/2,-D/2+.25,0,0,lr(-.05,.05));if(i%2===0)bx(g,.24,.13,.13,ironM,x,2.3-len,-D/2+.25);else{bx(g,.03,.7,.03,ironM,x-.04,1.95,-D/2+.27,0,0,.08);bx(g,.03,.7,.03,ironM,x+.04,1.95,-D/2+.27,0,0,-.08)}}
  /* bow, quiver, spears, a trap and rope hung by the hunter */
  {const bw=new THREE.Group();bw.position.set(-1.2,2.3,-D/2+.25);g.add(bw);bw.add(mesh(flat(new THREE.TorusGeometry(.62,.035,3,10,Math.PI*.8).rotateZ(Math.PI*.6)),woodM[0]));
   cy(bw,.008,.008,1.15,3,ropeM,-.08,0,0,0,0,.05);
   const q=cy(g,.13,.11,.75,6,furD,-.55,1.9,-D/2+.3,0,0,.25);for(let i=0;i<4;i++){cy(g,.012,.012,.5,3,woodM[1],-.65+i*.05,2.42,-D/2+.3,0,0,.25);bx(g,.07,.08,.02,0xffffff&&lam(0xe8e0d0),-.72+i*.05,2.66,-D/2+.3,0,0,.25)}}
  [-1.5,-1.25].forEach((x,i)=>{cy(g,.035,.035,3,4,woodM[1],x,1.55,D/2-.45,0,0,.12+i*.06);const tip=mesh(flat(new THREE.ConeGeometry(.08,.32,4)),ironM,x-.19-i*.09,3.05,D/2-.45);tip.rotation.z=.12+i*.06;g.add(tip)});
  {const tr=mesh(new THREE.TorusGeometry(.32,.04,3,10),ironM,W/2-.1,1.6,-.3);tr.rotation.y=Math.PI/2;g.add(tr);for(let i=0;i<10;i++){const a=i/10*TAU;const t=mesh(new THREE.ConeGeometry(.04,.14,3),ironM,0,Math.sin(a)*.27,Math.cos(a)*.27);t.rotation.x=a+Math.PI/2;tr.add(t)}}
  {const rc=mesh(new THREE.TorusGeometry(.28,.07,4,10),ropeM,W/2-.12,2.4,.8);rc.rotation.y=Math.PI/2;g.add(rc)}
  /* stores: barrels, crates, sacks, a shelf of jars, a cot with a fur */
  barrel(g,W/2-.6,0,-D/2+.6,1);barrel(g,W/2-1.3,0,-D/2+.55,.9,woodM[1]);bx(g,.5,.04,.5,woodM[0],W/2-.6,.86,-D/2+.6);
  crate(g,-W/2+.7,0,D/2-.9,.8,.1);crate(g,-W/2+.75,.8,D/2-.95,.62,.4);crate(g,-W/2+1.55,0,D/2-.7,.66,-.2);
  sack(g,-W/2+2.1,0,-D/2+.7,.85);sack(g,-W/2+2.6,0,-D/2+.55,.75);sack(g,-W/2+2.35,.52,-D/2+.62,.6);
  bx(g,.35,.06,2,woodM[0],W/2-.25,1.5,.9);[0,1].forEach(k=>bx(g,.35,.06,2,woodM[0],W/2-.25,2.05+k*.5,.9));
  for(let i=0;i<8;i++){const j=cy(g,.08,.1,.24,6,i%3?lam(0x8a6a4a):lam(0x4a6a7a),W/2-.25,1.65+(i%3)*.52,.1+i*.22);j.scale.y=lr(.8,1.3)}
  {const cot=new THREE.Group();cot.position.set(W/2-1.1,0,1);cot.rotation.y=Math.PI/2;g.add(cot);bx(cot,2.6,.12,1,woodM[0],0,.5,0);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bx(cot,.1,.5,.1,woodM[1],a*1.2,.25,b*.42));
   const fur=mesh(flat(new THREE.BoxGeometry(2.3,.14,1.05,4,1,2)),furM,.1,.62,0);cot.add(fur);bx(cot,.5,.18,.7,burlapM,-1,.66,0)}
  /* outside: firewood stack, chopping block with an axe, a grindstone */
  for(let row=0;row<4;row++)for(let i=0;i<7-row;i++)cy(g,.16,.16,1.3,6,barkM,-W/2-.6,.17+row*.29,-D/2+.6+i*.33+row*.16,Math.PI/2,0,0);
  bx(g,.12,1.4,.12,woodM[0],-W/2-.95,.7,-D/2+.35);bx(g,.12,1.4,.12,woodM[0],-W/2-.95,.7,-D/2+2.5);bx(g,.8,.08,2.6,roofM,-W/2-.7,1.45,-D/2+1.45,0,0,-.25);
  {const st=new THREE.Group();st.position.set(-W/2-1.1,0,D/2+1.2);g.add(st);cy(st,.38,.42,.6,7,barkM,0,.3,0);
   const ax=new THREE.Group();ax.position.set(0,.62,0);ax.rotation.set(0,.6,-.5);st.add(ax);bx(ax,.06,.9,.06,woodM[0],0,.45,0);bx(ax,.08,.2,.34,ironM,0,.05,.1);
   for(let i=0;i<4;i++)cy(st,.1,.12,.38,4,woodM[1],lr(-.9,.9),.1,lr(.4,.9),Math.PI/2,lr(0,3),0)}
  {const gs=new THREE.Group();gs.position.set(W/2+.9,0,D/2+.4);gs.rotation.y=.3;g.add(gs);[-1,1].forEach(s=>bx(gs,.1,.9,.1,woodM[0],s*.22,.45,0));const wh=cy(gs,.42,.42,.16,10,stoneM,0,.85,0,0,0,Math.PI/2);cy(gs,.03,.03,.7,4,ironM,0,.85,0,0,0,Math.PI/2);bx(gs,.06,.25,.06,ironM,.35,.72,0)}
  /* hide stretched on a pole frame, and a drying rack of meat */
  {const fr=new THREE.Group();fr.rotation.y=.3+HA;place(fr,...HT(...HIDE_OLD),0);fr.rotation.x=-.15;
   [-1,1].forEach(s=>{cy(fr,.06,.07,2.4,5,barkM,s*.9,1.1,0,0,0,s*.08)});[.25,2.1].forEach(y=>cy(fr,.05,.05,2.1,5,barkM,0,y,0,0,0,Math.PI/2));
   const hd=mesh(flat(new THREE.BoxGeometry(1.4,1.55,.05,3,3,1)),hideM,0,1.17,.02);const p=hd.geometry.attributes.position;for(let i=0;i<p.count;i++){p.setX(i,p.getX(i)*(1-.12*Math.abs(p.getY(i)))+Math.sin(i)*.04)}hd.geometry.computeVertexNormals();fr.add(hd);
   for(let i=0;i<8;i++){const a=i/8*TAU;cy(fr,.008,.008,.4,3,ropeM,Math.cos(a)*.82,1.17+Math.sin(a)*.86,0,0,0,a)}
   solid(...HT(...HIDE_OLD),.9)}
  {const rk=new THREE.Group();rk.rotation.y=-.2+HA;place(rk,...HT(5.5,-63.5),0);[-1,1].forEach(s=>{cy(rk,.05,.06,1.9,5,barkM,s*1.1,.9,.25,.2,0,0);cy(rk,.05,.06,1.9,5,barkM,s*1.1,.9,-.25,-.2,0,0)});cy(rk,.04,.04,2.4,5,barkM,0,1.75,0,0,0,Math.PI/2);
   for(let i=0;i<6;i++){const h=lr(.45,.7);bx(rk,.14,h,.06,i%2?lam(0x7a2e24):lam(0x8e4a30),-.85+i*.34,1.7-h/2,0,0,0,lr(-.1,.1))}
   const pelt=mesh(flat(new THREE.BoxGeometry(.9,.75,.06,2,2,1)),furM,.5,1.3,.1);rk.add(pelt);solid(...HT(5.5,-63.5),1.1)}
  /* campfire: ring of stones, logs, a pot on a tripod, flames */
  const fire=new THREE.Group();place(fire,...FIRE_AT,0);
  for(let i=0;i<9;i++){const a=i/9*TAU;bx(fire,.34,.22,.28,stoneM,Math.cos(a)*.62,.08,Math.sin(a)*.62,0,-a,0)}
  for(let i=0;i<4;i++)cy(fire,.08,.09,.8,5,barkM,0,.14,0,Math.PI/2-.2,i/4*Math.PI,0);
  bx(fire,.6,.06,.6,coalM,0,.06,0);
  const flames=[];for(let i=0;i<5;i++){const f=mesh(flat(new THREE.ConeGeometry(.16,.55,4)),flameM,lr(-.15,.15),.35,lr(-.15,.15));fire.add(f);flames.push(f)}
  [0,1,2].forEach(i=>{const a=i/3*TAU;cy(fire,.025,.025,1.7,3,woodM[0],Math.cos(a)*.42,.8,Math.sin(a)*.42,Math.sin(a)*.25,0,-Math.cos(a)*.25)});
  cy(fire,.01,.01,.4,3,ironM,0,1.35,0);const pot=cy(fire,.24,.18,.3,7,lam(0x2e2e32),0,1,0);
  bx(fire,.2,.2,.9,barkM,1.1,.12,.4,0,.6,0);bx(fire,.2,.2,.9,barkM,-.7,.12,1,0,-.8,0);
  solid(...FIRE_AT,.85);
  /* collision: the shed footprint and the woodpile */
  for(const lx of[-2.4,0,2.4]){const[x,z]=local(g,lx,-.3);solid(x,z,2.25)}
  {const[x,z]=local(g,-W/2-.6,-D/2+1.5);solid(x,z,.9)}
  return {g,flames,fire,forge:local(g,fx-.1,fz-.15)};
}

/* ---------- painting dirt onto the ground ---------- */
function dirtBlob(x,z,r,a=.6){const[px,py]=toPx(x,z);const R=r*PXU;
  for(let i=0;i<10;i++){const ox=lr(-.35,.35)*R,oy=lr(-.35,.35)*R;const gr=dirtX.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,R*lr(.6,1));gr.addColorStop(0,`rgba(118,88,58,${a*.6})`);gr.addColorStop(.7,`rgba(110,82,54,${a*.35})`);gr.addColorStop(1,'rgba(110,82,54,0)');dirtX.fillStyle=gr;dirtX.fillRect(px-R*1.6,py-R*1.6,R*3.2,R*3.2)}
  speckle(x,z,r*.8,r*r*14)}
function speckle(x,z,r,n){const cols=['#6b4c30','#8a6a45','#5e432b','#7d6a58','#94714a'];for(let i=0;i<n;i++){const a=lr(0,TAU),d=Math.sqrt(LR())*r;const[px,py]=toPx(x+Math.cos(a)*d,z+Math.sin(a)*d);dirtX.fillStyle=cols[LR()*cols.length|0];const s=LR()<.15?2:1;dirtX.fillRect(px|0,py|0,s,s)}}
function dirtStroke(pts,w,closed){
  const line=(off,width,style,alpha)=>{dirtX.strokeStyle=style;dirtX.globalAlpha=alpha;dirtX.lineWidth=width*PXU;dirtX.lineJoin=dirtX.lineCap='round';dirtX.beginPath();
    pts.forEach((p,i)=>{const q=pts[Math.min(pts.length-1,i+1)],o=pts[Math.max(0,i-1)];let nx=-(q.z-o.z),nz=q.x-o.x;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;
      const wob=off.j?vnoise(i*.08+off.j*13,off.j*7)*off.ja:0;const[px,py]=toPx(p.x+nx*(off.d+wob),p.z+nz*(off.d+wob));i?dirtX.lineTo(px,py):dirtX.moveTo(px,py)});
    if(closed)dirtX.closePath();dirtX.stroke()};
  for(let k=1;k<=4;k++)line({d:0,j:k,ja:.3},w*1.5,'#76583a',.16);
  line({d:0,j:9,ja:.12},w,'#7b5b3b',.85);
  line({d:0,j:5,ja:.08},w*.55,'#86664a',.5);
  [-1,1].forEach(s=>line({d:s*w*.24,j:3+s,ja:.05},.13,'#563c25',.55));
  dirtX.globalAlpha=1;
  const cols=['#5e432b','#94714a','#6b4c30','#7d6a58','#5a4632'];
  pts.forEach(p=>{for(let k=0;k<3;k++){const[px,py]=toPx(p.x+lr(-w/2,w/2),p.z+lr(-w/2,w/2));dirtX.fillStyle=cols[LR()*cols.length|0];dirtX.fillRect(px|0,py|0,1,1)}});
}
/* ---------- the paths, traced from the person's map ---------- */
const spaced=pts=>{const c=new THREE.CatmullRomCurve3(pts,false,'centripetal');return c.getSpacedPoints(Math.ceil(c.getLength()/.35))};
const PATHS=PATH_DRAWN.map(a=>spaced(a.map(([x,z])=>new V(x,0,z))));
/* the well sits just off the eastern path: a ring of dirt round it and a short spur to the path */
const wellNear=(()=>{let b=null,d=1e9;for(const p of PATHS[0]){const k=Math.hypot(p.x-WELL.x,p.z-WELL.z);if(k<d){d=k;b=p}}return b})();
const ringPts=[];for(let i=0;i<=90;i++){const a=i/90*TAU;ringPts.push(new V(WELL.x+Math.cos(a)*WELL.r,0,WELL.z+Math.sin(a)*WELL.r))}
const spur=(()=>{const d=new V(wellNear.x-WELL.x,0,wellNear.z-WELL.z).normalize();return spaced([new V(WELL.x+d.x*WELL.r,0,WELL.z+d.z*WELL.r),wellNear.clone()])})();
const PATH_PTS=[].concat(...PATHS,ringPts,spur);
function nearPath(x,z,d){for(let i=0;i<PATH_PTS.length;i+=2){const p=PATH_PTS[i];if(Math.abs(p.x-x)<d&&Math.abs(p.z-z)<d&&Math.hypot(p.x-x,p.z-z)<d)return true}return false}

/* abandoned houses spread along the paths, set back from the edge with their doors facing it */
const HOUSES=[];
{const spots=[[0,.08],[0,.2],[0,.33],[0,.47],[0,.6],[0,.74],[0,.88],[1,.2],[1,.42],[1,.64],[1,.84],[2,.3],[2,.65]];
 spots.forEach(([pi,t],i)=>{const P=PATHS[pi];for(let tries=0;tries<12;tries++){
   const k=Math.min(P.length-2,Math.max(1,Math.round((t+tries*.012*(tries%2?1:-1))*P.length))),p=P[k],q=P[k+1];
   let nx=-(q.z-p.z),nz=q.x-p.x;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;const side=(i+tries)%2?1:-1,off=lr(4.6,5.6);
   const x=p.x+nx*side*off,z=p.z+nz*side*off;
   if(boundSigned(x,z)>-6||nearPath(x,z,3.9)||Math.hypot(x,z)<13||Math.hypot(x-HOME.x,z-HOME.z)<14||Math.hypot(x-WELL.x,z-WELL.z)<8||Math.hypot(x-CAVE_AT.x,z-CAVE_AT.z)<10)continue;
   if(HOUSES.some(h=>Math.hypot(h[0]-x,h[1]-z)<9))continue;
   HOUSES.push([x,z,Math.atan2(p.x-x,p.z-z)+lr(-.25,.25),HOUSES.length%3,HOUSES.length]);break}})}

/* level spots for the homestead, the well and each house */
clearing(HOME.x,HOME.z,10,16);clearing(WELL.x,WELL.z,4.6,8);
HOUSES.forEach(([x,z])=>clearing(x,z,3.4,6.5));

dirtBlob(HOME.x+1,HOME.z+1,6.5,.75);dirtBlob(BOSS_AT.x,BOSS_AT.z,3.2,.7);dirtBlob(WELL.x,WELL.z,2,.6);
PATHS.forEach(p=>dirtStroke(p,1.8));dirtStroke(ringPts,1.6,true);dirtStroke(spur,1.6);
for(let i=0;i<120;i++){const p=PATH_PTS[LR()*PATH_PTS.length|0];speckle(p.x,p.z,1.1,6)}
const houses=HOUSES.map(([x,z,r,v,s])=>brokenHouse(x,z,r,v,s));
const WELLO=buildWell();
const SHED=buildShed();
/* a few stepping stones and fallen fence posts along the way */
for(let i=0;i<14;i++){const P=PATHS[i%3],p=P[(lr(.05,.95)*P.length)|0];const s=mesh(flat(new THREE.CylinderGeometry(.32,.38,.14,6)),stoneM);place(s,p.x+lr(-.5,.5),p.z+lr(-.5,.5),.04);s.rotation.y=i}
for(let i=0;i<12;i++){const P=PATHS[i%3],k=(lr(.05,.95)*(P.length-1))|0,p=P[k],q=P[k+1];let nx=-(q.z-p.z),nz=q.x-p.x;const l=Math.hypot(nx,nz)||1,sd=i%2?1:-1;
  const x=p.x+nx/l*sd*2.4,z=p.z+nz/l*sd*2.4;if(nearPath(x,z,1.6))continue;
  const f=new THREE.Group();place(f,x,z,0);f.rotation.y=i*1.3;bx(f,.14,i%2?1:.6,.14,greyM[i%3],0,i%2?.5:.3,0,0,0,i%2?.05:.25);if(i%2)bx(f,1.6,.1,.08,greyM[1],.7,.75,0,0,0,-.35)}

/* ---------- the mountains: the new field edge ---------- */
/* grey rock painted over the ground past the line, fading in at the foot */
{dirtX.save();const B=BOUND_PTS;
 const poly=()=>{dirtX.beginPath();B.forEach(([x,z],i)=>{const[px,py]=toPx(x,z);i?dirtX.lineTo(px,py):dirtX.moveTo(px,py)});dirtX.closePath()};
 dirtX.lineJoin='round';[[10,.18],[6,.3],[3,.45]].forEach(([w,a])=>{poly();dirtX.strokeStyle=`rgba(112,104,98,${a})`;dirtX.lineWidth=w*PXU;dirtX.stroke()});
 poly();dirtX.rect(0,0,DIRT_PX,DIRT_PX);dirtX.fillStyle='rgba(116,108,100,.92)';dirtX.fill('evenodd');dirtX.restore();
 for(let i=0;i<4000;i++){const x=lr(-GSIZE/2,GSIZE/2),z=lr(-GSIZE/2,GSIZE/2);if(boundSigned(x,z)<1)continue;const[px,py]=toPx(x,z);dirtX.fillStyle=['#5f5852','#8a827a','#4e4844','#9a938a'][i%4];dirtX.fillRect(px|0,py|0,2,2)}}
const peakG=flat(new THREE.ConeGeometry(1,1,5,1)),capG=flat(new THREE.ConeGeometry(1,1,5,1));
const peakM=[lam(0x9a9088,stoneT),lam(0x847a74,stoneT),lam(0xa89c8e,stoneT)],snowM=lam(0xeef0ff);
/* the peaks skip the fog so they stand around the whole valley like distant walls; the ground at their feet still fades into the mist */
const farM=[lam(0x7a7088,stoneT),lam(0x6a6278,stoneT),lam(0x857a8e,stoneT)],farSnow=lam(0xdcdcf4);[...farM,farSnow].forEach(m=>m.fog=false);
const boulderG=flat(new THREE.IcosahedronGeometry(1,0));
const MOUNTAINS=new THREE.Group();world.add(MOUNTAINS);
{const B=BOUND_PTS,n=B.length;let carry=0;
 for(let i=0;i<n;i++){const a=B[i],b=B[(i+1)%n],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let t=carry;t<len;t+=4.2){const u=t/len,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;
   let nx=(b[1]-a[1])/len,nz=-(b[0]-a[0])/len;if(boundSigned(x+nx*3,z+nz*3)<0){nx=-nx;nz=-nz}
   if(Math.hypot(x-CAVE_AT.x,z-CAVE_AT.z)<6.5)continue;
   [[lr(5,8),lr(4,6),lr(8,13)],[lr(12,18),lr(6,9),lr(13,20)],[lr(20,27),lr(7,10),lr(16,24)]].forEach(([off,r,h],row)=>{
     const px=x+nx*off+lr(-1.5,1.5),pz=z+nz*off+lr(-1.5,1.5);if(boundSigned(px,pz)<off*.6)return;
     const g=new THREE.Group();const m=mesh(peakG,farM[(i+row)%3],0,h/2-.5,0);m.scale.set(r,h,r);g.add(m);
     if(h>12){const c=mesh(capG,farSnow,0,h*.86-.5,0);c.scale.set(r*.3,h*.3,r*.3);g.add(c)}
     g.rotation.y=lr(0,TAU);place(g,px,pz,-.6,MOUNTAINS)});
   if(LR()<.6){const k=lr(.7,1.5),bx2=x+nx*lr(.6,2)+lr(-1,1),bz2=z+nz*lr(.6,2)+lr(-1,1);const r=mesh(boulderG,peakM[i%3]);r.scale.set(k*1.3,k*.8,k);r.rotation.y=lr(0,3);place(r,bx2,bz2,.2*k,MOUNTAINS)}}
  carry=(carry-len)%4.2;if(carry<0)carry+=4.2}}

/* ---------- the cave mouth in the south-west, guarded by G-07 until Sledge falls ---------- */
const CAVE_IN=(()=>{const p=PATH_DRAWN[0],d=new V(p[3][0]-p[0][0],0,p[3][1]-p[0][1]);if(boundSigned(CAVE_AT.x+d.x*.5,CAVE_AT.z+d.z*.5)>0)d.negate();return d.normalize()})();
const CAVE_SIDE=new V(CAVE_IN.z,0,-CAVE_IN.x);
const CAVEO=(()=>{const g=new THREE.Group();g.rotation.y=Math.atan2(CAVE_IN.x,CAVE_IN.z);place(g,CAVE_AT.x-CAVE_IN.x*1.6,CAVE_AT.z-CAVE_IN.z*1.6,0);
  const rockM=peakM[1],darkM=basic(0x07060a);
  /* the dark way in */
  bx(g,3.2,3.1,3.6,darkM,0,1.5,-1.9);
  const hole=mesh(new THREE.CircleGeometry(1.7,10,0,Math.PI),darkM,0,2.9,.02);g.add(hole);
  /* rocks framing the arch, then big masses tying it into the mountain */
  for(let i=0;i<9;i++){const a=i/8*Math.PI,k=lr(.8,1.15);const r=mesh(boulderG,peakM[i%3],Math.cos(a)*2.3,.3+Math.sin(a)*3.2,lr(-.2,.3));r.scale.set(k*.9,k*.8,k*.9);r.rotation.set(lr(0,3),lr(0,3),0);g.add(r)}
  [[-4.2,2.2,-1,3.2,3,2.6],[4.2,2,-1,3.2,2.8,2.6],[0,5.4,-1.6,4.4,2.6,3],[-6.5,3.4,-3,3.4,4.4,3],[6.5,3.6,-3,3.4,4.6,3],[0,7.6,-4.5,6,3.4,4]].forEach(([x,y,z,a,b,c],i)=>{const r=mesh(boulderG,peakM[i%3],x,y,z);r.scale.set(a,b,c);r.rotation.y=i;g.add(r)});
  /* little stalactites over the opening */
  for(let i=0;i<5;i++){const s=mesh(flat(new THREE.ConeGeometry(.14,lr(.4,.8),4)),rockM,-1+i*.5,2.75,.1);s.rotation.x=Math.PI;g.add(s)}
  /* two torches on stakes */
  const flames=[];[-1,1].forEach(s=>{cy(g,.06,.07,1.7,5,barkM,s*2.1,.85,1.2);cy(g,.12,.09,.22,6,ironM,s*2.1,1.75,1.2);const f=mesh(flat(new THREE.ConeGeometry(.12,.42,4)),flameM,s*2.1,2.05,1.2);g.add(f);flames.push(f)});
  /* keep the player out of the rocks on either side of the mouth */
  [[-3.4,.4,1.5],[3.4,.4,1.5],[-5.8,-1,2.2],[5.8,-1,2.2]].forEach(([lx,lz,r])=>{const[x,z]=local(g,lx,lz);solid(x,z,r)});
  return {g,flames};
})();
dirtBlob(CAVE_AT.x+CAVE_IN.x*1.5,CAVE_AT.z+CAVE_IN.z*1.5,2.6,.55);
dirtTex.needsUpdate=true;
/* idle life: flickering fire and forge, chimney smoke, the well bucket sways */
function landmarkStep(t,dt){
  SHED.flames.forEach((f,i)=>{const k=.75+.35*Math.sin(t*(9+i*1.7)+i*2);f.scale.set(1,k,1);f.position.y=.3+k*.18;f.rotation.y=t*2+i});
  SHED.flames[0].material.opacity=.7+Math.sin(t*13)*.15;
  coalM.color.setHSL(.08,1,.55+Math.sin(t*5)*.06);
  CAVEO.flames.forEach((f,i)=>{const k=.8+.3*Math.sin(t*(11+i*2.3)+i);f.scale.set(1,k,1)});
  WELLO.bucket.rotation.z=Math.sin(t*1.3)*.05;WELLO.bucket.rotation.x=Math.sin(t*.9)*.04;
  if(Math.random()<dt*3){const[x,z]=SHED.forge;const y=hNow(x,z)-REF+5.2;puff(new V(x,y,z),0x9a948c,{n:1,spd:.15,up:.9,life:2.2,size:.32})}
  if(Math.random()<dt*5){const y=hNow(...FIRE_AT)-REF+.9;puff(new V(FIRE_AT[0]+rnd(-.1,.1),y,FIRE_AT[1]),Math.random()<.5?0xffb347:0x8a8480,{n:1,spd:.12,up:1.2,life:1.1,size:.14})}
}
