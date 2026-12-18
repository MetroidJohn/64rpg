// The overworld field: arena, trees, rocks, standing stones, collision.
/* ---------- the field ---------- */
const rune=mesh(new THREE.PlaneGeometry(6,6).rotateX(-Math.PI/2),basic(0xffffff,{map:runeT,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));
place(rune,0,0,.03);
const trunkG=flat(new THREE.CylinderGeometry(.13,.2,1.1,5)),topG=flat(new THREE.ConeGeometry(1,1.7,6));
const trunkM=lam(0x6b4527),leafM=[lam(0x3f7a3a),lam(0x2f6a40),lam(0x56893a)];
function tree(x,z,k){const g=new THREE.Group();g.add(mesh(trunkG,trunkM,0,.55,0));const m=leafM[Math.random()*3|0];
  [[1.6,1],[2.4,.75],[3.1,.5]].forEach(([y,c])=>{const t=mesh(topG,m,0,y,0);t.scale.setScalar(c);t.rotation.y=rnd(0,3);g.add(t)});
  g.add(blob(2.2));g.scale.setScalar(k);place(g,x,z,0);obst.push({x,z,r:.3*k+.1})}
function rock(x,z,k){const r=mesh(flat(new THREE.IcosahedronGeometry(.7,0)),lam(0xffffff,stoneT));r.scale.set(k*1.2,k*.8,k);r.rotation.y=rnd(0,TAU);place(r,x,z,.3*k-.08);obst.push({x,z,r:.8*k})}
function standing(x,z){const h=rnd(1.6,2.8);const st=mesh(flat(new THREE.BoxGeometry(1,h,.7)),lam(0xffffff,stoneT));st.rotation.set(rnd(-.08,.08),Math.atan2(x,z),rnd(-.1,.1));place(st,x,z,h/2-.1);obst.push({x,z,r:.6})}
for(let i=0;i<8;i++){const a=i/8*TAU+.2;standing(Math.cos(a)*7.5,Math.sin(a)*7.5)}
const freeAt=(x,z,d)=>Math.hypot(x,z)>10&&boundSigned(x,z)<-2.5&&Math.hypot(x-HOME.x,z-HOME.z)>12&&Math.hypot(x-WELL.x,z-WELL.z)>6&&Math.hypot(x-CAVE_AT.x,z-CAVE_AT.z)>7&&!nearPath(x,z,2.6)&&obst.every(o=>Math.hypot(o.x-x,o.z-z)>o.r+d);
for(let n=0,k=0;n<150&&k<4000;k++){const x=rnd(-75,75),z=rnd(-75,75);
  if(freeAt(x,z,3)){Math.random()<.75?tree(x,z,rnd(.8,1.4)):rock(x,z,rnd(.6,1.4));n++}}
function collide(pos,rad){for(const o of obst){const dx=pos.x-o.x,dz=pos.z-o.z,d=Math.hypot(dx,dz),m=o.r+rad;if(d<m&&d>1e-4){pos.x=o.x+dx/d*m;pos.z=o.z+dz/d*m}}}
const tuftGeo=new THREE.ConeGeometry(.12,.35,3);const tuftMat=lam(0x6fa64f);
for(let i=0;i<600;i++){const x=rnd(-75,75),z=rnd(-75,75);if(Math.hypot(x,z)<2||boundSigned(x,z)>-1||nearPath(x,z,1.1))continue;place(mesh(tuftGeo,tuftMat),x,z,.17)}
settleTerrain();
const moon=mesh(new THREE.CircleGeometry(7,16),basic(0xfff1c9,{fog:false}),-30,40,-80);moon.lookAt(0,0,0);scene.add(moon);
{const g=new THREE.BufferGeometry(),p=[];for(let i=0;i<220;i++){const a=rnd(0,TAU),e=rnd(.15,1.3),r=90;p.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:1,sizeAttenuation:false,fog:false})))}

