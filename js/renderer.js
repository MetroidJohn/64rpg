// N64 look: low internal resolution, upscaled; lights, canvas textures, material helpers.
/* ---------- renderer: low internal res, upscaled ---------- */
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false});
renderer.setPixelRatio(1);
const scene=new THREE.Scene();
const SKY=0x3b2a63;
scene.background=new THREE.Color(SKY);
scene.fog=new THREE.Fog(SKY,9,30);
const camera=new THREE.PerspectiveCamera(58,4/3,.1,120);
let RES_H=0; // 0 = the N64 look (240 px tall); the NPC room sets a sharp height
function resize(){
  const H=RES_H||240,W=Math.max(180,Math.round(H*innerWidth/innerHeight));
  renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix();
}
addEventListener('resize',resize);resize();

scene.add(new THREE.HemisphereLight(0xc9baff,0x3a4a2a,.95));
{const fill=new THREE.DirectionalLight(0xbfc8ff,.45);fill.position.set(-5,4,-7);scene.add(fill)}
const sun=new THREE.DirectionalLight(0xffe2b8,.85);sun.position.set(5,10,4);scene.add(sun);
const flash=new THREE.PointLight(0xffffff,0,9);scene.add(flash);

/* small bilinear-filtered canvas textures (the N64 look) */
function tex(size,draw,rep){
  const cv=document.createElement('canvas');cv.width=cv.height=size;
  const x=cv.getContext('2d');draw(x,size);
  const t=new THREE.CanvasTexture(cv);
  t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;
  if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep)}
  return t;
}
function noise(x,s,base,vars){x.fillStyle=base;x.fillRect(0,0,s,s);for(let i=0;i<s*s/3;i++){x.fillStyle=vars[i%vars.length];x.fillRect(Math.random()*s|0,Math.random()*s|0,1,1)}}
const grassT=tex(32,(x,s)=>{noise(x,s,'#4d7a39',['#5e8f45','#416a30','#6a9b4c','#3a5f2b']);for(let i=0;i<4;i++){x.fillStyle=['#f2e37a','#e8a3d9'][i%2];x.fillRect(Math.random()*s|0,Math.random()*s|0,1,1)}},44);
const stoneT=tex(16,(x,s)=>noise(x,s,'#8a8178',['#9b9389','#766e66','#a8a196','#6a635c']));
const robeT=tex(16,(x,s)=>{noise(x,s,'#3348b0',['#2d40a0','#3a52c0']);x.fillStyle='#ffd65a';[[3,3],[11,6],[6,11],[13,13]].forEach(([a,b])=>{x.fillRect(a,b,1,1);x.fillRect(a-1,b,3,1);x.fillRect(a,b-1,1,3)})});
const mothT=tex(16,(x,s)=>{noise(x,s,'#cfae78',['#d9bc8a','#bf9c66','#e3cca0']);x.fillStyle='#7a5530';for(let y=2;y<s;y+=5)x.fillRect(0,y,s,2)});
const catT=tex(16,(x,s)=>{noise(x,s,'#e08a3a',['#e89a4a','#d47c30']);x.fillStyle='#9c4a18';for(let i=1;i<s;i+=4){x.fillRect(i,0,2,6);x.fillRect(i+1,9,2,5)}});
const runeT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.strokeStyle='#c9b6ff';x.lineWidth=2;x.beginPath();x.arc(32,32,29,0,TAU);x.stroke();x.beginPath();x.arc(32,32,21,0,TAU);x.stroke();x.beginPath();for(let i=0;i<=5;i++){const a=i*TAU*2/5-Math.PI/2;x[i?'lineTo':'moveTo'](32+Math.cos(a)*21,32+Math.sin(a)*21)}x.stroke()});

const lam=(color,map)=>new THREE.MeshLambertMaterial({color,map:map||null});
const basic=(color,o={})=>new THREE.MeshBasicMaterial({color,...o});
function flat(geo){const g=geo.index?geo.toNonIndexed():geo;g.computeVertexNormals();return g}
const mesh=(geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);return m};
const shadowGeo=new THREE.CircleGeometry(.5,10).rotateX(-Math.PI/2);
const shadowMat=basic(0x000000,{transparent:true,opacity:.38,depthWrite:false});
const blob=s=>{const m=mesh(shadowGeo,shadowMat,0,.02,0);m.scale.setScalar(s);return m};

