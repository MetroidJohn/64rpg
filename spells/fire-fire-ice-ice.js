// Boiling Spires (Fire + Fire + Ice + Ice)
// Look: a globe of boiling water swells on the staff tip, an ember churning in its middle, steam
// spitting from its top while a crust of frost creeps over it (wind-up). The wizard drives it into
// the ground with a splash, and a hot seam races forward under the turf: a glowing orange crack
// with white frost feathering out of both banks. Wherever the seam reaches a vent, a jet of
// boiling water blasts straight up and freezes as it falls back, building a fumarole chimney: a
// lumpy, hollow tower of stacked frosted ice rings that rises ring by ring from the ground, with a
// magma core glowing through the ice. Each chimney keeps venting: thick steam pours out of its open
// mouth, embers spit from it, and drops of lava dribble down its flanks and cool into black
// obsidian beads (travel). A scalded creature is trapped under a glassy ice kettle full of rising
// orange bubbles for as long as it is stunned, which bursts into steam when it breaks free (impact).
// The pressure builds: one by one, in the order they rose, the chimneys shudder, glow hot, blow a
// last geyser of steam out of the top and slump back into the ground as their rings melt down,
// leaving a black obsidian vent ringed by a frozen splash of ice beads that steams and fades (linger).
// Gameplay matches the shared engine's spike line: 8 points 1.3 apart starting 1.8 ahead, each hits
// a creature once within 1.3 + half its radius, 13 x 2.2 damage, burn 3.5 s, slow 4 s, stun 0.8 s
// (applyFX with fire 2, ice 2). Timing tweak only: a 0.45 s wind-up and points 0.09 s apart (was 0.07 s).
(function(){
const KEY='fire+fire+ice+ice';
const ICE=0x9fe6ff,PALE=0xe8fbff,WATER=0x6fd0ff,EMBER=0xff5a1e,HOT=0xffb050,GOLD=0xfff0a0,RED=0xb8200a,
  STEAM=0x6a7684,OBS=0x231c2a;
const WIND=.45,STEP=.09,N=8,START=1.8,GAP=1.3,RINGS=5,STAND=1.15,BOIL=.25,SLUMP=.4,REMAIN=1.4;
const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
const UP=new V(0,1,0),cl=x=>Math.min(1,Math.max(0,x)),ease=x=>1-Math.pow(1-cl(x),3);
const back=x=>{x=cl(x);const s=1.8;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2)};

let A=null;
function assets(){
  if(A)return A;
  // the seam: a jagged molten crack along the middle, frost feathers growing off both banks
  const seamT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);
    const ys=[];for(let i=0;i<=8;i++)ys.push(32+((i*37)%11-5)*1.1);
    x.strokeStyle='rgba(235,250,255,.95)';x.lineWidth=1.4;
    for(let i=0;i<8;i++){const xx=i*8+4,yy=(ys[i]+ys[i+1])/2;
      for(const sg of[-1,1]){x.beginPath();x.moveTo(xx,yy+sg*3);x.lineTo(xx-3,yy+sg*12);x.moveTo(xx-1.5,yy+sg*7);x.lineTo(xx+3,yy+sg*10);x.moveTo(xx,yy+sg*3);x.lineTo(xx+2,yy+sg*15);x.stroke()}}
    x.strokeStyle='rgba(255,120,40,1)';x.lineWidth=5;x.beginPath();ys.forEach((y,i)=>x[i?'lineTo':'moveTo'](i*8,y));x.stroke();
    x.strokeStyle='rgba(255,230,140,1)';x.lineWidth=2;x.beginPath();ys.forEach((y,i)=>x[i?'lineTo':'moveTo'](i*8,y));x.stroke()});
  // splash where the globe plunges in: a ring of wet droplets around a hot hole
  const holeT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    const g=x.createRadialGradient(0,0,1,0,0,14);g.addColorStop(0,'rgba(255,230,150,1)');g.addColorStop(.5,'rgba(255,110,40,.9)');g.addColorStop(1,'rgba(255,80,20,0)');
    x.fillStyle=g;x.beginPath();x.arc(0,0,14,0,TAU);x.fill();
    x.fillStyle='rgba(200,240,255,1)';for(let i=0;i<16;i++){const a=i*TAU/16,r=20+(i%3)*3;x.beginPath();x.arc(Math.cos(a)*r,Math.sin(a)*r,1.6+(i%2),0,TAU);x.fill()}});
  // what a chimney leaves: a black obsidian vent with a glowing throat, frozen splash spokes round it
  const ventT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
    x.strokeStyle='rgba(230,250,255,.95)';x.lineWidth=2;
    for(let i=0;i<12;i++){const a=i*TAU/12+(i%2)*.12,r1=13,r2=22+(i%3)*4;x.beginPath();x.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);x.lineTo(Math.cos(a)*r2,Math.sin(a)*r2);x.stroke();
      x.fillStyle='rgba(240,252,255,1)';x.beginPath();x.arc(Math.cos(a)*(r2+2),Math.sin(a)*(r2+2),2,0,TAU);x.fill()}
    x.fillStyle='rgba(32,26,40,1)';x.beginPath();for(let i=0;i<=9;i++){const a=i*TAU/9,r=13+((i*5)%3);x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}x.fill();
    x.strokeStyle='rgba(90,80,110,1)';x.lineWidth=1;x.stroke();
    const g=x.createRadialGradient(0,0,0,0,0,6);g.addColorStop(0,'rgba(255,220,130,1)');g.addColorStop(1,'rgba(255,80,20,.9)');
    x.fillStyle=g;x.beginPath();x.arc(0,0,5.5,0,TAU);x.fill();
    x.strokeStyle='rgba(255,110,40,1)';x.lineWidth=1.2;for(let i=0;i<4;i++){const a=i*TAU/4+.5;x.beginPath();x.moveTo(Math.cos(a)*5,Math.sin(a)*5);x.lineTo(Math.cos(a+.3)*9,Math.sin(a+.3)*9);x.lineTo(Math.cos(a)*12,Math.sin(a)*12);x.stroke()}});
  // a hot core: deep red at the bottom up to gold at the top
  const coreG=flat(new THREE.CylinderGeometry(.2,.32,1,6,2).translate(0,.5,0));{
    const q=coreG.attributes.position,col=[],a=new THREE.Color(RED),b=new THREE.Color(GOLD),c=new THREE.Color();
    for(let i=0;i<q.count;i++){c.copy(a).lerp(b,cl(q.getY(i)));col.push(c.r,c.g,c.b)}
    coreG.setAttribute('color',new THREE.Float32BufferAttribute(col,3))}
  A={seamT,holeT,ventT,coreG,
    ringG:flat(new THREE.CylinderGeometry(.8,1,1,7,1,true).translate(0,.5,0)),
    lipG:flat(new THREE.TorusGeometry(.82,.13,3,7).rotateX(Math.PI/2)),
    jetG:new THREE.CylinderGeometry(.14,.3,1,6,1,true).translate(0,.5,0),
    globeG:flat(new THREE.IcosahedronGeometry(.34,1)),emberG:new THREE.IcosahedronGeometry(.1,0),
    crustG:flat(new THREE.TetrahedronGeometry(.09,0)),dripG:flat(new THREE.OctahedronGeometry(.07,0)),
    domeG:flat(new THREE.SphereGeometry(1,7,4,0,TAU,0,Math.PI/2)),bubG:new THREE.IcosahedronGeometry(.06,0),
    capRingG:new THREE.RingGeometry(.7,1,10).rotateX(-Math.PI/2),
    decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    ice:()=>new THREE.MeshLambertMaterial({color:0x6cc4f0,emissive:0x0e3456,transparent:true,opacity:.55,side:THREE.DoubleSide}),
    frost:()=>new THREE.MeshLambertMaterial({color:0xf4fcff,emissive:0x4a6a88}),
  };
  return A;
}
// a fire-and-forget animated object, cleaned up with the battle's other areas
const fx=(obj,pos,life,fn)=>area({pos,r:0,life,every:99,obj,onUpdate:fn});
const decal=(map,o={})=>new THREE.Mesh(A.decalG,basic(0xffffff,{map,transparent:true,depthWrite:false,...o}));

// wind-up: a boiling globe on the staff that frosts over, then plunges into the ground
function globe(o,first){
  const grp=new THREE.Group(),wm=new THREE.MeshLambertMaterial({color:WATER,emissive:0x1d5a90,transparent:true,opacity:.6}),
    w=new THREE.Mesh(A.globeG,wm),emb=new THREE.Mesh(A.emberG,basic(HOT)),glow=new THREE.Mesh(A.emberG,basic(EMBER,{...add,opacity:.8}));
  glow.scale.setScalar(2.2);w.scale.setScalar(.01);grp.add(w,emb,glow);
  const crust=[];for(let i=0;i<9;i++){const m=new THREE.Mesh(A.crustG,A.frost()),d=new V(rnd(-1,1),rnd(-.2,1),rnd(-1,1)).normalize();
    m.userData.d=d;m.rotation.set(rnd(0,3),rnd(0,3),rnd(0,3));m.scale.setScalar(.001);grp.add(m);crust.push(m)}
  const start=o.at.clone(),dive=first.clone().setY(0),DROP=.12,HOLD=WIND-DROP;let splashed=false;
  fx(grp,start.clone(),WIND+.02,(a,dt)=>{
    const t=a.t,k=t/HOLD;
    emb.rotation.y+=dt*9;emb.rotation.x+=dt*6;glow.scale.setScalar(2+Math.sin(t*38)*.35);
    if(t<HOLD){
      w.scale.setScalar(ease(k*1.6)*(1+Math.sin(t*44)*.05));w.rotation.y+=dt*3;
      a.pos.copy(start).y+=Math.sin(t*20)*.02;
      crust.forEach((m,i)=>{const s=cl((k-.35-i*.05)*4);m.scale.setScalar(.001+s);m.position.copy(m.userData.d).multiplyScalar(.35)});
      if(Math.random()<dt*24)puff(a.pos.clone().add(new V(rnd(-.1,.1),.25,rnd(-.1,.1))),STEAM,{n:1,spd:.25,up:2,life:.45,size:.09});
      if(Math.random()<dt*12)puff(a.pos,EMBER,{n:1,spd:.6,up:1,life:.3,size:.05});
      return}
    // plunge: fall into the ground ahead of the staff
    const u=cl((t-HOLD)/DROP);a.pos.copy(start).lerp(dive,u);a.pos.y=start.y*(1-u*u)+.1;
    if(u>=1&&!splashed){splashed=true;grp.visible=false;sfx('steam');
      const sp=decal(A.holeT,{opacity:1});
      fx(sp,dive.clone().setY(.035),.7,(b)=>{sp.scale.setScalar(.6+1.4*ease(b.t/.25));sp.material.opacity=1-b.t/.7});
      puff(dive.clone().setY(.2),WATER,{n:12,spd:2.6,up:2,g:6,life:.5,size:.09});puff(dive.clone().setY(.2),STEAM,{n:6,spd:.7,up:1.2,life:.7,size:.22});
      lightAt(dive,HOT,2.5)}
  });
}

// the seam segment that races from one vent to the next
function seam(from,to,delay){
  const len=from.distanceTo(to),d=to.clone().sub(from).normalize(),m=decal(A.seamT,{opacity:0,blending:THREE.AdditiveBlending});
  m.rotation.y=Math.atan2(-d.z,d.x);m.scale.set(.001,1,.55);const LIFE=delay+STAND+.5;
  fx(m,from.clone().setY(.03),LIFE,(a,dt)=>{
    const u=cl(a.t/delay);m.scale.x=Math.max(.001,len*u);a.pos.copy(from).addScaledVector(d,len*u/2).setY(.03);
    m.material.opacity=Math.min(cl(a.t/.03),cl((LIFE-a.t)/.5))*(.85+Math.sin(a.t*25)*.15);
    if(u<1&&Math.random()<dt*40)puff(from.clone().addScaledVector(d,len*u).setY(.1),Math.random()<.5?EMBER:PALE,{n:1,spd:.5,up:1.4,life:.3,size:.06});
  });
}

// one fumarole chimney: jet of boiling water, rings freeze into a hollow tower, it vents, boils over, slumps
function chimney(j,pt,last){
  const h=1.85+j*.08+(j%2?-.18:.14),w=.44+j*.015,segH=h/RINGS,life=STAND+BOIL+SLUMP;
  const grp=new THREE.Group();grp.rotation.y=rnd(0,TAU);
  const iceM=A.ice(),frM=A.frost(),lavaM=basic(EMBER),rings=[];let y=0;
  for(let k=0;k<RINGS;k++){const s=w*(1-k*.11),off=new V(rnd(-.05,.05),0,rnd(-.05,.05));
    const piv=new THREE.Group(),r=new THREE.Mesh(A.ringG,iceM),lip=new THREE.Mesh(A.lipG,k%2?lavaM:frM);
    r.scale.set(s,segH*1.12,s);lip.position.y=segH*1.08;lip.scale.set(s*.86,1,s*.86);
    piv.add(r,lip);piv.position.set(off.x,y,off.z);piv.rotation.set(rnd(-.08,.08),rnd(0,3),rnd(-.08,.08));piv.scale.setScalar(.001);
    grp.add(piv);rings.push({piv,y0:y,off});y+=segH}
  const coreM=basic(0xffffff,{vertexColors:true,...add,opacity:1}),core=new THREE.Mesh(A.coreG,coreM);core.renderOrder=3;core.scale.set(w*.9,.001,w*.9);grp.add(core);
  const jetM=basic(WATER,{...add,opacity:.85}),jet=new THREE.Mesh(A.jetG,jetM);jet.scale.set(w,.001,w);grp.add(jet);
  const capM=basic(HOT,{...add,opacity:0}),cap=new THREE.Mesh(A.capRingG,capM);cap.position.y=h;grp.add(cap);
  // lava drips that cool to obsidian as they run down the outside
  const drips=[0,1].map(k=>{const m=new THREE.Mesh(A.dripG,new THREE.MeshLambertMaterial({color:HOT,emissive:EMBER}));
    const an=rnd(0,TAU);m.visible=false;grp.add(m);return{m,an,t0:.45+k*.35+rnd(0,.2),dur:.7}});
  const ob=new THREE.Color(OBS),hot=new THREE.Color(HOT),eh=new THREE.Color(EMBER),blk=new THREE.Color(0);
  // eruption flash at the foot
  burst(pt.clone().setY(.3),WATER,12,4.5,.12);puff(pt.clone().setY(.2),EMBER,{n:6,spd:1.6,up:2.5,life:.5,size:.1});
  puff(pt.clone().setY(.15),STEAM,{n:5,spd:.9,up:.6,life:.7,size:.24});lightAt(pt,HOT,2.6);
  const top=new V();let blown=false,vented=false;
  fx(grp,pt.clone().setY(0),life,(a,dt)=>{
    const t=a.t,fl=Math.sin(t*29+j)*.5+Math.sin(t*43+j*2)*.5;
    // jet: shoots up past the tower's height, then sinks into the core as the rings freeze round it
    const jk=t<.12?ease(t/.12):Math.max(0,1-(t-.12)/.3);jet.scale.set(w*(1+.2*fl),Math.max(.001,h*1.35*jk),w*(1+.2*fl));jetM.opacity=.85*cl(jk*1.5);
    if(t<.3&&Math.random()<dt*40){top.set(rnd(-.15,.15),h*1.3*jk,rnd(-.15,.15));grp.localToWorld(top);puff(top,Math.random()<.6?WATER:PALE,{n:1,spd:1.4,up:1,g:6,life:.5,size:.08})}
    // rings freeze in place from the bottom up, each with a little overshoot
    rings.forEach((r,k)=>{const s=back((t-.06-k*.055)/.14);if(t<STAND+BOIL)r.piv.scale.setScalar(Math.max(.001,s))});
    if(t<STAND+BOIL){
      core.scale.set(w*.9*(1+fl*.06),Math.max(.001,h*.95*ease((t-.08)/.35)),w*.9*(1+fl*.06));coreM.opacity=.8+.2*fl;
      if(t>.35){top.set(0,h+.05,0);grp.localToWorld(top);
        if(!vented){vented=true;capM.opacity=.8}
        if(Math.random()<dt*9)puff(top.clone().add(new V(rnd(-.1,.1),0,rnd(-.1,.1))),STEAM,{n:1,spd:.3,up:2,life:.8,size:.2});
        if(Math.random()<dt*9)puff(top,Math.random()<.5?EMBER:HOT,{n:1,spd:.8,up:2.6,g:3,life:.6,size:.07})}
      cap.scale.setScalar(w*.75*(1+.4*((t*2.5)%1)));capM.opacity=vented?.5*(1-(t*2.5)%1):0;
      // the pressure builds: ice warms to orange and the tower shudders
      const warm=cl((t-STAND*.6)/(STAND*.4+BOIL));
      iceM.emissive.setRGB(.055+.4*warm,.2-.08*warm,.34-.32*warm);lavaM.color.setRGB(1,.3+.2*(.5+.5*fl)+.3*warm,.1+.2*warm);
      if(t>STAND){const q=(t-STAND)/BOIL;rings.forEach((r,k)=>{r.piv.position.x=r.off.x+rnd(-.04,.04)*q*(k+1)*.5;r.piv.position.z=r.off.z+rnd(-.04,.04)*q*(k+1)*.5})}
    }
    drips.forEach(d=>{const u=(t-d.t0)/d.dur;if(u<0||t>STAND+BOIL){if(t>STAND+BOIL)d.m.visible=false;return}d.m.visible=true;const uu=cl(u);
      const yy=h*(1-uu*.85),rr=w*(.8+.2*(yy<h?(1-yy/h):0))*1.02;
      d.m.position.set(Math.cos(d.an)*rr,yy,Math.sin(d.an)*rr);d.m.scale.set(1,1+.8*(1-uu),1);
      d.m.material.color.copy(hot).lerp(ob,uu);d.m.material.emissive.copy(eh).lerp(blk,uu)});
    if(t<STAND+BOIL)return;
    // boil over: a last geyser of steam out of the top, then the tower slumps and melts into the ground
    if(!blown){blown=true;top.set(0,h,0);grp.localToWorld(top);
      for(let k=0;k<3;k++)puff(top.clone().setY(top.y+k*.35),STEAM,{n:3,spd:1,up:3.4,life:.8,size:.24});
      puff(top,EMBER,{n:8,spd:2.4,up:3,g:4,life:.6,size:.1});puff(top,PALE,{n:6,spd:2.4,up:1,g:6,life:.5,size:.08});
      lightAt(top,HOT,2.4);if(j%2===0||last)sfx('steam');if(j%3===1||last)sfx('ice');if(last)B.shake=Math.max(B.shake,.14);
      capM.opacity=0;ventMark(pt,w)}
    const k=cl((t-STAND-BOIL)/SLUMP);
    rings.forEach((r,i)=>{const sink=ease(k*1.25-(RINGS-1-i)*.06);r.piv.position.y=r.y0*(1-sink)-segH*.6*sink;
      r.piv.scale.set(1+.25*sink,Math.max(.001,1-sink),1+.25*sink)});
    iceM.opacity=.55*(1-k*.6);core.scale.y=Math.max(.001,h*.95*(1-ease(k)));coreM.opacity=1-k;
    if(Math.random()<dt*20)puff(pt.clone().add(new V(rnd(-.4,.4),.15,rnd(-.4,.4))),Math.random()<.7?STEAM:PALE,{n:1,spd:.5,up:1,life:.6,size:.2});
  });
}

function ventMark(pt,w){
  const m=decal(A.ventT,{opacity:1});m.rotation.y=rnd(0,TAU);
  fx(m,pt.clone().setY(.03+rnd(0,.006)),REMAIN,(a,dt)=>{m.scale.setScalar(3.2*w*ease(a.t/.15));m.material.opacity=cl((REMAIN-a.t)/.6);
    if(Math.random()<dt*6)puff(a.pos.clone().add(new V(rnd(-.15,.15),.08,rnd(-.15,.15))),STEAM,{n:1,spd:.15,up:1,life:.8,size:.16})});
}

// a glassy ice kettle over a hit creature, boiling inside, for as long as it is stunned
function kettle(g){
  const grp=new THREE.Group(),r=g.r+.25,hy=Math.max(.7,(g.hy||.7)+.35);
  const dm=new THREE.MeshLambertMaterial({color:ICE,emissive:0x1a4a78,transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false}),dome=new THREE.Mesh(A.domeG,dm);
  grp.add(dome);
  const bubs=[];for(let i=0;i<7;i++){const b=new THREE.Mesh(A.bubG,basic(i%3?HOT:EMBER,{...add}));grp.add(b);bubs.push({b,an:rnd(0,TAU),rr:rnd(.2,.8),ph:rnd(0,1),sp:rnd(.9,1.5)})}
  let gone=false;
  fx(grp,g.pos.clone().setY(0),8,(a,dt)=>{
    a.pos.copy(g.pos).setY(0);
    const rise=back(a.t/.2),fade=g.dead?0:cl(g.stun/.3),k=Math.min(rise,fade);
    dome.scale.set(r*Math.max(.001,k),hy*Math.max(.001,k),r*Math.max(.001,k));dm.emissive.setRGB(.1+.15*Math.sin(a.t*20)**2,.29,.47);
    bubs.forEach(o=>{const u=(a.t*o.sp+o.ph)%1;o.b.position.set(Math.cos(o.an+u*3)*o.rr*r*k,u*hy*.85*k,Math.sin(o.an+u*3)*o.rr*r*k);o.b.scale.setScalar(Math.max(.001,k*(.6+u)))});
    if(Math.random()<dt*6&&k>.5)puff(g.pos.clone().setY(hy),STEAM,{n:1,spd:.3,up:1.4,life:.6,size:.16});
    if(a.t>.2&&fade<1&&!gone){gone=true;puff(g.pos.clone().setY(.4),STEAM,{n:9,spd:.8,up:1.1,life:.8,size:.22});puff(g.pos.clone().setY(.4),PALE,{n:8,spd:2.4,g:6,life:.45,size:.08});sfx('steam')}
    if(a.t>.2&&fade<=0)a.t=a.life;
  });
}

CAST[KEY]=function(o){
  assets();
  const c=countsOf(KEY),M=2.2,css=EL.fire.css,dir=o.dir.clone().setY(0).normalize(),side=new V(-dir.z,0,dir.x);
  const base=P.pos.clone().setY(0),hit=new Set(),pts=[],vis=[];
  for(let i=0;i<N;i++){const p=base.clone().addScaledVector(dir,START+i*GAP);pts.push(p);vis.push(p.clone().addScaledVector(side,rnd(-.14,.14)))}
  sfx('windup');
  globe(o,vis[0]);
  for(let i=0;i<N;i++){
    if(i)later(WIND+(i-1)*STEP,()=>seam(vis[i-1],vis[i],STEP));
    later(WIND+i*STEP,()=>{
      chimney(i,vis[i],i===N-1);
      if(i%2===0)sfx('steam');else sfx('ice');
      for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pts[i])<1.3+g.r*.5){hit.add(g);applyFX(g,13*M,c,css);kettle(g)}
    })}
};
})();
