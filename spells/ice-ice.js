// Glacier Spikes (ice + ice)
// The staff gem flares and drives a hexagonal frost sigil into the ground in front of the wizard.
// A glowing fault line tears forward from it, and six glacier clusters burst up along the line one
// after another, each taller than the last: a thick hex pillar flanked by tilted side shards,
// throwing up frozen rubble and a ring of snow mist. Any creature caught is sealed in a hex ice
// block for as long as it stays stunned, then the block bursts apart. The clusters crack white,
// collapse into tumbling chunks, and leave a frosted trail with cold mist drifting over it.
// Gameplay is unchanged: 6 spikes 1.5 apart starting 2 ahead, 16 damage each within 1.4,
// stun 1.6s, slow 3s, cost 24. The only change is a 0.22s wind-up before the first spike.
(function(){
const ICE=0x8fe3ff,PALE=0xe8fbff,DEEP=0x3f8fd0,ROCK=0x6f7f95,CSS='#bff0ff';
const WIND=.22,N=6,GAP=.08,STAND=1.4;
let A=null;
function assets(){
  if(A)return A;
  const sigilT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    x.strokeStyle='rgba(230,250,255,1)';x.lineWidth=2;
    const hex=r=>{x.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3+Math.PI/6;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}x.stroke()};
    hex(29);hex(22);x.lineWidth=1.5;
    for(let i=0;i<6;i++){x.beginPath();x.moveTo(0,-6);x.lineTo(0,-21);x.moveTo(0,-14);x.lineTo(-4,-18);x.moveTo(0,-14);x.lineTo(4,-18);x.stroke();
      x.fillStyle='rgba(180,235,255,1)';x.fillRect(-1.5,-27,3,3);x.rotate(Math.PI/3)}
    x.beginPath();x.arc(0,0,5,0,TAU);x.stroke()});
  const frostT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    const g=x.createRadialGradient(0,0,2,0,0,31);g.addColorStop(0,'rgba(225,248,255,.85)');g.addColorStop(.55,'rgba(150,210,245,.45)');g.addColorStop(1,'rgba(150,210,245,0)');
    x.fillStyle=g;x.beginPath();for(let i=0;i<=10;i++){const a=i*TAU/10,r=i%2?22:31;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}x.fill();
    x.strokeStyle='rgba(245,253,255,.8)';x.lineWidth=1;for(let i=0;i<9;i++){x.beginPath();x.moveTo(0,0);let px=0,py=0;for(let k=0;k<4;k++){px+=rnd(-4,4);py-=7;x.lineTo(px,py)}x.stroke();x.rotate(TAU/9)}});
  const mistT=tex(32,(x,s)=>{const g=x.createRadialGradient(16,16,1,16,16,15);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)});
  const crystal=(o={})=>new THREE.MeshLambertMaterial({color:ICE,emissive:0x245f8f,transparent:true,opacity:.93,...o});
  A={sigilT,frostT,mistT,crystal,
    prismG:flat(new THREE.CylinderGeometry(.34,.44,1,6).translate(0,.5,0)),
    tipG:flat(new THREE.ConeGeometry(.34,.7,6).translate(0,.35,0)),
    shardG:flat(new THREE.ConeGeometry(.17,1,5).translate(0,.5,0)),
    chunkG:flat(new THREE.TetrahedronGeometry(.16,0)),
    rubbleG:flat(new THREE.OctahedronGeometry(.08,0)),
    blockG:flat(new THREE.CylinderGeometry(1,1,1,6).translate(0,.5,0)),
    blockCapG:flat(new THREE.ConeGeometry(1,.35,6).translate(0,.175,0)),
    ringG:new THREE.RingGeometry(.8,1,6).rotateX(-Math.PI/2),
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
  return A;
}
const glowMat=(c,op)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
function fx(obj,pos,life,upd){return area({pos:pos.clone(),obj,life,onUpdate:(a,dt)=>upd(a,dt,Math.min(1,a.t/a.life))})}
function decal(map,pos,size,life,o={}){
  const {fadeIn=.15,hold=life-.5,col=0xffffff,add=false,spin=0}=o;
  const m=new THREE.Mesh(assets().decalG,new THREE.MeshBasicMaterial({map,color:col,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));
  m.rotation.y=Math.random()*TAU;m.scale.setScalar(.01);
  const ar=fx(m,pos,life,(a,dt)=>{const t=a.t;m.scale.setScalar(size*Math.min(1,t/fadeIn));m.rotation.y+=spin*dt;m.material.opacity=t>a.hold?Math.max(0,1-(t-a.hold)/(a.life-a.hold)):1});
  ar.hold=hold;return ar;
}
function mist(pos,o={}){
  const {life=1.6,size=.9,drift=new V(rnd(-.3,.3),.12,rnd(-.3,.3)),op=.45}=o;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:assets().mistT,color:0xdff6ff,transparent:true,depthWrite:false,opacity:0}));
  s.scale.setScalar(size*.5);
  return fx(s,pos,life*rnd(.8,1.2),(a,dt,k)=>{a.pos.addScaledVector(drift,dt);s.scale.setScalar(size*(.5+k*.9));s.material.opacity=op*Math.min(1,k*5)*(1-k)});
}
function groundRing(pos,o={}){
  const {grow=2.5,life=.4,col=PALE,r=.5}=o;
  const m=new THREE.Mesh(assets().ringG,glowMat(col,.85));m.rotation.y=Math.random()*TAU;
  return fx(m,pos.clone().setY(.06),life,(a,dt,k)=>{m.scale.setScalar(r*(1+grow*k));m.material.opacity=.85*(1-k)});
}
// a tumbling piece of ice that bounces once or twice, then shrinks away
function chunk(pos,vel,o={}){
  const {life=rnd(1,1.5),geo=assets().chunkG,mat=assets().crystal(),scale=1,stretch=rnd(1,2)}=o;
  const m=new THREE.Mesh(geo,mat);m.scale.set(scale,scale*stretch,scale);m.rotation.set(rnd(0,3),rnd(0,3),rnd(0,3));
  const v=vel.clone(),rs=new V(rnd(-12,12),rnd(-12,12),rnd(-12,12));let rest=false;
  return fx(m,pos,life,(a,dt,k)=>{
    if(!rest){a.pos.addScaledVector(v,dt);v.y-=12*dt;m.rotation.x+=rs.x*dt;m.rotation.y+=rs.y*dt;m.rotation.z+=rs.z*dt;
      if(a.pos.y<.07){a.pos.y=.07;if(v.y<-1.8){v.y*=-.3;v.x*=.5;v.z*=.5;rs.multiplyScalar(.4)}else rest=true}}
    if(k>.65){const q=Math.max(.01,1-(k-.65)/.35);m.scale.set(scale*q,scale*stretch*q,scale*q);if(m.material.transparent)m.material.opacity=.93*q}
  });
}

/* one glacier cluster: a hex pillar with a pointed cap, plus tilted side shards around it */
function buildCluster(size){
  const R=assets(),g=new THREE.Group(),mat=R.crystal(),pale=R.crystal({color:PALE,emissive:0x3a7aa8});
  const pillar=new THREE.Group();g.add(pillar);
  const h=1.15*size;
  const body=new THREE.Mesh(R.prismG,mat);body.scale.set(size,h,size);pillar.add(body);
  const cap=new THREE.Mesh(R.tipG,pale);cap.position.y=h;cap.scale.setScalar(size);pillar.add(cap);
  const core=new THREE.Mesh(R.prismG,glowMat(PALE,.35));core.scale.set(size*.45,h*1.05,size*.45);pillar.add(core);
  pillar.rotation.set(rnd(-.12,.12),rnd(0,TAU),rnd(-.12,.12));
  const shards=[],n=3+(size>1.1?1:0);
  for(let i=0;i<n;i++){
    const s=new THREE.Mesh(R.shardG,i%2?pale:mat),ang=i*TAU/n+rnd(-.4,.4),d=.42*size;
    s.position.set(Math.cos(ang)*d,0,Math.sin(ang)*d);
    s.rotation.set(Math.sin(ang)*-.55,0,Math.cos(ang)*.55);
    s.userData={h:size*rnd(.75,1.1),delay:rnd(.03,.09)};s.scale.set(size,.01,size);g.add(s);shards.push(s);
  }
  pillar.scale.y=.01;
  return {g,pillar,shards,mats:[mat,pale],h:h+.7*size};
}

CAST['ice+ice']=function(o){
  const R=assets(),dir=o.dir.clone(),side=new V(-dir.z,0,dir.x),base=P.pos.clone().setY(0);
  const gemAt=()=>{const v=new V();if(typeof gem!=='undefined'){gem.getWorldPosition(v);return v}return o.at.clone()};
  sfx('shine');

  /* 1. wind-up: the gem flares, motes spiral down into a frost sigil that stamps the ground */
  const sigilAt=base.clone().addScaledVector(dir,1).setY(.04);
  decal(R.sigilT,sigilAt,2.2,WIND+.9,{fadeIn:WIND,hold:WIND+.3,col:ICE,add:true,spin:2.5});
  const flare=new THREE.Sprite(new THREE.SpriteMaterial({map:R.mistT,color:ICE,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  fx(flare,gemAt(),WIND,(a,dt,k)=>{a.pos.copy(gemAt());flare.scale.setScalar(.3+k*.9);
    if(Math.random()<dt*60){const from=a.pos.clone(),ang=rnd(0,TAU);
      puff(from.lerp(sigilAt,rnd(.2,.9)).add(new V(Math.cos(ang)*.5,0,Math.sin(ang)*.5)),PALE,{n:1,spd:.6,life:.25,size:.06})}});
  later(WIND,()=>{
    sfx('slam');B.shake=Math.max(B.shake,.12);lightAt(sigilAt,ICE,2);
    groundRing(sigilAt,{grow:3,life:.35,r:.6});puff(sigilAt.clone().setY(.2),PALE,{n:10,spd:2.5,life:.4,size:.08,g:3});
    faultLine(base,dir,side);
  });

  /* 2. the glacier clusters erupt along the line, each bigger than the last (same spots and hits as before) */
  for(let i=0;i<N;i++)later(WIND+i*GAP,()=>{
    const c=base.clone().addScaledVector(dir,2+i*1.5);c.y=0;
    erupt(c,dir,i);
    for(const g of alive())if(g.pos.distanceTo(c)<1.4){hurt(g,16,CSS);g.stun=Math.max(g.stun,1.6);g.slow=3;encase(g)}
  });
};

/* a glowing crack that tears forward along the ground ahead of the spikes */
function faultLine(base,dir,side){
  const grp=new THREE.Group(),mat=glowMat(ICE,.9),segs=[];
  let prev=base.clone().addScaledVector(dir,1.3);
  const end=2+(N-1)*1.5+.8,steps=18;
  for(let i=1;i<=steps;i++){
    const d=1.3+(end-1.3)*i/steps,p=base.clone().addScaledVector(dir,d).addScaledVector(side,i<steps?rnd(-.28,.28):0);
    const v=p.clone().sub(prev),len=v.length();
    const m=new THREE.Mesh(assets().decalG,mat);m.scale.set(.14,1,len+.05);
    m.position.copy(prev).add(p).multiplyScalar(.5).setY(.05);m.rotation.y=Math.atan2(v.x,v.z);m.visible=false;
    grp.add(m);segs.push(m);prev=p;
  }
  // the crack runs a little ahead of the eruptions, glows, then dims to a frosted scar
  const speed=1.5/GAP*1.15;
  fx(grp,new V(),2.6,(a,dt)=>{
    const reach=1.3+a.t*speed;
    segs.forEach((m,i)=>{const d=1.3+(end-1.3)*(i+1)/steps;if(!m.visible&&d<=reach){m.visible=true;
      if(i%3===0)puff(m.position.clone().setY(.1),PALE,{n:2,spd:1.2,up:1,life:.3,size:.06})}});
    grp.position.set(0,0,0);
    mat.opacity=a.t<1.6?.9:Math.max(0,.9*(1-(a.t-1.6)/1));
    mat.color.setHex(a.t<1.4?ICE:0xd8f4ff);
  });
}

function erupt(c,dir,i){
  const R=assets(),size=.8+i*.12,cl=buildCluster(size);
  cl.g.rotation.y=rnd(0,TAU);
  sfx(i%2?'ice':'crumble');if(i===N-1){sfx('slam');B.shake=Math.max(B.shake,.25)}
  lightAt(c,ICE,1.4+i*.2);
  groundRing(c,{grow:2.2,life:.45,r:.45*size});
  decal(R.frostT,c.clone().setY(.03+i*.002),2.6*size,STAND+2.2,{hold:STAND+1.2,fadeIn:.12});
  // frozen rubble and snow thrown up by the pillar
  for(let k=0;k<6;k++){const ang=rnd(0,TAU);
    chunk(c.clone().setY(.15),new V(Math.cos(ang)*rnd(1,2.6),rnd(3,5.5),Math.sin(ang)*rnd(1,2.6)),{geo:R.rubbleG,mat:lam(k%2?ROCK:0xcfe6f2),life:rnd(.7,1),stretch:1,scale:rnd(.8,1.4)})}
  puff(c.clone().setY(.3),PALE,{n:10,spd:3,up:1.2,life:.5,size:.1,g:3});
  for(let k=0;k<3;k++)mist(c.clone().add(new V(rnd(-.5,.5),.25,rnd(-.5,.5))),{life:1.2,size:1.3*size,op:.5});

  let broke=false;
  fx(cl.g,c,STAND,(a,dt)=>{
    const t=a.t;
    // fast overshooting rise, then settle
    const rise=t<.1?t/.1*1.18:t<.2?1.18-.18*(t-.1)/.1:1;
    cl.pillar.scale.y=Math.max(.01,rise);
    cl.shards.forEach(s=>{const tt=Math.max(0,t-s.userData.delay),r=tt<.1?tt/.1*1.15:tt<.2?1.15-.15*(tt-.1)/.1:1;s.scale.y=Math.max(.01,s.userData.h*r)});
    if(t<.12)cl.g.position.y=-.25*(1-t/.12);
    // crack: whiten and tremble before collapsing
    if(t>1.05){const q=Math.min(1,(t-1.05)/.25);cl.mats.forEach(m=>m.emissive.setRGB(.14+.5*q,.37+.4*q,.56+.35*q));
      cl.g.position.x=c.x+rnd(-.04,.04)*q;cl.g.position.z=c.z+rnd(-.04,.04)*q;a.pos.copy(c)}
    if(!broke&&t>1.3){broke=true;collapse(c,cl,size);a.life=a.t}
    if(Math.random()<dt*2.5)mist(c.clone().add(new V(rnd(-.6,.6),.15,rnd(-.6,.6))),{life:1.4,size:1,op:.3});
  });
}

/* the cluster breaks into chunks that slide off and melt, cold mist lingers over the trail */
function collapse(c,cl,size){
  const R=assets();
  if(Math.random()<.5)sfx('crumble');
  const n=4+Math.round(size*2);
  for(let k=0;k<n;k++){const y=rnd(.2,cl.h*.85),ang=rnd(0,TAU);
    chunk(c.clone().add(new V(Math.cos(ang)*.15,y,Math.sin(ang)*.15)),new V(Math.cos(ang)*rnd(.6,1.8),rnd(.5,2.2),Math.sin(ang)*rnd(.6,1.8)),
      {scale:size*rnd(.9,1.5),mat:R.crystal({color:k%2?PALE:ICE}),life:rnd(1,1.6)})}
  puff(c.clone().setY(.4),PALE,{n:8,spd:1.6,up:.5,life:.5,size:.08,g:2});
  for(let k=0;k<3;k++)mist(c.clone().add(new V(rnd(-.7,.7),.12,rnd(-.7,.7))),{life:2.4,size:1.6,op:.35,drift:new V(rnd(-.2,.2),.05,rnd(-.2,.2))});
}

/* the creature is sealed in a hex ice block while it is stunned, then the block bursts */
function encase(g){
  if(g._iceBlock)return;g._iceBlock=true;
  const R=assets(),grp=new THREE.Group();
  const rad=(g.r||.6)*1.25+.15,h=g.T&&g.T.boss?1.3:(g.barY||1.7)*.88;
  const mat=R.crystal({opacity:.42,depthWrite:false,emissive:0x1a4f80}),edge=glowMat(ICE,.18);
  const block=new THREE.Mesh(R.blockG,mat);block.scale.set(rad,h,rad);grp.add(block);
  const shell=new THREE.Mesh(R.blockG,edge);shell.scale.set(rad*1.04,h*1.01,rad*1.04);grp.add(shell);
  const cap=new THREE.Mesh(R.blockCapG,mat);cap.position.y=h;cap.scale.set(rad,rad*.9,rad);if(!(g.T&&g.T.boss))grp.add(cap);
  grp.rotation.y=rnd(0,TAU);
  const star=decal(R.frostT,g.pos.clone().setY(.035),rad*3.4,30,{hold:29});
  sfx('ice');puff(gpos(g),PALE,{n:12,spd:2.5,life:.4,size:.09});
  let done=false;
  fx(grp,g.pos.clone().setY(0),12,(a,dt)=>{
    a.pos.copy(g.pos).setY(0);star.pos.copy(a.pos).setY(.035);
    const t=a.t,grow=Math.min(1,t/.14);
    grp.scale.set(1,Math.max(.01,grow*(1+.08*Math.max(0,1-(t-.14)/.1))),1);
    edge.opacity=.18+.08*Math.sin(t*7);
    if(Math.random()<dt*4)puff(a.pos.clone().add(new V(rnd(-rad,rad),rnd(.2,h),rnd(-rad,rad))),PALE,{n:1,spd:.3,life:.5,size:.05});
    if(!done&&(g.dead||g.stun<=0||t>10)){done=true;a.life=a.t;
      // keep a frosted patch under it while it stays slowed
      star.t=.2;star.life=Math.max(.8,g.slow)+.6;star.hold=star.life-.6;
      shatterBlock(a.pos.clone(),rad,h);
      g._iceBlock=false;
    }
  });
}
function shatterBlock(pos,rad,h){
  const R=assets();sfx('crumble');sfx('slash');lightAt(pos,PALE,2.2);
  groundRing(pos,{grow:2,life:.4,r:rad});
  for(let k=0;k<12;k++){const ang=k*TAU/12+rnd(-.2,.2),y=rnd(.15,h);
    chunk(pos.clone().add(new V(Math.cos(ang)*rad*.8,y,Math.sin(ang)*rad*.8)),new V(Math.cos(ang)*rnd(1.5,3.5),rnd(1.5,4),Math.sin(ang)*rnd(1.5,3.5)),
      {scale:rnd(.8,1.5),mat:R.crystal({color:k%3?ICE:PALE}),life:rnd(1,1.5)})}
  puff(pos.clone().setY(h*.5),PALE,{n:16,spd:4,life:.5,size:.1,g:3});
  for(let k=0;k<2;k++)mist(pos.clone().add(new V(rnd(-.4,.4),.3,rnd(-.4,.4))),{life:1.4,size:1.6,op:.4});
}
})();
