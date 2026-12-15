// Frozen Lightning (Ice + Ice + Lightning + Lightning)
// Look: lightning caught in the act and frozen solid. The staff gem spits a short bolt straight up
// that freezes in mid-air into a jagged thunderbolt of ice, crackling with trapped yellow light.
// It shudders, then bursts into a spray of ice splinters that shoot up into the sky. A beat later
// the sky throws them back: one by one along the aim line, bolts of lightning slam down, and each
// one turns to ice as it strikes. The lower part of every bolt stays standing as a zigzag column of
// clear ice with a forked branch, a frozen flash still flickering inside it, and a starburst of icy
// cracks spreads over the ground where it landed. The frozen bolts grow taller the further away
// they stand. A struck creature is pinned by its bolt: three small frozen forks stick out of it like
// a spiky crown, crackling until the stun wears off, then they snap and fall. When the whole row is
// standing, a thunderclap rolls through it: every trapped flash flares white at once, the columns
// crack apart at their kinks and the pieces tumble to the ground in a shower of ice that tinkles
// away, leaving only the frost cracks, which fade.
// Gameplay matches the shared engine's spike line: 8 points 1.3 apart starting 1.8 ahead, each hits
// a creature once within 1.3 + half its radius, 13 x 2.2 damage, slow 4 s, stun 0.8 s
// (applyFX with ice 2, lightning 2). Timing tweak only: a 0.4 s wind-up and points 0.09 s apart
// (was 0.07 s); the last hit lands about 1.03 s after the cast. The finale runs on the area clock, so
// it does not hold up the enemy turn.
(function(){
const KEY='ice+ice+lightning+lightning';
const ICE=0x74c8f4,PALE=0xe8fbff,DEEP=0x5aa8e0,VOLT=0xfff27a,GOLD=0xffd84a,WHITE=0xffffff;
const WIND=.4,STEP=.09,N=8,START=1.8,GAP=1.3;
const T_CLAP=WIND+(N-1)*STEP+.55;                 // thunderclap after the last strike
const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
const cl01=x=>Math.min(1,Math.max(0,x));
const UP=new V(0,1,0);

let A=null;
function assets(){
  if(A)return A;
  // clear ice with lengthwise facet streaks and a bright edge
  const iceT=tex(16,(x,s)=>{const g=x.createLinearGradient(0,0,s,0);g.addColorStop(0,'#f2fcff');g.addColorStop(.35,'#a6e0f8');g.addColorStop(.65,'#7cc6ee');g.addColorStop(1,'#eafaff');
    x.fillStyle=g;x.fillRect(0,0,s,s);x.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<5;i++)x.fillRect(rnd(0,16)|0,rnd(0,12)|0,1,rnd(3,6)|0)});
  // starburst of frost cracks: zigzag rays that fork, pale ice with a faint gold thread
  const crackT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.lineCap='round';
    const ray=(px,py,a,len,w)=>{x.lineWidth=w;x.beginPath();x.moveTo(px,py);
      for(let i=0;i<len;i++){a+=(i%2?1:-1)*rnd(.4,.8);px+=Math.cos(a)*3.2;py+=Math.sin(a)*3.2;x.lineTo(px,py);
        if(w>1&&Math.random()<.22){x.stroke();ray(px,py,a+rnd(-1,1),len-i-2,w-1);x.lineWidth=w;x.beginPath();x.moveTo(px,py)}}x.stroke()};
    for(let k=0;k<7;k++){const a=k*TAU/7+rnd(-.2,.2);x.strokeStyle='rgba(225,246,255,.95)';ray(32,32,a,8,3)}
    x.globalCompositeOperation='source-atop';x.fillStyle='rgba(255,236,140,.35)';x.fillRect(28,28,8,8);
    x.globalCompositeOperation='source-over';x.fillStyle='rgba(240,252,255,.9)';x.beginPath();x.arc(32,32,4,0,TAU);x.fill()});
  // flat thunderbolt glyph, extruded (the wind-up)
  const sh=new THREE.Shape();[[.05,.5],[-.22,.02],[-.02,.02],[-.12,-.5],[.22,.08],[.02,.08],[.15,.5]].forEach(([a,b],i)=>i?sh.lineTo(a,b):sh.moveTo(a,b));sh.closePath();
  const glyphG=flat(new THREE.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:1}).translate(0,0,-.04));
  A={iceT,crackT,glyphG,
    segG:flat(new THREE.CylinderGeometry(1,1,1,5,1).translate(0,.5,0)),  // unit hex-ish prism from y 0 to 1
    jointG:flat(new THREE.OctahedronGeometry(1,0)),
    tipG:flat(new THREE.ConeGeometry(1,1,5).translate(0,.5,0)),
    chipG:flat(new THREE.TetrahedronGeometry(.08,0)),
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
  return A;
}
// ice that starts as a lightning flash (bright yellow-white emissive) and cools to clear blue
const iceM=()=>new THREE.MeshLambertMaterial({color:ICE,map:A.iceT,emissive:new THREE.Color(VOLT),emissiveIntensity:1.6,transparent:true,opacity:.86,depthWrite:false});
function freezeTint(m,k,flick){m.emissive.setHex(VOLT).lerp(new THREE.Color(DEEP),k);m.emissiveIntensity=1.6*(1-k)+(.22+flick)*k}
// a fire-and-forget animated object under the area, so battle cleanup removes it
const fx=(obj,pos,life,fn)=>area({pos:pos.clone(),r:0,life,every:99,obj,onUpdate:fn});
function arc(a,b,col,jit=.22,n=7){
  for(let k=0;k<2;k++){const pts=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-jit,jit),rnd(-jit,jit),rnd(-jit,jit)));pts.push(p)}
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:k?WHITE:col,transparent:true}));scene.add(line);zaps.push({line,life:.2})}
}
// a prism stretched from a to b (local coordinates of its parent)
function seg(a,b,r,m,parent,geo=A.segG){const d=b.clone().sub(a),L=d.length(),s=new THREE.Mesh(geo,m);
  s.position.copy(a);s.quaternion.setFromUnitVectors(UP,d.normalize());s.scale.set(r,L,r);parent.add(s);return s}

/* ---- wind-up: a bolt from the gem freezes into an ice thunderbolt, then bursts skyward ---- */
function windup(o){
  const grp=new THREE.Group(),m=iceM(),gl=new THREE.Mesh(A.glyphG,m);gl.scale.setScalar(.001);grp.add(gl);
  const halo=new THREE.Mesh(A.glyphG,basic(VOLT,{...add,opacity:.6}));halo.scale.setScalar(.001);grp.add(halo);
  const camDir=o.dir.clone().negate();                       // face back toward the wizard and camera
  const from=o.at.clone().add(new V(0,.25,0)),top=o.at.clone().add(new V(0,1.55,0)).addScaledVector(o.dir,.15);
  let acc=0;arc(from,top,VOLT,.12,6);sfx('zap');
  fx(grp,top,WIND+.01,(a,dt)=>{const t=a.t,k=ease(t/.14);
    const sh=t>WIND-.14?rnd(-.04,.04):0;a.pos.copy(top).add(new V(sh,Math.sin(t*9)*.03,sh));
    grp.lookAt(a.pos.clone().add(camDir));gl.scale.setScalar(1.25*k+.001);halo.scale.setScalar(1.45*k+.001);
    freezeTint(m,cl01((t-.05)/.18),.25*Math.sin(t*50));halo.material.opacity=.55*(1-cl01((t-.08)/.2))+.15*Math.max(0,Math.sin(t*45));
    acc+=dt;if(acc>.07&&t>.12){acc=0;const p=a.pos.clone().add(new V(rnd(-.15,.15),rnd(-.4,.4),rnd(-.15,.15)));arc(p,p.clone().add(new V(rnd(-.3,.3),rnd(-.3,.3),rnd(-.3,.3))),VOLT,.06,3)}
    if(Math.random()<dt*20)puff(a.pos,Math.random()<.5?PALE:VOLT,{n:1,spd:.6,life:.3,size:.05});
  });
  // the glyph bursts: splinters shoot up out of view to seed the strikes
  later(WIND,()=>{sfx('ice');lightAt(top,PALE,3);burst(top,PALE,12,4,.1);puff(top,VOLT,{n:6,spd:3,life:.25,size:.08});
    for(let k=0;k<9;k++){const s=new THREE.Mesh(A.tipG,iceM()),v=new V(rnd(-1.5,1.5),rnd(9,13),rnd(-1.5,1.5)).addScaledVector(o.dir,rnd(1,3));
      s.scale.set(.05,.32,.05);s.quaternion.setFromUnitVectors(UP,v.clone().normalize());freezeTint(s.material,1,0);
      fx(s,top,.45,(a,dt)=>{a.pos.addScaledVector(v,dt);if(Math.random()<dt*25)puff(a.pos,PALE,{n:1,spd:.1,life:.25,size:.05})})}});
}

/* ---- one frozen bolt: lightning from the sky, frozen from the ground up ---- */
function frozenBolt(i,pt,side,root){
  const H=1.35+i*.32,grp=new THREE.Group();grp.position.copy(pt).setY(0);root.add(grp);
  const m=iceM(),pts=[new V(0,0,0)],K=5;
  for(let k=1;k<=K;k++){const y=H*k/K;pts.push(side.clone().multiplyScalar((k%2?1:-1)*rnd(.18,.32)*(k<K?1:.4)).setY(y))}
  const segs=[],R=.085+i*.006;
  for(let k=0;k<K;k++){segs.push({s:seg(pts[k],pts[k+1],R*(1-.12*k),m,grp),k})}
  const joints=pts.slice(1,K).map(p=>{const j=new THREE.Mesh(A.jointG,m);j.position.copy(p);j.scale.setScalar(R*1.5);grp.add(j);return j});
  // a frozen fork from a middle kink, reaching down and out
  const bk=2+(i%2),bA=pts[bk],dirB=side.clone().multiplyScalar(pts[bk].dot(side)>0?1:-1);
  const b1=bA.clone().addScaledVector(dirB,.38).add(new V(0,-.3,0)),b2=b1.clone().addScaledVector(dirB,.12).add(new V(0,-.36,0));
  const fork=[seg(bA,b1,R*.6,m,grp),seg(b1,b2,R*.45,m,grp,A.tipG)];
  // the trapped flash inside
  const lg=new THREE.BufferGeometry().setFromPoints(pts.map(p=>p.clone()));
  const lm=new THREE.LineBasicMaterial({color:VOLT,transparent:true,opacity:1}),line=new THREE.Line(lg,lm);grp.add(line);
  // ground cracks
  const dm=basic(0xffffff,{map:A.crackT,transparent:true,depthWrite:false,opacity:0}),dec=new THREE.Mesh(A.decalG,dm);
  dec.position.set(pt.x,.03+i*.0007,pt.z);dec.rotation.y=rnd(0,TAU);root.add(dec);
  // freeze crawls up from the ground: each segment pops in, flash-hot, then cools
  const all=[...segs.map(q=>q.s),...joints,...fork];all.forEach(s=>s.visible=false);
  // sky strike
  const sky=pt.clone().addScaledVector(side,rnd(-.6,.6)).setY(9),topW=pts[K].clone().add(pt).setY(H);
  arc(sky,topW,VOLT,.5,9);arc(topW.clone().setY(H*.5+4.5),topW,WHITE,.35,5);
  lightAt(pt,VOLT,4.5);sfx('zap');if(i%2===0)sfx('ice');B.shake=Math.max(B.shake,.1);
  const p0=pt.clone().setY(.15);burst(p0,PALE,10,4,.1);puff(p0,VOLT,{n:6,spd:3,up:1,life:.3,size:.08});
  return {grp,m,pts,segs,joints,fork,all,line,lg,lm,dm,dec,i,pt:pt.clone(),H,t:0,broken:false,pieces:[]};
}
function updBolt(b,dt){
  b.t+=dt;const t=b.t;
  // pop in segment by segment over 0.1 s (ground up), all at once for the fork
  b.segs.forEach(q=>{q.s.visible=t>=q.k*.02});b.joints.forEach((j,k)=>j.visible=t>=(k+1)*.02);b.fork.forEach(f=>f.visible=t>=.06);
  const cool=cl01((t-.05)/.3),flick=.25*Math.max(0,Math.sin(t*31+b.i))+.15*Math.max(0,Math.sin(t*57+b.i*3));
  if(!b.broken){freezeTint(b.m,cool,flick+(b.flare||0));
    // the trapped flash wanders inside the ice
    if(Math.random()<dt*18){const pos=b.lg.attributes.position;for(let k=1;k<b.pts.length-1;k++){pos.setXYZ(k,b.pts[k].x+rnd(-.04,.04),b.pts[k].y+rnd(-.05,.05),b.pts[k].z+rnd(-.04,.04))}pos.needsUpdate=true}
    b.lm.opacity=cool<1?1:.35+flick*2+(b.flare||0);b.lm.color.setHex(b.flare>.2?WHITE:VOLT);
    if(cool>=1&&Math.random()<dt*1.6){const k=1+(Math.random()*(b.pts.length-2)|0),p=b.pts[k].clone().add(b.pt);arc(p,p.clone().add(new V(rnd(-.35,.35),rnd(-.2,.3),rnd(-.35,.35))),VOLT,.06,3);sfx('zap')}}
  // the cracks spread out fast, then hold
  b.dec.scale.setScalar(.3+2*ease(t/.16));if(!b.fadeAt)b.dm.opacity=Math.min(.95,t/.06);
  else b.dm.opacity=.95*Math.max(0,1-(t-b.fadeAt)/.9);
  if(b.flare)b.flare=Math.max(0,b.flare-dt*3);
}
// the thunderclap: break a bolt apart at its kinks and let the pieces tumble
function shatter(b,root){
  if(b.broken)return;b.broken=true;b.line.visible=false;b.fadeAt=b.t+.6;
  const c=b.pt.clone().setY(b.H*.5);burst(c,PALE,14,5,.11);puff(c,WHITE,{n:6,spd:3,life:.25,size:.1});
  for(const s of b.all){if(!s.visible)continue;const wp=new V(),wq=new THREE.Quaternion(),ws=new V();
    s.getWorldPosition(wp);s.getWorldQuaternion(wq);s.getWorldScale(ws);b.grp.remove(s);
    const out=wp.clone().sub(b.pt).setY(0);if(out.lengthSq()<.01)out.set(rnd(-1,1),0,rnd(-1,1));out.normalize();
    const v=out.multiplyScalar(rnd(.8,2.2)).add(new V(0,rnd(.5,2.2),0)),spin=new V(rnd(-9,9),rnd(-4,4),rnd(-9,9));
    const m=s.material.clone();s.material=m;freezeTint(m,1,.6);
    const piece=new THREE.Mesh(s.geometry,m),life=rnd(.9,1.2);piece.quaternion.copy(wq);piece.scale.copy(ws);let rest=false;
    root.add(piece);piece.position.copy(wp);
    b.pieces.push({piece,v,spin,life,t:0,rest,ws,m})}
}
function updPieces(b,dt){
  for(const q of b.pieces){if(q.t>q.life)continue;q.t+=dt;const p=q.piece;
    if(!q.rest){p.position.addScaledVector(q.v,dt);q.v.y-=14*dt;p.rotation.x+=q.spin.x*dt;p.rotation.y+=q.spin.y*dt;p.rotation.z+=q.spin.z*dt;
      if(p.position.y<.05){p.position.y=.05;if(q.v.y<-2.5){q.v.y*=-.25;q.v.x*=.5;q.v.z*=.5;if(Math.random()<.3)puff(p.position,PALE,{n:2,spd:1,life:.25,size:.05})}else q.rest=true}}
    q.m.emissiveIntensity=Math.max(.2,q.m.emissiveIntensity-dt*1.5);
    const f=q.life-q.t;if(f<.3){const k=Math.max(.001,f/.3);p.scale.copy(q.ws).multiplyScalar(k)}
    if(q.t>q.life)p.visible=false}
}

/* ---- a crown of frozen forks pinned into a struck creature ---- */
function crown(g){
  const grp=new THREE.Group(),m=iceM(),forks=[];const r=g.r*.55+.1,hy=g.hy||.7;
  for(let k=0;k<3;k++){const an=k*TAU/3+rnd(-.3,.3),out=new V(Math.cos(an),0,Math.sin(an)),piv=new THREE.Group();
    const a=out.clone().multiplyScalar(r*.4),b=out.clone().multiplyScalar(r+.3).add(new V(0,.34,0)),c=b.clone().addScaledVector(out,.08).add(new V(0,-.04,0)).addScaledVector(new V(-out.z,0,out.x),.16),d=c.clone().addScaledVector(out,.26).add(new V(0,.32,0));
    seg(a,b,.075,m,piv);seg(b,c,.065,m,piv);seg(c,d,.06,m,piv,A.tipG);piv.scale.setScalar(.001);grp.add(piv);forks.push({piv,d})}
  let acc=0,gone=false;
  fx(grp,gpos(g),8,(a,dt)=>{a.pos.copy(g.pos).setY(g.abd?g.abd.getWorldPosition(new V()).y:hy);
    const k=ease(a.t/.1),fade=g.dead?0:Math.min(1,g.stun/.15),s=Math.max(.001,Math.min(k,fade));
    forks.forEach(f=>f.piv.scale.setScalar(s));freezeTint(m,cl01(a.t/.25),.3*Math.max(0,Math.sin(a.t*28)));grp.rotation.y+=dt*.6;
    acc+=dt;if(acc>.12&&s>.5){acc=0;const f=forks[Math.random()*3|0];arc(grp.localToWorld(f.d.clone()),grp.localToWorld(f.d.clone().multiplyScalar(1.5).add(new V(0,.15,0))),VOLT,.07,3)}
    if(a.t>.15&&fade<1&&!gone){gone=true;const c=a.pos.clone();burst(c,PALE,12,4,.1);puff(c,VOLT,{n:5,spd:2,life:.3,size:.07});sfx('ice')}
    if(a.t>.15&&fade<=0)a.t=a.life;
  });
}

CAST[KEY]=function(o){
  assets();
  const c=countsOf(KEY),M=2.2,css='#cfeaff',dir=o.dir.clone().setY(0).normalize(),side=new V(-dir.z,0,dir.x);
  const base=P.pos.clone().setY(0),hit=new Set(),bolts=[];
  const root=new THREE.Group();
  windup(o);
  for(let i=0;i<N;i++){
    const pt=base.clone().addScaledVector(dir,START+i*GAP);
    later(WIND+i*STEP,()=>{
      // the gameplay strike, same as the shared engine's spike point
      for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pt)<1.3+g.r*.5){hit.add(g);applyFX(g,13*M,c,css);crown(g);lightAt(gpos(g),PALE,4)}
      bolts.push(frozenBolt(i,pt,side,root));
    });
  }
  // one controller area owns the frozen bolts, the thunderclap and the debris; it starts with the cast
  let clapped=false;const LIFE=T_CLAP+2.1;
  fx(root,new V(0,0,0),LIFE,(a,dt)=>{
    a.pos.set(0,0,0);
    for(const b of bolts){updBolt(b,dt);updPieces(b,dt)}
    // the clap: all trapped flashes flare white, then the columns break apart near to far
    if(!clapped&&a.t>=T_CLAP){clapped=true;sfx('boom');B.shake=Math.max(B.shake,.3);
      const mid=base.clone().addScaledVector(dir,START+GAP*(N-1)/2).setY(1.5);lightAt(mid,WHITE,7);
      bolts.forEach(b=>{b.flare=1;arc(b.pt.clone().setY(b.H+3.5),b.pt.clone().setY(b.H),WHITE,.3,5)})}
    if(clapped)bolts.forEach(b=>{if(!b.broken&&a.t>=T_CLAP+.18+b.i*.04){shatter(b,root);if(b.i%2===0)sfx('ice')}});
  });
};
})();
