// Scald Meteor (Fire + Fire + Ice)
// Look: the ground cracks open in front of the wizard along glowing magma seams and a jagged,
// red-hot boulder heaves itself up out of the crack, its fissures blazing. Ice chips swirl in and
// snap onto it as a frosted shell of hexagonal plates, hissing steam where they touch (wind-up).
// The wizard lobs it: the meteor tumbles along a high arc above a dark shadow that grows as it
// drops. The heat melts its ice shell on the way, plate by plate: each plate pops off with a jet of
// steam and spins to the ground, boiling droplets rain from it and a fat trail of steam lumps
// hangs in the air behind it (travel). When it lands the ice shell flashes into a crown splash of
// scalding water, a ring of steam rolls out across the blast, lava clots and ice chunks fly out
// and land around it, and a rim of broken rock heaves up around the crater (impact). The crater
// fills with a boiling pool around the half-buried meteor: it bubbles and steams, glows orange,
// then cools to clear water as frost creeps in from the rim and glazes it over (linger). Scalded
// creatures steam and drip, and wear a ring of frost at their feet while they are slowed.
// Gameplay matches the shared engine's orb: speed 9, blast radius 2.6, damage 32*(1-d/4.16),
// burn 3.5 s, slow 3 s. Only change: a 0.5 s wind-up before the meteor is thrown.
(function(){
  const KEY='fire+fire+ice';
  const MAG=0xff5a14,HOT=0xffb040,WHITE=0xfff6e8,ICE=0x8fe3ff,ICEW=0xdff8ff,WATER=0x7fd8ff,STEAM=0xe4ecf0,ROCK=0x4a3630,CHAR=0x1c1412;
  const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
  const R=2.6,WU=.5,ARC=2.4,SPEED=9,LIFE=2.4,SIZE=.43;
  const UP=new V(0,1,0);

  // a jagged faceted boulder: icosahedron with each corner nudged by a hash of its position (seams stay shut),
  // some faces marked as magma fissures. Two meshes share it: dark lit rock + additive glow on the fissure faces.
  function rockGeo(r,seed){
    const g=new THREE.IcosahedronGeometry(r,0),pa=g.attributes.position,col=[],glow=[];
    const h=(x,y,z)=>{const s=Math.sin(x*12.9898+y*78.233+z*37.719+seed)*43758.5453;return s-Math.floor(s)};
    for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),k=.78+.44*h(+x.toFixed(3),+y.toFixed(3),+z.toFixed(3));pa.setXYZ(i,x*k,y*k,z*k)}
    for(let f=0;f<pa.count/3;f++){const hot=h(f,seed,1)<.4,c=new THREE.Color(hot?0x2a1a16:ROCK),e=new THREE.Color(hot?MAG:0);
      for(let j=0;j<3;j++){col.push(c.r,c.g,c.b);glow.push(e.r,e.g,e.b)}}
    g.computeVertexNormals();g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    const gg=g.clone();gg.setAttribute('color',new THREE.Float32BufferAttribute(glow,3));
    return [g,gg];
  }
  const [bigRock,bigGlow]=rockGeo(.36,1.7),[chunkRock,chunkGlow]=rockGeo(.13,4.2);
  const rockMat=()=>new THREE.MeshLambertMaterial({vertexColors:true});
  const glowMat=()=>basic(0xffffff,{vertexColors:true,...add,opacity:1});
  function makeRock(geo,glowGeo){const g=new THREE.Group(),r=new THREE.Mesh(geo,rockMat()),gl=new THREE.Mesh(glowGeo,glowMat());gl.scale.setScalar(1.02);g.add(r,gl);g.userData={r,gl};return g}

  const plateGeo=new THREE.CircleGeometry(.19,6),shellGeo=flat(new THREE.IcosahedronGeometry(.5,0)),
    lumpGeo=flat(new THREE.IcosahedronGeometry(.28,0)),dropGeo=new THREE.OctahedronGeometry(.05,0),
    chipGeo=new THREE.OctahedronGeometry(.11,0),bubbleGeo=new THREE.IcosahedronGeometry(.07,0),
    flashGeo=new THREE.IcosahedronGeometry(.6,0),
    hexDisc=new THREE.CircleGeometry(1,6).rotateX(-Math.PI/2),hexRing=new THREE.RingGeometry(.82,1,6).rotateX(-Math.PI/2),
    spikeGeo=flat(new THREE.ConeGeometry(.11,1,4).translate(0,.5,0)),wedgeGeo=flat(new THREE.ConeGeometry(.28,.8,3).translate(0,.4,0)),
    seamGeo=new THREE.PlaneGeometry(.07,1).translate(0,.5,0).rotateX(-Math.PI/2),frostGeo=new THREE.RingGeometry(.32,.42,6).rotateX(-Math.PI/2);

  // ten points spread over a sphere: where the ice plates sit
  const PLATES=[];for(let i=0;i<10;i++){const y=1-2*(i+.5)/10,r=Math.sqrt(1-y*y),a=i*2.39996;PLATES.push(new V(Math.cos(a)*r,y,Math.sin(a)*r))}

  // one runner per cast drives every custom piece; areas don't hold up the turn
  function runner(life){
    const list=[];
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){scene.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>scene.remove(f.m));
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  // a lit, flat-shaded steam lump that swells, drifts and fades
  function steam(fx,pos,vel,life=1,s0=.5,s1=1.6,op=.75){
    const m=new THREE.Mesh(lumpGeo,new THREE.MeshLambertMaterial({color:STEAM,transparent:true,depthWrite:false,opacity:op}));m.material.emissive=new THREE.Color(0x5a6268);
    m.position.copy(pos);m.rotation.set(rnd(0,3),rnd(0,3),0);const spin=rnd(-2,2);
    fx(m,life,(f,dt)=>{const k=f.t/life;m.position.addScaledVector(vel,dt);vel.multiplyScalar(1-dt*1.5);m.scale.setScalar(s0+(s1-s0)*Math.sqrt(k));
      m.material.opacity=op*Math.min(1,f.t*10)*(1-k);m.rotation.y+=spin*dt});
    return m;
  }
  // a thrown bit that falls under gravity; land(pos) runs when it reaches the ground
  function toss(fx,m,pos,vel,land,life=1.6){
    m.position.copy(pos);const sp=new V(rnd(-8,8),rnd(-8,8),rnd(-8,8));
    fx(m,life,(f,dt)=>{vel.y-=11*dt;m.position.addScaledVector(vel,dt);m.rotation.x+=sp.x*dt;m.rotation.y+=sp.y*dt;m.rotation.z+=sp.z*dt;
      if(m.position.y<.06&&vel.y<0){m.position.y=.06;return land?land(m.position.clone(),f):false}});
  }

  // how long the tracer will fly before it meets something (or runs out), so the arc lands on time
  function flightTime(at,dir){
    let best=LIFE;
    for(const g of alive()){const v=g.pos.clone().sub(at).setY(0),along=v.dot(dir);if(along<0)continue;
      const lat=v.addScaledVector(dir,-along).length(),reach=SIZE+g.r+.15;
      if(lat<reach){const t=(along-Math.sqrt(reach*reach-lat*lat))/SPEED;if(t<best)best=Math.max(.05,t)}}
    return best;
  }

  CAST[KEY]=function(o){
    const fx=runner(9.5),at=o.at.clone(),dir=o.dir.clone(),gp=at.clone().setY(0);
    sfx('fire');sfx('windup');B.shake=Math.max(B.shake||0,.15);
    // 1) wind-up: the ground cracks along glowing seams
    const scar=new THREE.Mesh(hexDisc,basic(CHAR,{transparent:true,depthWrite:false,opacity:0}));scar.position.copy(gp).setY(.03);scar.rotation.y=rnd(0,TAU);
    fx(scar,WU+.6,f=>{scar.scale.setScalar(.25+.45*Math.min(1,f.t/.15));scar.material.opacity=.8*Math.min(1,f.t*8)*(f.t>WU?1-(f.t-WU)/.6:1)});
    for(let i=0;i<7;i++){const s=new THREE.Mesh(seamGeo,basic(i%2?HOT:MAG,{...add,opacity:1}));s.position.copy(gp).setY(.045);s.rotation.y=i*TAU/7+rnd(-.2,.2);const L=rnd(.7,1.2);
      fx(s,WU+.6,f=>{s.scale.set(1+Math.sin(f.t*30+i)*.3,1,L*Math.min(1,f.t/.12));s.material.opacity=f.t>WU?1-(f.t-WU)/.6:1})}
    // the boulder heaves up out of the crack, fissures blazing
    const met=makeRock(bigRock,bigGlow),shell=new THREE.Mesh(shellGeo,new THREE.MeshLambertMaterial({color:ICE,transparent:true,opacity:0,depthWrite:false}));
    shell.material.emissive=new THREE.Color(0x1a3a48);met.add(shell);
    const plates=PLATES.map((d,i)=>{const p=new THREE.Mesh(plateGeo,new THREE.MeshLambertMaterial({color:i%3?ICE:ICEW,side:THREE.DoubleSide,transparent:true,opacity:.92}));
      p.material.emissive=new THREE.Color(0x204a5a);p.userData.home=d.clone().multiplyScalar(.43);p.visible=false;met.add(p);return p});
    const top=at.clone().add(new V(0,.35,0));
    // the meteor keeps one runner entry for its whole life; each phase swaps in its own tick
    let mt=0;fx(met,9.4,(f,dt)=>{mt+=dt;return met.userData.tick(mt,dt)});
    const phase=fn=>{mt=0;met.userData.tick=fn};
    phase(t=>{const f={t};const k=Math.min(1,f.t/.34),e=1-Math.pow(1-k,3);met.position.copy(gp).setY(-.35+(top.y+.35)*e);
      met.rotation.y=f.t*5;met.rotation.x=f.t*2;met.userData.gl.material.opacity=.6+.4*Math.sin(f.t*40);
      if(k<1&&Math.random()<.6)puff(gp.clone().add(new V(rnd(-.3,.3),.1,rnd(-.3,.3))),Math.random()<.5?MAG:0x6a5040,{n:1,spd:1.2,up:2,life:.4,size:.07});
      // ice chips swirl in from around and snap on as plates
      plates.forEach((p,i)=>{const t0=.24+i*.022;if(f.t<t0)return;const kk=Math.min(1,(f.t-t0)/.1);p.visible=true;
        const d=p.userData.home,far=d.clone().multiplyScalar(1+5*(1-kk)).applyAxisAngle(UP,(1-kk)*2);p.position.copy(far);p.lookAt(far.clone().multiplyScalar(2));
        if(kk===1&&!p.userData.on){p.userData.on=1;puff(met.position.clone().add(d.clone().multiplyScalar(.5)),STEAM,{n:2,spd:.8,up:1,life:.35,size:.08})}});
      shell.material.opacity=Math.max(0,(f.t-.3)/.2)*.4});
    met.userData.phase=phase;
    later(.3,()=>sfx('ice'));
    later(WU,()=>launch(o,fx,met,plates,shell,top,dir));
  };

  // 2) travel: a tumbling lob; the ice shell melts off plate by plate, steaming and dripping
  function launch(o,fx,met,plates,shell,start,dir){
    sfx('fire');lightAt(start,HOT,3);puff(start,STEAM,{n:8,spd:2,life:.4,size:.12});
    const T=flightTime(o.at,dir);met.userData.phase(()=>{});
    const shadow=new THREE.Mesh(hexDisc,basic(0x000000,{transparent:true,opacity:0,depthWrite:false})),rim=new THREE.Mesh(hexRing,basic(MAG,{...add,opacity:0}));
    const sh=new THREE.Group();sh.add(shadow,rim);const sf=fx(sh,LIFE+.5,()=>{});
    let sa=0,da=0,pi=0,done=false;const order=plates.map((p,i)=>i).sort(()=>Math.random()-.5),tum=new V(rnd(3,5),rnd(1,3),rnd(2,4));
    const pr=proj({pos:o.at,dir,speed:SPEED,size:SIZE,color:MAG,core:WHITE,life:LIFE,
      update:(p,dt)=>{
        p.m.visible=false;const q=p.m.position,k=Math.min(1,p.t/T);
        met.position.set(q.x,start.y+(.4-start.y)*k+ARC*4*k*(1-k),q.z);
        met.rotation.x+=tum.x*dt;met.rotation.y+=tum.y*dt;met.rotation.z+=tum.z*dt;
        const melt=Math.min(1,k*1.15);met.userData.gl.material.opacity=.55+.45*melt+.15*Math.sin(p.t*35);shell.material.opacity=.4*(1-melt);
        lightAt(met.position.clone().setY(.8),MAG,1.4);
        // the shadow below grows and darkens as it comes down
        sh.position.set(q.x,.04,q.z);sh.rotation.y=p.t;const s=.35+.5*k;sh.scale.setScalar(s);shadow.material.opacity=.15+.35*k;rim.material.opacity=.2+.5*k;
        // plates pop off one by one, each with a jet of steam
        while(pi<order.length&&k>(pi+1)/(order.length+1)){popPlate(fx,met,plates[order[pi]]);pi++}
        // steam trail and embers
        if((sa+=dt)>.06){sa=0;steam(fx,met.position.clone().add(new V(rnd(-.15,.15),rnd(-.1,.15),rnd(-.15,.15))),new V(rnd(-.2,.2),rnd(.2,.5),rnd(-.2,.2)),rnd(.8,1.1),.35,1.3,.6)}
        if(Math.random()<.7)puff(met.position,Math.random()<.6?MAG:HOT,{n:1,spd:.9,life:.35,size:.08});
        // boiling droplets rain from it
        if((da+=dt)>.05){da=0;const d=new THREE.Mesh(dropGeo,basic(Math.random()<.5?WATER:ICEW));d.scale.set(1,2.2,1);
          toss(fx,d,met.position.clone().add(new V(rnd(-.25,.25),-.2,rnd(-.25,.25))),new V(rnd(-.5,.5),rnd(0,.6),rnd(-.5,.5)),pos=>{puff(pos,STEAM,{n:2,spd:.5,up:1.4,life:.4,size:.06});return false})}
      },
      onHit:()=>{},
      onEnd:p=>{
        if(done)return;done=true;while(pi<order.length){popPlate(fx,met,plates[order[pi]]);pi++}
        const gp=new V(met.position.x,0,met.position.z);
        if(met.position.y>.7){ // cut short in the air: slam straight down
          const y0=met.position.y;sf.life=0;met.userData.phase(t=>{met.position.y=Math.max(.4,y0*(1-t/.12)+.4*(t/.12))});
          later(.12,()=>impact(fx,gp,met))}
        else{sf.life=0;impact(fx,gp,met)}
      }});
  }
  function popPlate(fx,met,p){
    if(!p.visible||p.parent!==met)return;met.updateMatrixWorld(true);
    const wp=p.getWorldPosition(new V()),out=wp.clone().sub(met.position).normalize(),wq=p.getWorldQuaternion(new THREE.Quaternion());
    met.remove(p);p.quaternion.copy(wq);
    toss(fx,p,wp,out.clone().multiplyScalar(rnd(1.5,2.5)).add(new V(0,1.5,0)),pos=>{burst(pos,ICEW,5,2,.07);return false},2);
    for(let i=0;i<3;i++)steam(fx,wp.clone(),out.clone().multiplyScalar(2.2+i*.6),.6,.2,.8,.8);
    puff(wp,WHITE,{n:3,spd:1.5,life:.25,size:.07});if(Math.random()<.4)sfx('ice');
  }

  // 3) impact: crown splash of scalding water, rolling steam ring, flying clots, crater rim; 4) linger: the boiling pool
  function impact(fx,gp,met){
    const c=countsOf(KEY),p=gp.clone().setY(.4);
    sfx('boom');sfx('fire');sfx('ice');lightAt(p,HOT,7);B.shake=Math.max(B.shake||0,.4);
    burst(p,WHITE,14,6,.18);burst(p,MAG,18,7,.2);burst(p,WATER,18,6,.16);
    const hit=[];
    for(const g of alive()){const d=g.pos.distanceTo(gp);if(d<R){applyFX(g,32*(1-d/(R*1.6)),c,EL.fire.css);hit.push(g)}}
    // white-hot flash
    const fl=new THREE.Mesh(flashGeo,basic(WHITE,{...add,opacity:1}));fl.position.copy(p);
    fx(fl,.28,f=>{const k=f.t/.28;fl.scale.setScalar(1+k*3);fl.material.opacity=1-k});
    // the crown splash: water spikes leap up in a ring and slump, flinging droplets
    for(let i=0;i<16;i++){const a=i*TAU/16+rnd(-.08,.08),sp=new THREE.Mesh(spikeGeo,basic(i%2?WATER:ICEW,{transparent:true,opacity:.9,depthWrite:false})),h=rnd(1.1,1.8),r0=rnd(.75,.95);
      sp.position.copy(gp).add(new V(Math.cos(a)*r0,0,Math.sin(a)*r0));sp.rotation.set(0,-a,0);sp.rotateZ(-.45);let flung=false;
      fx(sp,.75,f=>{const k=f.t/.75,up=k<.3?k/.3:1-(k-.3)/.7;sp.scale.set(1+k,Math.max(.01,h*Math.sqrt(up)),1+k);sp.position.setY(-.05);sp.material.opacity=.9*(1-k*k);
        if(!flung&&k>.28){flung=true;const tip=gp.clone().add(new V(Math.cos(a)*(r0+.5),h*.9,Math.sin(a)*(r0+.5)));
          puff(tip,Math.random()<.5?WATER:ICEW,{n:3,spd:1.6,up:1,life:.6,size:.06,g:6})}})}
    // a ring of steam rolls out across the blast
    for(let i=0;i<14;i++){const a=i*TAU/14+rnd(-.1,.1),d=new V(Math.cos(a),0,Math.sin(a));
      steam(fx,gp.clone().addScaledVector(d,.5).setY(.3),d.multiplyScalar(R*2.2).add(new V(0,.25,0)),rnd(1.2,1.6),.6,2.1,.85)}
    for(let i=0;i<5;i++)steam(fx,gp.clone().add(new V(rnd(-.3,.3),.6,rnd(-.3,.3))),new V(rnd(-.3,.3),rnd(2.2,3.2),rnd(-.3,.3)),rnd(1.4,1.8),.5,2.2,.8);
    // lava clots and ice chunks fly out and land around the crater
    for(let i=0;i<10;i++){const a=i*TAU/10+rnd(-.2,.2),dist=R*rnd(.55,1.05),fl=rnd(.55,.75),v=new V(Math.cos(a)*dist/fl,5.5*fl/2+rnd(0,.5),Math.sin(a)*dist/fl);
      if(i%2){const ch=makeRock(chunkRock,chunkGlow);ch.scale.setScalar(rnd(.9,1.4));
        toss(fx,ch,p.clone(),v,(pos,f)=>{burst(pos,MAG,6,2,.08);
          const lump=makeRock(chunkRock,chunkGlow);lump.position.copy(pos);lump.rotation.copy(ch.rotation);lump.scale.copy(ch.scale);
          fx(lump,3.4,g=>{const k=g.t/3.4;lump.userData.gl.material.opacity=1-k;lump.position.y=.06-.15*k*k;if(Math.random()<.04)puff(lump.position,0x6a5a50,{n:1,spd:.15,up:1.5,life:.6,size:.06})});return false},2)}
      else{const ch=new THREE.Mesh(chipGeo,new THREE.MeshLambertMaterial({color:ICE}));ch.material.emissive=new THREE.Color(0x24506a);ch.scale.set(1,1.6,1);
        toss(fx,ch,p.clone(),v,pos=>{burst(pos,ICEW,8,2.5,.08);steam(fx,pos.clone().setY(.15),new V(0,.6,0),.7,.2,.8,.6);return false},2)}}
    // a rim of broken rock heaves up around the crater
    for(let i=0;i<9;i++){const a=i*TAU/9+rnd(-.15,.15),w=new THREE.Mesh(wedgeGeo,lam(i%3?ROCK:0x5c4438)),r=rnd(1.05,1.25),h=rnd(.7,1.2);
      w.position.copy(gp).add(new V(Math.cos(a)*r,0,Math.sin(a)*r));      // lean away from the centre, then a random twist about its own axis
      w.lookAt(w.position.clone().add(new V(Math.cos(a),0,Math.sin(a))));w.rotateX(rnd(.35,.6));w.rotateY(rnd(0,TAU));
      fx(w,5.2,f=>{const up=Math.min(1,f.t/.12),down=f.t>4.6?(f.t-4.6)/.6:0;w.scale.set(1,h*(1-Math.pow(1-up,3))*(1-down),1);w.position.y=-.1-down*.2})}
    // 4) linger: the crater fills with a boiling pool around the half-buried meteor
    const crater=new THREE.Mesh(hexDisc,basic(CHAR,{transparent:true,depthWrite:false,opacity:.9}));crater.position.copy(gp).setY(.03);crater.scale.setScalar(1.35);
    fx(crater,5.2,f=>{crater.material.opacity=.9*(f.t>4.4?1-(f.t-4.4)/.8:1)});
    const pool=new THREE.Mesh(hexDisc,basic(HOT,{transparent:true,depthWrite:false,opacity:0})),hot=new THREE.Color(HOT),cool=new THREE.Color(WATER);
    pool.position.copy(gp).setY(.05);pool.rotation.y=rnd(0,TAU);
    fx(pool,5.1,f=>{const fill=Math.min(1,f.t/.35),k=Math.max(0,(f.t-.4)/3.6);pool.scale.setScalar(.2+.85*fill+.03*Math.sin(f.t*18));
      pool.material.color.copy(hot).lerp(cool,Math.min(1,k));pool.material.opacity=.85*fill*(f.t>4.4?1-(f.t-4.4)/.7:1)});
    const frost=new THREE.Mesh(hexRing,basic(ICEW,{transparent:true,depthWrite:false,opacity:0}));frost.position.copy(gp).setY(.06);frost.rotation.y=pool.rotation.y;
    fx(frost,5.1,f=>{const k=Math.max(0,Math.min(1,(f.t-2.2)/2));frost.scale.setScalar(1.08-.08*k);frost.material.opacity=Math.min(.95,k*1.6)*(f.t>4.4?1-(f.t-4.4)/.7:1)});
    // frost glaze spreading inward over the cooling pool
    const glaze=new THREE.Mesh(hexDisc,basic(ICEW,{transparent:true,depthWrite:false,opacity:0}));glaze.position.copy(gp).setY(.065);glaze.rotation.y=pool.rotation.y;
    fx(glaze,5.1,f=>{const k=Math.max(0,Math.min(1,(f.t-3)/1.4));glaze.scale.setScalar(1.05*k);glaze.material.opacity=.45*k*(f.t>4.4?1-(f.t-4.4)/.7:1)});
    // the meteor sits half sunk in the middle, cooling from blazing to dark
    met.position.copy(gp).setY(.12);met.rotation.set(rnd(0,3),rnd(0,3),0);
    met.userData.phase(t=>{const f={t};if(t>=5.1)return false;const k=f.t/5;met.userData.gl.material.opacity=Math.max(0,1-k*1.3)*(1+.2*Math.sin(f.t*9));met.position.y=.12-.2*k*k;met.scale.setScalar(f.t>4.6?1-(f.t-4.6)/.5:1)});
    // bubbles rise from the pool and pop into steam; wisps drift up while it's hot
    fx(new THREE.Group(),4,f=>{const heat=1-f.t/4;
      if(Math.random()<.5*heat+.05){const a=rnd(0,TAU),r=rnd(.15,.85),b=new THREE.Mesh(bubbleGeo,basic(Math.random()<.5?WHITE:HOT,{...add,opacity:.9})),bp=gp.clone().add(new V(Math.cos(a)*r,.06,Math.sin(a)*r)),life=rnd(.25,.45);
        b.position.copy(bp);fx(b,life,g=>{const k=g.t/life;b.scale.setScalar(.5+1.4*k);b.position.y=.06+.08*Math.sin(k*Math.PI);if(g.t+.02>=life)puff(bp.clone().setY(.15),STEAM,{n:2,spd:.5,up:1.6,life:.45,size:.07})})}
      if(Math.random()<.16*heat){const a=rnd(0,TAU),r=rnd(0,.8);steam(fx,gp.clone().add(new V(Math.cos(a)*r,.2,Math.sin(a)*r)),new V(rnd(-.1,.1),rnd(.6,1),rnd(-.1,.1)),rnd(1.2,1.6),.25,1.1,.45)}});
    // scalded creatures steam and drip; a ring of frost holds their feet while they are slowed
    for(const g of hit){if(g.dead)continue;
      const ring=new THREE.Mesh(frostGeo,basic(ICE,{...add,opacity:.9,side:THREE.DoubleSide}));let acc=0;
      fx(ring,5,(f,dt)=>{if(g.dead||(g.burn<=0&&g.slow<=0))return false;
        ring.visible=g.slow>0;ring.position.set(g.pos.x,.07,g.pos.z);ring.rotation.y=-f.t*1.5;ring.scale.setScalar((g.r||.5)*2.2*(1+.06*Math.sin(f.t*8)));
        if(g.burn>0&&(acc+=dt)>.12){acc=0;const top=gpos(g).add(new V(rnd(-.2,.2),.35,rnd(-.2,.2)));
          puff(top,STEAM,{n:1,spd:.25,up:1.8,life:.6,size:.1});
          if(Math.random()<.6)puff(gpos(g).add(new V(rnd(-.3,.3),-.1,rnd(-.3,.3))),Math.random()<.5?WATER:MAG,{n:1,spd:.1,life:.5,size:.05,g:5})}})}
  }
})();
