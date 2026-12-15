// Mist Spires (Fire + Ice + Ice + Wind)
// Look: cold mist spirals in round the staff gem while an amber will-o'-wisp kindles inside it and a
// spinning snowflake freezes round the light; a rime ring frosts the grass at the wizard's feet.
// The snowflake splits into three wisps that dive to the ground and skim out along a fan of three
// lines, each pulling a low river of fog behind it. Wherever a wisp passes, the fog condenses
// upward into a rime spire: a pagoda of stacked six-pointed snowflake plates that clicks together
// from the bottom up, each plate turned a little from the one below, topped with an ice finial, a
// lantern-like wisp bobbing up and down inside the stack and a slow ring of mist circling its waist.
// A hit creature is wrapped in a fog shroud with tiny snowflake plates orbiting it while it is
// stunned; they puff back into mist when it breaks free. Then a gust sweeps across the field from
// one side: the spires peel apart from the top down, plate by plate, each plate tumbling away
// downwind and turning back into mist, their wisps drifting up and winking out. Each spire leaves a
// frosted dew ring in the grass and the ground fog drifts off with the wind.
// Gameplay matches the shared engine's spike lines: 3 lines (aim +/- 0.38 rad), 8 points each,
// 1.3 apart starting 1.8 ahead, each hits a creature once within 1.3 + half its radius, 13 x 2.2
// damage, burn 2.5 s, slow 4 s, stun 0.8 s (applyFX with fire 1, ice 2, wind 1).
// Timing tweak only: a 0.45 s wind-up and points 0.09 s apart (was 0.07 s).
(function(){
const KEY='fire+ice+ice+wind';
const ICE=0xbfe8ff,PALE=0xeefaff,DEEP=0x4f8fc8,AMBER=0xffa640,GOLD=0xffe0a0,MIST=0xd2e0ee,FOG=0xb6c8da;
const WIND=.45,STEP=.09,N=8,LINES=3,FAN=.38,START=1.8,GAP=1.3,PLATES=6,PR=[.5,.4,.52,.34,.44,.28],DY=.31,GUST_AFTER=.8,PEEL=.06;
const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
const UP=new V(0,1,0),cl=x=>Math.min(1,Math.max(0,x)),ease=x=>1-Math.pow(1-cl(x),3);
const back=x=>{x=cl(x);const s=2.2;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2)};

let A=null;
function assets(){
  if(A)return A;
  // a soft, lumpy mist blob (normal blending: additive white washes out on the grass)
  const mistT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);
    for(let i=0;i<5;i++){const cx=16+rnd(-5,5),cy=16+rnd(-4,4),r=rnd(7,11),g=x.createRadialGradient(cx,cy,0,cx,cy,r);
      g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)}});
  // a rime ring: frost feathers pointing outward, with a few dew drops
  const rimeT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    x.strokeStyle='rgba(235,250,255,.9)';x.lineWidth=2;x.beginPath();x.arc(0,0,20,0,TAU);x.stroke();
    x.lineWidth=1.2;for(let i=0;i<18;i++){const a=i*TAU/18;x.save();x.rotate(a);x.beginPath();x.moveTo(0,-20);x.lineTo(0,-29);
      x.moveTo(0,-23);x.lineTo(-3,-27);x.moveTo(0,-23);x.lineTo(3,-27);x.moveTo(0,-26);x.lineTo(-2,-29);x.moveTo(0,-26);x.lineTo(2,-29);x.stroke();x.restore()}
    const g=x.createRadialGradient(0,0,4,0,0,20);g.addColorStop(0,'rgba(170,210,240,0)');g.addColorStop(1,'rgba(200,235,255,.35)');x.fillStyle=g;x.beginPath();x.arc(0,0,20,0,TAU);x.fill();
    x.fillStyle='rgba(255,255,255,1)';for(let i=0;i<10;i++){const a=rnd(0,TAU),r=rnd(8,26);x.fillRect(Math.cos(a)*r|0,Math.sin(a)*r|0,2,2)}
    x.fillStyle='rgba(255,210,140,.9)';for(let i=0;i<3;i++){const a=rnd(0,TAU),r=rnd(10,18);x.fillRect(Math.cos(a)*r|0,Math.sin(a)*r|0,1,1)}});
  // six-pointed snowflake plate, flat in xz, unit outer radius
  const star=new THREE.Shape();
  for(let i=0;i<12;i++){const a=i*Math.PI/6,r=i%2?.5:1;star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
  const plateG=flat(new THREE.ExtrudeGeometry(star,{depth:.07,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,-.035,0));
  A={mistT,rimeT,plateG,
    hubG:flat(new THREE.CylinderGeometry(.09,.12,1,6).translate(0,.5,0)),
    finG:flat(new THREE.OctahedronGeometry(.16,0)).scale(.7,1.9,.7),
    wispG:new THREE.IcosahedronGeometry(.1,0),
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    streakG:new THREE.PlaneGeometry(1,.06),
    ice:()=>new THREE.MeshLambertMaterial({color:0x8ccbec,emissive:0x16466e,transparent:true,opacity:.82}),
  };
  return A;
}

// every mesh of one cast lives under one root group, driven by one area, so battle cleanup clears it all
function makeRoot(life){
  const root=new THREE.Group(),run=[];
  area({pos:new V(),r:0,life,every:99,obj:root,onUpdate:(a,dt)=>{
    for(let i=run.length-1;i>=0;i--){const r=run[i];r.t+=dt;if(r.fn(r.t,dt)===false||r.t>=r.life){r.end&&r.end();run.splice(i,1)}}}});
  return{root,go:(life,fn,end)=>run.push({t:0,life,fn,end})};
}

function mist(R,pos,o={}){
  const {size=.9,grow=1.6,life=1.2,col=MIST,op=.55,vel=null,spin=rnd(-1,1),delay=0}=o;
  const m=new THREE.SpriteMaterial({map:A.mistT,color:col,transparent:true,opacity:0,depthWrite:false}),s=new THREE.Sprite(m);
  s.position.copy(pos);s.scale.setScalar(size*.5);m.rotation=rnd(0,TAU);R.root.add(s);
  const v=vel?vel.clone():new V();
  R.go(life+delay,(t,dt)=>{if(t<delay)return;const k=(t-delay)/life;
    s.position.addScaledVector(v,dt);v.multiplyScalar(1-dt*1.2);m.rotation+=spin*dt;
    s.scale.setScalar(size*(.5+grow*ease(k*1.4)*.5+.5*ease(k)));m.opacity=op*Math.min(1,k*5)*(1-k*k)},()=>R.root.remove(s));
  return s;
}
function rime(R,pos,w,fadeAt){
  const m=basic(0xffffff,{map:A.rimeT,transparent:true,depthWrite:false,opacity:0}),d=new THREE.Mesh(A.decalG,m);
  d.position.copy(pos).setY(.03+rnd(0,.008));d.rotation.y=rnd(0,TAU);R.root.add(d);
  R.go(fadeAt+1.1,(t)=>{d.scale.setScalar(w*(.3+.7*ease(t/.3)));m.opacity=.85*Math.min(1,t/.15)*(t>fadeAt?Math.max(0,1-(t-fadeAt)/1.1):1)},()=>R.root.remove(d));
}
function wisp(size){
  const g=new THREE.Group(),core=new THREE.Mesh(A.wispG,basic(GOLD)),glow=new THREE.Mesh(A.wispG,basic(AMBER,{...add,opacity:.6}));
  core.scale.setScalar(size);glow.scale.setScalar(size*2.2);g.add(core,glow);g.userData.glow=glow;return g;
}

// wind-up: mist spirals into the gem, a wisp kindles, a snowflake freezes round it
function windup(R,o){
  const at=o.at.clone().add(new V(0,.75,0)),flake=new THREE.Mesh(A.plateG,A.ice()),w=wisp(.9);
  flake.scale.setScalar(.001);flake.position.copy(at);w.position.copy(at);w.scale.setScalar(.01);R.root.add(flake,w);
  rime(R,P.pos.clone(),3.2,WIND+.3);
  for(let i=0;i<14;i++){const a0=i*TAU/14,r0=2.2,y0=rnd(-.6,.6),m=mist(R,at,{size:.85,grow:.2,life:WIND,op:.7,col:PALE});
    R.go(WIND,(t)=>{const k=ease(t/WIND),a=a0+k*4,r=r0*(1-k)+.08;m.position.set(at.x+Math.cos(a)*r,at.y+y0*(1-k),at.z+Math.sin(a)*r)})}
  R.go(WIND,(t,dt)=>{const k=t/WIND;
    w.scale.setScalar(.2+.8*ease(k));w.userData.glow.scale.setScalar(2.2*(.9+Math.sin(t*40)*.15));
    flake.scale.setScalar(k>.35?.55*back((k-.35)/.65):.001);flake.rotation.x=.9;flake.rotation.z=t*2;flake.rotation.y+=dt*7;
    if(Math.random()<dt*20)puff(at,Math.random()<.5?AMBER:PALE,{n:1,spd:.5,life:.3,size:.05})},
  ()=>{R.root.remove(flake,w);burst(at,PALE,10,3,.08);puff(at,AMBER,{n:6,spd:1.6,life:.4,size:.08})});
}

// a wisp skims one line, pulling a low fog river behind it
function skim(R,o,line){
  const w=wisp(.7),pts=line.vis,top=o.at.clone().add(new V(0,.75,0));w.position.copy(top);R.root.add(w);let acc=0;
  const LIFE=N*STEP;
  R.go(LIFE,(t,dt)=>{
    const j=Math.min(N-1,Math.floor(t/STEP)),u=cl((t-j*STEP)/STEP);
    const from=j?pts[j-1].clone().setY(.35):top,to=pts[j].clone().setY(.35);
    w.position.copy(from).lerp(to,j?u:ease(u));w.position.y+=Math.sin(t*20+line.i)*.05;
    w.userData.glow.scale.setScalar(1.6*(.9+Math.sin(t*37)*.2));
    acc+=dt;if(acc>.03){acc=0;const p=w.position.clone();p.y=rnd(.15,.35);
      mist(R,p,{size:rnd(.7,1.1),grow:2.2,life:rnd(1.4,2),col:FOG,op:.55,vel:new V(rnd(-.3,.3),.05,rnd(-.3,.3))})}
    if(Math.random()<dt*25)puff(w.position,Math.random()<.4?AMBER:PALE,{n:1,spd:.3,up:.6,life:.35,size:.05})},
  ()=>R.root.remove(w));
}

// a rime pagoda of stacked snowflake plates
function spire(R,pt,j,L,gustAt,side){
  const tall=(L===1?1:.86)*(1-j*.025),grp=new THREE.Group(),lean=new THREE.Group();grp.position.copy(pt).setY(0);grp.rotation.y=rnd(0,TAU);
  grp.add(lean);R.root.add(grp);
  const mat=A.ice(),hub=new THREE.Mesh(A.hubG,mat),H=(PLATES*DY+.1)*tall;hub.scale.set(1,.001,1);lean.add(hub);
  const plates=[];
  for(let k=0;k<PLATES;k++){const m=new THREE.Mesh(A.plateG,mat),r=PR[k]*(L===1?1.05:.92)*rnd(.92,1.08);
    m.position.y=(.14+k*DY)*tall;m.rotation.y=k*Math.PI/6+rnd(-.1,.1);m.scale.setScalar(.001);lean.add(m);plates.push({m,r,k,off:false,v:new V(),spin:new V()})}
  const fin=new THREE.Mesh(A.finG,mat);fin.position.y=H+.12;fin.scale.setScalar(.001);lean.add(fin);
  const w=wisp(.75);w.scale.setScalar(.001);lean.add(w);
  // mist rises in a quick spiral as the stack condenses, then a slow ring circles its waist
  for(let i=0;i<4;i++){const a0=i*TAU/4,m=mist(R,pt.clone().setY(.2),{size:.8,grow:1.2,life:.6,op:.45,col:PALE});
    R.go(.6,(t)=>{const a=a0+t*7,r=.55-.2*t;m.position.set(pt.x+Math.cos(a)*r,.2+t*2.4*tall,pt.z+Math.sin(a)*r)})}
  const ring=[0,1,2].map(i=>mist(R,pt,{size:.7,grow:.4,life:gustAt+.3,op:.38,col:MIST,delay:.3}));
  rime(R,pt,1.9,gustAt+.4);
  burst(pt.clone().setY(.25),PALE,8,3,.09);if(j%3===0)puff(pt.clone().setY(.3),AMBER,{n:4,spd:1.2,up:1.4,life:.45,size:.07});
  const STK=.035,peel0=gustAt,gust=side.clone().applyAxisAngle(UP,-grp.rotation.y);
  let peeled=0;
  R.go(gustAt+PLATES*PEEL+.8,(t,dt)=>{
    hub.scale.y=H*ease(t/(STK*PLATES));
    plates.forEach(p=>{if(p.off){p.m.position.addScaledVector(p.v,dt);p.v.y-=dt*.6;p.m.rotation.x+=p.spin.x*dt;p.m.rotation.z+=p.spin.z*dt;
        const q=cl((t-p.t0)/.45);p.m.scale.setScalar(Math.max(.001,p.r*(1-q)));return}
      const s=back((t-p.k*STK)/.14)*p.r;p.m.scale.set(Math.max(.001,s),Math.max(.001,s*(1+.15*(p.k%2))),Math.max(.001,s))});
    if(t<gustAt+.05)fin.scale.setScalar(Math.max(.001,back((t-PLATES*STK)/.16)));
    w.scale.setScalar(Math.max(.001,ease((t-.1)/.2)));
    const bob=.5+.5*Math.sin(t*3.1+j*1.7+L);
    if(t<gustAt){w.position.y=(.2+bob*.75)*H;w.userData.glow.scale.setScalar(2.2*(.85+Math.sin(t*33+j)*.2));
      lean.rotation.z=Math.sin(t*2+j)*.02;
      ring.forEach((m,i)=>{const a=t*1.6+i*TAU/3+j;m.position.set(pt.x+Math.cos(a)*.75,H*.45+Math.sin(t*2+i)*.1,pt.z+Math.sin(a)*.75)});
      if(Math.random()<dt*1.5)puff(w.getWorldPosition(new V()),AMBER,{n:1,spd:.2,up:.7,life:.5,size:.05});
      return}
    // the gust: lean downwind, then peel the plates off from the top
    const g=t-gustAt;lean.rotation.z=-.12*ease(g/.15)*(gust.x>0?1:-1);lean.rotation.x=.12*ease(g/.15)*gust.z;
    ring.forEach(m=>m.position.addScaledVector(side,dt*3.5));
    const want=Math.min(PLATES+1,Math.floor(g/PEEL)+1);
    while(peeled<want){
      if(peeled===0){fin.visible=false;puff(fin.getWorldPosition(new V()),PALE,{n:4,spd:1.5,life:.35,size:.07})}
      else{const p=plates[PLATES-peeled];p.off=true;p.t0=t;p.v.copy(gust).multiplyScalar(rnd(3.5,5)).add(new V(0,rnd(.4,1),0));p.spin.set(rnd(-9,9),0,rnd(-9,9));
        const wp=p.m.getWorldPosition(new V());mist(R,wp,{size:.7,grow:1.6,life:.9,op:.5,col:PALE,vel:side.clone().multiplyScalar(2.6)})}
      peeled++}
    hub.scale.y=Math.max(.001,H*(1-cl(g/(PLATES*PEEL+.05))));
    w.position.y+=dt*1.6;w.userData.glow.material.opacity=.6*Math.max(0,1-g/.6);w.children[0].scale.setScalar(.75*Math.max(.001,1-g/.6));
    if(g>.1&&g<.2&&j===N-1&&L===1)sfx('wind');
  },()=>R.root.remove(grp));
}

// a creature caught by a spire is wrapped in fog with snowflakes circling it while stunned
function shroud(R,g){
  const grp=new THREE.Group(),flakes=[],mats=A.ice();R.root.add(grp);
  for(let k=0;k<4;k++){const m=new THREE.Mesh(A.plateG,mats);m.scale.setScalar(.001);grp.add(m);flakes.push(m)}
  const fogs=[0,1,2].map(()=>mist(R,gpos(g),{size:.9,grow:.6,life:3,op:.45,col:MIST}));
  let done=false;
  R.go(3,(t,dt)=>{
    const c=gpos(g),r=g.r+.25,on=!g.dead&&g.stun>0;
    const k=Math.min(back(t/.2),on?1:Math.max(0,1-(t-(done?done:t))/.2));
    if(!on&&!done){done=t;fogs.forEach(m=>{m.material.opacity=0;m.visible=false});
      puff(c,PALE,{n:8,spd:2,g:3,life:.45,size:.07});mist(R,c,{size:1.3,grow:1.5,life:.8,op:.5,col:PALE})}
    flakes.forEach((m,i)=>{const a=t*2.4+i*TAU/4;m.position.set(c.x+Math.cos(a)*r,c.y+Math.sin(t*3+i)*.18,c.z+Math.sin(a)*r);
      m.rotation.set(.6,a*2,0);m.scale.setScalar(Math.max(.001,.13*k))});
    if(!done)fogs.forEach((m,i)=>{const a=-t*1.3+i*TAU/3;m.position.set(c.x+Math.cos(a)*r*.6,c.y-.1+i*.12,c.z+Math.sin(a)*r*.6)});
    if(done&&t-done>.25)return false},
  ()=>{R.root.remove(grp);fogs.forEach(m=>m.visible=false)});
}

// gust streaks sweeping sideways across the field
function gustStreaks(R,base,dir,side){
  sfx('wind');
  for(let i=0;i<9;i++){const m=new THREE.Mesh(A.streakG,basic(PALE,{...add,opacity:0,side:THREE.DoubleSide})),len=rnd(1.4,2.6);
    const along=rnd(1.5,11),y=rnd(.4,2.2),off=-5.5-rnd(0,2),dl=rnd(0,.25);m.scale.set(len,1,1);
    m.rotation.y=Math.atan2(-side.z,side.x);R.root.add(m);
    R.go(.75+dl,(t)=>{if(t<dl)return;const k=(t-dl)/.75,p=base.clone().addScaledVector(dir,along).addScaledVector(side,off+k*11);p.y=y+Math.sin(k*6+i)*.15;
      m.position.copy(p);m.material.opacity=.55*Math.sin(k*Math.PI)},()=>R.root.remove(m))}
}

CAST[KEY]=function(o){
  assets();
  const c=countsOf(KEY),M=2.2,css=EL.fire.css,dir=o.dir.clone().setY(0).normalize();
  const side=new V(-dir.z,0,dir.x),base=P.pos.clone().setY(0),hit=new Set();
  const gustAt=WIND+(N-1)*STEP+GUST_AFTER;
  const R=makeRoot(gustAt+2.4);
  const lines=[];
  for(let L=0;L<LINES;L++){const d=dir.clone().applyAxisAngle(UP,(L-(LINES-1)/2)*FAN),pts=[],vis=[];
    for(let i=0;i<N;i++){const p=base.clone().addScaledVector(d,START+i*GAP);pts.push(p);vis.push(p.clone().addScaledVector(new V(-d.z,0,d.x),rnd(-.12,.12)))}
    lines.push({i:L,d,pts,vis})}
  sfx('windup');sfx('ice');
  windup(R,o);
  later(WIND,()=>{lines.forEach(l=>skim(R,o,l));puff(o.at.clone().add(new V(0,.75,0)),PALE,{n:8,spd:2,life:.35,size:.07})});
  for(let i=0;i<N;i++)later(WIND+i*STEP,()=>{
    for(const l of lines){
      // the gust sweeps from one side, so spires further downwind come apart a little later
      const s=l.vis[i].clone().sub(base).dot(side);
      spire(R,l.vis[i],i,l.i,gustAt-(WIND+i*STEP)+(s+6)*.03,side);
      for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(l.pts[i])<1.3+g.r*.5){hit.add(g);applyFX(g,13*M,c,css);shroud(R,g)}
    }
    if(i%2===0)sfx('ice');if(i===3)sfx('steam');
    lightAt(lines[1].vis[i],i%2?AMBER:ICE,1.6);
  });
  R.go(gustAt+.1,(t)=>{if(t>=gustAt){gustStreaks(R,base,dir,side);return false}});
};
})();
