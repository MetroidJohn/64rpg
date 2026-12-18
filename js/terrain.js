// Terrain: rolling ground heights (value noise), the world group everything static lives in,
// the dirt-path overlay, and flattening the ground under a battle so spells sit on level ground.
/* ---------- terrain ---------- */
// All static scenery goes in `world`. The world group is shifted down by REF so the ground under the
// player stays near y=0; spells and battle markers keep using y=0 and still look right.
const world=new THREE.Group();scene.add(world);
const obst=[];
const _hash=(i,j)=>{let h=(Math.imul(i,374761393)+Math.imul(j,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
function vnoise(x,z){const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  const a=_hash(i,j),b=_hash(i+1,j),c=_hash(i,j+1),d=_hash(i+1,j+1);return(a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1}
const smooth01=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/* the noise filter: big gentle swells, smaller bumps, a little grit */
function hRaw(x,z){return vnoise(x/24+3.1,z/24-7.7)*1.7+vnoise(x/9-2.3,z/9+5.4)*.55+vnoise(x/3.6+11,z/3.6+1)*.12}
/* level clearings: [x, z, flat radius, blend radius, height] */
const CLEARINGS=[[0,0,10,17,0]];
function clearing(x,z,r0,r1,h){CLEARINGS.push([x,z,r0,r1,h===undefined?hBase(x,z):h])}
function hBase(x,z){if(x>500)return 0; // the cave, far east of the field, is flat
  let h=hRaw(x,z);for(const c of CLEARINGS){const w=1-smooth01(c[2],c[3],Math.hypot(x-c[0],z-c[1]));if(w>0)h+=(c[4]-h)*w}return h+mountainH(x,z)}
/* past the mountain line the ground climbs into rocky slopes; a notch stays low at the cave mouth */
function mountainH(x,z){const d=boundSigned(x,z);if(d<-1.5)return 0;
  const notch=smooth01(2.5,8,Math.hypot(x-CAVE_AT.x,z-CAVE_AT.z));
  return smooth01(-1.5,16,d)*(14+vnoise(x/7+40,z/7-9)*5+vnoise(x/2.5,z/2.5)*.8)*notch}
/* battle flattening: FL.k goes 1 during a fight, back to 0 after */
const FL={x:0,z:0,h:0,k:0,applied:0,r0:12,r1:17};
const flatW=(x,z)=>FL.k>0?FL.k*(1-smooth01(FL.r0,FL.r1,Math.hypot(x-FL.x,z-FL.z))):0;
function hNow(x,z,base){const b=base===undefined?hBase(x,z):base,w=flatW(x,z);return b+(FL.h-b)*w}
let REF=0;
const gY=(x,z)=>hNow(x,z)-REF;

/* ground mesh */
const GSIZE=200,GSEG=140;
const groundGeo=new THREE.PlaneGeometry(GSIZE,GSIZE,GSEG,GSEG).rotateX(-Math.PI/2);
grassT.repeat.set(55,55);
const ground=mesh(groundGeo,lam(0xffffff,grassT));world.add(ground);
let groundBase=null;
/* dirt overlay: one big canvas painted with paths and bare earth, on a copy of the ground surface */
const DIRT_PX=2048;
const dirtCv=document.createElement('canvas');dirtCv.width=dirtCv.height=DIRT_PX;
const dirtX=dirtCv.getContext('2d');
const dirtTex=new THREE.CanvasTexture(dirtCv);dirtTex.magFilter=THREE.LinearFilter;dirtTex.minFilter=THREE.LinearMipmapLinearFilter;
const dirtMesh=new THREE.Mesh(groundGeo,new THREE.MeshLambertMaterial({map:dirtTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}));
dirtMesh.renderOrder=1;world.add(dirtMesh);
const toPx=(x,z)=>[(x+GSIZE/2)/GSIZE*DIRT_PX,(z+GSIZE/2)/GSIZE*DIRT_PX];
const PXU=DIRT_PX/GSIZE;

/* props sit on the ground and follow it when it flattens */
const props=[];
function place(o,x,z,y0=0,parent=world){o.position.x=x;o.position.z=z;parent.add(o);const q={o,x,z,y0,b:groundBase?hBase(x,z):0};props.push(q);if(groundBase)o.position.y=hNow(x,z,q.b)+y0;return o}
function settleTerrain(){
  const p=groundGeo.attributes.position;
  if(!groundBase){groundBase=new Float32Array(p.count);for(let i=0;i<p.count;i++)groundBase[i]=hBase(p.getX(i),p.getZ(i));for(const q of props)q.b=hBase(q.x,q.z)}
  for(let i=0;i<p.count;i++)p.setY(i,hNow(p.getX(i),p.getZ(i),groundBase[i]));
  p.needsUpdate=true;groundGeo.computeVertexNormals();
  for(const q of props)q.o.position.y=hNow(q.x,q.z,q.b)+q.y0;
  FL.applied=FL.k;
}
function flattenAt(x,z){FL.x=x;FL.z=z;FL.h=hBase(x,z);FL.k=1;REF=FL.h;settleTerrain();world.position.y=-REF}
function terrainStep(dt,inBattle){
  if(!inBattle&&FL.k>0)FL.k=Math.max(0,FL.k-dt*.8);
  if(FL.k!==FL.applied)settleTerrain();
  if(!inBattle)REF+=(hNow(P.pos.x,P.pos.z)-REF)*Math.min(1,dt*10);
  world.position.y=-REF;
}
