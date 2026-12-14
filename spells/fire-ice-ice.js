// Frostfire Spires (Fire + Ice + Ice)
// Look: an ember sparks on the staff gem while three ice chips spiral in and freeze a crystal shell
// around it, and a split sigil (half flame, half snowflake) opens on the ground below. The frozen
// ember (the "frostfire seed") then skips across the battlefield like a stone on water, zig-zagging
// left and right, shedding embers and snow. Wherever it lands a spire erupts: a twisted, flame-
// shaped tower of ice with three curling side blades, a live fire trapped glowing inside it and a
// small flame still burning on its tip, thrown up with a ring of steam, ice chips and sparks. A hit
// creature gets a ring of little frozen flames locked round its feet while it is stunned, which
// thaw into steam when it breaks free. After standing a moment the trapped fire wins: one after
// another, in the order they rose, each spire glows orange from the inside, cracks, bursts into ice
// shards and lets its flame escape upward, leaving a steaming meltwater puddle behind.
// Gameplay matches the shared engine's spike line: 7 points 1.3 apart starting 1.8 ahead, each hits
// a creature once within 1.3 + half its radius, 13 x 1.6 damage, burn 2.5 s, slow 4 s, stun 0.8 s
// (applyFX with fire 1, ice 2). Timing tweak only: a 0.4 s wind-up and points 0.1 s apart (was 0.07 s).
(function(){
const KEY='fire+ice+ice';
const ICE=0x8fe3ff,PALE=0xe8fbff,DEEP=0x3f8fd0,EMBER=0xff5a1e,HOT=0xffb050,GOLD=0xfff2b0,RED=0xc8260a,STEAM=0xf2f6ff;
const WIND=.4,STEP=.1,N=7,START=1.8,GAP=1.3,ZIG=.32,STAND=1.1,CRACK=.12,ESCAPE=.5;
const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
const UP=new V(0,1,0),ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
const back=x=>{x=Math.min(1,Math.max(0,x));const s=1.9;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2)};

// a twisted, flame-shaped cone of unit height: base at y=0, curls round y and sways like a flame
function twistGeo(r,seg,twist,sway,ph,cols){
  const g=new THREE.ConeGeometry(r,1,5,seg).translate(0,.5,0),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i),a=twist*y,x=p.getX(i),z=p.getZ(i);
    p.setXYZ(i,x*Math.cos(a)-z*Math.sin(a)+Math.sin(y*Math.PI+ph)*sway*y,y,x*Math.sin(a)+z*Math.cos(a)+Math.sin(y*Math.PI*1.5+ph)*sway*.5*y)}
  const f=flat(g);
  if(cols){const q=f.attributes.position,col=[],a=new THREE.Color(cols[0]),b=new THREE.Color(cols[1]),c=new THREE.Color();
    for(let i=0;i<q.count;i++){c.copy(a).lerp(b,Math.min(1,q.getY(i)));col.push(c.r,c.g,c.b)}
    f.setAttribute('color',new THREE.Float32BufferAttribute(col,3))}
  return f;
}
let A=null;
function assets(){
  if(A)return A;
  const hexPath=(x,r,rot=0)=>{x.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3+rot;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}};
  // split sigil: left half a flame ring, right half a frost ring, a flame and a snowflake in the middle
  const sigilT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);x.lineWidth=2.5;
    x.strokeStyle='rgba(255,150,60,1)';x.beginPath();x.arc(0,0,28,Math.PI/2,Math.PI*1.5);x.stroke();
    x.strokeStyle='rgba(190,240,255,1)';x.beginPath();x.arc(0,0,28,-Math.PI/2,Math.PI/2);x.stroke();
    x.lineWidth=1.5;x.strokeStyle='rgba(255,190,90,1)';x.beginPath();x.arc(0,0,22,Math.PI/2,Math.PI*1.5);x.stroke();
    x.strokeStyle='rgba(220,250,255,1)';x.beginPath();x.arc(0,0,22,-Math.PI/2,Math.PI/2);x.stroke();
    // flame tongues licking off the warm side
    x.fillStyle='rgba(255,120,40,1)';for(let i=0;i<5;i++){const a=Math.PI*.6+i*Math.PI*.2;x.save();x.rotate(a);x.beginPath();x.moveTo(-3,-27);x.quadraticCurveTo(0,-36,3,-27);x.fill();x.restore()}
    // ice teeth on the cold side
    x.fillStyle='rgba(220,250,255,1)';for(let i=0;i<5;i++){const a=-Math.PI*.4+i*Math.PI*.2;x.save();x.rotate(a+Math.PI/2);x.beginPath();x.moveTo(-2.5,-28);x.lineTo(0,-35);x.lineTo(2.5,-28);x.fill();x.restore()}
    // the centre: a flame on the left, snowflake arms on the right
    x.fillStyle='rgba(255,170,70,1)';x.beginPath();x.moveTo(-2,10);x.quadraticCurveTo(-16,4,-6,-12);x.quadraticCurveTo(-6,-2,-2,-4);x.closePath();x.fill();
    x.strokeStyle='rgba(230,250,255,1)';x.lineWidth=1.6;for(let i=-2;i<=2;i++){const a=i*Math.PI/6;x.beginPath();x.moveTo(2,0);x.lineTo(2+Math.cos(a)*14,Math.sin(a)*14);x.stroke()}});
  // meltwater puddle: a cold blue pool with a frosted rim and a few warm glints where the fire was
  const puddleT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    x.beginPath();for(let i=0;i<=14;i++){const a=i*TAU/14,r=24+((i*7)%5)*1.6;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
    const g=x.createRadialGradient(0,0,2,0,0,30);g.addColorStop(0,'rgba(255,170,90,.8)');g.addColorStop(.25,'rgba(80,140,210,.75)');g.addColorStop(.85,'rgba(50,100,170,.6)');g.addColorStop(1,'rgba(200,240,255,.9)');
    x.fillStyle=g;x.fill();x.strokeStyle='rgba(225,250,255,.95)';x.lineWidth=2;x.stroke();
    x.fillStyle='rgba(255,220,150,.9)';for(let i=0;i<6;i++)x.fillRect(rnd(-12,12)|0,rnd(-12,12)|0,2,1);
    x.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<8;i++){const a=rnd(0,TAU);x.fillRect(Math.cos(a)*22|0,Math.sin(a)*22|0,2,2)}});
  A={sigilT,puddleT,
    shellG:[twistGeo(.36,4,1.5,.16,0),twistGeo(.34,4,-1.3,.2,1.7),twistGeo(.38,4,1.9,.13,3.1)],
    bladeG:twistGeo(.2,3,-2.2,.28,.6),
    coreG:twistGeo(.36,3,2.4,.12,.4,[RED,GOLD]),
    flameG:twistGeo(.16,2,3,.18,0,[EMBER,GOLD]),
    seedCoreG:new THREE.IcosahedronGeometry(.11,0),seedShellG:flat(new THREE.OctahedronGeometry(.2,0)),
    chipG:flat(new THREE.TetrahedronGeometry(.07,0)),
    ringG:new THREE.RingGeometry(.78,1,12).rotateX(-Math.PI/2),
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    ice:()=>new THREE.MeshLambertMaterial({color:ICE,emissive:0x1d4f80,transparent:true,opacity:.72}),
    fireM:()=>basic(0xffffff,{vertexColors:true,...add}),
  };
  return A;
}
// a fire-and-forget animated object, cleaned up with the battle's other areas
const fx=(obj,pos,life,fn)=>area({pos,r:0,life,every:99,obj,onUpdate:fn});

function frostfireSeed(o,vis,base){
  const grp=new THREE.Group(),core=new THREE.Mesh(A.seedCoreG,basic(HOT)),
    glow=new THREE.Mesh(A.seedCoreG,basic(EMBER,{...add,opacity:.7})),shellM=A.ice(),shell=new THREE.Mesh(A.seedShellG,shellM);
  glow.scale.setScalar(1.9);shell.scale.setScalar(.001);grp.add(core,glow,shell);
  const chips=[0,1,2].map(i=>{const m=new THREE.Mesh(A.chipG,basic(PALE));grp.add(m);return m});
  // the sigil on the ground below the staff
  const sm=basic(0xffffff,{map:A.sigilT,...add,opacity:0}),sig=new THREE.Mesh(A.decalG,sm);
  const sigAt=o.at.clone().setY(.04);
  fx(sig,sigAt,WIND+.6,(a,dt)=>{const k=Math.min(1,a.t/.2);sig.scale.setScalar(.4+1.6*ease(a.t/.25));sig.rotation.y=a.t*1.6;
    sm.opacity=k*(a.t>WIND?Math.max(0,1-(a.t-WIND)/.6):1)*(.8+Math.sin(a.t*30)*.2)});
  const FORM=WIND-STEP,LIFE=FORM+N*STEP;let landed=-1;
  fx(grp,o.at.clone(),LIFE,(a,dt)=>{
    const t=a.t;grp.rotation.y+=dt*9;grp.rotation.x+=dt*5;
    glow.scale.setScalar(1.8+Math.sin(t*40)*.25);
    if(t<FORM){const k=t/FORM;
      core.scale.setScalar(.3+.7*ease(k*1.5));
      chips.forEach((m,i)=>{const an=i*TAU/3+t*14,r=.55*(1-ease(k));m.position.set(Math.cos(an)*r,Math.sin(an*1.3)*.15,Math.sin(an)*r);m.visible=k<.92});
      shell.scale.setScalar(k>.6?ease((k-.6)/.4):.001);
      if(Math.random()<dt*30)puff(a.pos,Math.random()<.5?EMBER:PALE,{n:1,spd:.6,life:.35,size:.06});
      return}
    chips.forEach(m=>m.visible=false);shell.scale.setScalar(1);
    const tt=t-FORM,j=Math.min(N-1,Math.floor(tt/STEP)),u=Math.min(1,(tt-j*STEP)/STEP);
    const from=j?vis[j-1].clone().setY(.15):o.at,to=vis[j].clone().setY(.15);
    a.pos.copy(from).lerp(to,u);a.pos.y+=Math.sin(u*Math.PI)*(j?.6:.35);
    if(Math.random()<dt*50)puff(a.pos,Math.random()<.55?EMBER:PALE,{n:1,spd:.4,life:.4,size:.07,g:1});
  });
}

function spire(j,pt,last){
  const h=1.7+j*.09+(j%2?-.18:.18),w=.95+j*.03,life=STAND+CRACK+ESCAPE+.05;
  const grp=new THREE.Group(),lift=new THREE.Group();grp.add(lift);grp.rotation.y=rnd(0,TAU);
  const shellM=A.ice(),shell=new THREE.Mesh(A.shellG[j%3],shellM);shell.scale.set(w,h,w);lift.add(shell);
  const coreM=A.fireM(),core=new THREE.Mesh(A.coreG,coreM);core.scale.set(w*.5,h*.7,w*.5);core.position.y=.05;lift.add(core);
  const blades=[];
  for(let k=0;k<3;k++){const piv=new THREE.Group();piv.rotation.y=-(k*TAU/3+.4);
    const b=new THREE.Mesh(A.bladeG,shellM);b.position.x=.24*w;b.rotation.z=-.42;b.scale.set(w,h*(.42+.08*k),w);piv.add(b);lift.add(piv);blades.push(b)}
  const flameM=A.fireM(),flame=new THREE.Mesh(A.flameG,flameM);lift.add(flame);
  const tipY=h*.97,tip=new V();
  const ringM=basic(STEAM,{...add,opacity:.8}),ring=new THREE.Mesh(A.ringG,ringM);
  fx(ring,pt.clone().setY(.05),.4,(a)=>{const k=a.t/.4;ring.scale.setScalar(.3+1.5*ease(k));ringM.opacity=.8*(1-k)});
  burst(pt.clone().setY(.3),PALE,10,4,.12);puff(pt.clone().setY(.2),EMBER,{n:8,spd:2,up:2.5,life:.5,size:.1});
  puff(pt.clone().setY(.15),STEAM,{n:5,spd:.8,up:.6,life:.7,size:.22});lightAt(pt,HOT,2.5);
  let burst2=false;
  fx(grp,pt.clone().setY(0),life,(a,dt)=>{
    const t=a.t,fl=Math.sin(t*31+j)*.5+Math.sin(t*47+j*2)*.5;
    // erupt with a little overshoot, then stand
    lift.position.y=-h*(1-back(t/.16));
    if(t<STAND+CRACK){
      core.scale.set(w*.5*(1+fl*.07),h*.7*(1+fl*.04),w*.5*(1+fl*.07));core.rotation.y+=dt*2;
      flame.position.set(Math.sin(t*9)*.03,tipY-.05,0);flame.scale.set(1+fl*.15,.9+fl*.3,1+fl*.15);
      const warm=Math.max(0,(t-STAND*.45)/(STAND*.55+CRACK));
      shellM.emissive.setRGB(.11+.6*warm,.31-.12*warm,.5-.45*warm);
      coreM.opacity=.85+.15*fl;
      if(Math.random()<dt*6){tip.set(0,tipY+.25,0);grp.localToWorld(tip);puff(tip,Math.random()<.5?EMBER:HOT,{n:1,spd:.3,up:2.2,life:.6,size:.07})}
      if(t>STAND){const q=(t-STAND)/CRACK;lift.position.x=rnd(-.05,.05)*q;lift.position.z=rnd(-.05,.05)*q;shellM.emissive.setRGB(1,.4,.1)}
      return}
    if(!burst2){burst2=true;shell.visible=false;blades.forEach(b=>b.visible=false);lift.position.x=lift.position.z=0;
      const c=pt.clone().setY(h*.45);
      for(let k=0;k<5;k++)puff(c.clone().setY(rnd(.2,h)),k%2?PALE:ICE,{n:4,spd:4.2,up:1.5,g:7,life:.6,size:.14});
      puff(c,EMBER,{n:8,spd:2.4,up:2,life:.5,size:.12});lightAt(c,EMBER,2.2);if(j%2===0||last)sfx('ice');if(j%3===1||last)sfx('steam');
      if(last)B.shake=Math.max(B.shake,.15);
      melt(pt,w)}
    // the trapped fire escapes upward and burns out
    const k=(t-STAND-CRACK)/ESCAPE;
    core.position.y=.05+ease(k)*h*.9;core.scale.set(w*.5*(1+k*.6),h*.7*(1-k*.6),w*.5*(1+k*.6));core.rotation.y+=dt*8;coreM.opacity=Math.max(0,1-k);
    flame.position.y=tipY+ease(k)*h*.8;flame.scale.setScalar(Math.max(.01,1-k));
  });
}

function melt(pt,w){
  const m=basic(0xffffff,{map:A.puddleT,transparent:true,depthWrite:false,opacity:.9}),d=new THREE.Mesh(A.decalG,m);
  d.rotation.y=rnd(0,TAU);
  fx(d,pt.clone().setY(.03+rnd(0,.006)),1.6,(a,dt)=>{d.scale.setScalar(1.6*w*ease(a.t/.2));m.opacity=.9*Math.min(1,(1.6-a.t)/.6);
    if(Math.random()<dt*7)puff(a.pos.clone().add(new V(rnd(-.5,.5),.1,rnd(-.5,.5))),STEAM,{n:1,spd:.15,up:.9,life:.8,size:.16})});
}

// little frozen flames locked round a hit creature's feet for as long as it is stunned
function shackle(g){
  const grp=new THREE.Group(),r=g.r*.85+.18,list=[];
  for(let k=0;k<5;k++){const an=k*TAU/5,piv=new THREE.Group();piv.rotation.y=-an;
    const b=new THREE.Mesh(A.bladeG,A.ice()),f=new THREE.Mesh(A.flameG,A.fireM());
    b.position.x=r;b.rotation.z=.38;f.position.set(r,0,0);f.rotation.z=.38;piv.add(b,f);grp.add(piv);list.push({b,f,s:.55+.15*(k%2)})}
  let gone=false;
  fx(grp,g.pos.clone().setY(0),8,(a,dt)=>{
    a.pos.copy(g.pos).setY(0);
    const rise=back(a.t/.18),fade=g.dead?0:Math.min(1,g.stun/.35),k=Math.min(rise,fade);
    list.forEach((o,i)=>{const s=o.s*Math.max(.001,k);o.b.scale.set(s*1.3,s*1.5,s*1.3);
      o.f.scale.set(s*.8,s*(.5+.25*Math.sin(a.t*30+i)),s*.8);o.f.position.y=s*1.2});
    if(a.t>.2&&fade<1&&!gone){gone=true;puff(g.pos.clone().setY(.3),STEAM,{n:8,spd:.7,up:1,life:.8,size:.2});puff(g.pos.clone().setY(.3),PALE,{n:6,spd:2,g:5,life:.4,size:.08})}
    if(a.t>.2&&fade<=0)a.t=a.life;
  });
}

CAST[KEY]=function(o){
  assets();
  const c=countsOf(KEY),M=1.6,css=EL.fire.css,dir=o.dir.clone().setY(0).normalize(),side=new V(-dir.z,0,dir.x);
  const base=P.pos.clone().setY(0),hit=new Set(),pts=[],vis=[];
  for(let i=0;i<N;i++){const p=base.clone().addScaledVector(dir,START+i*GAP);pts.push(p);vis.push(p.clone().addScaledVector(side,i%2?ZIG:-ZIG))}
  sfx('windup');
  frostfireSeed(o,vis,base);
  for(let i=0;i<N;i++)later(WIND+i*STEP,()=>{
    spire(i,vis[i],i===N-1);
    if(i%2===0)sfx('ice');else sfx('fire');
    for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pts[i])<1.3+g.r*.5){hit.add(g);applyFX(g,13*M,c,css);shackle(g)}
  });
};
})();
