// Crackling Frost (Ice + Lightning + Wind)
// Wind-up: a little snow devil of pale green wind ribbons whirls round the staff gem, flecked with
// static, while a six-armed frost star etches itself into the ground ahead and sparks hop from the
// gem down into it.
// Travel: the star bursts and three low gusts skim out in a fan, each a stack of curved wind blades
// dragging snow. Behind every gust a feathery hoarfrost fern draws itself across the grass, and
// along it little frost trees snap up: thin hex crystal spines with barbed, fern-like fronds, each
// crowned by a spark. As soon as two trees stand they start crackling: arcs of static jump from tip
// to tip along each fern and across between the three, the crystals flickering yellow with every
// arc.
// Impact: a creature that is reached gets struck by an arc from the nearest tree, and a bristling
// coat of hoarfrost feathers freezes onto it. Static keeps snapping between the feathers while it is
// stunned, they glitter while it stays slowed, and when the slow wears off the wind tears them away.
// Linger: the field of trees buzzes for a moment, then a wide gust rolls out from behind the wizard.
// As it passes each tree, the tree pops with a last spark and shatters into glittering shards that
// are blown forward, and the ferns fade away behind it.
// Gameplay is unchanged from the shared engine (erupting spires): 3 lines fanned 0.38 rad apart,
// 7 points each 1.3 apart starting 1.8 ahead; each creature is hit once within 1.3 + half its
// radius for 13 x 1.6 damage with slow 3 s and stun 0.3 s (applyFX with ice, lightning, wind).
// Timing tweak only: a 0.35 s wind-up, and points are reached 0.09 s apart (was 0.07 s).
(function(){
const KEY='ice+lightning+wind';
const ICE=0x9fe8ff,PALE=0xeafcff,DEEP=0x2f6fae,WINDC=0xb8ffc8,BOLT=0xffe14d,CHARGE=0xd8ff7a,CSS='#d8ff7a';
const WIND=.35,STEP=.09,N=7,START=1.8,GAP=1.3,SPREAD=.38,LINES=3;
const END=START+(N-1)*GAP,FERN0=START-.7,SPEED=GAP/STEP;
const HOLD=.75,GUSTV=11;   // trees buzz HOLD s after the last one rises, then the clearing gust rolls out
let A=null;
function assets(){
  if(A)return A;
  // one tiling segment of hoarfrost fern: a zigzag vein with barbed fronds swept toward the tip (up)
  const fernT=()=>tex(64,(x,s)=>{x.clearRect(0,0,s,s);
    const vein=[];for(let i=0;i<=8;i++)vein.push([32+(i%8?rnd(-4,4):0),s-i*8]);
    const line=(pts,w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.stroke()};
    // soft frost glow under the vein
    const g=x.createLinearGradient(0,0,s,0);g.addColorStop(0,'rgba(160,225,255,0)');g.addColorStop(.5,'rgba(190,240,255,.35)');g.addColorStop(1,'rgba(160,225,255,0)');
    x.fillStyle=g;x.fillRect(0,0,s,s);
    for(let i=1;i<8;i++){const [vx,vy]=vein[i];
      for(const sd of [-1,1]){if(Math.random()<.15)continue;
        const len=rnd(14,26),ang=rnd(.55,.95);
        const ex=vx+sd*Math.sin(ang)*len,ey=vy-Math.cos(ang)*len;
        const mid=[vx+sd*Math.sin(ang)*len*.5+rnd(-1.5,1.5),vy-Math.cos(ang)*len*.5];
        line([[vx,vy],mid,[ex,ey]],2,'rgba(200,245,255,.95)');
        // sub-barbs off each frond
        for(const q of [.35,.65]){const bx=vx+(ex-vx)*q,by=vy+(ey-vy)*q,bl=len*.32;
          line([[bx,by],[bx+sd*bl*.25,by-bl]],1,'rgba(235,252,255,.9)');
          line([[bx,by],[bx+sd*bl,by-bl*.15]],1,'rgba(235,252,255,.8)')}
        x.fillStyle='rgba(255,255,255,.95)';x.fillRect(ex-1,ey-1,2,2)}}
    line(vein,3,'rgba(240,253,255,1)');
    x.fillStyle='rgba(255,250,190,.9)';for(let i=0;i<5;i++)x.fillRect(rnd(20,44)|0,rnd(0,64)|0,1,1)});
  // six-armed frost star (wind-up mark)
  const starT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    const g=x.createRadialGradient(0,0,1,0,0,30);g.addColorStop(0,'rgba(230,250,255,.9)');g.addColorStop(.35,'rgba(160,230,255,.35)');g.addColorStop(1,'rgba(160,230,255,0)');
    x.fillStyle=g;x.fillRect(-32,-32,64,64);
    x.strokeStyle='rgba(240,253,255,1)';x.lineCap='round';
    for(let i=0;i<6;i++){x.lineWidth=3;x.beginPath();x.moveTo(0,0);x.lineTo(0,-29);x.stroke();x.lineWidth=2;
      for(const [y,l] of [[-10,8],[-18,7],[-25,4]]){x.beginPath();x.moveTo(-l,y-l*.8);x.lineTo(0,y);x.lineTo(l,y-l*.8);x.stroke()}
      x.rotate(TAU/6)}
    x.strokeStyle='rgba(255,240,140,.9)';x.lineWidth=1;x.beginPath();for(let i=0;i<=6;i++){const a=i*TAU/6+Math.PI/6;x[i?'lineTo':'moveTo'](Math.cos(a)*9,Math.sin(a)*9)}x.stroke()});
  const glintT=tex(32,(x,s)=>{const g=x.createRadialGradient(16,16,0,16,16,15);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s);
    x.fillStyle='rgba(255,255,255,1)';x.fillRect(15,1,2,30);x.fillRect(1,15,30,2)});
  const ice=(o={})=>new THREE.MeshLambertMaterial({color:ICE,emissive:0x1d4f80,transparent:true,opacity:.95,...o});
  A={fernTs:[fernT(),fernT(),fernT()],starT,glintT,ice,
    spineG:flat(new THREE.CylinderGeometry(.015,.065,1,6).translate(0,.5,0)),
    barbG:flat(new THREE.ConeGeometry(.04,1,4).translate(0,.5,0)),
    tipG:new THREE.OctahedronGeometry(.07,0),
    shardG:flat(new THREE.TetrahedronGeometry(.09,0)),
    bladeG:new THREE.TorusGeometry(1,.035,3,14,2.1),
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    fernG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,0,-.5)};
  A.fernTs.forEach(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping});
  return A;
}
const glow=(c,op)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
function fx(obj,pos,life,upd){return area({pos:pos.clone(),obj,life,onUpdate:(a,dt)=>upd(a,dt,Math.min(1,a.t/a.life))})}
function glint(pos,o={}){
  const {life=.5,size=.5,col=PALE,vel=new V()}=o;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:assets().glintT,color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  s.scale.setScalar(size);
  return fx(s,pos,life,(a,dt,k)=>{a.pos.addScaledVector(vel,dt);s.scale.setScalar(size*(1-k*.6));s.material.opacity=1-k;s.material.rotation+=dt*4});
}
// a fern-shaped frost frond: a thin hex spine with pairs of barbs angled up toward the tip
function frond(h,mat,tipMat){
  const R=assets(),g=new THREE.Group();
  const sp=new THREE.Mesh(R.spineG,mat);sp.scale.set(1,h,1);g.add(sp);
  const n=3;for(let i=0;i<n;i++){const y=h*(.3+i*.22),l=h*(.42-i*.09);
    for(const sd of [-1,1]){const b=new THREE.Mesh(R.barbG,mat);b.position.y=y;b.scale.set(1,l,1);b.rotation.z=sd*rnd(.75,1);b.rotation.y=rnd(-.3,.3);g.add(b)}}
  const tip=new THREE.Mesh(R.tipG,tipMat);tip.position.y=h+.03;tip.scale.set(.8,1.6,.8);g.add(tip);
  g.userData.tip=tip;g.userData.h=h;
  return g;
}
// a cluster of three fronds fanned out from one root, rotated so their fronds face the camera side
function frostTree(i){
  const R=assets(),grp=new THREE.Group(),mat=R.ice(),pale=R.ice({color:PALE,emissive:0x3a7fae}),tipMat=glow(BOLT,.9);
  const H=1.05+i*.07,fr=[];
  [[0,1,mat],[-1,.72,pale],[1,.66,mat]].forEach(([s,hk,m],j)=>{const f=frond(H*hk*rnd(.9,1.1),m,tipMat);
    f.rotation.set(rnd(-.1,.1),rnd(0,TAU),s*rnd(.32,.48));grp.add(f);fr.push(f)});
  // little frost stubs around the root
  for(let k=0;k<4;k++){const b=new THREE.Mesh(R.barbG,pale);const a=k*TAU/4+rnd(-.4,.4);b.position.set(Math.cos(a)*.1,0,Math.sin(a)*.1);
    b.scale.set(1.3,rnd(.18,.3),1.3);b.rotation.set(Math.sin(a)*.9,0,-Math.cos(a)*.9);grp.add(b)}
  return {grp,fr,mats:[mat,pale],tipMat,H};
}

CAST[KEY]=function(o){
  const R=assets(),dir=o.dir.clone().setY(0).normalize(),base=P.pos.clone().setY(0),c=countsOf(KEY),M=1.6;
  const dirs=[];for(let L=0;L<LINES;L++)dirs.push(dir.clone().applyAxisAngle(new V(0,1,0),(L-(LINES-1)/2)*SPREAD));
  const gemAt=()=>{const v=new V();if(typeof gem!=='undefined'){gem.getWorldPosition(v);return v}return o.at.clone()};
  const starAt=base.clone().addScaledVector(dir,FERN0+.25).setY(.05);
  const trees=dirs.map(()=>[]),hit=new Set(),field={gustT:-1,done:false};
  sfx('windup');sfx('wind');

  /* 1. wind-up: a snow devil of wind ribbons round the gem, a frost star etches into the ground */
  const devil=new THREE.Group();
  for(let k=0;k<3;k++){const b=new THREE.Mesh(R.bladeG,glow(k===1?PALE:WINDC,.7));b.rotation.set(Math.PI/2+rnd(-.3,.3),0,k*TAU/3);b.scale.setScalar(.22+k*.07);b.position.y=k*.09-.08;devil.add(b)}
  fx(devil,gemAt(),WIND+.05,(a,dt,k)=>{a.pos.copy(gemAt());devil.rotation.y+=dt*22;devil.children.forEach((b,j)=>{b.rotation.z+=dt*(9+j*3);b.material.opacity=.75*(1-Math.max(0,k-.85)/.15)});
    devil.scale.setScalar(.6+k*.8);
    if(Math.random()<dt*40)puff(a.pos.clone().add(new V(rnd(-.3,.3),rnd(-.2,.3),rnd(-.3,.3))),Math.random()<.5?PALE:WINDC,{n:1,spd:.8,life:.3,size:.05})});
  const star=new THREE.Mesh(R.decalG,new THREE.MeshBasicMaterial({map:R.starT,color:ICE,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  star.rotation.y=Math.atan2(dir.x,dir.z);
  fx(star,starAt,WIND+.4,(a,dt)=>{const t=a.t;
    if(t<WIND){const k=t/WIND;star.scale.setScalar(.3+2.1*(1-Math.pow(1-k,2)));star.material.opacity=.5+.5*Math.abs(Math.sin(t*30));star.rotation.y+=dt*1.5}
    else{const q=(t-WIND)/.4;star.scale.setScalar(2.4+1.6*q);star.material.opacity=Math.max(0,1-q)}});
  for(let k=0;k<3;k++)later(WIND*(.25+k*.25),()=>{zap(gemAt(),starAt.clone().add(new V(rnd(-.4,.4),.05,rnd(-.4,.4))),k%2?CHARGE:BOLT,.14);sfx('zap')});
  later(WIND*.5,()=>sfx('ice'));

  /* 2. release: three gusts skim out in a fan and draw a hoarfrost fern behind them */
  later(WIND,()=>{
    sfx('whoosh');sfx('ice');lightAt(starAt,ICE,2.5);B.shake=Math.max(B.shake,.08);
    puff(starAt.clone().setY(.2),PALE,{n:12,spd:2.5,up:.6,life:.4,size:.08});
    dirs.forEach((d,L)=>{gust(base,d,L);fern(base,d,L,field)});
  });
  for(let i=0;i<N;i++)later(WIND+i*STEP,()=>{
    if(i%2===0)sfx('ice');if(i%3===1)sfx('zap');
    dirs.forEach((d,L)=>{
      const pt=base.clone().addScaledVector(d,START+i*GAP).setY(0);
      const t=raise(pt,i,L,field);trees[L].push(t);
      for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pt)<1.3+g.r*.5){hit.add(g);applyFX(g,13*M,c,CSS);
        zap(t.tipAt(),gpos(g),BOLT,.2);zap(t.tipAt(),gpos(g),PALE,.12);lightAt(g.pos,CHARGE,3);hoarfrost(g,d)}
    });
  });

  /* 3. the field crackles: arcs jump tip to tip along each fern and across between them */
  let acc=0;
  area({pos:base.clone(),life:WIND+(N-1)*STEP+HOLD+END/GUSTV+.2,onUpdate:(a,dt)=>{
    if(field.gustT>=0)return;acc+=dt;
    if(acc<.045)return;acc=0;
    const live=trees.map(l=>l.filter(t=>!t.gone&&t.up>.6));
    const pairs=[];
    live.forEach(l=>{for(let j=1;j<l.length;j++)pairs.push([l[j-1],l[j]])});
    for(let L=1;L<LINES;L++){const a0=live[L-1],a1=live[L],n=Math.min(a0.length,a1.length);for(let j=0;j<n;j++)if(Math.random()<.4)pairs.push([a0[j],a1[j]])}
    if(!pairs.length)return;
    const [p,q]=pairs[Math.random()*pairs.length|0];
    zap(p.tipAt(),q.tipAt(),Math.random()<.5?BOLT:CHARGE,.22);p.charge=q.charge=1;
    if(Math.random()<.25)sfx('zap');
  }});

  /* 4. the clearing gust rolls out from behind the wizard and shatters the trees */
  later(WIND+(N-1)*STEP+HOLD,()=>{field.gustT=0;sfx('wind');sfx('whoosh');clearingGust(base,dir,field)});
};

// a low gust: stacked curved wind blades skimming along one fern line, trailing snow
function gust(base,d,L){
  const R=assets(),g=new THREE.Group();
  [[.12,.75,WINDC],[.38,.6,PALE],[.66,.45,WINDC]].forEach(([y,s,col])=>{const b=new THREE.Mesh(R.bladeG,glow(col,.75));
    b.rotation.set(Math.PI/2,0,Math.PI/2-1.05);b.position.y=y;b.scale.setScalar(s);g.add(b)});
  g.rotation.y=Math.atan2(d.x,d.z);
  const run=(N-1)*STEP+.12,from=FERN0;
  fx(g,base.clone().addScaledVector(d,from),run,(a,dt,k)=>{
    a.pos.copy(base).addScaledVector(d,from+a.t*SPEED*1.08).setY(0);
    g.children.forEach((b,j)=>{b.material.opacity=.8*(1-Math.max(0,k-.8)/.2);b.position.y=[.12,.38,.66][j]+Math.sin(a.t*40+j)*.04});
    if(Math.random()<dt*60)puff(a.pos.clone().add(new V(rnd(-.4,.4),rnd(.1,.7),rnd(-.4,.4))),Math.random()<.6?PALE:WINDC,{n:1,spd:1.2,up:.6,life:.35,size:.06});
  });
}

// the hoarfrost fern: a tiling fern decal whose length follows the gust, faded behind the clearing gust
function fern(base,d,L,field){
  const R=assets(),t=R.fernTs[L],mat=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,color:0xffffff,opacity:.95});
  const m=new THREE.Mesh(R.fernG,mat),W=1.25;m.rotation.y=Math.atan2(-d.x,-d.z);
  const origin=base.clone().addScaledVector(d,FERN0).setY(.03+L*.002),total=END-FERN0+.6;
  let fade=-1;
  fx(m,origin,WIND+(N-1)*STEP+HOLD+END/GUSTV+1.6,(a,dt)=>{
    const len=Math.max(.05,Math.min(total,(a.t)*SPEED*1.08));
    m.scale.set(W,1,len);t.repeat.set(1,len/GAP);
    if(field.gustT>=0&&fade<0&&field.gustT*GUSTV>FERN0)fade=0;
    if(fade>=0){fade+=dt;mat.opacity=Math.max(0,.95*(1-fade/.9));if(fade>.9)a.life=a.t}
    else mat.opacity=.8+.15*Math.sin(a.t*25+L);
  });
}

// one frost tree snapping up at a spike point
function raise(pt,i,L,field){
  const R=assets(),T=frostTree(i),dist=START+i*GAP;
  T.grp.rotation.y=rnd(0,TAU);T.grp.scale.set(1,.01,1);
  const tr={up:0,charge:0,gone:false,tipAt:()=>{const v=new V();T.fr[0].userData.tip.getWorldPosition(v);return v}};
  puff(pt.clone().setY(.15),PALE,{n:6,spd:2,up:1.2,life:.35,size:.07,g:3});
  glint(pt.clone().setY(.3),{size:.9,life:.25,col:ICE});
  fx(T.grp,pt,30,(a,dt)=>{
    const t=a.t;
    if(!tr.gone){
      // snap up with an overshoot and a quiver
      const e=t<.07?t/.07*1.25:t<.15?1.25-.25*(t-.07)/.08:1;tr.up=Math.min(1,e);
      T.grp.scale.set(1,Math.max(.01,e),1);T.grp.rotation.z=t<.4?Math.sin(t*60)*.06*(1-t/.4):0;
      // charge flicker: crystals blush yellow-green each time an arc touches them
      tr.charge=Math.max(0,tr.charge-dt*6);const q=tr.charge;
      T.mats[0].emissive.setRGB(.11+.55*q,.31+.6*q,.5-.2*q);T.mats[1].emissive.setRGB(.23+.5*q,.5+.45*q,.68-.3*q);
      T.tipMat.opacity=.55+.45*Math.abs(Math.sin(t*(18+i)))+q*.4;T.fr[0].userData.tip.scale.setScalar(.8+q*.8);
      if(Math.random()<dt*2.5)puff(tr.tipAt(),Math.random()<.5?BOLT:PALE,{n:1,spd:.6,life:.25,size:.05});
      // the clearing gust reaches this tree: last spark, then shatter forward
      if(field.gustT>=0&&field.gustT*GUSTV>=dist-.2){tr.gone=true;shatter(T,pt,a.pos,i);a.life=a.t}
    }
  });
  return tr;
}

function shatter(T,pt,at,i){
  const R=assets(),fwd=at.clone().setY(0).sub(P.pos.clone().setY(0)).normalize();
  if(i%2===0)sfx('crumble');if(i%3===0)sfx('ice');
  const tip=new V();T.fr[0].userData.tip.getWorldPosition(tip);
  glint(tip,{size:1.1,life:.3,col:BOLT});zap(tip,pt.clone().setY(.05),CHARGE,.15);
  const n=7;for(let k=0;k<n;k++){
    const s=new THREE.Mesh(R.shardG,R.ice({color:k%3?ICE:PALE}));const y=rnd(.15,T.H);
    s.scale.set(rnd(.7,1.3),rnd(1.2,2.6),rnd(.7,1.3));s.rotation.set(rnd(0,3),rnd(0,3),rnd(0,3));
    const v=fwd.clone().multiplyScalar(rnd(3.5,6.5)).add(new V(rnd(-1.2,1.2),rnd(.8,2.4),rnd(-1.2,1.2)));
    const sp=new V(rnd(-14,14),rnd(-14,14),rnd(-14,14));
    fx(s,pt.clone().setY(y),rnd(.55,.85),(a,dt,k)=>{a.pos.addScaledVector(v,dt);v.y-=5*dt;v.multiplyScalar(1-dt*.8);if(a.pos.y<.05){a.pos.y=.05;v.y=Math.abs(v.y)*.3}
      s.rotation.x+=sp.x*dt;s.rotation.y+=sp.y*dt;s.rotation.z+=sp.z*dt;const q=k>.5?Math.max(.01,1-(k-.5)/.5):1;s.scale.setScalar(q*1.1)});
  }
  for(let k=0;k<4;k++)glint(pt.clone().add(new V(rnd(-.3,.3),rnd(.2,T.H),rnd(-.3,.3))),{size:.35,life:rnd(.4,.7),col:k%2?PALE:WINDC,vel:fwd.clone().multiplyScalar(rnd(2,4)).setY(.4)});
  puff(pt.clone().setY(.5),PALE,{n:8,spd:1.5,life:.45,size:.07});
}

// the clearing gust: a wide arc of wind blades rolling forward from behind the wizard
function clearingGust(base,dir,field){
  const R=assets(),g=new THREE.Group();
  for(let r=0;r<3;r++)for(let k=-1;k<=1;k++){const b=new THREE.Mesh(R.bladeG,glow(r===1?PALE:WINDC,.6));
    b.rotation.set(Math.PI/2,0,Math.PI/2-1.05+k*.9);b.scale.setScalar(2.4+r*.35);b.position.set(0,.18+r*.32,-2.4-r*.35);g.add(b)}
  g.rotation.y=Math.atan2(dir.x,dir.z);
  const life=END/GUSTV+.4;
  fx(g,base,life,(a,dt,k)=>{field.gustT=a.t;a.pos.copy(base).addScaledVector(dir,a.t*GUSTV).setY(0);
    g.children.forEach((b,j)=>{b.material.opacity=.65*(1-Math.max(0,k-.75)/.25)*(.7+.3*Math.sin(a.t*30+j))});
    if(Math.random()<dt*70){const s=dir.clone().applyAxisAngle(new V(0,1,0),rnd(-1.1,1.1));puff(a.pos.clone().addScaledVector(s,rnd(.6,2.6)).setY(rnd(.1,1)),Math.random()<.5?PALE:WINDC,{n:1,spd:1,life:.35,size:.07})}});
}

/* lingering: a bristling coat of hoarfrost feathers that crackles with static while the creature
   is stunned, glitters while it is slowed, then is torn off by the wind */
function hoarfrost(g,d){
  puff(gpos(g),PALE,{n:12,spd:2.6,life:.4,size:.08});burst(gpos(g),BOLT,8,3,.1);
  if(g._crackFrost)return;g._crackFrost=true;
  const R=assets(),grp=new THREE.Group(),rad=(g.r||.6)*.9+.1,hy=g.hy||.7,boss=g.T&&g.T.boss;
  const mat=R.ice({color:PALE,emissive:0x3a7fae}),tipMat=glow(CHARGE,.9),feathers=[];
  const n=boss?12:9;
  for(let k=0;k<n;k++){const f=frond(rnd(.35,.55)*(boss?1.6:1),mat,tipMat);
    const az=k/n*TAU+rnd(-.2,.2),el=rnd(-.4,.9);
    const piv=new THREE.Group();piv.position.set(Math.cos(az)*rad*Math.cos(el),hy+Math.sin(el)*rad*.8,Math.sin(az)*rad*Math.cos(el));
    piv.lookAt(piv.position.clone().multiplyScalar(2).setY(piv.position.y+(piv.position.y-hy)+.3));piv.rotateX(Math.PI/2);
    piv.add(f);piv.scale.setScalar(.01);grp.add(piv);feathers.push({piv,f,d:k*.015,v:null,sp:null})}
  let off=-1,acc=0;
  fx(grp,g.pos.clone().setY(0),30,(a,dt)=>{
    const t=a.t;
    if(off<0){a.pos.copy(g.pos).setY(0);
      feathers.forEach(F=>{const tt=Math.max(0,t-F.d),e=tt<.08?tt/.08*1.3:tt<.16?1.3-.3*(tt-.08)/.08:1;F.piv.scale.setScalar(Math.max(.01,e))});
      tipMat.opacity=g.stun>0?.6+.4*Math.abs(Math.sin(t*35)):.25+.2*Math.abs(Math.sin(t*6));
      acc+=dt;
      if(g.stun>0&&acc>.07){acc=0;const p=feathers[Math.random()*n|0],q=feathers[Math.random()*n|0];if(p!==q){const u=new V(),w=new V();p.f.userData.tip.getWorldPosition(u);q.f.userData.tip.getWorldPosition(w);zap(u,w,Math.random()<.5?BOLT:CHARGE,.1)}}
      else if(acc>.25){acc=0;const p=feathers[Math.random()*n|0],u=new V();p.f.userData.tip.getWorldPosition(u);glint(u,{size:.3,life:.3,col:PALE})}
      if(g.dead||g.slow<=0||t>12){off=0;sfx('whoosh');
        const w=d.clone().applyAxisAngle(new V(0,1,0),rnd(-.4,.4));
        feathers.forEach(F=>{F.v=w.clone().multiplyScalar(rnd(2.5,4.5)).add(new V(rnd(-.6,.6),rnd(.6,1.6),rnd(-.6,.6)));F.sp=new V(rnd(-8,8),rnd(-8,8),rnd(-8,8))});
        puff(gpos(g),WINDC,{n:8,spd:1.8,life:.4,size:.07})}
      return;
    }
    // torn away by the wind: feathers tumble off downwind and fade
    off+=dt;const q=Math.max(.01,1-off/.7);
    feathers.forEach(F=>{F.piv.position.addScaledVector(F.v,dt);F.v.y-=2*dt;F.piv.rotation.x+=F.sp.x*dt;F.piv.rotation.z+=F.sp.z*dt;F.piv.scale.setScalar(q)});
    if(off>=.7){a.life=a.t;g._crackFrost=false}
  });
}
})();
