// Debug tool: viewing rooms. Each room is a separate scene with models lined up and idling.
// GAL.addRoom registers a room and its toggle button (top right): the "NPC room" here, the "Monster room" in js/monster-room.js.
// Rooms render at screen resolution (RES_H), not the field's 240 px.
// While in a room, battles, casting and the field are paused; walking and the camera work as usual.
// A room's figs are {pos:V (for bumping into), r (bump radius), tick(t,dt)}.
const GAL={on:false,room:null,rooms:{},scene:null,pos:new V(),face:Math.PI,walk:0};
/* text sprites for ids, names and row signs */
GAL.label=function(txt,h,col){const cv=document.createElement('canvas'),x=cv.getContext('2d');const fs=48;x.font=`${fs}px VT323, monospace`;
  const w=Math.ceil(x.measureText(txt).width)+24;cv.width=w;cv.height=fs+12;x.font=`${fs}px VT323, monospace`;
  x.fillStyle='rgba(20,12,40,.78)';x.fillRect(0,0,cv.width,cv.height);x.fillStyle=col||'#ffd65a';x.textBaseline='middle';x.fillText(txt,12,cv.height/2+2);
  const t=new THREE.CanvasTexture(cv);t.minFilter=THREE.LinearFilter;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false}));s.scale.set(h*cv.width/cv.height,h,1);return s};
/* a stone hall W x D (half sizes) with torches; o: {id, btn (button id), title (button text), bg, spawnZ} */
GAL.addRoom=function(o){
  const S=new THREE.Scene(),BG=o.bg||0x1b1330,W=o.W,D=o.D;
  S.background=new THREE.Color(BG);S.fog=new THREE.Fog(BG,22,55+Math.max(W,D));
  S.add(new THREE.HemisphereLight(0xd8ccff,0x3a3040,.95));
  {const f=new THREE.DirectionalLight(0xbfc8ff,.45);f.position.set(-5,4,-7);S.add(f)}
  {const s=new THREE.DirectionalLight(0xffe2b8,.85);s.position.set(5,10,4);S.add(s)}
  const floorT=stoneT.clone();floorT.wrapS=floorT.wrapT=THREE.RepeatWrapping;floorT.repeat.set(W,D);floorT.needsUpdate=true;
  S.add(mesh(new THREE.PlaneGeometry(W*2+2,D*2+2).rotateX(-Math.PI/2),lam(0xa8a0b8,floorT)));
  const wallT=stoneT.clone();wallT.wrapS=wallT.wrapT=THREE.RepeatWrapping;wallT.repeat.set(12,2);wallT.needsUpdate=true;
  const wm=lam(0x8a8298,wallT);
  [[0,-D-1,W*2+4,0],[0,D+1,W*2+4,0],[-W-1,0,D*2+4,Math.PI/2],[W+1,0,D*2+4,Math.PI/2]].forEach(([x,z,l,r])=>{const w=mesh(flat(new THREE.BoxGeometry(l,5,1)),wm,x,2.5,z);w.rotation.y=r;S.add(w)});
  for(let x=-Math.floor(W/10)*10;x<=W-2;x+=10){const t=new THREE.Group();t.add(mesh(flat(new THREE.CylinderGeometry(.05,.05,.6,4)),lam(0x3a2414),0,0,0));t.add(mesh(new THREE.ConeGeometry(.12,.3,4),basic(0xffa040),0,.42,0));
    t.position.set(x,3,-D-.4);S.add(t)}
  const tl=new THREE.PointLight(0xffb060,.8,30);tl.position.set(0,4,-D+2);S.add(tl);
  const R={...o,scene:S,figs:[]};GAL.rooms[o.id]=R;
  $('#'+o.btn).addEventListener('click',()=>galToggle(o.id));
  return R;
};
function galToggle(id){
  const R=GAL.rooms[id];
  if(!GAL.on&&(B.state!=='field'||P.choosing||CAVE.on)){toast('Finish the battle first');return}
  const leave=GAL.on&&GAL.room===R;
  GAL.on=!leave;GAL.room=leave?null:R;GAL.scene=leave?null:R.scene;
  /* the wizard and the particle pool move into whichever scene is showing */
  const S=leave?scene:R.scene;S.add(wiz);for(const p of parts){S.add(p.m);p.m.visible=false}
  if(!leave){GAL.pos.set(0,0,R.spawnZ??R.D-13);GAL.face=Math.PI;cam.yaw=0}
  for(const k in keys)keys[k]=false;
  for(const r of Object.values(GAL.rooms))$('#'+r.btn).textContent=GAL.room===r?'Back to field':r.title;
  /* rooms render at screen resolution so the models' details stay readable when zoomed out */
  RES_H=GAL.on?Math.min(1440,Math.round(innerHeight*Math.min(2,devicePixelRatio||1))):0;resize();
  document.body.classList.toggle('gallery',GAL.on);canvas.focus();
}
function galStep(dt){
  const t=clock.elapsedTime,R=GAL.room;
  if(keys.KeyQ)cam.yaw+=dt*2.2;if(keys.KeyE)cam.yaw-=dt*2.2;
  let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x;
  let iz=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-stick.y;
  const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
  const mv=new V(-Math.sin(cam.yaw),0,-Math.cos(cam.yaw)).multiplyScalar(iz).addScaledVector(new V(Math.cos(cam.yaw),0,-Math.sin(cam.yaw)),ix);
  const moving=mv.lengthSq()>.01;
  if(moving){GAL.pos.addScaledVector(mv,P.spd*dt);GAL.face=angLerp(GAL.face,Math.atan2(mv.x,mv.z),Math.min(1,dt*12));GAL.walk+=dt*9}
  for(const f of R.figs){const o=f.pos,dx=GAL.pos.x-o.x,dz=GAL.pos.z-o.z,d=Math.hypot(dx,dz),m=f.r;if(d<m&&d>1e-4){GAL.pos.x=o.x+dx/d*m;GAL.pos.z=o.z+dz/d*m}}
  GAL.pos.x=Math.max(-R.W+.5,Math.min(R.W-.5,GAL.pos.x));GAL.pos.z=Math.max(-R.D+.5,Math.min(R.D-.5,GAL.pos.z));
  wiz.position.copy(GAL.pos);wiz.position.y=moving?Math.abs(Math.cos(GAL.walk))*.08:Math.sin(t*2)*.015;wiz.rotation.y=GAL.face;
  const tgt=GAL.pos.clone().setY(1.2);
  camera.position.set(tgt.x+Math.sin(cam.yaw)*Math.cos(cam.pitch)*cam.dist,tgt.y+Math.sin(cam.pitch)*cam.dist,tgt.z+Math.cos(cam.yaw)*Math.cos(cam.pitch)*cam.dist);
  camera.lookAt(tgt);
  for(const f of R.figs)f.tick(t,dt);
  /* particles (moth powder, sapling drool, orc breath...) */
  for(const p of parts){if(!p.m.visible)continue;p.life-=dt;if(p.life<=0){p.m.visible=false;continue}
    p.m.position.addScaledVector(p.v,dt);p.v.y-=p.g*dt;const k=p.life/p.max;p.m.scale.setScalar(p.s*(.3+.7*k));p.m.material.opacity=k;p.m.rotation.y+=dt*4}
}

/* ---------- the NPC room: every NPC model (NPC.list), one row per category ---------- */
{
  const R=GAL.addRoom({id:'npc',btn:'dbgnpc',title:'NPC room',W:24,D:26,spawnZ:13}),S=R.scene,label=GAL.label;
  /* rows: [category key, title, z, x start] — everyone faces the entrance (+z) */
  const SP=1.6,ROWS=[['p','Peasants',-20,0],['g','Town guards',-12,0],['r','Royalty',-4,-10.4],['n','Nobles',-4,10.4],['c','Casters',4,0]];
  const ped=flat(new THREE.CylinderGeometry(.55,.62,.12,8)),pedM=lam(0x6a6278,stoneT);
  ROWS.forEach(([k,title,z,cx])=>{const list=NPC.list.filter(d=>d.k==k),n=list.length,x0=cx-(n-1)*SP/2;
    const sign=label(title,.7,'#ffffff');sign.position.set(x0-1.9,2.6,z);S.add(sign);
    S.add(mesh(flat(new THREE.BoxGeometry(n*SP+.4,.06,1.7)),lam(k=='r'||k=='n'?0xa3243a:0x3a3458),cx,.03,z));
    list.forEach((d,i)=>{const p=d.make(),x=x0+i*SP,ph=i*1.7+z;p.root.position.set(x,.1,z);S.add(p.root);S.add(mesh(ped,pedM,x,.05,z));
      const tag=label(d.id,.32);tag.position.set(x,2.25,z);S.add(tag);
      R.figs.push({p,d,pos:p.root.position,r:.75,tick:t=>NPC.idle(p,t+ph)})})});
}
