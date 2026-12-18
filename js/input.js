// Keyboard, mouse, touch and camera input.
/* ---------- input ---------- */
const keys={};
const cam={yaw:0,pitch:.42,dist:7.5};
addEventListener('keydown',e=>{
  if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter'))return;
  keys[e.code]=true;
  if(GAL.on||CAVE.on)return; // NPC room and cave: only walking and camera keys
  const i=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code);
  if(P.choosing){if(i>=0)pickReward(i);return}
  if(i>=0)load(ORDER[i]);
  if(e.code==='KeyR'){clearMix();swingStaff()}
  if(e.code==='KeyX')clearMix();
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)cast()}
  if(e.code==='KeyG')$('#grim').classList.toggle('on');
  if(e.code==='KeyB')startBattle();
  if((e.code==='KeyF'||e.code==='Enter')&&B.state==='player')endPlayerTurn(true);
  if(e.code.startsWith('Arrow'))e.preventDefault();
});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
let drag=null;const stick={x:0,y:0,id:null,ox:0,oy:0};
canvas.addEventListener('pointerdown',e=>{
  canvas.focus();
  if(e.pointerType==='touch'){document.body.classList.add('touch');if(e.clientX<innerWidth/2&&stick.id===null){stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;return}}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0};canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(e.pointerId===stick.id){const dx=e.clientX-stick.ox,dy=e.clientY-stick.oy,l=Math.max(40,Math.hypot(dx,dy));stick.x=dx/l;stick.y=dy/l;return}
  if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;
  cam.yaw-=dx*.008;cam.pitch=Math.min(1.2,Math.max(.12,cam.pitch+dy*.005));
});
const up=e=>{if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;return}if(drag&&drag.id===e.pointerId){if(drag.moved<6&&e.pointerType!=='touch'&&!GAL.on&&!CAVE.on)cast();drag=null}};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
canvas.addEventListener('wheel',e=>{e.preventDefault();cam.dist=Math.min(13,Math.max(4,cam.dist+e.deltaY*.01))},{passive:false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());

