// The cave in the south-west mountains, and G-07, the guard at its mouth.
// Overworld: G-07 (the bald, scarred guard with the eyepatch and mace) blocks the mouth until Sledge is beaten
// (P.bossDown), then steps aside. Walking into the mouth after that loads the cave zone.
// Cave zone: built in the main scene far east of the field (x = CAVE.CX), so battles, spells and creatures work
// there exactly as outside. Entering swaps the lights and fog for the dark; leaving swaps them back.
// A fixed maze: one easy winding way from the entrance to a chamber at the far end, with lots of tiny dead ends
// (one or two rooms long) branching off it. Walk back into the light at the entrance to leave.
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
const CAVE={on:false,CX:1000,TS:4,seen:false,busy:false,root:new THREE.Group()};
{
  const S=CAVE.root;S.position.x=CAVE.CX;scene.add(S);
  const lamp=new THREE.PointLight(0xffd9a0,0,13);scene.add(lamp);CAVE.lamp=lamp;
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
  /* the entrance passage below the start room, and the chamber above the goal room */
  const [ex,ey]=room(sx,sy);solid[ey+1][ex]=0;solid[ey+2][ex]=0;CAVE.exitRow=ey+2;
  const [cx,cy0]=room(gx,gy);solid[cy0-1][cx]=0;for(let y=1;y<OY;y++)for(let x=cx-3;x<=cx+3;x++)solid[y][x]=0;CAVE.chamberRow=OY-1;
  CAVE.solid=solid;CAVE.TW=TW;CAVE.TH=TH;
  const wx=tx=>(tx-TW/2+.5)*TS,wz=ty=>(ty-TH/2+.5)*TS;CAVE.wx=wx;CAVE.wz=wz;
  CAVE.start=new V(wx(ex)+CAVE.CX,0,wz(ey+1));
  /* floor and walls */
  const floorT=stoneT.clone();floorT.wrapS=floorT.wrapT=THREE.RepeatWrapping;floorT.repeat.set(TW*1.5,TH*1.5);floorT.needsUpdate=true;
  S.add(mesh(new THREE.PlaneGeometry(TW*TS,TH*TS).rotateX(-Math.PI/2),lam(0x857a8c,floorT)));
  const wallG=flat(new THREE.BoxGeometry(1,1,1)),rockG=flat(new THREE.IcosahedronGeometry(1,0));
  const wallM=[lam(0x6e6478,stoneT),lam(0x5e5468,stoneT),lam(0x7a6e80,stoneT)];
  const open=(x,y)=>x>=0&&y>=0&&x<TW&&y<TH&&!solid[y][x];
  for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){if(!solid[y][x])continue;
    let edge=false;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(open(x+dx,y+dy))edge=true;if(!edge)continue;
    const h=1.5+R()*.5,m=mesh(wallG,wallM[(x*3+y)%3],wx(x),h/2,wz(y));m.scale.set(TS,h,TS);S.add(m);
    for(let i=0;i<2;i++){const r=mesh(rockG,wallM[(x+y+i)%3],wx(x)+(R()-.5)*TS*.7,h+(R()-.3)*.4,wz(y)+(R()-.5)*TS*.7);r.scale.set(.8+R()*.8,.5+R()*.6,.8+R()*.8);r.rotation.y=R()*3;S.add(r)}}
  /* stalagmites by the walls (no crystals, by the person's choice) */
  for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){if(solid[y][x])continue;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{if(open(x+dx,y+dy))return;const r=R();
      if(r<.2){const s=mesh(flat(new THREE.ConeGeometry(.22+R()*.2,.6+R()*1.1,5)),wallM[ri(3)],wx(x)+dx*TS*.4+(R()-.5)*1.5*Math.abs(dy),.35,wz(y)+dy*TS*.4+(R()-.5)*1.5*Math.abs(dx));S.add(s)}})}
  /* daylight spilling in at the entrance */
  const sun=mesh(new THREE.PlaneGeometry(TS,4),basic(0xdfe8ff,{transparent:true,opacity:.85}),wx(ex),2,wz(CAVE.exitRow)+TS*.3);S.add(sun);
  const shaft=mesh(new THREE.CylinderGeometry(1.2,2.2,4,6,1,true),basic(0xdfe8ff,{transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),wx(ex),2,wz(CAVE.exitRow));S.add(shaft);
  const dl=new THREE.PointLight(0xbfd0ff,.9,11);dl.position.set(wx(ex),2.5,wz(CAVE.exitRow));S.add(dl);
}
/* tiles: x,z are world positions (the cave sits at x+CAVE.CX) */
function caveTile(x,z){return[Math.floor((x-CAVE.CX)/CAVE.TS+CAVE.TW/2),Math.floor(z/CAVE.TS+CAVE.TH/2)]}
const caveSolid=(x,y)=>y<0||x<0||y>=CAVE.TH||x>=CAVE.TW||CAVE.solid[y][x]||(y>=CAVE.exitRow&&B.state!=='field'); // no stepping out mid-battle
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
  while(q.length){const [x,y]=q.shift(),d=seen.get(x+','+y);if(d>=1&&!CAVE.used.has(x+','+y))c.push([x,y,d]);if(d>=3)continue;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const k=(x+dx)+','+(y+dy);if(!caveSolid(x+dx,y+dy)&&!seen.has(k)){seen.set(k,d+1);q.push([x+dx,y+dy])}})}
  if(!c.length)return;
  const w=([x,y,d])=>Math.hypot(CAVE.wx(x)+CAVE.CX-pos.x,CAVE.wz(y)-pos.z)+(d<2?3:0);
  c.sort((a,b)=>w(a)-w(b));const t=c[0];CAVE.used.add(t[0]+','+t[1]);
  pos.set(CAVE.wx(t[0])+CAVE.CX+rnd(-.6,.6),0,CAVE.wz(t[1])+rnd(-.6,.6))}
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
  if(ty>=CAVE.exitRow)exitCave();
  if(ty<=CAVE.chamberRow&&!CAVE.found){CAVE.found=true;toast('The deepest chamber<small>The end of the cave, for now</small>')}
}
