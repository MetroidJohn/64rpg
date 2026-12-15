// Steam Cyclone (Fire + Ice + Wind + Wind)
// Look: a fire mote and an ice mote spit out of the staff gem and drop into the two eyes of a
// two-tone swirl (one orange comma, one blue comma) that spins open on the ground ahead (wind-up).
// Each eye screws up into its own slender twister: a fire devil of braided orange flame strands and
// a frost devil of braided pale blue strands. The two waltz round each other as they roam forward,
// spinning opposite ways and leaning in so their tops meet in one billowing steam head. Where they
// pass close, a sagging bridge of steam hisses between their waists, two loops of green gust race
// round both feet in a figure eight, and the feet stamp a braided track of scorch rings and frost
// stars into the grass (travel).
// A creature caught in the pair gets a hot orange ring and a cold blue ring clamped round it from
// opposite sides, and it whistles like a kettle: a jet of steam shoots straight up off its head
// with a little ring popping at the top (impact).
// At the end the two devils spiral into each other and collide. The steam head blows out into a
// rolling vortex ring that rises and spreads, warm rain drizzles out of it onto a frost-rimmed
// puddle full of ripples, and a small rainbow arches over the spot before it fades (linger).
// Gameplay is unchanged from the shared engine (storm form, 1 fire + 1 ice + 2 wind): a speed 3.2
// vortex that travels along the aim for 5.2 s and every 0.4 s deals 7.04 damage (3.2 x 2.2), a
// 2.5 s burn and a 3 s slow to creatures within 2.5. Only change: a 0.4 s wind-up comes first.
(function(){
  const FIRE=0xff5a1e,HOT=0xffc060,ICE=0x8fe3ff,PALE=0xe8fbff,GALE=0xc8ffd8,STEAM=0xf2f6ff;
  const add=o=>({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,...o});
  const UP=new V(0,1,0),ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3),cl=x=>Math.min(1,Math.max(0,x));
  const KEY='fire+ice+wind+wind',WIND=.4,SPEED=3.2,LIFE=5.2,EVERY=.4,REACH=2.5,H=3,ORB=1,MERGE=.6;
  const C={fire:1,ice:1,lightning:0,wind:2},DMG=3.2*2.2;

  let A=null;
  function assets(){
    if(A)return A;
    // a braided strand: a helix that widens towards the top, coloured base to tip
    const strand=(c0,c1)=>{const pts=[];for(let i=0;i<=44;i++){const k=i/44,a=k*2.6*TAU,r=.12+Math.pow(k,1.2)*.62;pts.push(new V(Math.cos(a)*r,k*H,Math.sin(a)*r))}
      const g=flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),56,.09,3,false));
      const p=g.attributes.position,col=[],a=new THREE.Color(c0),b=new THREE.Color(c1),c=new THREE.Color();
      for(let i=0;i<p.count;i++){c.copy(a).lerp(b,cl(p.getY(i)/H));col.push(c.r,c.g,c.b)}
      g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g};
    // wind-up swirl: an orange comma and a blue comma chasing each other round a pale ring
    const swirlT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
      x.strokeStyle='rgba(220,255,230,.9)';x.lineWidth=2;x.beginPath();x.arc(0,0,29,0,TAU);x.stroke();
      [['#ff7a30','#ffd080',0],['#59b8ff','#e8fbff',Math.PI]].forEach(([c,e,o])=>{
        x.fillStyle=c;x.beginPath();for(let k=0;k<=20;k++){const a=o+k*.16,r=26-k*.6;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
        for(let k=20;k>=0;k--){const a=o+k*.16,r=26-k*.6-(1-Math.abs(k-10)/10)*9-2;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.fill();
        x.fillStyle=e;x.beginPath();x.arc(Math.cos(o+3.3)*14,Math.sin(o+3.3)*14,4,0,TAU);x.fill()})});
    // track stamps: a scorch ring with ember specks, and a six-armed frost star
    const scorchT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);x.translate(16,16);
      x.fillStyle='rgba(25,12,8,.55)';x.beginPath();x.arc(0,0,13,0,TAU);x.fill();
      x.strokeStyle='rgba(60,22,10,.95)';x.lineWidth=3;x.beginPath();x.arc(0,0,10,0,TAU);x.stroke();
      x.fillStyle='#ff9a40';[[-7,2],[6,-6],[8,5],[-3,-9],[1,8]].forEach(([a,b])=>x.fillRect(a,b,1,1))});
    const frostT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);x.translate(16,16);x.strokeStyle='rgba(225,248,255,.95)';x.lineWidth=1.6;
      for(let i=0;i<6;i++){const a=i*TAU/6;x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(a)*14,Math.sin(a)*14);
        for(const r of [6,10]){const bx=Math.cos(a)*r,by=Math.sin(a)*r;[-.7,.7].forEach(d=>{x.moveTo(bx,by);x.lineTo(bx+Math.cos(a+d)*3.5,by+Math.sin(a+d)*3.5)})}x.stroke()}});
    // puddle: dark wet hex with a frosted rim
    const puddleT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);x.translate(16,16);
      const hex=r=>{x.beginPath();for(let i=0;i<=6;i++){const a=i*TAU/6+.3;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}};
      hex(15);x.fillStyle='rgba(30,50,80,.6)';x.fill();hex(14);x.strokeStyle='rgba(225,248,255,.95)';x.lineWidth=2;x.stroke();
      x.fillStyle='rgba(180,220,255,.5)';x.fillRect(-6,-3,5,1);x.fillRect(2,4,4,1)});
    A={swirlT,scorchT,frostT,puddleT,
      fireG:strand(0xd8300c,0xffd070),iceG:strand(0x2f78c8,0xf0fbff),
      coreG:new THREE.CylinderGeometry(.7,.1,H,7,1,true).translate(0,H/2,0),
      lumpG:flat(new THREE.IcosahedronGeometry(1,0)),
      moteG:flat(new THREE.OctahedronGeometry(.1,0)),
      galeG:new THREE.BoxGeometry(.04,.04,.5),
      dropG:new THREE.BoxGeometry(.025,.22,.025),
      ringG:new THREE.TorusGeometry(1,.06,3,14).rotateX(Math.PI/2),
      rippleG:new THREE.RingGeometry(.85,1,8).rotateX(-Math.PI/2),
      bowG:new THREE.TorusGeometry(1,.09,3,18,Math.PI),
      decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
    return A;
  }
  const steamMat=(op,col=STEAM,em=0x5a6274)=>new THREE.MeshLambertMaterial({color:col,emissive:em,transparent:true,opacity:op,depthWrite:false});

  // one area drives all the loose bits of a cast; everything hangs off one root group so the
  // end-of-battle cleanup removes it too (never holds up the turn)
  function runner(life){
    const root=new THREE.Group(),list=[];
    area({pos:new V(),r:0,life,every:99,obj:root,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt,f.t/f.life)===false){root.remove(f.m);list.splice(i,1)}}
    }});
    return (m,lifeS,tick)=>{root.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  function steam(fx,pos,vel,o={}){
    const {size=.2,grow=2,life=.7,op=.6,drag=1.5,col=STEAM,em}=o;
    const m=new THREE.Mesh(assets().lumpG,steamMat(op,col,em));m.position.copy(pos);m.rotation.set(rnd(0,3),rnd(0,3),0);m.scale.setScalar(size);
    const v=vel.clone(),spin=rnd(-2,2);
    return fx(m,life*rnd(.85,1.15),(f,dt,k)=>{m.position.addScaledVector(v,dt);v.multiplyScalar(1-Math.min(1,dt*drag));
      m.scale.setScalar(size*(1+grow*Math.sqrt(k)));m.rotation.y+=spin*dt;m.material.opacity=op*(1-k*k)});
  }
  function decal(fx,map,pos,size,life,op=.85,spin=0){
    const d=new THREE.Mesh(assets().decalG,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    d.position.copy(pos).setY(.021+Math.random()*.006);d.rotation.y=rnd(0,TAU);d.scale.setScalar(size);
    return fx(d,life,(f,dt,k)=>{d.material.opacity=op*(1-k*k);d.rotation.y+=dt*spin})}

  // one devil: three braided strands round a faint cone, spinning on its own axis
  function devil(S,hot){
    const g=new THREE.Group(),spin=new THREE.Group();g.add(spin);
    const sm=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.95,depthWrite:false});
    for(let i=0;i<3;i++){const s=new THREE.Mesh(hot?S.fireG:S.iceG,sm);s.rotation.y=i*TAU/3;s.scale.set(1+.12*i,1,1+.12*i);spin.add(s)}
    const core=new THREE.Mesh(S.coreG,basic(hot?FIRE:0x3f9fe8,{transparent:true,opacity:.4,depthWrite:false,side:THREE.DoubleSide}));spin.add(core);
    const foot=new THREE.Mesh(S.ringG,basic(hot?HOT:PALE,add({opacity:.7})));foot.position.y=.08;foot.scale.setScalar(.35);spin.add(foot);
    return {g,spin,core,foot,hot}
  }

  CAST[KEY]=function(o){
    const S=assets(),fx=runner(WIND+LIFE+4.5),dir=o.dir.clone().setY(0).normalize();
    const side=new V().crossVectors(dir,UP).normalize();
    const base=o.at.clone().addScaledVector(dir,1.3).setY(0);
    const eye=s=>base.clone().addScaledVector(side,s*ORB);
    sfx('windup');

    /* 1) wind-up: the swirl spins open, a fire mote and an ice mote drop into its eyes */
    const sw=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.swirlT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    sw.position.copy(base).setY(.04);sw.scale.setScalar(.2);
    fx(sw,WIND+.5,(f,dt)=>{const t=f.t;sw.scale.setScalar(.2+3.2*ease(t/WIND));sw.rotation.y+=dt*(5+t*10);sw.material.opacity=t<WIND?1:Math.max(0,1-(t-WIND)/.5)});
    [[FIRE,HOT,1],[ICE,PALE,-1]].forEach(([c,gc,s])=>{
      const m=new THREE.Mesh(S.moteG,new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.7}));
      const gl=new THREE.Mesh(S.moteG,basic(gc,add({opacity:.55})));gl.scale.setScalar(1.9);m.add(gl);m.position.copy(o.at);
      const to=eye(s).setY(.1),from=o.at.clone();
      fx(m,WIND,(f,dt,k)=>{m.position.lerpVectors(from,to,k);m.position.addScaledVector(side,s*Math.sin(k*Math.PI)*.4);m.position.y+=Math.sin(k*Math.PI)*.9;
        m.rotation.y+=dt*14;if(Math.random()<dt*30)puff(m.position,c,{n:1,spd:.3,life:.3,size:.05})})});
    for(let i=0;i<2;i++){const m=new THREE.Mesh(S.galeG,basic(GALE,add({opacity:.85})));m.scale.z=2;
      fx(m,WIND,(f,dt,k)=>{const a=k*9+i*Math.PI,r=1.7-k*.8;m.position.set(base.x+Math.cos(a)*r,.3+k*.4,base.z+Math.sin(a)*r);m.rotation.set(0,-a,0)})}

    later(WIND,()=>{
      sfx('steam');sfx('wind');lightAt(base,0xffe0c0,2.5);
      [[FIRE,1],[ICE,-1]].forEach(([c,s])=>{const e=eye(s);burst(e.clone().setY(.3),c,10,3.5,.1);
        const r=new THREE.Mesh(S.ringG,basic(c,add({opacity:.9})));r.position.copy(e).setY(.1);
        fx(r,.45,(f,dt,k)=>{r.scale.setScalar(.3+k*1.6);r.material.opacity=.9*(1-k)})});

      /* 2) the pair: everything lives in rig, whose origin is the ground under the vortex centre */
      const rig=new THREE.Group();rig.position.y=-.9;
      const F=devil(S,true),I=devil(S,false);rig.add(F.g,I.g);
      const head=new THREE.Group();rig.add(head);
      const headL=[];for(let i=0;i<10;i++){const a=i*TAU/7,ring=i<7;
        const m=new THREE.Mesh(S.lumpG,steamMat(.78,i%2?0xfff0e6:0xe6f6ff,0x585e6e));m.rotation.set(rnd(0,3),rnd(0,3),0);
        m.userData={a,r:ring?.5:rnd(0,.2),y:ring?rnd(-.06,.08):rnd(.2,.32),s:ring?rnd(.22,.28):rnd(.25,.31),ph:rnd(0,TAU)};head.add(m);headL.push(m)}
      const bridge=[];for(let i=0;i<7;i++){const m=new THREE.Mesh(S.lumpG,steamMat(.7));m.rotation.set(rnd(0,3),rnd(0,3),0);m.userData.ph=rnd(0,TAU);rig.add(m);bridge.push(m)}
      const warm=new THREE.Color(0xffd6b8),cool=new THREE.Color(0xcfeeff);
      bridge.forEach((m,i)=>m.material.color.copy(warm).lerp(cool,i/6));
      const gusts=[];for(let L=0;L<2;L++)for(let i=0;i<8;i++){const m=new THREE.Mesh(S.galeG,basic(i%2?GALE:0xffffff,add({opacity:.8})));rig.add(m);gusts.push({m,s:i*TAU/8,L})}
      rig.scale.setScalar(.05);

      let phi=Math.atan2(side.z,side.x),acc=0,stamp=0,orbit=ORB;
      const pos=[new V(),new V()],top=new V(),wa=new V(),wb=new V(),q=new V(),ax=new V();
      const p=proj({pos:base.clone().setY(.9),dir,speed:SPEED,size:.01,color:0xffffff,life:LIFE,extra:rig,noHit:1,
        update:(p,dt)=>{
          p.m.rotation.set(0,0,0);const t=p.t;q.copy(p.m.position).setY(0);
          const merge=cl((t-(LIFE-MERGE))/MERGE);
          rig.scale.setScalar(.05+.95*ease(t/.35));
          // waltz: the pair orbit their middle, closing in and speeding up for the final collision
          phi-=dt*(2.6+7*merge*merge);orbit=ORB*(1+.12*Math.sin(t*1.7))*(1-merge);
          pos[0].set(Math.cos(phi)*orbit,0,Math.sin(phi)*orbit);pos[1].copy(pos[0]).negate();
          top.set(dir.x*.3+Math.sin(t*2.1)*.15*side.x,H*.94,dir.z*.3+Math.sin(t*2.1)*.15*side.z);
          [F,I].forEach((d,j)=>{d.g.position.copy(pos[j]);ax.copy(top).sub(pos[j]).normalize();d.g.quaternion.setFromUnitVectors(UP,ax);
            d.g.scale.set(1,top.distanceTo(pos[j])/(H*.94)*.94,1);d.spin.rotation.y+=dt*(d.hot?-11:11)*(1+merge);
            d.core.material.opacity=.36+.1*Math.sin(t*13+j);d.foot.scale.setScalar(.35+.08*Math.sin(t*9+j*2));
            // feet spit embers or snow, strands shed sparks or glints
            const fw=pos[j].clone().add(q);
            if(Math.random()<dt*22)puff(fw.clone().setY(rnd(.2,2.2)).addScaledVector(ax,0),d.hot?(Math.random()<.5?FIRE:HOT):(Math.random()<.5?ICE:PALE),{n:1,spd:1.2,up:d.hot?1.8:-.2,life:.45,size:.06,g:d.hot?0:2})});
          // steam head where the two tops meet: a billowing cap that flickers warm and cool
          head.position.copy(top);head.rotation.y+=dt*1.6;
          for(const m of headL){const u=m.userData,b=Math.sin(t*3.2+u.ph);
            m.position.set(Math.cos(u.a)*u.r*(1+.1*b),u.y+b*.06,Math.sin(u.a)*u.r*(1+.1*b));m.scale.setScalar(u.s*(1+.12*b)*(1+.5*merge));m.rotation.x+=dt*1.5}
          // hissing steam bridge between the two waists
          wa.copy(pos[0]).lerp(top,.42);wb.copy(pos[1]).lerp(top,.42);
          bridge.forEach((m,i)=>{const k=i/6,ph=m.userData.ph;m.position.lerpVectors(wa,wb,k);m.position.y-=Math.sin(k*Math.PI)*(.35+.08*Math.sin(t*5+ph));
            m.position.x+=Math.sin(t*7+ph)*.05;m.position.z+=Math.cos(t*6+ph)*.05;
            const s=(.16+.09*Math.sin(k*Math.PI))*(1+.2*Math.sin(t*8+ph))*(1-merge*.6);m.scale.set(s*1.25,s*.8,s);m.rotation.y+=dt*3});
          if(Math.random()<dt*10)steam(fx,q.clone().add(wa.clone().lerp(wb,.5)).setY(wa.y-.3),new V(rnd(-.4,.4),rnd(.6,1.1),rnd(-.4,.4)),{size:.07,grow:2.2,life:.55,op:.5,drag:.5});
          // figure-eight gusts looping round both feet (two layers)
          for(const g of gusts){g.s+=dt*(4.2+g.L*.8);const s=g.s,den=1+Math.sin(s)*Math.sin(s),a=1.9*(g.L?.8:1);
            const lx=a*Math.cos(s)/den,lz=a*Math.sin(s)*Math.cos(s)/den,c=Math.cos(phi),sn=Math.sin(phi);
            const x=lx*c-lz*sn,z=lx*sn+lz*c;g.m.position.set(x*(1-merge*.7),g.L?1.5:.35,z*(1-merge*.7));
            const s2=s+.05,d2=1+Math.sin(s2)*Math.sin(s2),lx2=a*Math.cos(s2)/d2,lz2=a*Math.sin(s2)*Math.cos(s2)/d2;
            g.m.lookAt(rig.localToWorld(new V(lx2*c-lz2*sn,g.m.position.y,lx2*sn+lz2*c)));g.m.material.opacity=.5+.4*Math.sin(t*7+s)}
          // braided track: scorch rings under the fire devil, frost stars under the frost devil
          if((stamp+=dt)>.2&&t>.3&&merge<.5){stamp=0;
            decal(fx,S.scorchT,pos[0].clone().add(q),rnd(.8,1),2.2,.85);
            decal(fx,S.frostT,pos[1].clone().add(q),rnd(.8,1),2.2,.9)}
          // gameplay: same pulse as the shared roaming vortex
          if((acc+=dt)>EVERY){acc=0;let any=false;
            for(const g of alive())if(g.pos.distanceTo(q)<REACH){applyFX(g,DMG,C,EL.fire.css);whistle(fx,g,q);any=true}
            if(any)sfx('steam')}
        },
        onEnd:pt=>burstOut(fx,p.m,head,headL,pt.clone().setY(0),dir)});
      p.m.children[0].visible=p.m.children[1].visible=false;
    });
  };

  /* 3) impact: hot and cold rings clamp the creature from opposite sides, then it whistles steam */
  function whistle(fx,g,q){
    const S=assets(),gp=gpos(g),from=gp.clone().sub(q.clone().setY(gp.y)).normalize();
    [[FIRE,1],[ICE,-1]].forEach(([c,s])=>{const r=new THREE.Mesh(S.ringG,basic(c,add({opacity:.95})));
      fx(r,.35,(f,dt,k)=>{if(g.dead)return false;const p=gpos(g);r.position.copy(p).addScaledVector(from,s*(1-k)*.6).setY(p.y+s*.12);
        r.scale.setScalar((g.r+.25)*(1.5-k*.8));r.rotation.z=s*(1-k)*.5;r.material.opacity=.95*(1-k*k)})});
    later(.12,()=>{if(g.dead)return;const top=gpos(g).add(new V(0,.45,0));
      for(let i=0;i<5;i++)steam(fx,top.clone(),new V(rnd(-.15,.15),3.2+i*.5,rnd(-.15,.15)),{size:.07+.015*i,grow:1.6,life:.45,op:.75,drag:2.2});
      const pop=new THREE.Mesh(S.ringG,basic(PALE,add({opacity:.9})));
      fx(pop,.4,(f,dt,k)=>{pop.position.copy(top).setY(top.y+.9+k*.4);pop.scale.setScalar(.15+k*.55);pop.material.opacity=.9*(1-k)});
      puff(top,HOT,{n:3,spd:1.4,up:1,life:.3,size:.05});puff(top,PALE,{n:3,spd:1.2,up:1.5,life:.35,size:.05})});
  }

  /* 4) linger: collision, a rising vortex ring of steam, warm rain on a frosty puddle, a rainbow */
  function burstOut(fx,host,head,headL,c,dir){
    const S=assets();sfx('steam');sfx('whoosh');lightAt(c.clone().setY(1.5),0xfff0e0,4);B.shake=Math.max(B.shake,.2);
    burst(c.clone().setY(1.2),FIRE,14,5,.12);burst(c.clone().setY(1.2),ICE,14,5,.12);
    host.updateMatrixWorld(true);const hw=head.getWorldPosition(new V());
    // collision flash: a hot/cold double shock ring at the feet
    [[HOT,0],[PALE,.08]].forEach(([col,d])=>{const r=new THREE.Mesh(S.rippleG,basic(col,add({opacity:.9})));r.position.copy(c).setY(.06+d);
      fx(r,.6,(f,dt,k)=>{r.scale.setScalar(.4+k*(3.2+d*8));r.material.opacity=.9*(1-k)})});
    for(let i=0;i<10;i++){const a=i*TAU/10;steam(fx,c.clone().add(new V(Math.cos(a)*.6,.25,Math.sin(a)*.6)),new V(Math.cos(a)*3,.3,Math.sin(a)*3),{size:.16,grow:1.8,life:.8,op:.55,drag:1.6})}
    // the steam head becomes a vortex ring: lumps roll round the tube while the ring rises and spreads
    const ring=new THREE.Group();ring.position.copy(hw);const N=14,lumps=[];
    for(let i=0;i<N;i++){const m=new THREE.Mesh(S.lumpG,steamMat(.8,i%2?0xfff0e6:0xe6f6ff,0x5a6070));m.rotation.set(rnd(0,3),rnd(0,3),0);
      m.userData={a:i*TAU/N,ph:i%3*TAU/3+rnd(-.3,.3),s:rnd(.26,.34)};ring.add(m);lumps.push(m)}
    headL.forEach(m=>m.visible=false);
    fx(ring,2.4,(f,dt,k)=>{const R=.7+2.1*ease(k*1.3),tube=.28+.12*k;ring.position.y=hw.y+k*1.9;ring.rotation.y+=dt*.8;
      for(const m of lumps){const u=m.userData,roll=u.ph+f.t*6;m.position.set(Math.cos(u.a)*(R+Math.cos(roll)*tube),Math.sin(roll)*tube,Math.sin(u.a)*(R+Math.cos(roll)*tube));
        m.scale.setScalar(u.s*(1+k*.8));m.rotation.x+=dt*2;m.material.opacity=.8*(1-k*k)}});
    // puddle with a frosted rim, ripples where the rain lands
    const pud=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.puddleT,transparent:true,depthWrite:false}));pud.position.copy(c).setY(.03);
    fx(pud,4.2,(f,dt,k)=>{pud.scale.setScalar(.5+3.4*ease(f.t/.5));pud.material.opacity=.9*(1-Math.pow(k,3))});
    // warm rain drizzling out of the ring
    let rain=0;const holder=new THREE.Group();
    fx(holder,2.2,(f,dt)=>{if(f.t<.25||f.t>1.9)return;if((rain+=dt)<.03)return;rain=0;
      const a=rnd(0,TAU),r=rnd(0,1.9),x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;
      const d=new THREE.Mesh(S.dropG,basic(Math.random()<.5?PALE:0xffe6c8,{transparent:true,opacity:.85}));d.position.set(x,hw.y+rnd(.2,1),z);let vy=-3;
      fx(d,1.4,(g,dt)=>{vy-=14*dt;d.position.y+=vy*dt;if(d.position.y<=.05){
        const rp=new THREE.Mesh(S.rippleG,basic(PALE,add({opacity:.8})));rp.position.set(x,.05,z);
        fx(rp,.45,(h,dt,k)=>{rp.scale.setScalar(.05+k*.35);rp.material.opacity=.8*(1-k)});return false}})});
    // a small rainbow arches over the spot, facing back along the cast
    const bow=new THREE.Group();bow.position.copy(c);bow.rotation.y=Math.atan2(dir.x,dir.z);
    const BANDS=[0xff4a3a,0xff9a30,0xffe14d,0x7fe070,0x59b8ff,0x9a7cff];
    BANDS.forEach((col,i)=>{const m=new THREE.Mesh(S.bowG,basic(col,{transparent:true,opacity:0,depthWrite:false}));m.scale.setScalar(2.45-i*.17);bow.add(m)});
    fx(bow,4.2,(f,dt,k)=>{const t=f.t,o=t<.6?0:t<1.3?(t-.6)/.7:t<3.2?1:Math.max(0,1-(t-3.2));
      bow.children.forEach(m=>m.material.opacity=.7*o);bow.scale.setScalar(.9+.1*ease((t-.6)/1.2))});
    later(.4,()=>sfx('shine'));
  }
})();
