// Debug tool: the NPC room. A separate scene with every NPC model (NPC.list) lined up and idling,
// one row per category. The "NPC room" button (top right) swaps the wizard between the field and this room.
// The room renders at screen resolution (RES_H), not the field's 240 px.
// While in the room, battles, casting and the field are paused; walking and the camera work as usual.
const GAL={on:false,scene:new THREE.Scene(),figs:[],pos:new V(0,0,13),face:Math.PI,walk:0,W:24,D:26};
{
  const S=GAL.scene,BG=0x1b1330;
  S.background=new THREE.Color(BG);S.fog=new THREE.Fog(BG,22,55);
  S.add(new THREE.HemisphereLight(0xd8ccff,0x3a3040,.95));
  {const f=new THREE.DirectionalLight(0xbfc8ff,.45);f.position.set(-5,4,-7);S.add(f)}
  {const s=new THREE.DirectionalLight(0xffe2b8,.85);s.position.set(5,10,4);S.add(s)}
  const W=GAL.W,D=GAL.D;
  const floorT=stoneT.clone();floorT.wrapS=floorT.wrapT=THREE.RepeatWrapping;floorT.repeat.set(W,D);floorT.needsUpdate=true;
  S.add(mesh(new THREE.PlaneGeometry(W*2+2,D*2+2).rotateX(-Math.PI/2),lam(0xa8a0b8,floorT)));
  const wallT=stoneT.clone();wallT.wrapS=wallT.wrapT=THREE.RepeatWrapping;wallT.repeat.set(12,2);wallT.needsUpdate=true;
  const wm=lam(0x8a8298,wallT);
  [[0,-D-1,W*2+4,0],[0,D+1,W*2+4,0],[-W-1,0,D*2+4,Math.PI/2],[W+1,0,D*2+4,Math.PI/2]].forEach(([x,z,l,r])=>{const w=mesh(flat(new THREE.BoxGeometry(l,5,1)),wm,x,2.5,z);w.rotation.y=r;S.add(w)});
  /* text sprites for ids and row signs */
  function label(txt,h,col){const cv=document.createElement('canvas'),x=cv.getContext('2d');const fs=48;x.font=`${fs}px VT323, monospace`;
    const w=Math.ceil(x.measureText(txt).width)+24;cv.width=w;cv.height=fs+12;x.font=`${fs}px VT323, monospace`;
    x.fillStyle='rgba(20,12,40,.78)';x.fillRect(0,0,cv.width,cv.height);x.fillStyle=col||'#ffd65a';x.textBaseline='middle';x.fillText(txt,12,cv.height/2+2);
    const t=new THREE.CanvasTexture(cv);t.minFilter=THREE.LinearFilter;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false}));s.scale.set(h*cv.width/cv.height,h,1);return s}
  GAL.label=label;
  /* rows: [category key, title, z, x start, spacing] — everyone faces the entrance (+z) */
  const SP=1.6,ROWS=[['p','Peasants',-20,0],['g','Town guards',-12,0],['r','Royalty',-4,-10.4],['n','Nobles',-4,10.4],['c','Casters',4,0]];
  const ped=flat(new THREE.CylinderGeometry(.55,.62,.12,8)),pedM=lam(0x6a6278,stoneT);
  ROWS.forEach(([k,title,z,cx])=>{const list=NPC.list.filter(d=>d.k==k),n=list.length,x0=cx-(n-1)*SP/2;
    const sign=label(title,.7,'#ffffff');sign.position.set(x0-1.9,2.6,z);S.add(sign);
    S.add(mesh(flat(new THREE.BoxGeometry(n*SP+.4,.06,1.7)),lam(k=='r'||k=='n'?0xa3243a:0x3a3458),cx,.03,z));
    list.forEach((d,i)=>{const p=d.make(),x=x0+i*SP;p.root.position.set(x,.1,z);S.add(p.root);S.add(mesh(ped,pedM,x,.05,z));
      const tag=label(d.id,.32);tag.position.set(x,2.25,z);S.add(tag);
      GAL.figs.push({p,d,ph:i*1.7+z})})});
  /* a few torches on the walls */
  for(let i=-2;i<=2;i++){const x=i*10;const t=new THREE.Group();t.add(mesh(flat(new THREE.CylinderGeometry(.05,.05,.6,4)),lam(0x3a2414),0,0,0));t.add(mesh(new THREE.ConeGeometry(.12,.3,4),basic(0xffa040),0,.42,0));
    t.position.set(x,3,-D-.4);S.add(t)}
  const tl=new THREE.PointLight(0xffb060,.8,30);tl.position.set(0,4,-D+2);S.add(tl);
}
function galToggle(){
  if(!GAL.on&&(B.state!=='field'||P.choosing||CAVE.on)){toast('Finish the battle first');return}
  GAL.on=!GAL.on;
  if(GAL.on){GAL.scene.add(wiz);GAL.pos.set(0,0,13);GAL.face=Math.PI;cam.yaw=0}else scene.add(wiz);
  for(const k in keys)keys[k]=false;
  $('#dbgnpc').textContent=GAL.on?'Back to field':'NPC room';
  /* the room renders at screen resolution so the models' details stay readable when zoomed out */
  RES_H=GAL.on?Math.min(1440,Math.round(innerHeight*Math.min(2,devicePixelRatio||1))):0;resize();
  document.body.classList.toggle('gallery',GAL.on);canvas.focus();
}
function galStep(dt){
  const t=clock.elapsedTime;
  if(keys.KeyQ)cam.yaw+=dt*2.2;if(keys.KeyE)cam.yaw-=dt*2.2;
  let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x;
  let iz=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-stick.y;
  const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
  const mv=new V(-Math.sin(cam.yaw),0,-Math.cos(cam.yaw)).multiplyScalar(iz).addScaledVector(new V(Math.cos(cam.yaw),0,-Math.sin(cam.yaw)),ix);
  const moving=mv.lengthSq()>.01;
  if(moving){GAL.pos.addScaledVector(mv,P.spd*dt);GAL.face=angLerp(GAL.face,Math.atan2(mv.x,mv.z),Math.min(1,dt*12));GAL.walk+=dt*9}
  for(const f of GAL.figs){const o=f.p.root.position,dx=GAL.pos.x-o.x,dz=GAL.pos.z-o.z,d=Math.hypot(dx,dz),m=.75;if(d<m&&d>1e-4){GAL.pos.x=o.x+dx/d*m;GAL.pos.z=o.z+dz/d*m}}
  GAL.pos.x=Math.max(-GAL.W+.5,Math.min(GAL.W-.5,GAL.pos.x));GAL.pos.z=Math.max(-GAL.D+.5,Math.min(GAL.D-.5,GAL.pos.z));
  wiz.position.copy(GAL.pos);wiz.position.y=moving?Math.abs(Math.cos(GAL.walk))*.08:Math.sin(t*2)*.015;wiz.rotation.y=GAL.face;
  const tgt=GAL.pos.clone().setY(1.2);
  camera.position.set(tgt.x+Math.sin(cam.yaw)*Math.cos(cam.pitch)*cam.dist,tgt.y+Math.sin(cam.pitch)*cam.dist,tgt.z+Math.cos(cam.yaw)*Math.cos(cam.pitch)*cam.dist);
  camera.lookAt(tgt);
  for(const f of GAL.figs)NPC.idle(f.p,t+f.ph);
}
$('#dbgnpc').addEventListener('click',galToggle);
