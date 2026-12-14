// Particles, projectiles, areas, lightning zaps, damage numbers and targeting.
/* ---------- particles, projectiles, areas ---------- */
const parts=[];const pGeo=new THREE.OctahedronGeometry(1,0);
for(let i=0;i<420;i++){const m=new THREE.Mesh(pGeo,basic(0xffffff,{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));m.visible=false;scene.add(m);parts.push({m,life:0,max:1,v:new V(),g:0,s:1})}
let pIdx=0;
function puff(pos,col,o={}){
  const {n=1,spd=1,life=.6,size=.14,g=0,up=0,spread=1}=o;
  for(let k=0;k<n;k++){const p=parts[pIdx++%parts.length];p.m.visible=true;p.m.position.copy(pos);
    p.m.position.x+=rnd(-.1,.1)*spread;p.m.position.z+=rnd(-.1,.1)*spread;
    p.v.set(rnd(-1,1),rnd(-1,1)+up,rnd(-1,1)).multiplyScalar(spd);p.life=p.max=life*rnd(.7,1.3);p.g=g;p.s=size*rnd(.7,1.2);p.m.material.color.setHex(col)}
}
function burst(pos,col,n=14,spd=4,size=.16){puff(pos,col,{n,spd,life:.55,size,g:4})}
function lightAt(pos,col,i=3){flash.position.copy(pos);flash.position.y+=.6;flash.color.setHex(col);flash.intensity=i}

const projs=[],areas=[],zaps=[],timers=[];
const later=(t,f)=>timers.push({t,f});
function proj(o){
  const m=new THREE.Group();
  const geo=o.shard?new THREE.OctahedronGeometry(o.size,0):new THREE.IcosahedronGeometry(o.size,0);
  const core=new THREE.Mesh(geo,basic(o.core||0xffffff));if(o.shard)core.scale.set(.6,.6,2.4);m.add(core);
  const glow=new THREE.Mesh(geo,basic(o.color,{transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));glow.scale.copy(core.scale).multiplyScalar(1.8);m.add(glow);
  if(o.extra)m.add(o.extra);
  m.position.copy(o.pos);scene.add(m);
  const p={...o,m,vel:o.dir.clone().multiplyScalar(o.speed),hit:new Set(),t:0};
  if(o.shard)m.lookAt(m.position.clone().add(p.vel));
  projs.push(p);return p;
}
function endProj(p){if(p.done)return;p.done=true;p.onEnd&&p.onEnd(p.m.position.clone());scene.remove(p.m)}
function area(o){o.t=0;o.acc=0;if(o.obj){o.obj.position.copy(o.pos);scene.add(o.obj)}areas.push(o);return o}
function zap(a,b,col,jit=.35){
  for(let k=0;k<2;k++){const pts=[],n=9;for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-jit,jit),rnd(-jit,jit),rnd(-jit,jit)));pts.push(p)}
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:k?0xffffff:col,transparent:true}));scene.add(line);zaps.push({line,life:.2})}
  puff(b,col,{n:6,spd:3,life:.3});
}

/* ---------- damage ---------- */
function floatText(txt,pos,col){
  const d=document.createElement('div');d.className='num';d.textContent=txt;d.style.color=col;$('#fx').appendChild(d);
  nums.push({d,pos:pos.clone().add(new V(rnd(-.3,.3),1.6,0)),life:.9});
}
const nums=[];
function hurt(g,d,col='#fff'){
  if(g.dead)return;g.hp-=d;g.flash=.12;floatText(Math.round(d),g.pos,col);
  if(g.hp<=0){g.dead=true;g.o.visible=false;
    burst(gpos(g),g.T.ranged?0xe6cf9c:0xe08a3a,22,5,.2);sfx('crumble')}
}
const toward=(from,to)=>to.clone().sub(from).setY(0).normalize();
function aimTarget(origin,dir,range=22,cone=.6){
  let best=null,bd=1e9;
  for(const g of alive()){const v=g.pos.clone().sub(origin).setY(0);const d=v.length();if(d>range)continue;
    if(v.normalize().dot(dir)<Math.cos(cone))continue;if(d<bd){bd=d;best=g}}
  return best;
}
const gpos=g=>g.pos.clone().setY(g.hy||.7);

