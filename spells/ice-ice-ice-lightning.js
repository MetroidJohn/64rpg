// Crystal Current (Ice + Ice + Ice + Lightning)
// Look: a resonating quartz line, a crystal oscillator. Above the staff a clear six-sided crystal,
// pointed at both ends, grows out of a seed while a bead of current runs up and down inside it and
// thin hexagonal rings of resonance pulse off it. It dives into the ground ahead, and the current
// runs out along a trail of frosted honeycomb tiles that light up gold under it. At every strike
// point a tall, clear, double-pointed quartz column (deep blue at the root, white at the tip, a
// filament inside) bursts up, alternating left and right of the aim line and growing taller toward
// the far end. When the current reaches a column it climbs the filament, the column rings: it
// shivers and sends hexagonal ripples out across the ground. A hit creature is ringed by six small
// quartz points that grow up round it, with a slowly turning hexagon halo of crystals over its head
// while it is stunned; when it breaks free the halo drops and the points chip away. After the last
// column the whole line resonates: the current swings back toward the wizard and out again, every
// column flashing as it passes, then all the columns ring together and burst at once into a cloud
// of glittering hex flakes that float slowly upward and twinkle out, leaving the honeycomb tiles to
// frost over and fade.
// Gameplay matches the shared engine's spike line: 8 points 1.3 apart starting 1.8 ahead, each hits
// a creature once within 1.3 + half its radius, 13 x 2.2 damage, slow 5 s, stun 0.8 s (applyFX
// with ice 3, lightning 1). Timing tweak only: a 0.4 s wind-up + 0.1 s dive, points 0.09 s apart
// (was 0.07 s). The resonance finale is visual only and runs off the spell's own clock, so it does
// not hold up the enemy turn.
(function(){
const KEY='ice+ice+ice+lightning';
const ICE=0x8fe3ff,PALE=0xeafcff,DEEP=0x2f6fb8,ABYSS=0x1d4a8c,GOLD=0xffe98a,VOLT=0xfff27a,WHITE=0xffffff,
  DIM=0x5a86b8,FROST=0xd6f2ff;
const WIND=.4,DIVE=.1,STEP=.09,N=8,START=1.8,GAP=1.3;
const T0=WIND+DIVE,TEND=T0+(N-1)*STEP;          // first and last strike, from the cast
const SWING=.36,RES=TEND+.2,BURST=RES+2*SWING+.12; // resonance swings back and out, then all burst
const LIFE=BURST+2.4;
const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-Math.pow(1-clamp(x),3);
const back=x=>{x=clamp(x);const s=2;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2)};

// double-terminated hexagonal quartz, root at y=0, height h, vertex coloured root to tip
function quartzGeo(r,h,tipB,tipT){
  const pts=[new THREE.Vector2(0,-tipB),new THREE.Vector2(r,0),new THREE.Vector2(r*.92,h),new THREE.Vector2(0,h+tipT)];
  const g=flat(new THREE.LatheGeometry(pts,6)),p=g.attributes.position,col=[];
  const lo=new THREE.Color(ABYSS),mid=new THREE.Color(ICE),hi=new THREE.Color(WHITE),c=new THREE.Color(),H=h+tipT;
  for(let i=0;i<p.count;i++){const y=clamp(p.getY(i)/H);c.copy(y<.55?lo.clone().lerp(mid,y/.55):mid.clone().lerp(hi,(y-.55)/.45));col.push(c.r,c.g,c.b)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  return g;
}
let A=null;
function assets(){
  if(A)return A;
  // honeycomb tile strip: frosted hexagon cells with bright edges
  const combT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);
    const R=8,w=Math.sqrt(3)*R;
    const hex=(cx,cy)=>{x.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6;x[i?'lineTo':'moveTo'](cx+Math.cos(a)*R,cy+Math.sin(a)*R)}x.closePath()};
    for(let row=-1;row<6;row++)for(let col=-1;col<6;col++){const cx=col*w+(row%2?w/2:0),cy=row*R*1.5;
      const dx=(cx-s/2)/(s/2);if(Math.abs(dx)>.9)continue;
      hex(cx,cy);x.fillStyle=`rgba(225,248,255,${.55-.35*Math.abs(dx)})`;x.fill();
      x.strokeStyle='rgba(255,255,255,1)';x.lineWidth=1.5;x.stroke()}});
  // soft hex flake for the glitter cloud
  A={combT,
    col:[0,1,2,3,4,5,6,7].map(i=>quartzGeo(.34,1.0+i*.17,.35,.55)),
    fil:new THREE.CylinderGeometry(.05,.05,1,4).translate(0,.5,0),
    seed:quartzGeo(.16,.45,.18,.24),
    small:quartzGeo(.1,.32,.08,.18),
    tiny:quartzGeo(.06,.12,.06,.1),
    hexRing:new THREE.RingGeometry(.9,1,6).rotateX(-Math.PI/2),
    hexBand:new THREE.RingGeometry(.82,1,6,1),
    bead:new THREE.OctahedronGeometry(.11,0),
    flake:new THREE.CircleGeometry(.15,6),
    planeG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    iceM:()=>new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,emissive:0x10284a,transparent:true,opacity:.78}),
  };
  return A;
}
const yawOf=d=>Math.atan2(d.x,d.z);

/* one runner: everything hangs under a root group that is the area's obj, so victory cleans it up */
function runner(){
  const root=new THREE.Group(),jobs=[];let T=0;
  const add=(start,dur,fn,obj)=>{const j={start,dur,fn,obj,on:false};jobs.push(j);return j};
  area({pos:new V(0,0,0),r:0,life:LIFE,every:99,obj:root,onUpdate:(a,dt)=>{T=a.t;
    for(const j of jobs){if(j.dead||T<j.start)continue;
      if(!j.on){j.on=true;if(j.obj)root.add(j.obj)}
      const lt=Math.min(T-j.start,j.dur);if(j.fn(lt,dt)===false||lt>=j.dur){j.dead=true;if(j.obj)root.remove(j.obj)}}}});
  return {root,add,now:()=>T};
}

/* a hexagonal ripple running out across the ground (or around a crystal) */
function ripple(R,at,start,size,col,dur=.5){
  const m=new THREE.Mesh(A.hexRing,basic(col,{transparent:true,depthWrite:false,opacity:.9,side:THREE.DoubleSide}));
  m.position.copy(at);m.rotation.y=rnd(0,1);m.scale.setScalar(.01);
  R.add(start,dur,(t)=>{const k=t/dur;m.scale.setScalar(.2+size*ease(k));m.material.opacity=.9*(1-k)},m);
}

CAST[KEY]=function(o){
  assets();
  const C=countsOf(KEY),M=2.2,DMG=13*M,base=P.pos.clone().setY(0),d=o.dir.clone().setY(0).normalize(),hit=new Set();
  const yaw=yawOf(d),perp=new V(d.z,0,-d.x);
  const pts=[];for(let i=0;i<N;i++)pts.push(base.clone().addScaledVector(d,START+i*GAP));
  const R=runner();

  /* ---------- wind-up: the oscillator crystal over the staff ---------- */
  const top=P.pos.clone().addScaledVector(d,.25).setY(2.8),dive=pts[0].clone().setY(0);
  const sg=new THREE.Group(),sc=new THREE.Mesh(A.seed,A.iceM());sc.position.y=-.33;sg.add(sc);
  const sb=new THREE.Mesh(A.bead,basic(GOLD));sb.scale.setScalar(.6);sg.add(sb);
  const sglow=new THREE.Mesh(A.seed,basic(ICE,{...add,opacity:.25}));sglow.position.y=-.33;sglow.scale.setScalar(1.35);sg.add(sglow);
  sg.position.copy(top);sg.scale.setScalar(.05);
  let rAcc=0;
  R.add(0,T0+.02,(t,dt)=>{
    const g=Math.min(1,.15+ease(t/.28)*.85);sg.scale.setScalar(g*1.3);sg.rotation.y+=dt*2.2;
    sb.position.y=-.2+.55*(.5+.5*Math.sin(t*34));sb.material.color.setHex(Math.sin(t*34)>0?WHITE:GOLD);
    if(t<WIND){rAcc+=dt;if(rAcc>.11){rAcc=0;ripple(R,sg.position.clone(),R.now(),.9,ICE,.35)}
      if(Math.random()<.35)puff(sg.position.clone().add(new V(rnd(-.25,.25),rnd(-.3,.3),rnd(-.25,.25))),Math.random()<.5?PALE:VOLT,{n:1,spd:.3,life:.3,size:.04})}
    else{const k=clamp((t-WIND)/DIVE);sg.position.lerpVectors(top,dive,k*k);sg.rotation.x=-Math.PI*.5*k;}
  },sg);
  sfx('ice');later(.14,()=>sfx('shine'));later(.28,()=>sfx('ice'));

  /* ---------- the columns, honeycomb trail and the travelling current ---------- */
  const cols=[];
  pts.forEach((pt,i)=>{
    const ts=T0+i*STEP,side=i%2?1:-1,cp=pt.clone().addScaledVector(perp,side*.38);
    // honeycomb tile under this stretch of the path
    const tile=new THREE.Mesh(A.planeG,basic(GOLD,{map:A.combT,transparent:true,depthWrite:false,opacity:0}));
    tile.rotation.y=yaw;tile.scale.set(1.9,1,GAP*1.04);tile.position.copy(pt).setY(.02+i*.001);
    const gold=new THREE.Color(GOLD),frost=new THREE.Color(FROST);
    R.add(ts-STEP*.6,LIFE,(t)=>{const T=R.now();
      tile.material.opacity=Math.min(.9,t*8)*clamp((LIFE-.1-T)/1.2);
      const lit=Math.max(clamp(1-(t-STEP)/.5),c.flash*.8);tile.material.color.copy(frost).lerp(gold,lit)},tile);
    // the quartz column, filament inside
    const grp=new THREE.Group();grp.position.copy(cp);grp.rotation.set(rnd(-.12,.12),rnd(0,1),side*.16+rnd(-.05,.05));
    const q=new THREE.Mesh(A.col[i],A.iceM()),h=1.0+i*.17;
    const fil=new THREE.Mesh(A.fil,basic(DIM));fil.scale.set(1,h+.2,1);fil.position.y=-.1;
    const glow=new THREE.Mesh(A.col[i],basic(ICE,{...add,opacity:0}));glow.scale.set(1.25,1.04,1.25);
    grp.add(fil,q,glow);
    const c={grp,q,fil,glow,flash:0,ring:0,h,top:cp.clone().setY(h+.4)};cols.push(c);
    const dim=new THREE.Color(DIM),gc=new THREE.Color(GOLD),wc=new THREE.Color(WHITE);
    let shattered=false;
    R.add(ts,BURST-ts+.02,(t,dt)=>{
      const k=back(t/.2);grp.position.y=-(h+.6)*(1-k);
      // the current climbs the filament on arrival
      const climb=clamp((t-.03)/.12),hot=Math.max(c.flash,climb<1?climb:clamp(1-(t-.15)/.6));
      fil.material.color.copy(dim).lerp(hot>.7?wc:gc,clamp(hot*1.4));
      glow.material.opacity=.45*hot;
      c.flash=Math.max(0,c.flash-dt*3);
      c.ring=Math.max(0,c.ring-dt*2.2);
      const sh=Math.sin(t*95)*.05*c.ring;q.scale.set(1+sh,1,1-sh);glow.scale.set(1.25+sh,1.04,1.25-sh);
      if(hot>.3&&Math.random()<.15)puff(c.top.clone().add(new V(rnd(-.2,.2),rnd(-.3,.1),rnd(-.2,.2))),VOLT,{n:1,spd:.4,life:.25,size:.04});
    },grp);
    later(ts,()=>{
      c.ring=1;c.flash=1;
      ripple(R,pt.clone().setY(.05),R.now(),1.6,ICE,.55);ripple(R,cp.clone().setY(.06),R.now()+.08,1.1,PALE,.45);
      burst(cp.clone().setY(.3),PALE,8,3.2,.1);puff(cp.clone().setY(.2),FROST,{n:3,spd:.6,up:.8,life:.6,size:.16});
      lightAt(cp,ICE,3+i*.3);if(i===0)B.shake=Math.max(B.shake,.18);
      if(i%2===0)sfx('ice');if(i%3===1)sfx('zap');
      for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pt)<1.3+g.r*.5){hit.add(g);applyFX(g,DMG,C,EL.ice.css);halo(R,g)}
    });
  });

  // the bead of current: runs out along the bases, then swings back and out again in the resonance
  const bead=new THREE.Group(),bc=new THREE.Mesh(A.bead,basic(WHITE)),bg=new THREE.Mesh(A.bead,basic(VOLT,{transparent:true,opacity:.55,depthWrite:false}));
  bg.scale.setScalar(2.2);bead.add(bc,bg);
  const bases=pts.map((p,i)=>p.clone().addScaledVector(perp,(i%2?1:-1)*.38).setY(.25));
  const along=u=>{u=Math.max(0,Math.min(N-1,u));const a=Math.floor(u),b=Math.min(N-1,a+1),f=u-a;
    const p=bases[a].clone().lerp(bases[b],f);p.y+=Math.sin(f*Math.PI)*.35;return p};
  let lastIdx=-1;
  R.add(T0,BURST-T0,(t,dt)=>{const T=R.now();let u;
    if(T<=TEND)u=(T-T0)/STEP;
    else if(T<RES)u=N-1;
    else if(T<RES+SWING)u=(N-1)*(1-ease((T-RES)/SWING));
    else u=(N-1)*ease((T-RES-SWING)/SWING);
    bead.position.copy(along(u));bead.rotation.y+=dt*12;bg.scale.setScalar(2.2+Math.sin(T*60)*.4);
    const idx=Math.round(u);if(T>RES&&idx!==lastIdx&&cols[idx]){cols[idx].flash=1;cols[idx].ring=Math.max(cols[idx].ring,.6);
      zap(bead.position.clone(),cols[idx].top.clone(),VOLT,.15)}
    lastIdx=idx;
    puff(bead.position,Math.random()<.5?VOLT:PALE,{n:1,spd:.3,life:.25,size:.05});
  },bead);
  R.add(RES,.01,()=>{sfx('shine')});R.add(RES+SWING,.01,()=>{sfx('shine')});

  /* ---------- finale: every column rings at once and bursts into floating hex glitter ---------- */
  R.add(BURST,.01,()=>{
    sfx('discover');
    B.shake=Math.max(B.shake,.12);lightAt(pts[N>>1],PALE,6);
    cols.forEach((c,i)=>{
      const p=c.grp.position.clone(),mid=p.clone().setY(c.h*.5+.2);
      ripple(R,p.clone().setY(.05),R.now(),2.2,PALE,.7);
      burst(mid,ICE,8,2.6,.1);
      for(let j=0;j<10;j++){
        const f=new THREE.Mesh(A.flake,basic(j%3===0?GOLD:j%2?PALE:ICE,{transparent:true,depthWrite:false,side:THREE.DoubleSide}));
        const st=p.clone().add(new V(rnd(-.3,.3),rnd(.2,c.h+.3),rnd(-.3,.3))),v=new V(rnd(-.7,.7),rnd(.4,1.1),rnd(-.7,.7)),sp=rnd(3,8),dur=rnd(1.4,2.2);
        f.position.copy(st);f.rotation.set(rnd(0,3),rnd(0,3),0);f.scale.setScalar(rnd(.8,1.4));
        R.add(R.now(),dur,(t,dt)=>{f.position.addScaledVector(v,dt);v.multiplyScalar(1-dt*1.2);v.y+=dt*.25;
          f.rotation.y+=sp*dt;f.rotation.x+=sp*.6*dt;
          const tw=.5+.5*Math.sin(t*20+j);f.material.opacity=clamp((dur-t)/.6)*(.55+.45*tw)},f);
      }
    });
    sfx('crumble');
  });
};

/* ---------- hit: a ring of quartz points and a hexagon halo of crystals over the head ---------- */
function halo(R,g){
  if(g._crystalHalo)return;g._crystalHalo=1;
  const grp=new THREE.Group(),ring=[],rr=g.r+.2;
  for(let j=0;j<6;j++){const a=j*TAU/6,m=new THREE.Mesh(A.small,A.iceM());
    m.position.set(Math.cos(a)*rr,0,Math.sin(a)*rr);m.rotation.set(Math.sin(a)*.45,0,-Math.cos(a)*.45);m.scale.setScalar(.01);grp.add(m);ring.push(m)}
  const crown=new THREE.Group(),band=new THREE.Mesh(A.hexBand,basic(ICE,{transparent:true,opacity:.7,depthWrite:false,side:THREE.DoubleSide}));
  band.rotation.x=-Math.PI/2;band.scale.setScalar(.45);crown.add(band);
  for(let j=0;j<6;j++){const a=j*TAU/6+Math.PI/6,m=new THREE.Mesh(A.tiny,basic(j%2?GOLD:PALE));m.position.set(Math.cos(a)*.42,0,Math.sin(a)*.42);crown.add(m)}
  grp.add(crown);
  let free=-1,cy=0;const top=()=>(g.hy||.7)+(g.T&&g.T.ranged?.75:.65);
  R.add(R.now(),3.6,(t,dt)=>{
    grp.position.copy(g.pos);
    if(free<0&&(t>.5&&(g.dead||g.stun<=0)||t>3.4)){free=t;sfx('crumble');burst(gpos(g),PALE,12,3,.1)}
    const f=free<0?0:clamp((t-free)/.45);
    ring.forEach((m,j)=>{m.scale.setScalar(Math.max(.01,ease((t-j*.03)/.18)*(1-f)));m.position.y=-.25*f});
    if(cy===0)cy=top();
    crown.rotation.y+=dt*1.6;crown.position.y=free<0?cy+Math.sin(t*3)*.06:cy-cy*f*f;
    crown.scale.setScalar(Math.min(1,t*6)*(1-f*.6));band.material.opacity=.7*(1-f);
    if(free<0&&Math.random()<.08)puff(grp.position.clone().setY(cy),VOLT,{n:1,spd:.3,life:.25,size:.04});
    if(free>=0&&t-free>.47){g._crystalHalo=0;return false}
  },grp);
}
})();
