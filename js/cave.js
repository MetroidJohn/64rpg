// The cave in the south-west mountains, and G-07, the guard at its mouth.
// Overworld: G-07 (the bald, scarred guard with the eyepatch and mace) blocks the mouth until Sledge is beaten
// (P.bossDown), then steps aside. Walking into the mouth after that loads the cave zone.
// Cave zone: its own scene (like the NPC room). A fixed maze: one easy winding way from the entrance to a crystal
// chamber at the far end, with lots of tiny dead ends (one or two rooms long) branching off it. Walk back into the
// light at the entrance to leave. No battles in here yet.

/* ---------- G-07 at the cave mouth ---------- */
const GUARD=(()=>{
  const d=NPC.list.find(n=>n.id==='G-07');const p=d.make();world.add(p.root);
  const block=new V(CAVE_AT.x+CAVE_IN.x*1.1,0,CAVE_AT.z+CAVE_IN.z*1.1);
  const aside=new V(CAVE_AT.x+CAVE_IN.x*1.4+CAVE_SIDE.x*2.6,0,CAVE_AT.z+CAVE_IN.z*1.4+CAVE_SIDE.z*2.6);
  const ob={x:block.x,z:block.z,r:.65};obst.push(ob);
  return {p,block,aside,ob,pos:block.clone(),face:Math.atan2(CAVE_IN.x,CAVE_IN.z),state:'block',mt:0,near:false};
})();
function guardSay(h){toast('<b>G-07:</b> '+h)}
function caveGuardStep(t,dt){
  const G=GUARD;
  if(P.bossDown&&G.state==='block'&&!G.p.root.userData.seen){G.state='aside';G.pos.copy(G.aside)} // already beaten on load
  G.p.root.userData.seen=true;
  const d=Math.hypot(P.pos.x-G.pos.x,P.pos.z-G.pos.z);
  if(G.state==='block'){
    if(P.bossDown&&d<9&&B.state==='field'){G.state='moving';G.mt=0;guardSay('Sledge is beaten? Hah! In you go.<small>Mind the dead ends</small>')}
    else if(d<3.6&&!G.near&&B.state==='field'){G.near=true;guardSay('Halt! No one enters while Sledge lives.<small>Sledge is in the north-west</small>')}
    if(d>5)G.near=false;
  }
  if(G.state==='moving'){G.mt+=dt;const k=Math.min(1,G.mt/1.4),e=k*k*(3-2*k);G.pos.lerpVectors(G.block,G.aside,e);
    G.face=angLerp(G.face,Math.atan2(G.aside.x-G.block.x,G.aside.z-G.block.z),Math.min(1,dt*8));if(k>=1)G.state='aside'}
  if(G.state==='aside'&&d<6)G.face=angLerp(G.face,Math.atan2(P.pos.x-G.pos.x,P.pos.z-G.pos.z),Math.min(1,dt*3));
  G.ob.x=G.pos.x;G.ob.z=G.pos.z;
  const r=G.p.root;r.position.set(G.pos.x,hNow(G.pos.x,G.pos.z)+(G.state==='moving'?Math.abs(Math.sin(G.mt*12))*.06:0),G.pos.z);r.rotation.y=G.face;
  NPC.idle(G.p,t);
  if(G.state==='aside'&&B.state==='field'&&!P.choosing&&Math.hypot(P.pos.x-CAVE_AT.x,P.pos.z-CAVE_AT.z)<1.9)enterCave();
}

/* ---------- the cave zone ---------- */
const CAVE={on:false,scene:new THREE.Scene(),pos:new V(),face:Math.PI,walk:0,TS:4,seen:false,busy:false};
{
  const S=CAVE.scene,BG=0x050408;
  S.background=new THREE.Color(BG);S.fog=new THREE.Fog(BG,7,24);
  S.add(new THREE.HemisphereLight(0x9a8ab8,0x2a2030,.85));
  const lamp=new THREE.PointLight(0xffd9a0,1.15,13);S.add(lamp);CAVE.lamp=lamp;
  /* maze on a grid of rooms (RW x RH); tiles are rooms, the walls between them, and a chamber on top */
  const R=seeded(12),ri=n=>R()*n|0;
  const RW=9,RH=9,OY=5,TW=RW*2+1,TH=OY+RH*2+3,TS=CAVE.TS;
  const solid=[];for(let y=0;y<TH;y++){solid.push(new Array(TW).fill(1))}
  const room=(rx,ry)=>[rx*2+1,OY+ry*2+1];
  /* the one true way: from the entrance it wanders sideways, climbs a row, wanders again, up to the chamber */
  const id=(x,y)=>y*RW+x,par=new Array(RW*RH).fill(-1),main=new Set();
  const sx=RW>>1,sy=RH-1,gx=RW>>1,gy=0;
  {let x=sx,y=sy;main.add(id(x,y));const go=(nx,ny)=>{par[id(nx,ny)]=id(x,y);x=nx;y=ny;main.add(id(x,y))};
   while(true){const tx=y===0?gx:(()=>{let t;do t=ri(RW);while(Math.abs(t-x)<2);return t})();
     while(x!==tx)go(x+Math.sign(tx-x),y);if(y===0)break;go(x,y-1);go(x,y-1)}}
  /* keep the main way, plus tiny stubs (1-2 rooms) poking off it into unused rooms, never touching another open room */
  const keep=new Set(main),link=new Map();
  const free=(x,y,from)=>x>=0&&y>=0&&x<RW&&y<RH&&!keep.has(id(x,y))&&[[1,0],[-1,0],[0,1],[0,-1]].every(([dx,dy])=>{const n=id(x+dx,y+dy);const ok=x+dx<0||y+dy<0||x+dx>=RW||y+dy>=RH;return ok||n===from||!keep.has(n)});
  [...main].forEach(m=>{const mx=m%RW,my=m/RW|0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{if(R()>.7)return;
    let px=mx,py=my,x=mx+dx,y=my+dy;const L=R()<.6?1:2;
    for(let k=0;k<L;k++){if(!free(x,y,id(px,py)))break;keep.add(id(x,y));link.set(id(x,y),id(px,py));px=x;py=y;
      const t=[[1,0],[-1,0],[0,1],[0,-1]][ri(4)];x+=t[0];y+=t[1]}})});
  main.forEach(c=>{if(par[c]>=0&&main.has(par[c]))link.set(c,par[c])});
  keep.forEach(c=>{const x=c%RW,y=c/RW|0,[tx,ty]=room(x,y);solid[ty][tx]=0;const p=link.has(c)?link.get(c):-1;
    if(p>=0){const [ux,uy]=room(p%RW,p/RW|0);solid[(ty+uy)/2][(tx+ux)/2]=0}});
  /* the entrance passage below the start room, and the crystal chamber above the goal room */
  const [ex,ey]=room(sx,sy);solid[ey+1][ex]=0;solid[ey+2][ex]=0;CAVE.exitRow=ey+2;
  const [cx,cy0]=room(gx,gy);solid[cy0-1][cx]=0;for(let y=1;y<OY;y++)for(let x=cx-3;x<=cx+3;x++)solid[y][x]=0;CAVE.chamberRow=OY-1;
  CAVE.solid=solid;CAVE.TW=TW;CAVE.TH=TH;
  const wx=tx=>(tx-TW/2+.5)*TS,wz=ty=>(ty-TH/2+.5)*TS;CAVE.wx=wx;CAVE.wz=wz;
  CAVE.start=new V(wx(ex),0,wz(ey+1));
  /* floor and walls */
  const floorT=stoneT.clone();floorT.wrapS=floorT.wrapT=THREE.RepeatWrapping;floorT.repeat.set(TW*1.5,TH*1.5);floorT.needsUpdate=true;
  S.add(mesh(new THREE.PlaneGeometry(TW*TS,TH*TS).rotateX(-Math.PI/2),lam(0x857a8c,floorT)));
  const wallG=flat(new THREE.BoxGeometry(1,1,1)),rockG=flat(new THREE.IcosahedronGeometry(1,0));
  const wallM=[lam(0x6e6478,stoneT),lam(0x5e5468,stoneT),lam(0x7a6e80,stoneT)];
  const open=(x,y)=>x>=0&&y>=0&&x<TW&&y<TH&&!solid[y][x];
  for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){if(!solid[y][x])continue;
    let edge=false;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(open(x+dx,y+dy))edge=true;if(!edge)continue;
    const h=2.6+R()*.7,m=mesh(wallG,wallM[(x*3+y)%3],wx(x),h/2,wz(y));m.scale.set(TS,h,TS);S.add(m);
    for(let i=0;i<2;i++){const r=mesh(rockG,wallM[(x+y+i)%3],wx(x)+(R()-.5)*TS*.7,h+(R()-.3)*.4,wz(y)+(R()-.5)*TS*.7);r.scale.set(.8+R()*.8,.5+R()*.6,.8+R()*.8);r.rotation.y=R()*3;S.add(r)}}
  /* crystals on the walls of open tiles, stalagmites in corners */
  const glowM=[0x7ad0ff,0xb07aff,0x7affc8].map(c=>basic(c)),halo=c=>basic(c,{transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false});
  const crystal=(x,z,k,c)=>{const g=new THREE.Group();g.position.set(x,0,z);S.add(g);
    for(let i=0;i<4;i++){const s=mesh(flat(new THREE.ConeGeometry(.16*k,(.7+R()*.7)*k,4)),glowM[c],(R()-.5)*.4*k,.3*k,(R()-.5)*.4*k);s.rotation.set((R()-.5)*.8,R()*3,(R()-.5)*.8);g.add(s)}
    const h=mesh(new THREE.SphereGeometry(.55*k,8,6),halo([0x7ad0ff,0xb07aff,0x7affc8][c]),0,.35*k,0);g.add(h);return g};
  for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){if(solid[y][x])continue;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{if(open(x+dx,y+dy))return;const r=R();
      if(r<.07)crystal(wx(x)+dx*TS*.42,wz(y)+dy*TS*.42,.8+R()*.5,ri(3));
      else if(r<.2){const s=mesh(flat(new THREE.ConeGeometry(.22+R()*.2,.6+R()*1.1,5)),wallM[ri(3)],wx(x)+dx*TS*.4+(R()-.5)*1.5*Math.abs(dy),.35,wz(y)+dy*TS*.4+(R()-.5)*1.5*Math.abs(dx));S.add(s)}})}
  /* the chamber at the end: a big crystal cluster with its own light */
  const cc=new V(wx(cx),0,wz(2));crystal(cc.x,cc.z,2.6,0);crystal(cc.x-2.2,cc.z+.8,1.5,1);crystal(cc.x+2.3,cc.z+.6,1.6,2);
  const cl=new THREE.PointLight(0x7ad0ff,1.4,18);cl.position.set(cc.x,2.5,cc.z);S.add(cl);
  /* daylight spilling in at the entrance */
  const sun=mesh(new THREE.PlaneGeometry(TS,4),basic(0xdfe8ff,{transparent:true,opacity:.85}),wx(ex),2,wz(CAVE.exitRow)+TS*.3);S.add(sun);
  const shaft=mesh(new THREE.CylinderGeometry(1.2,2.2,4,6,1,true),basic(0xdfe8ff,{transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),wx(ex),2,wz(CAVE.exitRow));S.add(shaft);
  const dl=new THREE.PointLight(0xbfd0ff,.9,11);dl.position.set(wx(ex),2.5,wz(CAVE.exitRow));S.add(dl);
}
function caveTile(x,z){return[Math.floor(x/CAVE.TS+CAVE.TW/2),Math.floor(z/CAVE.TS+CAVE.TH/2)]}
function caveCollide(p,r){const [tx,ty]=caveTile(p.x,p.z),T=CAVE.TS;
  for(let y=ty-1;y<=ty+1;y++)for(let x=tx-1;x<=tx+1;x++){const s=y<0||x<0||y>=CAVE.TH||x>=CAVE.TW||CAVE.solid[y][x];if(!s)continue;
    const x0=CAVE.wx(x)-T/2,z0=CAVE.wz(y)-T/2,qx=Math.max(x0,Math.min(x0+T,p.x)),qz=Math.max(z0,Math.min(z0+T,p.z));
    const dx=p.x-qx,dz=p.z-qz,d=Math.hypot(dx,dz);if(d<r&&d>1e-5){p.x=qx+dx/d*r;p.z=qz+dz/d*r}}}
function enterCave(){
  if(CAVE.on||CAVE.busy||B.state!=='field')return;CAVE.busy=true;
  wipe(()=>{CAVE.on=true;CAVE.busy=false;CAVE.scene.add(wiz);CAVE.pos.copy(CAVE.start);CAVE.face=Math.PI;cam.yaw=0;CAVE.pitch=cam.pitch;
    for(const k in keys)keys[k]=false;
    toast(CAVE.seen?'The cave':'The cave<small>Find the way through. Walk back into the light to leave.</small>');CAVE.seen=true;canvas.focus()});
}
function exitCave(){
  if(!CAVE.on||CAVE.busy)return;CAVE.busy=true;
  wipe(()=>{CAVE.on=false;CAVE.busy=false;scene.add(wiz);
    P.pos.set(CAVE_AT.x+CAVE_IN.x*3.4,0,CAVE_AT.z+CAVE_IN.z*3.4);P.face=Math.atan2(CAVE_IN.x,CAVE_IN.z);cam.yaw=P.face+Math.PI;
    if(CAVE.pitch!=null)cam.pitch=CAVE.pitch;B.walked=0;for(const k in keys)keys[k]=false});
}
function caveStep(dt){
  const t=clock.elapsedTime;
  if(keys.KeyQ)cam.yaw+=dt*2.2;if(keys.KeyE)cam.yaw-=dt*2.2;
  cam.pitch=Math.max(cam.pitch,.85); // look down into the corridors so the walls don't hide the wizard
  let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x;
  let iz=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-stick.y;
  const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
  const mv=new V(-Math.sin(cam.yaw),0,-Math.cos(cam.yaw)).multiplyScalar(iz).addScaledVector(new V(Math.cos(cam.yaw),0,-Math.sin(cam.yaw)),ix);
  const moving=mv.lengthSq()>.01&&!CAVE.busy;
  if(moving){CAVE.pos.addScaledVector(mv,P.spd*dt);CAVE.face=angLerp(CAVE.face,Math.atan2(mv.x,mv.z),Math.min(1,dt*12));CAVE.walk+=dt*9*Math.min(1,mv.length());
    if(stick.id!==null)cam.yaw=angLerp(cam.yaw,CAVE.face+Math.PI,dt*1.2)}
  caveCollide(CAVE.pos,.45);
  const [,ty]=caveTile(CAVE.pos.x,CAVE.pos.z);
  if(ty>=CAVE.exitRow)exitCave();
  if(ty<=CAVE.chamberRow&&!CAVE.found){CAVE.found=true;toast('The crystal chamber<small>The deepest part of the cave</small>')}
  const sw=moving?Math.sin(CAVE.walk):0;
  wiz.position.copy(CAVE.pos);wiz.position.y=moving?Math.abs(Math.cos(CAVE.walk))*.08:Math.sin(t*2)*.015;wiz.rotation.y=CAVE.face;
  armL.rotation.x=sw*.6;armR.rotation.x=-sw*.5;cape.rotation.x=moving?.16+Math.abs(sw)*.06:.03;
  CAVE.lamp.position.set(CAVE.pos.x,2.2,CAVE.pos.z);
  const tgt=CAVE.pos.clone().setY(1.2);
  camera.position.set(tgt.x+Math.sin(cam.yaw)*Math.cos(cam.pitch)*cam.dist,tgt.y+Math.sin(cam.pitch)*cam.dist,tgt.z+Math.cos(cam.yaw)*Math.cos(cam.pitch)*cam.dist);
  camera.lookAt(tgt);
  if(toastT>0&&(toastT-=dt)<=0)$('#toast').classList.remove('on');
}
