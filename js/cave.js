// The cave in the south-west mountains, and G-07, the guard at its mouth.
// Overworld: G-07 (the bald, scarred guard with the eyepatch and mace) blocks the mouth until Sledge is beaten
// (P.bossDown), then steps aside. Walking into the mouth after that loads the cave zone.
// Cave zone: built in the main scene far east of the field (x = CAVE.CX), so battles, spells and creatures work
// there exactly as outside. Entering swaps the lights and fog for the dark; leaving swaps them back.
// The tunnels are the red paths Metroid drew on the map page (CAVE_PATHS). Walk back into the light at the entrance to leave.
// Cave encounters: Cave Bat, Burrow Mole, Goblin (js/cave-creatures.js).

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
  if(CAVE.on)caveFrame();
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
const CAVE_PATHS=[[[-1.3,42.4],[-1.7,42.2],[-1.9,41],[-1.5,39.9],[-1.5,37.6],[-1.9,36.7],[-2.1,30],[-1,29.8],[-0.6,30.2],[-0.1,33.7],[0.4,34.3],[0.2,41.2],[-0.3,41.5],[-0.5,39.5],[-0.8,39.5],[-1,38.7],[-1.4,31.8],[-1.7,31.4],[-1.7,36.2],[-0.6,41.7],[0.2,42.6],[-0.5,42.9],[-0.8,42.4],[-1.4,42.4],[-1.7,43.5],[1.3,43.8],[1.3,41.8],[0.9,39.2],[0.6,39.2],[0.6,31.6],[0.2,29.8],[-1.7,28.9],[-1.7,28.6],[-2.3,28.6],[-3.1,30],[-4.2,30.7],[-4,31.8],[-3.5,31.6],[-3.5,29.1],[-4,28.9],[-4,28.4],[-4.4,28.4],[-4.6,30.2],[-5.4,30.7],[-5.8,31.8],[-6.3,31.4],[-6.3,29.8],[-6.1,29.3],[-3.5,29.5],[-1.9,30.5],[-1,29.8],[0.8,30],[0.8,28.6],[0,27.2],[-2.3,26.6],[-2.3,26.3],[-6,26.8],[-6.7,28.2],[-6.7,29.1],[-4.4,28.6],[-3.3,27.7],[-4.6,27.2],[-5.6,29.1],[-5.6,31.4],[-4,31.8],[-4.4,30.7],[-5.8,30.7],[-6.7,31.4],[-6.5,32.3],[-5.2,33],[-4,33],[-4.6,30.9],[-6.7,30.9],[-6.9,32],[-5.6,32.8],[-5.2,32.6],[-5.2,31.8],[-6,30.5],[-7.4,29.8],[-8.3,29.8],[-8.8,30.5],[-8.6,31.6],[-7.2,32],[-6.3,32],[-6.1,31.6],[-5.8,30.5],[-6,28.6],[-6.9,27.2],[-7.7,27.1],[-8.6,28.8],[-8.4,30.7],[-7.9,31.4],[-6.7,31.4],[-5.4,30.5],[-4.7,29.5],[-4.7,28.4],[-6.5,26.8],[-8.3,27.4],[-9,28.6],[-9.2,30.5],[-8.6,31.4],[-7.7,31.8],[-6.3,31.6],[-6.1,29.3],[-7.8,27.5],[-9,27.1],[-10,28.8],[-10,31.4],[-8.4,32.3],[-7.2,31.8],[-6.5,30.7],[-6.7,28.6],[-8.1,27.7],[-9.2,28.2],[-10,29.3],[-9.8,32.5],[-9,33.2],[-6.1,33.4],[-2.9,32.8],[-2.9,33.2],[-4.4,33.7],[-7.7,33.7],[-10.4,32.6],[-11.8,30],[-11.8,27.2],[-10.7,26.3],[-5.8,25.4],[-1.9,25.4],[-1.5,25.9],[-0.6,26.1],[0.2,27.2],[0.4,26.1],[-0.8,25.4],[-5.4,25.2],[-11.1,28.4],[-11.5,27.2],[-10.9,25.7],[-5.6,24.5],[-0.8,24.5],[1.3,25.6],[2.2,29.3],[2.5,29.3],[2.5,30],[1.5,30.7],[1.5,31.4],[0.9,32],[1.5,31.8],[2,30.9],[2.2,28.9],[2.9,28.9],[4.8,29.3],[6.6,30.7],[8,31.1],[11.7,31.4],[9.8,31.4],[7.8,30.5],[5,30.3],[2.9,29.5],[4,30.5],[6.3,31.1],[7.3,31.8],[13.5,31.8],[12.6,32],[12.6,32.3],[12.1,32.3],[12.1,28.9],[13.5,27.5],[13.7,26.8],[14.6,26.1],[17.2,25.4],[20.6,25.6],[22,26.1],[23.6,28.2],[25,29.3],[25.5,30.5],[25.5,31.8],[24.8,33.7],[21.8,36],[17.9,36],[14.7,33],[14.2,32.1],[13.3,32.8],[13.3,33.7],[14,35.1],[15.5,35.7],[15.5,36],[16.9,36.2],[19.9,36.4],[23.2,34.6],[23.6,32.3],[23.4,31.2],[21.8,28.6],[19.7,26.6],[16.3,26.1],[14,28.4],[13.5,29.3],[13.5,30.5],[14.9,29.1],[16.3,28.6],[19.5,28.6],[21.8,30.5],[22.7,32],[22.7,33.2],[22,33.7],[20.2,33.9],[18.1,33.7],[16.5,31.6],[16.1,30],[15.6,30],[15.3,30.5],[15.5,32.3],[16.5,33],[18.1,33.2],[19.5,33.9],[20.6,33.7],[21.1,33.2],[20.9,30.9],[20.2,30.3],[19.3,30.3],[18.1,29.5],[17.6,29.7],[17.6,30.7],[18.1,31.4],[19.2,31.8],[20.6,32],[20.6,31.4],[20.2,30.9],[18.8,30.7],[17.9,28],[17,27.1],[17.2,27.7],[18.1,28.2],[21.8,29.7],[23.8,31.8],[24.1,31.8],[24.1,31.2],[23.4,29.8],[22.5,29.5],[21.8,30.2],[21.1,32.3],[20.4,33.2],[20.4,34.1],[19.3,34.3],[19.3,34.6],[17.6,34.6],[17.6,34.1],[20.6,33.9],[22,33.2],[21.6,31.8]],
[[-10.3,26.8],[-12,28.6],[-14.7,30.2],[-13,29.8],[-12,30],[-15.2,30.7],[-16.6,31.6],[-17.8,31.4],[-18,30.9],[-19.6,30.7],[-20.3,29.5],[-20.1,30.5],[-18.2,31.1],[-16.4,30.9],[-15.9,30.3],[-15.9,29.5],[-19.6,28.9],[-21.4,27.2],[-22.6,27.2],[-22.6,27.7],[-20.8,28.2],[-20.3,29.5],[-21,29.3],[-21.6,28.2],[-23.9,28.2],[-25.1,29.3],[-25.3,29.1],[-25.3,29.5],[-24.7,29.5],[-23.5,28.6],[-23.1,27.5],[-22.8,27.5],[-22.8,26.6],[-25.1,27.4],[-26,29.3],[-26.2,31.6],[-25.4,33.4],[-24.9,33.4],[-24.7,34.3],[-26.2,30.5],[-27,30.3],[-26.8,31.6],[-26.5,31.6],[-26.5,33],[-24.9,35.5],[-24,36.2],[-23.1,38.3],[-24.4,34.9],[-24.7,34.9],[-24.7,34.1],[-24.7,34.6],[-24.2,34.8],[-23.1,37.1],[-22.4,39.9],[-21.9,40.3],[-21.9,40.6],[-22.4,40.4],[-24.2,36.9],[-22.4,40.3],[-22.2,41.8],[-24.4,38.7],[-24.4,37.6],[-22.4,41.2],[-22.4,43.3],[-23.3,45.2],[-23.1,43.3],[-21.9,40.1],[-21.4,40.3],[-21.2,41.2],[-21.2,43.3],[-21.6,44.5],[-23.5,46.6],[-27.9,47.2],[-29.7,47.2],[-31.1,46.6],[-31.1,46.1],[-31.8,46.1],[-33.9,43.6],[-35.4,39.2],[-35.4,37.8],[-35.9,37.2],[-35.9,28.2],[-36.4,23.4],[-36,22.5],[-35.5,10.2]],
[[-35.4,-2.2],[-35.5,8.9],[-35,10.4]],
[[-35,6.3],[-33.2,9.1],[-30,11.2],[-28.6,13.9],[-28.3,13.9],[-28.8,13.7]],
[[-28.3,14.6],[-27.9,15.3],[-25.1,15.1]],
[[-24.6,14.6],[-25.1,14.3],[-27.2,14.5],[-27.9,14.9],[-28.1,16.1],[-28.1,13.7],[-27.7,14.8],[-23.5,14.8],[-22.6,14.2],[-22.4,13.5],[-23,12.3],[-24.9,12.3],[-25.8,12.7],[-27.2,14.8],[-27,16.7],[-26.5,17.1],[-25.1,17.1],[-24.2,16.5],[-23.5,15.1],[-23.9,13.7],[-25.8,13.3],[-26.7,13.5],[-27.4,14.4],[-26.8,16],[-25.8,16.4],[-23.1,16.2],[-21.4,14.6],[-21.2,13.5],[-21.6,12.3],[-23.3,12.3],[-24.9,13],[-27,15.3],[-26.5,17.6],[-25.4,18.2],[-23.7,18.2],[-22.2,16.2],[-22.2,15.1],[-22.8,13.7],[-24.2,12.8],[-25.8,12.8],[-26.7,13.9],[-27,15.5],[-26.3,17.6],[-25.1,18.1],[-23.1,17.9],[-21.9,16.5],[-21.4,14.6],[-22.8,12.3],[-24.9,11.6],[-26.5,12.5],[-27.6,14.4],[-27.6,15.8],[-26.5,17.6],[-24.5,18.7],[-23.1,18.7],[-21.9,17.6],[-21.7,15.1],[-23.3,13],[-25.1,12.1],[-26.5,12.7],[-27.9,14.6],[-27.7,16.7],[-26.3,18.2],[-24.2,18.5],[-22.8,18.1],[-20.5,16],[-20.1,14.8],[-20.3,13.5],[-21.6,12.1],[-24.4,11.4],[-26.5,12.3],[-28.8,14.8],[-29,16.4],[-27.7,17.8],[-23.1,18.5],[-21.7,18.1],[-19.9,16.7],[-18.9,15.3],[-18.9,14.2],[-19.6,12.5],[-21.4,11.4],[-23.3,11],[-26,11.8],[-26.7,12.5],[-27.2,15.5],[-26.8,16.7],[-25.1,17.8],[-23.1,18.1],[-21.2,17.4],[-20.5,16.2],[-21,14.4],[-22.8,12.5],[-23.5,12.3],[-24.4,12.3],[-25.8,13.2],[-27.6,14.8],[-28.3,16.4],[-28.3,17.6],[-26.5,18.1],[-24,16.7],[-23.3,16],[-22.2,13.5],[-21.7,13.5]],
[[-18.2,15],[-15.5,14.7],[-15.5,11.9],[-11.1,11.2]],
[[-11.4,11.1],[-5.5,10.1]],
[[-5.3,9.2],[-5.5,4.5]],
[[-6,4.7],[-1.2,4.8]],
[[-4.6,3.4],[-5.9,4.2],[-7.2,6.1],[-7.2,7.2]],
[[-6.7,5.8],[-7.2,7.3],[-7.2,9.3]],
[[-6.7,5.7],[-6.2,4.9],[-5.7,4.9],[-3.7,3.4],[-2.4,3.4],[-0.5,4.7],[-0.5,4.2],[-1.9,4.1],[-4.7,5.3],[-5.9,6.1],[-7.3,8.8],[-8.4,9.4],[-8.8,10.1],[-9.3,10.1],[-8.4,9.5],[-7.4,8],[-9.3,8.6],[-10.1,9.4],[-12.6,9.8],[-13.4,10.7],[-15.3,11.5],[-16.1,12.3],[-15.9,13.6],[-16.3,14],[-17.4,14.2],[-17,13.4],[-14.5,12.4],[-14.1,11.7],[-13.8,11.9],[-14.3,11.9],[-15.7,13.4],[-16.1,13.4],[-16.1,13.8],[-15.1,13.7],[-11.3,11.7],[-11.9,11.7],[-14,13.4],[-13.4,13.4],[-10.9,11.7],[-7.2,10.1],[-5.3,9.7],[-6.1,9.8],[-7.6,11.7],[-7.2,10.7],[-3.4,6.7],[-2.8,6.6],[-2.2,6.6],[-6.8,9.8],[-0.7,4.7],[-0.7,5.1],[-6.5,10.3],[-10.1,11.3],[-14.9,14.7],[-18,15.7],[-18.4,16.1],[-16.8,15.7],[-18,16.1],[-18.2,16.7],[-19.9,16.9],[-20.3,17.3],[-19.5,17.2],[-18,16.2],[-17.4,16.2],[-17,15.5],[-15.1,14.2],[-10.7,12.6],[-9.3,11.7],[-6.8,10.9],[-5.3,9.7],[-4.7,9.7],[-4.5,9.2],[-3.4,8.8],[1.2,4.7],[-0.3,5.5],[0.3,4.5],[1.2,4.2]],
[[-5.4,3.2],[-5.3,-0.1],[-4.9,-0.8]],
[[-4.4,-0.7],[-4.3,-1.2],[-3.7,-1.4],[0.1,-1.4],[3,-0.8],[6.6,1.3],[8,3.2]],
[[-4.8,-0.8],[-5.3,-0.8],[-5.5,-3.4],[-10.1,-3.4],[-11.8,-3.1],[-11.8,-2.8],[-14,-2.7],[-14,-2.4],[-19.7,-2.3],[-19.7,-2],[-20.5,-1.8],[-21.8,-1.8],[-21.9,0.9],[-21.3,3.4],[-25.5,3.4],[-18,3.4],[-18,6.1],[-24.3,6.1],[-26.1,6.5],[-25.8,4.7],[-23.8,4.7],[-23.3,5.1],[-18.8,5.1]],
[[8.7,3.8],[9.1,4.7],[11.4,5.3],[13.3,6.7],[14.3,9.2]],
[[8.6,2.9],[12.8,5.6]],
[[14.3,9.4],[15.9,13.7],[18.7,15],[22.4,15],[22.6,12.8],[24.7,12.8],[26.6,13.4],[26.8,12.6],[30.4,12],[30.5,11.1],[30.8,11.1],[30.8,1.7],[30.2,-0.8],[29.9,-0.9],[29.8,-2.4],[25.6,-1.8],[32.4,-2.2],[34.9,-2],[35.4,-0.6],[35.5,1.9],[27,1.9],[26.6,-0.1],[35.1,0.1],[33.7,-0.1],[33.5,-0.8],[32.7,-1.2],[26.2,-1],[27.4,2.7],[35.8,2.6],[35.6,-1.8],[31.8,-2.2],[24.5,-2.2],[25.5,1.5],[26.4,1.7],[26.8,3.2],[37.2,3.6]],
[[37.5,-2],[37.3,4.4]]];
const CAVE={on:false,CX:1000,TS:1,seen:false,busy:false,root:new THREE.Group()};
{
  const S=CAVE.root;S.position.x=CAVE.CX;scene.add(S);
  const lamp=new THREE.PointLight(0xffd9a0,0,13);scene.add(lamp);CAVE.lamp=lamp;
  /* The walkable floor is the red paths Metroid drew on the map page's Cave tab (Dec 18), traced in cave
     coordinates (x,z from -52 to 52; the way out is at the bottom, z = +46). Each stroke is widened into a tunnel
     and the floor is rasterised onto a 1-unit grid; every other cell is rock. */
  const R=seeded(12),ri=n=>R()*n|0;
  const TS=CAVE.TS,TW=104,TH=104,HALF=52,HW=1.9;
  const solid=[];for(let y=0;y<TH;y++)solid.push(new Array(TW).fill(1));
  const wx=tx=>(tx-TW/2+.5)*TS,wz=ty=>(ty-TH/2+.5)*TS;CAVE.wx=wx;CAVE.wz=wz;
  const carve=(a,b,w)=>{const x0=Math.max(0,Math.floor(Math.min(a[0],b[0])-w+HALF)),x1=Math.min(TW-1,Math.ceil(Math.max(a[0],b[0])+w+HALF)),
      z0=Math.max(0,Math.floor(Math.min(a[1],b[1])-w+HALF)),z1=Math.min(TH-1,Math.ceil(Math.max(a[1],b[1])+w+HALF));
    const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
    for(let ty=z0;ty<=z1;ty++)for(let tx=x0;tx<=x1;tx++){const px=wx(tx),pz=wz(ty);let u=l?((px-a[0])*dx+(pz-a[1])*dz)/l:0;u=u<0?0:u>1?1:u;
      if(Math.hypot(a[0]+u*dx-px,a[1]+u*dz-pz)<w)solid[ty][tx]=0}};
  CAVE_PATHS.forEach(p=>{if(p.length===1)carve(p[0],p[0],HW);for(let i=0;i+1<p.length;i++)carve(p[i],p[i+1],HW)});
  /* the way in: a short straight passage up from the daylight */
  carve([0,40],[0,49],1.7);
  const ex=TW/2,ey=Math.floor(46+HALF);CAVE.exitRow=ey;CAVE.chamberRow=-1;
  for(let y=ey+3;y<TH;y++)for(let x=0;x<TW;x++)solid[y][x]=1;
  CAVE.solid=solid;CAVE.TW=TW;CAVE.TH=TH;
  CAVE.start=new V(CAVE.CX,0,42);
  /* floor and walls (one instanced mesh for the wall blocks and one for the rubble on top) */
  const floorT=stoneT.clone();floorT.wrapS=floorT.wrapT=THREE.RepeatWrapping;floorT.repeat.set(70,70);floorT.needsUpdate=true;
  S.add(mesh(new THREE.PlaneGeometry(TW*TS,TH*TS).rotateX(-Math.PI/2),lam(0x857a8c,floorT)));
  const wallG=flat(new THREE.BoxGeometry(1,1,1)),rockG=flat(new THREE.IcosahedronGeometry(1,0));
  const wallM=[lam(0x6e6478,stoneT),lam(0x5e5468,stoneT),lam(0x7a6e80,stoneT)];
  const open=(x,y)=>x>=0&&y>=0&&x<TW&&y<TH&&!solid[y][x];
  const edges=[];for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){if(!solid[y][x])continue;
    let e=false;for(let dy=-1;dy<=1&&!e;dy++)for(let dx=-1;dx<=1;dx++)if(open(x+dx,y+dy)){e=true;break}if(e)edges.push([x,y])}
  const wallI=new THREE.InstancedMesh(wallG,lam(0xffffff,stoneT),edges.length),rockI=new THREE.InstancedMesh(rockG,lam(0xffffff,stoneT),edges.length);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new V(),ps=new V(),col=new THREE.Color(),tints=[0x6e6478,0x5e5468,0x7a6e80];
  edges.forEach(([x,y],i)=>{const h=1.1+R()*.4;ps.set(wx(x),h/2,wz(y));sc.set(TS*1.02,h,TS*1.02);q.identity();m4.compose(ps,q,sc);wallI.setMatrixAt(i,m4);wallI.setColorAt(i,col.setHex(tints[ri(3)]));
    ps.set(wx(x)+(R()-.5)*.6,h+(R()-.4)*.3,wz(y)+(R()-.5)*.6);sc.set(.45+R()*.4,.2+R()*.25,.45+R()*.4);q.setFromAxisAngle(new V(0,1,0),R()*3);m4.compose(ps,q,sc);rockI.setMatrixAt(i,m4);rockI.setColorAt(i,col.setHex(tints[ri(3)]))});
  S.add(wallI);S.add(rockI);
  /* stalagmites here and there along the walls */
  edges.forEach(([x,y])=>{if(R()>.05)return;const n=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>open(x+dx,y+dy));if(!n)return;
    S.add(mesh(flat(new THREE.ConeGeometry(.2+R()*.15,.5+R()*.9,5)),wallM[ri(3)],wx(x)+n[0]*.75,.3,wz(y)+n[1]*.75))});
  /* daylight spilling in at the entrance */
  const sun=mesh(new THREE.PlaneGeometry(4,4),basic(0xdfe8ff,{transparent:true,opacity:.85}),0,2,wz(ey)+1.6);S.add(sun);
  const shaft=mesh(new THREE.CylinderGeometry(1.2,2.2,4,6,1,true),basic(0xdfe8ff,{transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),0,2,wz(ey));S.add(shaft);
  const dl=new THREE.PointLight(0xbfd0ff,.9,11);dl.position.set(0,2.5,wz(ey));S.add(dl);
}
/* tiles: x,z are world positions (the cave sits at x+CAVE.CX) */
function caveTile(x,z){return[Math.floor((x-CAVE.CX)/CAVE.TS+CAVE.TW/2),Math.floor(z/CAVE.TS+CAVE.TH/2)]}
const caveSolid=(x,y)=>y<0||x<0||y>=CAVE.TH||x>=CAVE.TW||CAVE.solid[y][x]||(y>=CAVE.exitRow&&Math.abs(x-CAVE.TW/2)<4&&B.state!=='field'); // no stepping out mid-battle
function caveCollide(p,r){const T=CAVE.TS;let [tx,ty]=caveTile(p.x,p.z);
  /* centre ended up inside rock: pop out through the nearest open side */
  if(caveSolid(tx,ty)){let best=null,bd=1e9;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{if(caveSolid(tx+dx,ty+dy))return;
      const cx=CAVE.wx(tx)+CAVE.CX+dx*T/2,cz=CAVE.wz(ty)+dy*T/2,d=Math.abs(dx?p.x-cx:p.z-cz);if(d<bd){bd=d;best=[dx,dy,cx,cz]}});
    if(best){if(best[0])p.x=best[2]+best[0]*r;else p.z=best[3]+best[1]*r;[tx,ty]=caveTile(p.x,p.z)}}
  for(let y=ty-1;y<=ty+1;y++)for(let x=tx-1;x<=tx+1;x++){if(!caveSolid(x,y))continue;
    const x0=CAVE.wx(x)+CAVE.CX-T/2,z0=CAVE.wz(y)-T/2,qx=Math.max(x0,Math.min(x0+T,p.x)),qz=Math.max(z0,Math.min(z0+T,p.z));
    const dx=p.x-qx,dz=p.z-qz,d=Math.hypot(dx,dz);if(d<r&&d>1e-5){p.x=qx+dx/d*r;p.z=qz+dz/d*r}}}
/* where creatures appear in a cave battle: open tiles 1-3 steps from the player, nearest to where they'd normally stand */
function caveSpawn(pos,i){if(i===0)CAVE.used=new Set();const [px,py]=caveTile(P.pos.x,P.pos.z),seen=new Map([[px+','+py,0]]),q=[[px,py]],c=[];
  while(q.length){const [x,y]=q.shift(),d=seen.get(x+','+y);if(d>=5&&!CAVE.used.has(x+','+y))c.push([x,y,d]);if(d>=10)continue;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const k=(x+dx)+','+(y+dy);if(!caveSolid(x+dx,y+dy)&&!seen.has(k)){seen.set(k,d+1);q.push([x+dx,y+dy])}})}
  if(!c.length)return;
  const w=([x,y,d])=>Math.hypot(CAVE.wx(x)+CAVE.CX-pos.x,CAVE.wz(y)-pos.z)+(d<6?3:0);
  c.sort((a,b)=>w(a)-w(b));const t=c[0];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)CAVE.used.add((t[0]+dx)+','+(t[1]+dy));
  pos.set(CAVE.wx(t[0])+CAVE.CX,0,CAVE.wz(t[1]))}
/* the dark: swap the field's sky, fog and lights for the cave's, and back */
const caveEnv=(()=>{const hemi=scene.children.find(o=>o.isHemisphereLight),dirs=scene.children.filter(o=>o.isDirectionalLight);
  const field={bg:scene.background.clone(),fc:scene.fog.color.clone(),near:scene.fog.near,far:scene.fog.far,hi:hemi.intensity,hc:hemi.color.clone(),hg:hemi.groundColor.clone(),di:dirs.map(d=>d.intensity)};
  return on=>{if(on){scene.background.setHex(0x050408);scene.fog.color.setHex(0x050408);scene.fog.near=7;scene.fog.far=24;hemi.color.setHex(0x9a8ab8);hemi.groundColor.setHex(0x2a2030);hemi.intensity=.85;dirs.forEach(d=>d.intensity=0);CAVE.lamp.intensity=1.15}
    else{scene.background.copy(field.bg);scene.fog.color.copy(field.fc);scene.fog.near=field.near;scene.fog.far=field.far;hemi.color.copy(field.hc);hemi.groundColor.copy(field.hg);hemi.intensity=field.hi;dirs.forEach((d,i)=>d.intensity=field.di[i]);CAVE.lamp.intensity=0}}})();
function enterCave(){
  if(CAVE.on||CAVE.busy||B.state!=='field')return;CAVE.busy=true;
  wipe(()=>{CAVE.on=true;CAVE.busy=false;caveEnv(true);P.pos.copy(CAVE.start);P.face=Math.PI;cam.yaw=0;CAVE.pitch=cam.pitch;B.walked=0;B.next=rnd(18,34);
    for(const k in keys)keys[k]=false;
    toast(CAVE.seen?'The cave':'The cave<small>Find the way through. Walk back into the light to leave.</small>');CAVE.seen=true;canvas.focus()});
}
function leaveCaveState(){CAVE.on=false;caveEnv(false);if(CAVE.pitch!=null)cam.pitch=CAVE.pitch}
function exitCave(){
  if(!CAVE.on||CAVE.busy)return;CAVE.busy=true;
  wipe(()=>{leaveCaveState();CAVE.busy=false;
    P.pos.set(CAVE_AT.x+CAVE_IN.x*3.4,0,CAVE_AT.z+CAVE_IN.z*3.4);P.face=Math.atan2(CAVE_IN.x,CAVE_IN.z);cam.yaw=P.face+Math.PI;
    B.walked=0;for(const k in keys)keys[k]=false});
}
/* runs every frame from the main loop while in the cave */
function caveFrame(){
  cam.pitch=Math.max(cam.pitch,.7); // look down into the corridors so the walls don't hide the wizard
  CAVE.lamp.position.set(P.pos.x,2.2,P.pos.z);
  if(B.state!=='field'||CAVE.busy)return;
  const [,ty]=caveTile(P.pos.x,P.pos.z);
  if(ty>=CAVE.exitRow&&Math.abs(P.pos.x-CAVE.CX)<2.5)exitCave();
  if(ty<=CAVE.chamberRow&&!CAVE.found){CAVE.found=true;toast('The deepest chamber<small>The end of the cave, for now</small>')}
}
