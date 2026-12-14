// Blizzard (ice + wind)
// Wind-up: the staff gem throws a frosty corkscrew straight up, and a low-poly storm cloud puffs
// into being above the wizard. Storm: the cloud churns overhead while a wall of white wind streaks
// circles the wizard, snowflakes are swept round in a spiral and hail rattles onto frosted ground
// where little snow drifts pile up. Impact: every pulse that catches a creature whips a gust of
// snow round it and freezes another rime crystal onto its body. Linger: when the storm ends the
// cloud breaks up and drifts away, the drifts sink, and each creature's rime cracks off as it thaws.
// Gameplay is unchanged: radius 5 around the wizard (follows them), 5s, a pulse every .35s for
// 2.5 damage and slow 1.5s, cost 26.
(function(){
const PALE=0xeaf8ff,ICE=0xbff0ff,DEEP=0x5c8fc0,CLOUD=0x8296b0,CLOUD_DK=0x56698a,CSS='#bff0ff';
const R=5,LIFE=5,WIND=.4,TOP=4.8;
let A=null;
function assets(){
  if(A)return A;
  const flakeT=tex(16,(x,s)=>{x.clearRect(0,0,s,s);x.strokeStyle='#ffffff';x.lineWidth=1.6;x.translate(s/2,s/2);
    for(let i=0;i<6;i++){x.beginPath();x.moveTo(0,0);x.lineTo(0,-7);x.moveTo(0,-4);x.lineTo(-2,-5.5);x.moveTo(0,-4);x.lineTo(2,-5.5);x.stroke();x.rotate(Math.PI/3)}});
  // frosted ground: a swirl of pale arms, like snow blown in a spiral
  const frostT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    const g=x.createRadialGradient(0,0,4,0,0,31);g.addColorStop(0,'rgba(220,245,255,.55)');g.addColorStop(.75,'rgba(170,215,245,.35)');g.addColorStop(1,'rgba(170,215,245,0)');
    x.fillStyle=g;x.beginPath();x.arc(0,0,31,0,TAU);x.fill();
    x.strokeStyle='rgba(250,254,255,.9)';x.lineWidth=2.2;
    for(let i=0;i<5;i++){x.beginPath();for(let k=0;k<=20;k++){const r=4+k*1.35,a=i*TAU/5+k*.16;x[k?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}x.stroke()}
    x.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<40;i++){const a=Math.random()*TAU,r=Math.random()*29;x.fillRect(Math.cos(a)*r,Math.sin(a)*r,1.5,1.5)}});
  A={flakeT,frostT,
    puffG:flat(new THREE.IcosahedronGeometry(1,0)),
    hailG:flat(new THREE.TetrahedronGeometry(.09,0)),
    rimeG:flat(new THREE.ConeGeometry(.1,.46,4).translate(0,.23,0)),
    driftG:flat(new THREE.ConeGeometry(.55,.4,6).scale(1,1,.6)),
    streakG:new THREE.PlaneGeometry(.08,1.6),
    coilG:new THREE.TorusGeometry(.45,.035,3,14,TAU*.8),
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
  return A;
}
const glow=(c,op)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);

CAST['ice+wind']=function(o){
  const S=assets(),root=new THREE.Group(),mats=[];
  const keep=m=>{mats.push(m);return m};
  sfx('windup');

  /* storm cloud: a ring of flat-shaded puffs plus a darker underbelly */
  const cloud=new THREE.Group();cloud.position.y=TOP;root.add(cloud);
  const cloudMat=keep(new THREE.MeshLambertMaterial({color:CLOUD,emissive:0x141e2c,transparent:true,opacity:.95,flatShading:true}));
  const bellyMat=keep(new THREE.MeshLambertMaterial({color:CLOUD_DK,emissive:0x101c2a,transparent:true,opacity:.95,flatShading:true}));
  const puffs=[];
  for(let i=0;i<16;i++){const ring=i<11,a=ring?i*TAU/11+rnd(-.2,.2):rnd(0,TAU),r=ring?rnd(2.6,3.6):rnd(0,1.8);
    const m=new THREE.Mesh(S.puffG,i%3?cloudMat:bellyMat);m.position.set(Math.cos(a)*r,rnd(-.2,.3),Math.sin(a)*r);
    m.rotation.set(rnd(0,TAU),rnd(0,TAU),0);cloud.add(m);
    puffs.push({m,s:rnd(.55,.85)*(ring?1:1.2),d:i*.018,ph:rnd(0,TAU),a,r,out:new V(Math.cos(a),0,Math.sin(a))})}

  /* wind-up corkscrew: three open rings climb from the staff gem to the cloud */
  const coils=[];
  for(let i=0;i<3;i++){const m=new THREE.Mesh(S.coilG,keep(glow(i===1?PALE:ICE,0)));m.rotation.x=-Math.PI/2;root.add(m);coils.push({m,d:i*.08})}
  const castLocal=o.at.clone().sub(P.pos);

  /* the wind wall: slanted white streaks orbiting at the edge of the storm */
  const streaks=[];
  for(let i=0;i<26;i++){const m=new THREE.Mesh(S.streakG,keep(basic(i%3?0xffffff:ICE,{transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide})));root.add(m);
    streaks.push({m,a:i*TAU/26+rnd(-.1,.1),r:rnd(R-.8,R-.1),y:rnd(.5,3.2),len:rnd(.7,1.4),sp:rnd(1.6,2.4),ph:rnd(0,TAU)})}

  /* frosted ground and snow drifts */
  const frost=new THREE.Mesh(S.decalG,keep(new THREE.MeshBasicMaterial({map:S.frostT,transparent:true,opacity:0,depthWrite:false})));
  frost.position.y=.03;frost.scale.setScalar(R*2.1);root.add(frost);
  const driftMat=keep(new THREE.MeshLambertMaterial({color:0xf2faff,emissive:0x2a4058,flatShading:true}));
  const drifts=[];
  for(let i=0;i<9;i++){const a=i*TAU/9+rnd(-.3,.3),r=rnd(1.4,4.4),m=new THREE.Mesh(S.driftG,driftMat);
    m.position.set(Math.cos(a)*r,0,Math.sin(a)*r);m.rotation.y=-a+Math.PI/2;m.scale.set(.01,.01,.01);root.add(m);
    drifts.push({m,at:rnd(.9,3.6),s:rnd(.7,1.3)})}

  /* snowflakes and hail: own small pools, positions are local to the storm (it follows the wizard) */
  const flakes=[];
  for(let i=0;i<70;i++){const s=new THREE.Sprite(keep(new THREE.SpriteMaterial({map:S.flakeT,color:i%4?0xffffff:ICE,transparent:true,depthWrite:false})));
    s.visible=false;root.add(s);flakes.push({s,live:false,a:0,r:0,y:0,va:0,vr:0,vy:0,sz:.14,spin:0,t:0})}
  const hailMat=keep(new THREE.MeshLambertMaterial({color:ICE,emissive:0x2a6a96,flatShading:true,transparent:true}));
  const hail=[];
  for(let i=0;i<22;i++){const m=new THREE.Mesh(S.hailG,hailMat);m.visible=false;root.add(m);hail.push({m,live:false,v:new V(),bounced:false,t:0})}
  let fi=0,hi=0,flakeAcc=0,hailAcc=0,swish=0;
  const spawnFlake=(fromCloud)=>{const f=flakes[fi++%flakes.length];f.live=true;f.t=0;
    f.a=rnd(0,TAU);f.r=fromCloud?rnd(.6,3.8):rnd(R-1,R);f.y=fromCloud?TOP-.3:rnd(.2,3);
    f.va=rnd(2.2,3.4);f.vr=rnd(-.5,.2);f.vy=-rnd(.9,1.8);f.sz=rnd(.1,.2);f.spin=rnd(-6,6);f.s.visible=true;f.s.material.opacity=1};
  const spawnHail=()=>{const h=hail[hi++%hail.length];h.live=true;h.t=0;h.bounced=false;
    const a=rnd(0,TAU),r=rnd(0,3.4);h.m.position.set(Math.cos(a)*r,TOP-.4,Math.sin(a)*r);
    h.v.set(-Math.sin(a)*2.5,-rnd(6,8),Math.cos(a)*2.5);h.m.visible=true;h.m.material.opacity=1};

  let ending=false;
  area({pos:P.pos.clone(),r:R,life:LIFE,every:.35,follow:1,obj:root,
    onUpdate:(a,dt)=>{
      const t=a.t,grow=ease((t-.12)/(WIND+.2)),fade=t>LIFE-.7?(t-(LIFE-.7))/.7:0,live=1-fade;
      if(fade>0&&!ending){ending=true;sfx('whoosh')}

      /* wind-up corkscrew */
      for(const c of coils){const k=(t-c.d)/(WIND+.1);c.m.visible=k>0&&k<1;if(!c.m.visible)continue;
        const y=castLocal.y+(TOP-castLocal.y)*ease(k);c.m.position.set(castLocal.x*(1-k),y,castLocal.z*(1-k));
        c.m.rotation.z+=dt*14;c.m.scale.setScalar(.5+k*2.2);c.m.material.opacity=.9*Math.sin(k*Math.PI)}
      if(t<WIND&&Math.random()<dt*50)puff(o.at.clone().add(new V(rnd(-.3,.3),rnd(0,.4),rnd(-.3,.3))),PALE,{n:1,spd:.4,up:3,life:.45,size:.06});
      if(t>=WIND&&t-dt<WIND){sfx('wind');sfx('ice');lightAt(P.pos.clone().setY(TOP-1),ICE,2.2)}

      /* cloud: puffs inflate one by one, churn, then break apart and drift outward */
      cloud.rotation.y+=dt*(.6+.6*grow);
      for(const p of puffs){const k=ease((t-.05-p.d*1.6)/.35),bob=Math.sin(t*2.2+p.ph)*.12;
        p.m.scale.set(p.s*k*(1+.08*Math.sin(t*3+p.ph)),p.s*k*.7,p.s*k);
        p.m.position.set(p.out.x*(p.r+fade*2.5),bob+fade*1.2,p.out.z*(p.r+fade*2.5));
        p.m.rotation.y+=dt*.4}
      cloudMat.opacity=bellyMat.opacity=.95*live;

      /* wind wall */
      for(const s of streaks){s.a+=dt*s.sp*(.4+grow);const r=s.r+fade*2.2,y=s.y+Math.sin(t*1.7+s.ph)*.25;
        s.m.position.set(Math.cos(s.a)*r,y,Math.sin(s.a)*r);
        s.m.rotation.set(0,-s.a,0);s.m.rotateX(.9);s.m.scale.y=s.len*(.6+grow*.6);
        s.m.material.opacity=.7*grow*live*(.6+.4*Math.sin(t*5+s.ph))}

      /* ground frost and drifts */
      frost.rotation.y-=dt*.5;frost.material.opacity=.8*grow*live;
      for(const d of drifts){const k=ease((t-d.at)/.8);const s=d.s*Math.max(.01,k)*(1-fade*.95);d.m.scale.set(s,s,s)}

      /* snow: swept round in a spiral, sinking; hail falls and skitters */
      if(t>WIND*.7&&!ending){flakeAcc+=dt*(38*grow);while(flakeAcc>1){flakeAcc--;spawnFlake(Math.random()<.55)}
        hailAcc+=dt*7*grow;while(hailAcc>1){hailAcc--;spawnHail()}}
      for(const f of flakes){if(!f.live)continue;f.t+=dt;f.a+=f.va*dt/Math.max(1,f.r*.45);f.r=Math.max(.3,Math.min(R,f.r+f.vr*dt));f.y+=f.vy*dt;
        f.s.position.set(Math.cos(f.a)*f.r,f.y,Math.sin(f.a)*f.r);f.s.material.rotation+=f.spin*dt;f.s.scale.setScalar(f.sz);
        if(f.y<.08){f.y=.08;f.vy=0;f.va*=.9}
        const age=f.y<=.08?f.t:0;f.s.material.opacity=(f.y<=.08?Math.max(0,1-age*.25):1)*live;
        if(f.t>3.2||f.s.material.opacity<=0){f.live=false;f.s.visible=false}}
      for(const h of hail){if(!h.live)continue;h.t+=dt;h.v.y-=14*dt;h.m.position.addScaledVector(h.v,dt);h.m.rotation.x+=dt*12;h.m.rotation.z+=dt*9;
        if(h.m.position.y<.05){h.m.position.y=.05;if(!h.bounced){h.bounced=true;h.v.set(h.v.x*.4+rnd(-1,1),rnd(1.2,2),h.v.z*.4+rnd(-1,1))}else h.v.set(0,0,0)}
        if(h.t>1)h.m.material.opacity=Math.max(0,1-(h.t-1)/.4);if(h.t>1.4){h.live=false;h.m.visible=false}}

      if((swish-=dt)<=0&&!ending){swish=1.1;if(t>WIND)sfx('whoosh')}
      if(t>=LIFE-dt*1.01){for(const m of mats)m.dispose()}
    },
    onTick:g=>{hurt(g,2.5,CSS);g.slow=Math.max(g.slow,1.5);gust(g);rime(g)}});
};

/* impact: a tight ring of snow whips round the creature */
function gust(g){
  const c=gpos(g),r=(g.r||.6)+.25;
  for(let i=0;i<6;i++){const a=rnd(0,TAU);const p=parts[pIdx++%parts.length];p.m.visible=true;
    p.m.position.set(c.x+Math.cos(a)*r,c.y+rnd(-.4,.4),c.z+Math.sin(a)*r);p.v.set(-Math.sin(a)*3.5,rnd(.2,1),Math.cos(a)*3.5);
    p.life=p.max=.4;p.g=0;p.s=.07;p.m.material.color.setHex(i%2?PALE:ICE)}
}

/* linger: rime crystals freeze onto the creature with each pulse and crack off when it thaws */
function rime(g){
  const S=assets();
  if(!g._rime){
    const grp=new THREE.Group(),list=[];
    const mat=new THREE.MeshLambertMaterial({color:0xdff6ff,emissive:0x3c86b8,flatShading:true,transparent:true,opacity:.95});
    let thaw=-1;
    g._rime={grp,list,mat};
    area({pos:g.pos.clone(),obj:grp,life:30,onUpdate:(a,dt)=>{
      a.pos.copy(g.pos);
      for(const c of list)if(c.k<1){c.k=Math.min(1,c.k+dt*7);const e=c.k<.7?c.k/.7*1.3:1.3-.3*(c.k-.7)/.3;c.m.scale.set(e,e*c.h,e)}
      if(thaw<0&&(g.dead||g.slow<=0||a.t>25)){thaw=0;sfx('slash');
        for(const c of list){c.m.getWorldPosition(tmpV);chip(tmpV.clone(),mat)}grp.visible=false;a.life=a.t+.05;g._rime=null}
    }});
  }
  const R0=g._rime;if(R0.list.length>=9)return;
  const m=new THREE.Mesh(S.rimeG,R0.mat),hy=(g.hy||.7),rad=(g.r||.6)*.75,a=rnd(0,TAU),y=rnd(.2,hy*1.5);
  m.position.set(Math.cos(a)*rad,y,Math.sin(a)*rad);
  m.lookAt(new V(Math.cos(a)*rad*3,y+rnd(-.3,.8),Math.sin(a)*rad*3));m.rotateX(Math.PI/2);
  m.scale.setScalar(.01);R0.grp.add(m);R0.list.push({m,k:0,h:rnd(.8,1.5)});
}
const tmpV=new V();
function chip(pos,mat){
  const m=new THREE.Mesh(assets().hailG,mat.clone()),v=new V(rnd(-2,2),rnd(1.5,3),rnd(-2,2));let t=0;
  area({pos,obj:m,life:.9,onUpdate:(a,dt)=>{t+=dt;v.y-=10*dt;a.pos.addScaledVector(v,dt);if(a.pos.y<.05){a.pos.y=.05;v.set(0,0,0)}
    m.rotation.x+=dt*10;m.material.opacity=.92*(1-t/.9);if(t>=.88)m.material.dispose()}});
}
})();
