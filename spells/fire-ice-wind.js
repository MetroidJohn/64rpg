// Steam Tempest (Fire + Ice + Wind)
// Look: an ember, an ice chip and a gust mote whirl round the staff gem, while a three-coloured
// hex sigil (orange, blue, pale green) spins open on the ground in front of the wizard (wind-up).
// The sigil kicks up a roaring column of boiling steam: stacked rings of flat-shaded steam lumps
// that widen towards a dark, heat-flickering cap, each ring spinning faster near the ground. An
// orange ember helix coils up its hollow core, a ring of ice shards tumbles round its waist and a
// skirt of ground mist drags behind. It wanders forward, its top leaning and swaying, and stamps
// a trail of half-scorched, half-frosted swirls into the grass (travel). Every gust that catches a
// creature lashes it with a jet of steam, pins frost crystals to it and sprays embers (impact).
// When it runs out the column slumps: the lumps tumble outwards into a rolling ring of steam,
// the ice shards drop and shatter, and a wet, steaming swirl fades from the grass (linger).
// Gameplay is unchanged from the shared engine (roaming vortex): speed 3.2, 4.8 s, every 0.4 s
// creatures within 2.2 take 5.1 damage, burn 2.5 s, slow 3 s. Only change: a 0.35 s wind-up.
(function(){
  const EMBER=0xff5a1e,HOT=0xffb050,ICE=0x8fe3ff,PALE=0xe8fbff,STEAM=0xf2f6ff,GALE=0xc8ffd8,CAP=0xb0a8b0;
  const add=o=>({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,...o});
  const UP=new V(0,1,0),ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const KEY='fire+ice+wind',WIND=.35,SPEED=3.2,LIFE=4.8,EVERY=.4,REACH=2.2,LAYERS=8;
  const C={fire:1,ice:1,lightning:0,wind:1},DMG=3.2*1.6;

  let A=null;
  function assets(){
    if(A)return A;
    const hex=(x,r,rot=.3)=>{x.beginPath();for(let i=0;i<=6;i++){const a=i*TAU/6+rot;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}};
    // sigil: hex split in three coloured thirds with a swirl in the middle
    const sigilT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
      ['#ff7a30','#8fe3ff','#c8ffd8'].forEach((c,i)=>{x.strokeStyle=c;x.lineWidth=3;x.beginPath();
        for(let k=0;k<=2;k++){const a=(i*2+k)*TAU/6+.3;x[k?'lineTo':'moveTo'](Math.cos(a)*29,Math.sin(a)*29)}x.stroke();
        x.lineWidth=2;x.beginPath();for(let k=0;k<=14;k++){const r=3+k*1.4,a=i*TAU/3+k*.3;x[k?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}x.stroke()});
      hex(x,22,-.22);x.strokeStyle='rgba(255,255,255,.7)';x.lineWidth=1;x.stroke()});
    // trail stamp: a swirl, one arm scorched, one arm frosted
    const swirlT=tex(32,(x,s)=>{x.clearRect(0,0,s,s);x.translate(16,16);
      hex(x,14);x.fillStyle='rgba(40,45,60,.35)';x.fill();
      [['rgba(70,30,15,.9)',0],['rgba(210,245,255,.95)',Math.PI]].forEach(([c,o])=>{x.strokeStyle=c;x.lineWidth=2.5;x.beginPath();
        for(let k=0;k<=12;k++){const r=2+k*1.1,a=o+k*.42;x[k?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}x.stroke()});
      x.fillStyle='#ffb060';[[-6,3],[5,-7],[8,4]].forEach(([a,b])=>x.fillRect(a,b,1,1));
      x.fillStyle='#ffffff';[[3,8],[-8,-4],[-2,-9]].forEach(([a,b])=>x.fillRect(a,b,1,1))});
    // ember helix up the core of the column
    const pts=[];for(let i=0;i<=40;i++){const k=i/40,a=k*3.2*TAU,r=.16+k*.42;pts.push(new V(Math.cos(a)*r,k*3.3,Math.sin(a)*r))}
    const helixG=flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.085,3,false));
    {const p=helixG.attributes.position,col=[],a=new THREE.Color(EMBER),b=new THREE.Color(HOT),c=new THREE.Color();
      for(let i=0;i<p.count;i++){c.copy(a).lerp(b,Math.min(1,p.getY(i)/3.3));col.push(c.r,c.g,c.b)}
      helixG.setAttribute('color',new THREE.Float32BufferAttribute(col,3))}
    A={sigilT,swirlT,helixG,
      lumpG:flat(new THREE.IcosahedronGeometry(1,0)),
      shardG:flat(new THREE.OctahedronGeometry(.12,0)),
      crystalG:flat(new THREE.ConeGeometry(.07,.32,4).translate(0,.16,0)),
      moteG:flat(new THREE.OctahedronGeometry(.09,0)),
      galeG:new THREE.BoxGeometry(.04,.04,.9),
      ringG:new THREE.RingGeometry(.85,1,6).rotateX(-Math.PI/2),
      decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
    return A;
  }
  const steamMat=(op,col=STEAM,em=0x5a6274)=>new THREE.MeshLambertMaterial({color:col,emissive:em,transparent:true,opacity:op,depthWrite:false});

  // one area drives all the loose bits of a cast (never holds up the turn)
  function runner(life){
    const list=[];
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt,f.t/f.life)===false){scene.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>scene.remove(f.m));
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  function steam(fx,pos,vel,o={}){
    const {size=.2,grow=2,life=.7,op=.6,drag=1.5,col=STEAM}=o;
    const m=new THREE.Mesh(assets().lumpG,steamMat(op,col));m.position.copy(pos);m.rotation.set(rnd(0,3),rnd(0,3),0);
    const v=vel.clone(),spin=rnd(-2,2);
    return fx(m,life*rnd(.85,1.15),(f,dt,k)=>{m.position.addScaledVector(v,dt);v.multiplyScalar(1-Math.min(1,dt*drag));
      m.scale.setScalar(size*(1+grow*Math.sqrt(k)));m.rotation.y+=spin*dt;m.material.opacity=op*(1-k*k)});
  }

  CAST[KEY]=function(o){
    const S=assets(),fx=runner(LIFE+WIND+3.5),dir=o.dir.clone().setY(0).normalize();
    const base=o.at.clone().addScaledVector(dir,.9).setY(0);
    sfx('windup');

    /* 1) wind-up: three motes whirl round the staff gem, the sigil spins open */
    const motes=[[EMBER,HOT],[ICE,PALE],[GALE,0xffffff]].map(([c,g],i)=>{
      const m=new THREE.Mesh(S.moteG,new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.6}));
      const gl=new THREE.Mesh(S.moteG,basic(g,add({opacity:.5})));gl.scale.setScalar(1.8);m.add(gl);
      m.position.copy(o.at);return fx(m,WIND,(f,dt,k)=>{const a=k*10+i*TAU/3,r=.6*(1-k)+.05;
        m.position.set(o.at.x+Math.cos(a)*r,o.at.y+Math.sin(k*7+i)*.12,o.at.z+Math.sin(a)*r);m.rotation.y+=dt*12;
        if(Math.random()<dt*25)puff(m.position,c,{n:1,spd:.3,life:.25,size:.05})})});
    const sigil=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.sigilT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    sigil.position.copy(base).setY(.04);
    fx(sigil,WIND+.55,(f,dt)=>{const t=f.t;sigil.scale.setScalar(.3+3.4*ease(t/WIND));sigil.rotation.y+=dt*(4+t*8);
      sigil.material.opacity=t<WIND?1:Math.max(0,1-(t-WIND)/.55)});

    later(WIND,()=>{
      sfx('steam');sfx('wind');lightAt(base,0xffe0c0,2.5);
      for(let i=0;i<8;i++){const a=i*TAU/8;steam(fx,base.clone().setY(.2),new V(Math.cos(a)*2.4,rnd(.3,1),Math.sin(a)*2.4),{size:.12,life:.5,op:.65})}
      burst(base.clone().setY(.3),EMBER,6,3,.1);burst(base.clone().setY(.3),ICE,6,3,.1);

      /* 2) the tempest */
      const col=new THREE.Group();col.position.y=-.9;           // proj rides at y .9, column stands on the ground
      const layers=[];
      for(let L=0;L<LAYERS;L++){const k=L/(LAYERS-1),g=new THREE.Group(),n=5+L,lumps=[];
        const capL=L===LAYERS-1,mat=capL?steamMat(.85,CAP,0x40343a):steamMat(.7-.15*k);
        for(let j=0;j<n;j++){const m=new THREE.Mesh(S.lumpG,mat);m.rotation.set(rnd(0,3),rnd(0,3),0);
          m.userData={a:j*TAU/n+rnd(-.15,.15),s:(.17+.2*k)*rnd(.85,1.15),ph:rnd(0,TAU)};g.add(m);lumps.push(m)}
        col.add(g);layers.push({g,lumps,mat,k,r:.28+k*k*1.4+k*.2,y:.12+k*3.2,spin:(7-4*k)*(L%2?1:-1)*-1,cap:capL})}
      const helix=new THREE.Mesh(S.helixG,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));col.add(helix);
      const heat=new THREE.Mesh(S.lumpG,basic(HOT,add({opacity:0})));heat.position.y=3.3;col.add(heat);
      const shardMat=new THREE.MeshLambertMaterial({color:ICE,emissive:0x1d5a86,flatShading:true});
      const shards=[];for(let i=0;i<7;i++){const m=new THREE.Mesh(S.shardG,shardMat);m.scale.set(.8,.8,2.2);col.add(m);
        shards.push({m,a:i*TAU/7,y:1.2+rnd(-.25,.35),sp:rnd(3.2,4.2)})}
      const gales=[];for(let i=0;i<10;i++){const m=new THREE.Mesh(S.galeG,basic(i%2?GALE:0xffffff,add({opacity:.8})));col.add(m);
        gales.push({m,a:i*TAU/10,y:.4+i*.29,sp:rnd(5,7)})}
      const skirt=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.swirlT,transparent:true,opacity:.7,depthWrite:false}));skirt.position.y=.03;skirt.scale.setScalar(3.6);col.add(skirt);
      col.scale.setScalar(.05);

      const sideV=new V().crossVectors(dir,UP).normalize();
      let acc=0,stamp=0,mist=0;
      const p=proj({pos:base.clone().setY(.9),dir,speed:SPEED,size:.01,color:0xffffff,life:LIFE,extra:col,noHit:1,
        update:(p,dt)=>{
          p.m.rotation.set(0,0,0);const t=p.t,q=p.m.position.clone().setY(0);
          const grow=ease(t/.4),fade=Math.max(0,(t-(LIFE-.35))/.35);
          col.scale.setScalar(.05+1.1*grow);
          // top leans into the travel and sways side to side
          const sway=Math.sin(t*2.3)*.55,lean=.35+.1*Math.sin(t*3.7);
          for(const l of layers){const bend=l.k*l.k,off=sideV.clone().multiplyScalar(sway*bend).addScaledVector(dir,lean*bend);
            l.g.position.set(off.x,l.y,off.z);l.g.rotation.y+=dt*l.spin;
            for(const m of l.lumps){const u=m.userData,b=Math.sin(t*4+u.ph);
              m.position.set(Math.cos(u.a)*l.r*(1+.08*b),b*.08,Math.sin(u.a)*l.r*(1+.08*b));m.scale.set(u.s*(1+.12*b),u.s*.6,u.s*(1+.12*b));m.rotation.x+=dt*2}
            if(l.cap){const h=Math.max(0,Math.sin(t*9)*Math.sin(t*2.6));l.mat.emissive.setRGB(.25+.45*h,.2+.15*h,.2)}}
          helix.rotation.y-=dt*9;helix.position.set(sideV.x*sway*.4+dir.x*lean*.4,0,sideV.z*sway*.4+dir.z*lean*.4);
          heat.position.set(sideV.x*sway+dir.x*lean,3.3,sideV.z*sway+dir.z*lean);
          const flick=.5+.5*Math.sin(t*11)*Math.sin(t*3.1);heat.scale.setScalar(.35+.25*flick);heat.material.opacity=.25+.45*flick;
          for(const s of shards){s.a+=dt*s.sp;const r=1.15+.15*Math.sin(t*3+s.a);
            s.m.position.set(Math.cos(s.a)*r+sideV.x*sway*.25,s.y+Math.sin(t*5+s.a)*.15,Math.sin(s.a)*r+sideV.z*sway*.25);
            s.m.rotation.set(t*7+s.a,-s.a,0)}
          for(const g of gales){g.a+=dt*g.sp;const k=g.y/3.3,r=.45+k*k*1.6+k*.35+.25,bx=sideV.x*sway*k*k+dir.x*lean*k*k,bz=sideV.z*sway*k*k+dir.z*lean*k*k;
            g.m.position.set(Math.cos(g.a)*r+bx,g.y,Math.sin(g.a)*r+bz);g.m.rotation.set(0,-g.a,0);g.m.rotateX(.35);g.m.material.opacity=.55+.35*Math.sin(t*6+g.a)}
          skirt.rotation.y-=dt*6;
          // ground mist, embers spat from the top, snow flung from the waist
          if((mist+=dt)>.05){mist=0;const a=rnd(0,TAU);
            steam(fx,q.clone().add(new V(Math.cos(a)*1.1,.15,Math.sin(a)*1.1)),new V(-Math.sin(a)*2-dir.x*1.5,.25,Math.cos(a)*2-dir.z*1.5),{size:.14,grow:1.8,life:.7,op:.45,drag:1})}
          if(Math.random()<dt*14)puff(q.clone().add(new V(sideV.x*sway,3.2,sideV.z*sway)),Math.random()<.6?EMBER:HOT,{n:1,spd:1.5,up:1.5,life:.5,size:.06,g:3});
          if(Math.random()<dt*14){const a=rnd(0,TAU);puff(q.clone().add(new V(Math.cos(a)*1.3,1.3,Math.sin(a)*1.3)),PALE,{n:1,spd:1.2,life:.45,size:.05})}
          // stamp the trail
          if((stamp+=dt)>.3&&t<LIFE-.2){stamp=0;const d=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.swirlT,transparent:true,depthWrite:false}));
            d.position.copy(q).setY(.021+Math.random()*.004);d.rotation.y=rnd(0,TAU);const sz=rnd(1.8,2.4);
            fx(d,1.8,(f,dt,k)=>{d.scale.setScalar(sz*(1+k*.2));d.material.opacity=.75*(1-k);d.rotation.y+=dt*.6})}
          if(fade>0)col.scale.setScalar(1.15-.3*fade);
          // gameplay: same pulse as the shared roaming vortex
          if((acc+=dt)>EVERY){acc=0;let any=false;
            for(const g of alive())if(g.pos.distanceTo(q)<REACH){applyFX(g,DMG,C,EL.fire.css);lash(fx,q,g);any=true}
            if(any)sfx('steam')}
        },
        onEnd:pt=>collapse(fx,p.m,col,layers,shards,pt.clone().setY(0))});
      p.m.children[0].visible=p.m.children[1].visible=false;
      motes.forEach(f=>scene.remove(f.m));
    });
  };

  /* 3) impact: a jet of steam lashes the creature, frost crystals pin to it, embers spray */
  function lash(fx,q,g){
    const S=assets(),gp=gpos(g),from=q.clone().setY(1.3),d=gp.clone().sub(from);
    for(let i=0;i<5;i++){const k=(i+1)/6;steam(fx,from.clone().addScaledVector(d,k),d.clone().normalize().multiplyScalar(2).add(new V(0,.5,0)),{size:.09+.03*i,grow:1.6,life:.35+.04*i,op:.7})}
    for(let i=0;i<3;i++){const c=new THREE.Mesh(S.crystalG,new THREE.MeshLambertMaterial({color:ICE,emissive:0x2a6a96,flatShading:true,transparent:true}));
      const off=new V(rnd(-.35,.35),rnd(-.2,.35),rnd(-.35,.35));c.rotation.set(rnd(-.9,.9),rnd(0,TAU),rnd(-.9,.9));
      fx(c,.9,(f,dt,k)=>{if(g.dead)return false;c.position.copy(gpos(g)).add(off);c.scale.setScalar(Math.min(1,f.t*8)*(1-k*k));c.material.opacity=1-k*k})}
    puff(gp,EMBER,{n:4,spd:1.6,up:1,life:.35,size:.06});puff(gp,PALE,{n:3,spd:1,up:1.5,life:.4,size:.05});
  }

  /* 4) linger: the column slumps into a rolling ring of steam, shards fall and shatter */
  function collapse(fx,host,col,layers,shards,c){
    const S=assets();sfx('steam');sfx('whoosh');lightAt(c,0xffd6a0,1.8);
    host.updateMatrixWorld(true);
    const start=layers.map(l=>l.lumps.map(m=>{const w=m.getWorldPosition(new V()),sc=m.getWorldScale(new V()).x;return {m,w,sc,v:w.clone().sub(c).setY(0).normalize().multiplyScalar(rnd(1.5,3)).setY(rnd(.5,1.5))}}));
    const sw=shards.map(s=>s.m.getWorldPosition(new V()));
    host.remove(col);
    // re-parent every lump straight into a fresh group in world space
    const hold=new THREE.Group();
    start.flat().forEach(s=>{s.m.parent.remove(s.m);s.m.position.copy(s.w);s.m.scale.setScalar(s.sc);hold.add(s.m)});
    fx(hold,1.6,(f,dt,k)=>{start.flat().forEach(s=>{s.v.y-=4*dt;s.m.position.addScaledVector(s.v,dt);if(s.m.position.y<.3){s.m.position.y=.3;s.v.y=0}
      s.v.x*=1-dt*1.2;s.v.z*=1-dt*1.2;s.m.scale.multiplyScalar(1+dt*.9);s.m.rotation.y+=dt*2;s.m.material.opacity=Math.min(s.m.material.opacity,.7*(1-k))})});
    shards.forEach((s,i)=>{const w=sw[i],m=s.m;m.parent.remove(m);m.position.copy(w);let vy=1;
      const v=w.clone().sub(c).setY(0).normalize().multiplyScalar(1.2);
      fx(m,1.2,(f,dt)=>{vy-=12*dt;m.position.y+=vy*dt;m.position.addScaledVector(v,dt);m.rotation.x+=dt*10;
        if(m.position.y<=.08){burst(m.position.clone(),ICE,5,2.5,.07);sfx('ice');return false}})});
    // rolling ring of steam on the ground
    const ring=new THREE.Mesh(S.ringG,basic(PALE,add({opacity:.9})));ring.position.copy(c).setY(.05);
    fx(ring,.7,(f,dt,k)=>{ring.scale.setScalar(.5+k*3.6);ring.material.opacity=.9*(1-k);ring.rotation.y+=dt*3});
    for(let i=0;i<12;i++){const a=i*TAU/12;steam(fx,c.clone().add(new V(Math.cos(a)*.8,.25,Math.sin(a)*.8)),new V(Math.cos(a)*3,.2,Math.sin(a)*3),{size:.2,grow:2,life:1.1,op:.55,drag:1.4})}
    // the wet, steaming swirl left behind
    const wet=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.swirlT,transparent:true,depthWrite:false}));wet.position.copy(c).setY(.026);
    fx(wet,2.8,(f,dt,k)=>{wet.scale.setScalar(4.2);wet.rotation.y+=dt*.4;wet.material.opacity=.85*(1-k*k);
      if(Math.random()<dt*7)steam(fx,c.clone().add(new V(rnd(-1.6,1.6),.15,rnd(-1.6,1.6))),new V(rnd(-.2,.2),rnd(.6,1),rnd(-.2,.2)),{size:.1,grow:1.5,life:1,op:.4,drag:.3})});
  }
})();
