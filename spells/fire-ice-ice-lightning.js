// Shatterflame Spires (Fire + Ice + Ice + Lightning)
// Look: a long double-pointed crystal grows over the staff gem, red-hot cracks glowing inside it,
// while three sparks circle it on a lightning cage. The wizard drives it point-first into the ground
// and it splits the earth: a jagged fault line races ahead, a charred groove with molten light and
// little sparks running along its floor. Wherever the fault passes a strike point, a cluster of
// slender quartz-like crystals punches up out of it, fanned outward like a geode, each crystal
// glowing from inside with fire through a web of cracks. Lightning arcs jump from cluster to cluster
// until the whole line is a crackling crystal fence. A hit creature gets a cage of three crystals
// slammed down around it, leaning in over its head with a bolt spinning round them while it is
// stunned; the cage shatters when it breaks free. Then the sky answers: a bolt strikes the far end
// of the fence and the charge races back down it toward the wizard, and one by one every cluster
// detonates into flaming crystal shrapnel that tumbles away trailing embers. The fault flares white
// and cools to a black scar rimmed with frost, with a star-shaped burn where each cluster stood.
// Gameplay matches the shared engine's spike line: 7 points 1.3 apart starting 1.8 ahead, each hits
// a creature once within 1.3 + half its radius, 13 x 2.2 damage, burn 2.5 s, slow 4 s, stun 0.8 s
// (applyFX with fire 1, ice 2, lightning 1). Timing tweak only: a 0.42 s wind-up and points 0.1 s
// apart (was 0.07 s). The sky bolt finale is visual only.
(function(){
const KEY='fire+ice+ice+lightning';
const ICE=0x9fe6ff,PALE=0xe8fbff,EMBER=0xff5a1e,HOT=0xffb050,GOLD=0xfff2b0,VOLT=0xfff27a,WHITE=0xffffff,FROST=0xcfe9ff;
const WIND=.42,STEP=.1,N=7,START=1.8,GAP=1.3,DROP=.8;
const T_SKY=WIND+(N-1)*STEP+.55,CHAIN=.08;            // sky bolt, then clusters detonate back toward the wizard
const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
const back=x=>{x=Math.min(1,Math.max(0,x));const s=1.7;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2)};
const UP=new V(0,1,0);

let A=null;
function assets(){
  if(A)return A;
  // pale crystal body with lengthwise facet streaks
  const iceT=tex(16,(x,s)=>{const g=x.createLinearGradient(0,0,s,0);g.addColorStop(0,'#dff6ff');g.addColorStop(.5,'#8fd2f2');g.addColorStop(1,'#dff6ff');
    x.fillStyle=g;x.fillRect(0,0,s,s);x.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<6;i++)x.fillRect(rnd(0,16)|0,rnd(0,10)|0,1,rnd(3,7)|0)});
  // fire caught in the cracks: black (no glow) with a branching orange/yellow web
  const crackT=tex(32,(x,s)=>{const bg=x.createLinearGradient(0,0,0,s);bg.addColorStop(0,'#000');bg.addColorStop(.55,'#1a0600');bg.addColorStop(1,'#a83000');x.fillStyle=bg;x.fillRect(0,0,s,s);
    const vein=(px,py,len,a,w)=>{x.lineWidth=w;x.beginPath();x.moveTo(px,py);
      for(let i=0;i<len;i++){a+=rnd(-.9,.9);px+=Math.cos(a)*3;py+=Math.sin(a)*3;x.lineTo(px,py);
        if(Math.random()<.18&&w>1)vein(px,py,len-i-2,a+rnd(-1.4,1.4),w-1)}x.stroke()};
    x.strokeStyle='#ff6a1a';for(let k=0;k<6;k++)vein(rnd(2,30),32,11,-Math.PI/2+rnd(-.4,.4),3);
    x.strokeStyle='#ffd070';for(let k=0;k<5;k++)vein(rnd(4,28),rnd(6,30),5,-Math.PI/2+rnd(-1,1),2)});
  // the fault line's molten floor: dark edges, an orange seam, a white-hot thread down the middle
  const seamT=tex(32,(x,s)=>{const g=x.createLinearGradient(0,0,0,s);g.addColorStop(0,'rgba(255,60,0,0)');g.addColorStop(.3,'rgba(255,90,20,.85)');
    g.addColorStop(.5,'rgba(255,235,170,1)');g.addColorStop(.7,'rgba(255,90,20,.85)');g.addColorStop(1,'rgba(255,60,0,0)');x.fillStyle=g;x.fillRect(0,0,s,s);
    x.fillStyle='rgba(255,250,200,1)';for(let i=0;i<6;i++)x.fillRect(rnd(0,32)|0,15+(rnd(-2,2)|0),rnd(2,5)|0,1)});
  // the charred groove either side of the seam, rimmed with frost once it cools
  const grooveT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);
    x.beginPath();x.moveTo(0,6);for(let i=0;i<=8;i++)x.lineTo(i*4,4+rnd(0,5));for(let i=8;i>=0;i--)x.lineTo(i*4,23+rnd(0,5));x.closePath();
    x.fillStyle='rgba(28,18,14,.92)';x.fill();x.strokeStyle='rgba(215,240,255,.95)';x.lineWidth=1.5;x.stroke();
    x.fillStyle='rgba(90,40,20,.9)';for(let i=0;i<8;i++)x.fillRect(rnd(0,32)|0,rnd(11,20)|0,2,1)});
  // star-shaped burn where a cluster stood: a black star, ember specks, frosted tips
  const starT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);x.beginPath();
    for(let i=0;i<=14;i++){const a=i*TAU/14,r=i%2?9:rnd(22,30);x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
    x.fillStyle='rgba(22,16,14,.9)';x.fill();
    for(let i=0;i<7;i++){const a=(i*2)*TAU/14,r=rnd(22,27);x.fillStyle='rgba(225,245,255,.95)';x.fillRect(Math.cos(a)*r-1|0,Math.sin(a)*r-1|0,3,3)}
    x.fillStyle='rgba(255,130,40,1)';for(let i=0;i<10;i++){const a=rnd(0,TAU),r=rnd(0,12);x.fillRect(Math.cos(a)*r|0,Math.sin(a)*r|0,2,2)}});
  const P6=(r,tip)=>{const pts=[new THREE.Vector2(.001,0),new THREE.Vector2(r,.02),new THREE.Vector2(r,1-tip),new THREE.Vector2(.001,1)];
    return flat(new THREE.LatheGeometry(pts,6))};
  A={iceT,crackT,seamT,grooveT,starT,
    prismG:P6(1,.3),                                       // unit-radius, unit-height hex crystal with a pointed tip
    dpG:flat(new THREE.OctahedronGeometry(1,0)),           // double-pointed seed crystal
    shardG:(()=>{const g=P6(1,.5);return g})(),
    chipG:flat(new THREE.TetrahedronGeometry(.07,0)),
    stripG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(.5,0,0), // x from 0 to 1, for growing ground strips
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    ringG:new THREE.RingGeometry(.8,1,14).rotateX(-Math.PI/2)};
  return A;
}
const crystalM=()=>new THREE.MeshLambertMaterial({color:0x7cc4f0,map:A.iceT,emissive:WHITE,emissiveMap:A.crackT,emissiveIntensity:1.2,transparent:true,opacity:.92});
// a fire-and-forget animated object, parented under the area so battle cleanup removes it
const fx=(obj,pos,life,fn)=>area({pos:pos.clone(),r:0,life,every:99,obj,onUpdate:fn});
// a jagged lightning line that fades out with the game's own zaps (no particle puff)
function arc(a,b,col,jit=.22,n=7){
  for(let k=0;k<2;k++){const pts=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-jit,jit),rnd(-jit,jit),rnd(-jit,jit)));pts.push(p)}
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:k?WHITE:col,transparent:true}));scene.add(line);zaps.push({line,life:.2})}
}

/* ---- wind-up: the seed crystal over the gem, then driven into the ground ---- */
function seed(o,dropAt){
  const grp=new THREE.Group(),m=crystalM(),cr=new THREE.Mesh(A.dpG,m);cr.scale.set(.001,.001,.001);grp.add(cr);
  const glow=new THREE.Mesh(A.dpG,basic(EMBER,{...add,opacity:.5}));grp.add(glow);
  const sparks=[0,1,2].map(()=>{const s=new THREE.Mesh(A.chipG,basic(VOLT));grp.add(s);return s});
  const from=o.at.clone().add(new V(0,.35,0));let last=new V(),acc=0;
  fx(grp,from,WIND+.02,(a,dt)=>{const t=a.t,k=Math.min(1,t/(WIND-.12));
    const s=ease(k);cr.scale.set(.13*s,.42*s,.13*s);glow.scale.set(.2*s,.56*s,.2*s);glow.material.opacity=.35+.25*Math.sin(t*40);
    m.emissiveIntensity=.6+.8*k+.3*Math.sin(t*35);cr.rotation.y+=dt*6;
    sparks.forEach((sp,i)=>{const an=i*TAU/3+t*16;sp.position.set(Math.cos(an)*.28,Math.sin(t*9+i*2)*.18,Math.sin(an)*.28)});
    acc+=dt;if(acc>.06&&k>.25){acc=0;const i=Math.random()*3|0,j=(i+1)%3;arc(grp.localToWorld(sparks[i].position.clone()),grp.localToWorld(sparks[j].position.clone()),VOLT,.06,4)}
    if(Math.random()<dt*25)puff(a.pos,Math.random()<.5?EMBER:PALE,{n:1,spd:.5,life:.3,size:.05});
    // the last beat: flip point-down and drive it into the ground
    if(t>WIND-.12){const q=Math.min(1,(t-(WIND-.12))/.12);a.pos.copy(from).lerp(dropAt.clone().setY(.15),q*q);sparks.forEach(s=>s.visible=false)}
  });
  later(WIND-.02,()=>{const p=dropAt.clone().setY(.1);burst(p,PALE,10,3.5,.1);puff(p,EMBER,{n:8,spd:2,up:1.5,life:.4,size:.1});lightAt(p,HOT,3);sfx('crumble');sfx('zap');B.shake=Math.max(B.shake,.12)});
}

/* ---- the fault line: a charred groove with a molten seam, growing segment by segment ---- */
function fault(path,times,root){
  // path[i] reached at times[i]; segments grow in that window, glow, flare at the finale, then cool
  const segs=[];
  for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],L=a.distanceTo(b),ang=-Math.atan2(b.z-a.z,b.x-a.x);
    const gm=basic(0xffffff,{map:A.grooveT,transparent:true,depthWrite:false}),g=new THREE.Mesh(A.stripG,gm);
    const sm=basic(0xffffff,{map:A.seamT,...add,opacity:0}),s=new THREE.Mesh(A.stripG,sm);
    g.position.set(a.x,.025+i*.0004,a.z);s.position.set(a.x,.03+i*.0004,a.z);g.rotation.y=s.rotation.y=ang;g.scale.set(.001,1,.62);s.scale.set(.001,1,.34);
    root.add(g,s);segs.push({g,s,gm,sm,L,t0:times[i],t1:times[i+1],a,b})}
  return segs;
}
function updFault(segs,T,dt){
  for(const q of segs){
    if(T<q.t0)continue;const k=Math.min(1,(T-q.t0)/Math.max(.01,q.t1-q.t0));q.g.scale.x=q.s.scale.x=Math.max(.001,q.L*k);
    // flare as the returning charge passes, then cool from orange to nothing
    const flare=q.flare!==undefined?Math.max(0,1-(T-q.flare)/.15):0,cool=q.flare!==undefined?Math.min(1,(T-q.flare)/1.1):0;
    q.sm.opacity=Math.min(1,(.75+.25*Math.sin(T*30+q.L*7))*(1-cool)+flare);
    q.sm.color.setRGB(1,1-.45*cool,1-.8*cool);
    if(q.flare!==undefined&&T>q.flare+1.4)q.gm.opacity=Math.max(0,1-(T-q.flare-1.4)/.8);
    if(k<1&&Math.random()<dt*40){const p=q.a.clone().lerp(q.b,k).setY(.08);puff(p,Math.random()<.6?EMBER:VOLT,{n:1,spd:1.2,up:1.6,life:.3,size:.06})}
    else if(cool<1&&Math.random()<dt*2){const p=q.a.clone().lerp(q.b,Math.random()).setY(.06);puff(p,HOT,{n:1,spd:.3,up:1.2,life:.5,size:.05})}
  }
}

/* ---- a crystal cluster erupting from the fault ---- */
function cluster(i,pt,root){
  const grp=new THREE.Group(),list=[];grp.position.copy(pt).setY(0);grp.rotation.y=rnd(0,TAU);root.add(grp);
  const n=4+(i%2),main=1.35+i*.06+(i%2?-.12:.12);
  for(let k=0;k<n;k++){const m=crystalM(),c=new THREE.Mesh(A.prismG,m),piv=new THREE.Group();
    const h=k?main*rnd(.48,.72):main,r=k?rnd(.09,.12):.15,tilt=k?rnd(.38,.62):rnd(-.06,.06),az=k*TAU/(n-1)+rnd(-.3,.3);
    piv.rotation.set(0,az,0);c.rotation.z=-tilt;c.scale.set(r,h,r);c.position.x=k?rnd(.05,.12):0;piv.add(c);grp.add(piv);
    list.push({c,m,h,piv,ph:rnd(0,TAU),delay:k?rnd(.02,.06):0})}
  // eruption dressing
  const p=pt.clone().setY(.2);burst(p,PALE,10,4,.11);puff(p,EMBER,{n:6,spd:2,up:2,life:.45,size:.09});lightAt(p,HOT,2.4);
  const rm=basic(GOLD,{...add,opacity:.8}),ring=new THREE.Mesh(A.ringG,rm);
  fx(ring,pt.clone().setY(.05),.35,a=>{const k=a.t/.35;ring.scale.setScalar(.25+1.3*ease(k));rm.opacity=.8*(1-k)});
  for(let k=0;k<5;k++){const ch=new THREE.Mesh(A.chipG,basic(k%2?PALE:0x6b4a38)),v=new V(rnd(-1.6,1.6),rnd(2.5,4),rnd(-1.6,1.6));
    fx(ch,pt.clone().setY(.1),.6,(a,dt)=>{a.pos.addScaledVector(v,dt);v.y-=12*dt;ch.rotation.x+=dt*12;if(a.pos.y<.03){a.pos.y=.03;v.set(0,0,0)}})}
  return {grp,list,pt:pt.clone(),i,t:0,top:new V(0,main*.95,0)};
}
function updCluster(cl,dt){
  cl.t+=dt;const t=cl.t;
  for(const q of cl.list){const u=back((t-q.delay)/.16);q.piv.position.y=-q.h*(1-Math.max(0,u));
    q.m.emissiveIntensity=1.15+.4*Math.sin(t*14+q.ph)+.25*Math.sin(t*37+q.ph*2)}
}
function topOf(cl){return cl.grp.localToWorld(cl.top.clone())}
// flaming crystal shrapnel
function detonate(cl,first){
  const c=cl.pt.clone().setY(.6);cl.grp.visible=false;
  lightAt(c,first?WHITE:HOT,first?5:3.2);sfx('ice');if(first||cl.i===0)sfx('boom');else if(cl.i%2)sfx('fire');
  burst(c,PALE,12,5,.12);burst(c,EMBER,10,4,.13);puff(c,GOLD,{n:6,spd:3,life:.3,size:.1});
  for(let k=0;k<7;k++){const m=crystalM(),s=new THREE.Mesh(A.shardG,m),an=k*TAU/7+rnd(-.3,.3),sp=rnd(3,5.2),sz=rnd(.08,.13),len=rnd(.3,.5);
    s.scale.set(sz,len,sz);m.emissiveIntensity=2;
    const v=new V(Math.cos(an)*sp,rnd(2.6,5),Math.sin(an)*sp),spin=new V(rnd(-14,14),rnd(-6,6),rnd(-14,14));let rest=false;
    fx(s,c.clone().add(new V(0,rnd(-.3,.4),0)),rnd(1,1.35),(a,dt)=>{
      if(!rest){a.pos.addScaledVector(v,dt);v.y-=13*dt;s.rotation.x+=spin.x*dt;s.rotation.y+=spin.y*dt;s.rotation.z+=spin.z*dt;
        if(Math.random()<dt*30)puff(a.pos,Math.random()<.65?EMBER:HOT,{n:1,spd:.2,up:.6,life:.35,size:.07});
        if(a.pos.y<.06){a.pos.y=.06;if(v.y<-2){v.y*=-.25;v.x*=.4;v.z*=.4}else{rest=true;s.rotation.x=Math.PI/2}}}
      m.emissiveIntensity=Math.max(0,2-a.t*1.6);
      const f=a.life-a.t;if(f<.3)s.scale.set(sz*f/.3+.001,len*f/.3+.001,sz*f/.3+.001)})}
  // the star burn left behind
  const dm=basic(0xffffff,{map:A.starT,transparent:true,depthWrite:false}),d=new THREE.Mesh(A.decalG,dm);d.rotation.y=rnd(0,TAU);
  fx(d,cl.pt.clone().setY(.035+cl.i*.0006),2.2,a=>{d.scale.setScalar(1.7*ease(a.t/.12));dm.opacity=Math.min(1,(2.2-a.t)/.7);
    if(Math.random()<.05)puff(a.pos.clone().add(new V(rnd(-.4,.4),.1,rnd(-.4,.4))),Math.random()<.5?FROST:HOT,{n:1,spd:.15,up:.8,life:.6,size:.1})});
}

// the sky's answer: a white-hot column that slams into the far cluster and fades
function skyBolt(tp){
  const m=basic(WHITE,{...add,opacity:1,side:THREE.DoubleSide}),col=new THREE.Mesh(new THREE.CylinderGeometry(.07,.16,10,6,1,true).translate(0,5,0),m);
  const m2=basic(VOLT,{...add,opacity:.7,side:THREE.DoubleSide}),halo=new THREE.Mesh(new THREE.CylinderGeometry(.2,.38,10,6,1,true).translate(0,5,0),m2);col.add(halo);
  fx(col,tp.clone().setY(0),.4,a=>{const k=a.t/.4;m.opacity=(1-k)*(.7+.3*Math.sin(a.t*80));m2.opacity=.6*(1-k);col.scale.set(1-k*.7,1,1-k*.7)});
  lightAt(tp,WHITE,7);burst(tp,VOLT,14,6,.12);puff(tp,WHITE,{n:8,spd:4,life:.3,size:.12});
}

/* ---- a cage of three crystals slammed down round a hit creature ---- */
function cage(g){
  const grp=new THREE.Group(),r=g.r*.9+.25,H=(g.hy||.7)*2.2+.4,list=[];
  for(let k=0;k<3;k++){const piv=new THREE.Group(),m=crystalM(),c=new THREE.Mesh(A.prismG,m);piv.rotation.y=k*TAU/3;
    c.position.x=r;c.rotation.z=Math.atan2(r*.85,H);c.scale.set(.09,.001,.09);piv.add(c);grp.add(piv);list.push({c,m})}
  const spark=new THREE.Mesh(A.chipG,basic(VOLT));spark.scale.setScalar(1.4);grp.add(spark);
  let acc=0,gone=false;
  fx(grp,g.pos.clone().setY(0),8,(a,dt)=>{
    a.pos.copy(g.pos).setY(0);const rise=back(a.t/.14),fade=g.dead?0:Math.min(1,g.stun/.2),k=Math.min(rise,fade);
    list.forEach((q,i)=>{q.c.scale.set(.09,Math.max(.001,H*1.05*k),.09);q.m.emissiveIntensity=1.2+.4*Math.sin(a.t*20+i)});
    const an=a.t*11,y=H*.55*(.5+.5*Math.sin(a.t*7));spark.position.set(Math.cos(an)*r*.6,y,Math.sin(an)*r*.6);spark.visible=k>.5;
    acc+=dt;if(acc>.09&&k>.5){acc=0;const i=Math.random()*3|0,v=new V(),w=new V();
      list[i].c.getWorldPosition(v);list[(i+1)%3].c.getWorldPosition(w);v.y=w.y=H*rnd(.3,.6);arc(v,w,VOLT,.12,5)}
    if(a.t>.2&&fade<1&&!gone){gone=true;const c=g.pos.clone().setY(H*.45);burst(c,PALE,12,4,.11);puff(c,EMBER,{n:6,spd:2,up:1,life:.4,size:.09});sfx('ice')}
    if(a.t>.2&&fade<=0)a.t=a.life;
  });
}

CAST[KEY]=function(o){
  assets();
  const c=countsOf(KEY),M=2.2,css='#ff9a5a',dir=o.dir.clone().setY(0).normalize(),side=new V(-dir.z,0,dir.x);
  const base=P.pos.clone().setY(0),hit=new Set(),pts=[];
  for(let i=0;i<N;i++)pts.push(base.clone().addScaledVector(dir,START+i*GAP));
  // the fault's jagged course: the drop point, then each strike point with a kink between
  const dropAt=base.clone().addScaledVector(dir,DROP),path=[dropAt],times=[WIND-.02];
  for(let i=0;i<N;i++){const prev=path[path.length-1],tp=times[times.length-1],tgt=pts[i].clone().addScaledVector(side,rnd(-.12,.12)),T=WIND+i*STEP;
    for(const f of [.4,.72]){path.push(prev.clone().lerp(tgt,f).addScaledVector(side,(f<.5?1:-1)*rnd(.12,.26)));times.push(tp+(T-tp)*f)}
    path.push(tgt);times.push(T)}
  const root=new THREE.Group(),segs=fault(path,times,root),cls=[];
  let skyDone=false,boomAt=[];
  // one controller area owns the fault, the clusters, the arcs between them and the finale
  const LIFE=T_SKY+CHAIN*N+2.4;let arcAcc=0;
  area({pos:new V(),r:0,life:LIFE,every:99,obj:root,onUpdate:(a,dt)=>{
    const T=a.t;updFault(segs,T,dt);
    for(const cl of cls)if(cl.grp.visible)updCluster(cl,dt);
    // crackling fence: arcs hop between the tips of standing neighbours
    arcAcc+=dt;if(arcAcc>.07&&cls.length>1&&!skyDone){arcAcc=0;
      for(let j=1;j<cls.length;j++)if(Math.random()<.45&&cls[j].t>.12)arc(topOf(cls[j-1]),topOf(cls[j]),Math.random()<.5?VOLT:ICE,.25,7)}
    if(!skyDone&&T>=T_SKY&&cls.length===N){skyDone=true;const far=cls[N-1],tp=topOf(far);
      arc(tp.clone().add(new V(rnd(-.6,.6),9,rnd(-.6,.6))),tp,VOLT,.5,10);arc(tp.clone().add(new V(rnd(-.6,.6),9,rnd(-.6,.6))),tp,WHITE,.4,10);
      for(let f=0;f<3;f++)arc(tp.clone().add(new V(rnd(-1.4,1.4),rnd(3,5),rnd(-1.4,1.4))),tp.clone().add(new V(0,rnd(1,2),0)),VOLT,.3,6);
      skyBolt(tp);sfx('lightning');sfx('boom');B.shake=Math.max(B.shake,.3);
      for(let j=N-1;j>=0;j--)boomAt[j]=T_SKY+.06+(N-1-j)*CHAIN}
    if(skyDone)for(let j=N-1;j>=0;j--){if(boomAt[j]!==null&&T>=boomAt[j]){boomAt[j]=null;const cl=cls[j];
      if(j<N-1){arc(topOf(cls[j+1]).setY(.9),topOf(cl),WHITE,.25,6)}detonate(cl,j===N-1);
      // flare the fault around this cluster as the charge runs past
      for(const q of segs)if(q.flare===undefined&&q.a.distanceTo(cl.pt)<GAP*.95)q.flare=T}}
    if(skyDone&&boomAt[0]===null)for(const q of segs)if(q.flare===undefined)q.flare=T;
    if(T>=a.life-.02)for(const cl of cls)root.remove(cl.grp);
  }});
  sfx('windup');
  seed(o,dropAt);
  for(let i=0;i<N;i++)later(WIND+i*STEP,()=>{
    cls.push(cluster(i,pts[i],root));
    if(i%2===0)sfx('ice');else sfx('zap');
    for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pts[i])<1.3+g.r*.5){hit.add(g);applyFX(g,13*M,c,css);cage(g)}
  });
  // hold the turn until the shatter has run back to the wizard, so the finale plays before the enemies move
  later(T_SKY+CHAIN*N+.1,()=>{});
};
})();
