// Hail Lances (Ice + Ice + Wind)
// Wind-up: the wizard raises the staff, a mint whirlwind ring spins up overhead and pulls snow up in
// a spiral, and a crown of 21 slender ice javelins freezes into being inside it, tips pointing out
// like a spiky halo that spins faster and faster. Travel: the crown fires its lances in volleys of
// three; each one peels off, climbs and is hurled down a curling, wind-bent arc with a mint wind
// ribbon streaming behind it, raining onto three fanned lines like a slanting hailstorm.
// Impact: every lance spears into the ground at a slant and quivers, a star of frost cracks splits
// open around it and hailstones bounce away. A creature that is struck is caught in a little
// orbiting hail squall and a frost ring at its feet for as long as it stays stunned.
// Linger: a gust of wind sweeps the field along the aim; as it passes, each planted lance snaps and
// bursts into hail that is blown along, bouncing and rolling, while the frost cracks fade.
// Gameplay is unchanged from the shared engine: 3 lines (±0.38 rad), 7 points 1.3 apart starting
// 1.8 ahead, each creature hit once within 1.3 + half its radius, 13 x 1.6 damage, slow 4s,
// stun 0.8s (applyFX with ice 2, wind 1). Timing tweak only: a 0.45s wind-up, volleys 0.08s apart
// (was 0.07s), and each lance takes 0.32s to fly before it lands and hits.
(function(){
const KEY='ice+ice+wind';
const ICE=0x9fe6ff,PALE=0xeefbff,DEEP=0x3f86c8,MINT=0xbfffd6,CSS='#bff0ff';
const WIND=.45,STEP=.08,FLIGHT=.32,N=7,START=1.8,GAP=1.3,FAN=.38,STAND=1.3;
const CROWN_Y=3.2,CROWN_R=1.15,BIG=1.35; // lance size
const LAST=WIND+(N-1)*STEP+FLIGHT;       // last lance lands
const GUST=LAST+.45,GUST_SPD=11;          // the shattering gust
const LIFE=GUST+(START+(N-1)*GAP+4)/GUST_SPD+1.4;
const glow=(c,op=.8)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const clamp01=x=>Math.min(1,Math.max(0,x));
let A=null;
function assets(){
  if(A)return A;
  // frost crack star: jagged white cracks over a pale frost stain
  const crackT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    const g=x.createRadialGradient(0,0,1,0,0,30);g.addColorStop(0,'rgba(235,250,255,.9)');g.addColorStop(.45,'rgba(160,215,245,.5)');g.addColorStop(1,'rgba(160,215,245,0)');
    x.fillStyle=g;x.beginPath();x.arc(0,0,30,0,TAU);x.fill();
    x.strokeStyle='rgba(250,254,255,1)';x.lineWidth=1.6;
    for(let i=0;i<7;i++){let a=i*TAU/7+Math.random()*.4,r=3,px=Math.cos(a)*r,py=Math.sin(a)*r;x.beginPath();x.moveTo(px,py);
      while(r<29){r+=4+Math.random()*3;a+=(Math.random()-.5)*.5;px=Math.cos(a)*r;py=Math.sin(a)*r;x.lineTo(px,py);
        if(Math.random()<.35){const b=a+(Math.random()<.5?-.7:.7);x.lineTo(px+Math.cos(b)*5,py+Math.sin(b)*5);x.moveTo(px,py)}}
      x.stroke()}});
  // lance: tip at the origin, shaft running back along -Z
  const shaft=flat(new THREE.CylinderGeometry(.05,.085,1.25,5).rotateX(Math.PI/2).translate(0,0,-.95));
  const tip=flat(new THREE.ConeGeometry(.1,.4,5).rotateX(Math.PI/2).translate(0,0,-.2));
  const fin=new THREE.BufferGeometry();fin.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-1.25, 0,.2,-1.62, 0,0,-1.5, 0,0,-1.25, 0,0,-1.5, 0,.2,-1.62],3));fin.computeVertexNormals();
  const crystal=new THREE.MeshLambertMaterial({color:ICE,emissive:0x2f78b0,transparent:true,opacity:.9});
  const tipMat=new THREE.MeshLambertMaterial({color:PALE,emissive:0x6fb8e0});
  const finMat=new THREE.MeshLambertMaterial({color:0xd8f4ff,emissive:0x2c6f9c,transparent:true,opacity:.8,side:THREE.DoubleSide});
  A={crackT,shaft,tip,fin,crystal,tipMat,finMat,
    pellet:flat(new THREE.IcosahedronGeometry(.07,0)),shard:flat(new THREE.OctahedronGeometry(.09,0)),
    hailMat:new THREE.MeshLambertMaterial({color:PALE,emissive:0x4a88b0}),
    ring:new THREE.TorusGeometry(1,.05,3,28).rotateX(Math.PI/2),thin:new THREE.TorusGeometry(1,.022,3,28).rotateX(Math.PI/2),
    streak:new THREE.BoxGeometry(.04,.04,1),
    crackG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
  return A;
}
function makeLance(){
  const a=assets(),g=new THREE.Group();
  g.add(new THREE.Mesh(a.shaft,a.crystal),new THREE.Mesh(a.tip,a.tipMat));
  for(let k=0;k<3;k++){const f=new THREE.Mesh(a.fin,a.finMat);f.rotation.z=k*TAU/3;g.add(f)}
  return g;
}

CAST[KEY]=function(o){
  const a=assets(),c=countsOf(KEY),dmg=13*1.6;
  const origin=P.pos.clone().setY(0),dir=o.dir.clone().setY(0).normalize();
  const side=new V(dir.z,0,-dir.x),up=new V(0,1,0);
  const root=new THREE.Group();const fx=[];const hit=new Set();let T=0;
  const add=(t0,tick)=>fx.push({t0,tick,done:false});
  const crownC=origin.clone().setY(CROWN_Y);
  sfx('wind');

  /* ---- wind-up: whirlwind ring + updraft of snow ---- */
  const rings=[0,1].map(i=>{const m=new THREE.Mesh(a.thin,glow(i?PALE:MINT,.5));m.position.copy(crownC);m.position.y+=i*.18-.09;m.scale.setScalar(.01);root.add(m);return m});
  let suck=0;
  add(0,(t,dt)=>{const k=clamp01(t/WIND),fade=clamp01((LAST+.15-t)/.35);
    rings.forEach((m,i)=>{const s=(CROWN_R+.35+i*.25)*(.3+.7*k)*(1+.25*Math.sin(t*9+i));m.scale.set(s,1,s);m.rotation.y+=dt*(9+i*5)*(i?-1:1);m.material.opacity=.5*fade});
    if(t<LAST){suck+=dt;while(suck>.03){suck-=.03;const an=rnd(0,TAU),r=rnd(.8,1.8);
      puff(origin.clone().add(new V(Math.cos(an)*r,rnd(.2,1.2),Math.sin(an)*r)),Math.random()<.5?PALE:MINT,{n:1,spd:.6,up:3.5,life:.55,size:.07})}}
    return t<LAST+.2});

  /* ---- the crown of lances and their flights ---- */
  const lances=[];
  for(let i=0;i<N;i++)for(let L=0;L<3;L++){
    const idx=i*3+L,an=idx/21*TAU,lance=makeLance();lance.scale.setScalar(.001);root.add(lance);
    const ld=dir.clone().applyAxisAngle(up,(L-1)*FAN);
    const tgt=origin.clone().addScaledVector(ld,START+i*GAP);tgt.y=0;
    const tLaunch=WIND+i*STEP+(L-1)*.012,tLand=tLaunch+FLIGHT;
    const trail=new Float32Array(30),tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(trail,3));
    const tline=new THREE.Line(tg,new THREE.LineBasicMaterial({color:MINT,transparent:true,opacity:.9}));tline.visible=false;tline.frustumCulled=false;root.add(tline);
    lances.push({lance,an,tgt,ld,tLaunch,tLand,L,i,trail,tg,tline,state:0,landPos:null,landQ:null,wob:0,bend:(L-1||(i%2?1:-1))*rnd(.8,1.4)});
  }
  const crownPos=(l,t)=>{const spin=t*(2+t*9),an=l.an+spin;return crownC.clone().add(new V(Math.cos(an)*CROWN_R,Math.sin(l.an*3+t*6)*.08,Math.sin(an)*CROWN_R))};
  const tmpA=new V(),tmpB=new V();
  const bez=(p0,p1,p2,u,out)=>out.copy(p0).multiplyScalar((1-u)*(1-u)).addScaledVector(p1,2*u*(1-u)).addScaledVector(p2,u*u);

  for(const l of lances){
    let p0=null,p1=null,p2=null,shook=0;
    add(0,(t,dt)=>{
      if(l.state===0){ // forming in the crown
        const appear=clamp01((t-l.an/TAU*WIND*.6)/.18);l.lance.scale.setScalar(Math.max(.001,.75*BIG*appear));
        const p=crownPos(l,t);l.lance.position.copy(p);
        const out=p.clone().sub(crownC).setY(0).normalize();l.lance.lookAt(p.clone().add(out).add(new V(0,.55,0)));
        if(appear>0&&appear<1&&Math.random()<.3)puff(p,PALE,{n:1,spd:.4,life:.3,size:.06});
        if(t>=l.tLaunch){l.state=1;p0=p.clone();p2=l.tgt.clone().addScaledVector(l.ld,.15).setY(-.42);
          p1=p0.clone().lerp(p2,.35).addScaledVector(side,l.bend*1.6);p1.y=CROWN_Y+2.6+l.i*.12;
          for(let k=0;k<10;k++){l.trail[k*3]=p0.x;l.trail[k*3+1]=p0.y;l.trail[k*3+2]=p0.z}l.tline.visible=true;
          if(l.L===1)sfx(l.i%2?'whoosh':'ice')}
      }else if(l.state===1){ // flight
        const u=clamp01((t-l.tLaunch)/FLIGHT),e=Math.pow(u,1.35);
        bez(p0,p1,p2,e,tmpA);bez(p0,p1,p2,Math.min(1,e+.04),tmpB);
        l.lance.position.copy(tmpA);l.lance.scale.setScalar(BIG*(.75+.25*u));
        if(tmpB.distanceToSquared(tmpA)>1e-6)l.lance.lookAt(tmpB);
        l.trail.copyWithin(3,0,27);l.trail[0]=tmpA.x;l.trail[1]=tmpA.y;l.trail[2]=tmpA.z;l.tg.attributes.position.needsUpdate=true;
        if(Math.random()<.5)puff(tmpA,Math.random()<.6?PALE:MINT,{n:1,spd:.3,life:.3,size:.06});
        if(u>=1){l.state=2;land(l)}
      }else if(l.state===2){ // planted, quivering, waiting for the gust
        l.trail.copyWithin(3,0,27);l.tg.attributes.position.needsUpdate=true;
        l.tline.material.opacity=Math.max(0,l.tline.material.opacity-dt*3);if(l.tline.material.opacity<=0)l.tline.visible=false;
        l.wob+=dt;const w=Math.sin(l.wob*38)*.09*Math.exp(-l.wob*5);
        l.lance.quaternion.copy(l.landQ);l.lance.rotateX(w);
        // lean with the coming wind
        const along=l.tgt.clone().sub(origin).dot(dir),front=(t-GUST)*GUST_SPD;
        if(front>along-2.5&&front<along){l.lance.rotateX(-(1-(along-front)/2.5)*.25)}
        if(front>=along){l.state=3;shatter(l)}
      }
      return l.state<3});
  }

  /* ---- impact ---- */
  function land(l){
    const pt=l.tgt;l.lance.position.copy(p2Of(l));l.landQ=l.lance.quaternion.clone();
    // crack decal
    const crack=new THREE.Mesh(a.crackG,basic(0xffffff,{map:a.crackT,transparent:true,depthWrite:false,opacity:.95}));
    crack.position.set(pt.x,.03+l.i*.002+l.L*.0007,pt.z);crack.rotation.y=rnd(0,TAU);root.add(crack);
    const born=T;add(T,(t)=>{const k=t-born;crack.scale.setScalar(.2+1.6*clamp01(k/.12));
      const fade=t>GUST?clamp01(1-(t-GUST)/1.2):1;crack.material.opacity=.95*fade;if(fade<=0)root.remove(crack);return fade>0});
    burst(pt.clone().setY(.15),PALE,6,3,.1);puff(pt.clone().setY(.2),MINT,{n:4,spd:2,life:.35,size:.1});
    for(let k=0;k<5;k++)hail(pt.clone().setY(.12),new V(rnd(-2.2,2.2),rnd(2,3.6),rnd(-2.2,2.2)).addScaledVector(dir,.8),.9);
    if(l.L===1){B.shake=Math.max(B.shake,.06);if(l.i%2===0)sfx('slash')}
    for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pt)<STAND+g.r*.5){hit.add(g);applyFX(g,dmg,c,CSS);squall(g);lightAt(g.pos,ICE,3)}
  }
  const p2Of=l=>l.tgt.clone().addScaledVector(l.ld,.15).setY(-.42);

  /* ---- bouncing hailstones ---- */
  function hail(pos,vel,life,big){
    const m=new THREE.Mesh(big?a.shard:a.pellet,a.hailMat);m.position.copy(pos);m.rotation.set(rnd(0,3),rnd(0,3),0);root.add(m);
    const v=vel.clone(),born=T,sp=rnd(6,14);
    add(T,(t,dt)=>{const k=t-born;v.y-=14*dt;m.position.addScaledVector(v,dt);m.rotation.x+=dt*sp;
      if(m.position.y<.06){m.position.y=.06;if(v.y<0)v.y*=-.42;v.x*=.8;v.z*=.8}
      const s=k>life-.25?clamp01((life-k)/.25):1;m.scale.setScalar(Math.max(.001,s));
      if(k>=life){root.remove(m);return false}return true});
  }

  /* ---- struck creature: an orbiting hail squall ---- */
  function squall(g){
    const grp=new THREE.Group(),ring=new THREE.Mesh(a.ring,glow(MINT,.75));ring.scale.set(.1,1,.1);ring.position.y=.06;grp.add(ring);
    const stones=[];for(let k=0;k<7;k++){const m=new THREE.Mesh(k%2?a.shard:a.pellet,a.hailMat);grp.add(m);stones.push(m)}
    root.add(grp);const born=T,R=(g.r||.6)+.35;
    add(T,(t,dt)=>{const k=t-born,hold=g.dead?0:Math.max(g.stun,0),out=k>.25&&hold<=0;
      if(!grp.userData.out&&out){grp.userData.out=k}
      const ok=grp.userData.out?k-grp.userData.out:0;
      grp.position.copy(g.pos).setY(0);
      const rr=R*(1+ok*3);ring.scale.set(rr*clamp01(k/.15),1,rr*clamp01(k/.15));ring.rotation.y-=dt*6;ring.material.opacity=.75*(1-clamp01(ok/.3));
      stones.forEach((m,j)=>{const an=j/7*TAU+k*7,h=.25+((j*.37)%1)*1.1+Math.sin(k*5+j)*.1;
        m.position.set(Math.cos(an)*rr,h-ok*ok*6,Math.sin(an)*rr).addScaledVector(dir,ok*4);m.rotation.x+=dt*9;
        m.scale.setScalar(Math.max(.001,1-ok/.45))});
      if(!out&&Math.random()<.25)puff(g.pos.clone().setY(rnd(.3,1.3)),PALE,{n:1,spd:.8,life:.3,size:.06});
      if(ok>=.45){root.remove(grp);return false}return true});
  }

  /* ---- linger: the gust snaps the lances into blown hail ---- */
  function shatter(l){
    const p=l.lance.position.clone(),ax=new V(0,0,-1).applyQuaternion(l.lance.quaternion);
    root.remove(l.lance);root.remove(l.tline);
    for(let k=0;k<7;k++){const q=p.clone().addScaledVector(ax,.15+k*.2);q.y=Math.max(.1,q.y);
      hail(q,dir.clone().multiplyScalar(rnd(2.5,5)).add(new V(rnd(-1,1),rnd(1,3),rnd(-1,1))),rnd(.8,1.3),k%2===0)}
    burst(p.clone().setY(.5),PALE,5,2.5,.08);
    if(l.L===1&&l.i%2===0)sfx('ice');
  }
  // gust streaks sweeping along the aim
  let gustOn=false;
  add(0,(t)=>{if(t<GUST)return true;
    if(!gustOn){gustOn=true;sfx('wind');
      for(let k=0;k<16;k++){const m=new THREE.Mesh(a.streak,glow(k%3?MINT:PALE,.7)),off=rnd(-4.5,4.5),h=rnd(.2,1.6),lag=rnd(-1.5,.3),len=rnd(1,2.2);
        m.scale.set(1,1,len);m.lookAt(dir);root.add(m);const born=t;
        add(t,(tt)=>{const k2=tt-born,front=k2*GUST_SPD+lag;
          m.position.copy(origin).addScaledVector(dir,front).addScaledVector(side,off+Math.sin(front*.6+off)*.4).setY(h+Math.sin(front*1.3)*.15);
          m.quaternion.setFromUnitVectors(new V(0,0,1),dir);
          m.material.opacity=.7*clamp01(k2/.1)*clamp01((START+(N-1)*GAP+4-front)/2);
          if(front>START+(N-1)*GAP+4){root.remove(m);return false}return true})}}
    return false});

  area({pos:new V(0,0,0),r:0,life:LIFE,every:99,obj:root,onUpdate:(ar,dt)=>{T=ar.t;
    for(let i=0;i<fx.length;i++){const f=fx[i];if(f.done||T<f.t0)continue;if(!f.tick(T,dt))f.done=true}
    if(fx.length>200){for(let i=fx.length-1;i>=0;i--)if(fx[i].done)fx.splice(i,1)}}});
  // hold the battle turn until the last lance has landed
  later(LAST+.05,()=>{});
};
})();
