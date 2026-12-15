// Fire Tornado (Fire + Wind + Wind + Wind)
// Look: a forge-fire whirl fanned by three winds, like a bellows. A live coal drops from the staff to
// the ground ahead of the wizard, and three pale wind crescents (one per Wind) swoop in from around
// the wizard one after another. Each one that hits the coal pumps it: it flares, grows and spits sparks,
// and on the third puff it catches into a spinning pinwheel of fire on the ground (wind-up).
// The tornado is a fire turbine, not a funnel: a white-hot core thread wrapped in a translucent orange
// sheath, ringed by seven stacked tiers of flat flame-blade vanes, swept back like turbine blades,
// that get wider and slower towards the top, each tier flickering on its own. Three long pale wind
// sails spiral round the outside at the edge of its reach. A three-armed pinwheel of fire spins on the
// ground under it and leaves charred pinwheel brands behind, some still burning, and the crown lobs
// little fire bombs that arc out and land as flame tufts inside its reach (travel).
// Every pulse that catches a creature, a vane tears off the column as a spinning flame sickle that
// flies to the creature and becomes a halo of three flame blades whirling round it and closing in
// until it pops into embers (impact).
// When it runs out the turbine stops: the vanes fold up into a glowing flame bud, the three wind sails
// unwind into rings that blow outward, and the bud bursts upward into a fountain of embers that rains
// back down onto a big smouldering pinwheel brand with smoke curling off it (linger).
// Gameplay is unchanged from the shared engine (storm form, 1 fire + 3 wind): a speed 3.2 vortex
// that travels along the aim for 5.2 s and every 0.4 s deals 7.04 damage (3.2 x 2.2) and a 2.5 s burn
// to creatures within 2.8. Only change: a 0.4 s wind-up comes first (life is counted after it).
(function(){
  const FIRE=0xff5a1e,HOT=0xffc24a,WHITE=0xfff4d0,DEEP=0xc0200c,SAIL=0xe2fff0,SMOKE=0x5a5450;
  const add=o=>({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,...o});
  const UP=new V(0,1,0),ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3),cl=x=>Math.min(1,Math.max(0,x));
  const KEY='fire+wind+wind+wind',WIND=.4,SPEED=3.2,LIFE=5.2,EVERY=.4,REACH=1.9+.3*3,TIERS=7,H=3.2;
  const C={fire:1,ice:0,lightning:0,wind:3},DMG=3.2*2.2;

  let A=null;
  function assets(){
    if(A)return A;
    // a flame tongue: flat, two-lobed at the base, coloured white-hot at the root to deep red at the tip
    const blade=(w,h)=>{const s=new THREE.Shape();s.moveTo(-w,0);
      s.quadraticCurveTo(-w*1.1,h*.45,-w*.25,h*.7);s.quadraticCurveTo(-w*.1,h*.85,w*.15,h);
      s.quadraticCurveTo(w*.35,h*.7,w*.9,h*.42);s.quadraticCurveTo(w*1.1,h*.15,w,0);s.lineTo(-w,0);
      const g=flat(new THREE.ShapeGeometry(s,3)),p=g.attributes.position,col=[],c=new THREE.Color();
      const stops=[new THREE.Color(WHITE),new THREE.Color(HOT),new THREE.Color(FIRE),new THREE.Color(DEEP)];
      for(let i=0;i<p.count;i++){const k=cl(p.getY(i)/h)*2.999,j=Math.floor(k);c.copy(stops[j]).lerp(stops[j+1],k-j);col.push(c.r,c.g,c.b)}
      g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g};
    // a wind sail: a ribbon on a widening helix
    const sail=()=>{const N=30,pos=[],idx=[];for(let i=0;i<=N;i++){const k=i/N,a=k*TAU*.62,r=1.25+k*1.4,y=.25+k*(H-.2),w=.12+.12*Math.sin(k*Math.PI);
        pos.push(Math.cos(a)*r,y-w,Math.sin(a)*r,Math.cos(a)*r,y+w,Math.sin(a)*r);if(i<N){const b=i*2;idx.push(b,b+1,b+2,b+1,b+3,b+2)}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g};
    // pinwheel textures: a live fire pinwheel and a charred brand
    const wheel=(live)=>tex(64,(x,s)=>{x.clearRect(0,0,s,s);x.translate(32,32);
      for(let i=0;i<3;i++){const o=i*TAU/3;x.beginPath();
        for(let k=0;k<=18;k++){const a=o+k*.13,r=4+k*1.55;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
        for(let k=18;k>=0;k--){const a=o+k*.13-.42*(1-k/18)-.08,r=4+k*1.2;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
        x.fillStyle=live?'rgba(255,110,30,.95)':'rgba(28,16,10,.8)';x.fill();
        if(live){x.strokeStyle='rgba(255,230,140,.95)';x.lineWidth=1.5;x.stroke()}}
      x.fillStyle=live?'rgba(255,240,200,1)':'rgba(40,20,12,.9)';x.beginPath();x.arc(0,0,5,0,TAU);x.fill();
      if(!live){x.fillStyle='#ff8a30';[[-9,4],[7,-11],[12,8],[-4,-15],[2,14],[-16,-3]].forEach(([a,b])=>x.fillRect(a,b,1,1))}});
    A={bladeG:blade(.2,.62),bigG:blade(.34,1.1),tuftG:blade(.12,.38),sailG:sail(),
      liveT:wheel(true),charT:wheel(false),
      coreG:new THREE.CylinderGeometry(.13,.07,H,6,1,true).translate(0,H/2,0),
      sheathG:new THREE.CylinderGeometry(.95,.22,H,7,1,true).translate(0,H/2,0),
      coalG:flat(new THREE.OctahedronGeometry(.12,0)),lumpG:flat(new THREE.IcosahedronGeometry(1,0)),
      arcG:new THREE.TorusGeometry(1,.07,3,12,Math.PI*.75),
      ringG:new THREE.TorusGeometry(1,.06,3,16).rotateX(Math.PI/2),
      decalG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
    return A;
  }
  const flameMat=(op=.95)=>new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:op,side:THREE.DoubleSide,depthWrite:false});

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
  function decal(fx,map,pos,size,life,op=.85,spin=0,addv=false){
    const d=new THREE.Mesh(assets().decalG,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:addv?THREE.AdditiveBlending:THREE.NormalBlending}));
    d.position.copy(pos).setY(.021+Math.random()*.008);d.rotation.y=rnd(0,TAU);d.scale.setScalar(size);
    return fx(d,life,(f,dt,k)=>{d.material.opacity=op*(1-k*k);d.rotation.y+=dt*spin})}
  // a little tuft of fire: two crossed flame tongues that flicker and die down
  function tuft(fx,pos,life,size=1){
    const S=assets(),g=new THREE.Group();g.position.copy(pos).setY(0);g.rotation.y=rnd(0,TAU);
    for(let i=0;i<2;i++){const b=new THREE.Mesh(S.tuftG,flameMat(.9));b.rotation.y=i*Math.PI/2;g.add(b)}
    const ph=rnd(0,TAU);
    return fx(g,life*rnd(.85,1.15),(f,dt,k)=>{const s=size*(k<.15?k/.15:1-Math.pow((k-.15)/.85,2));g.scale.set(s*(1+.15*Math.sin(f.t*20+ph)),s*(1+.25*Math.sin(f.t*17+ph)),s);
      if(Math.random()<dt*3)puff(g.position.clone().setY(.4*size),HOT,{n:1,spd:.4,up:2,life:.4,size:.04})});
  }
  function smoke(fx,pos,o={}){
    const {size=.12,life=1.2,op=.5,rise=.9}=o;
    const m=new THREE.Mesh(assets().lumpG,new THREE.MeshLambertMaterial({color:SMOKE,transparent:true,opacity:op,depthWrite:false}));
    m.position.copy(pos);m.rotation.set(rnd(0,3),rnd(0,3),0);m.scale.setScalar(size);const dx=rnd(-.2,.2),dz=rnd(-.2,.2);
    return fx(m,life*rnd(.8,1.2),(f,dt,k)=>{m.position.x+=dx*dt+Math.sin(f.t*3)*.004;m.position.z+=dz*dt;m.position.y+=rise*dt;m.scale.setScalar(size*(1+2.2*k));m.rotation.y+=dt;m.material.opacity=op*(1-k)});
  }

  CAST[KEY]=function(o){
    const S=assets(),fx=runner(WIND+LIFE+4),dir=o.dir.clone().setY(0).normalize();
    const side=new V().crossVectors(dir,UP).normalize();
    const base=o.at.clone().setY(0);
    sfx('windup');

    /* 1) wind-up: a coal drops from the staff, three wind crescents pump it like a bellows */
    const coal=new THREE.Mesh(S.coalG,new THREE.MeshLambertMaterial({color:0x3a1a10,emissive:FIRE,emissiveIntensity:.5}));
    const cg=new THREE.Mesh(S.coalG,basic(HOT,add({opacity:.5})));cg.scale.setScalar(1.8);coal.add(cg);
    const from=o.at.clone(),to=base.clone().setY(.12);let pumps=0;
    fx(coal,WIND,(f,dt,k)=>{const fall=cl(k/.3);coal.position.lerpVectors(from,to,fall);coal.position.y+=Math.sin(fall*Math.PI)*.35;
      coal.rotation.y+=dt*9;coal.rotation.x+=dt*5;const s=1+pumps*.55+.15*Math.sin(f.t*30);coal.scale.setScalar(s);
      coal.material.emissiveIntensity=.5+pumps*.25;cg.material.opacity=.35+pumps*.18});
    const rim=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.liveT,transparent:true,depthWrite:false,opacity:0}));rim.position.copy(base).setY(.03);
    fx(rim,WIND+.4,(f,dt)=>{const t=f.t;rim.rotation.y-=dt*(4+t*20);rim.scale.setScalar(.2+pumps*.35+(t>WIND?(t-WIND)*5:0));rim.material.opacity=t<WIND?pumps/3*.8:Math.max(0,.9*(1-(t-WIND)/.4))});
    for(let i=0;i<3;i++){
      const arc=new THREE.Mesh(S.arcG,basic(SAIL,{transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));
      const a0=Math.atan2(-dir.z,-dir.x)+(i-1)*1.25,t0=i*.12,dur=.15;
      fx(arc,t0+dur+.02,(f,dt)=>{const k=cl((f.t-t0)/dur);arc.visible=f.t>=t0;const r=2.6*(1-k)+.15,a=a0+k*1.1;
        arc.position.set(base.x+Math.cos(a)*r,.25+.6*(1-k),base.z+Math.sin(a)*r);arc.rotation.set(Math.PI/2,0,-a+Math.PI*.6);arc.scale.setScalar(.45+.35*(1-k));
        if(k>=1&&!arc.userData.hit){arc.userData.hit=1;pumps++;sfx('whoosh');puff(base.clone().setY(.25),HOT,{n:5+pumps*3,spd:1.6+pumps*.5,up:1.5,life:.35,size:.05});lightAt(base,FIRE,1+pumps)}});
    }

    later(WIND,()=>{
      sfx('fire');sfx('wind');lightAt(base,FIRE,3.5);burst(base.clone().setY(.3),HOT,14,4,.1);

      /* 2) the turbine: everything lives in rig, whose origin is the ground under the vortex */
      const rig=new THREE.Group();rig.position.y=-.9;
      const core=new THREE.Mesh(S.coreG,basic(WHITE,{transparent:true,opacity:.95,depthWrite:false}));rig.add(core);
      const sheath=new THREE.Mesh(S.sheathG,basic(FIRE,{transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}));rig.add(sheath);
      const tiers=[];for(let L=0;L<TIERS;L++){const k=L/(TIERS-1),g=new THREE.Group(),r=.3+k*1.05,n=L<3?4:5;g.position.y=.1+k*(H-.75);
        const bl=[];for(let i=0;i<n;i++){const piv=new THREE.Group();piv.rotation.y=i*TAU/n;
          const b=new THREE.Mesh(S.bladeG,flameMat(.92));b.position.set(r,0,0);b.rotation.set(0,Math.PI/2,.65);const sc=.9+k*.9;b.scale.setScalar(sc);b.userData={sc,ph:rnd(0,TAU)};
          piv.add(b);g.add(piv);bl.push(b)}
        g.rotation.y=rnd(0,TAU);g.userData={spd:-(15-L*1.4),bl};rig.add(g);tiers.push(g)}
      const sails=new THREE.Group();rig.add(sails);
      for(let i=0;i<3;i++){const m=new THREE.Mesh(S.sailG,basic(SAIL,{transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false}));m.rotation.y=i*TAU/3;sails.add(m)}
      const wheel=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.liveT,transparent:true,opacity:.9,depthWrite:false}));wheel.position.y=.04;wheel.scale.setScalar(REACH*1.25);rig.add(wheel);
      rig.scale.setScalar(.05);

      let acc=0,stamp=0,bomb=0;const q=new V();
      const p=proj({pos:base.clone().setY(.9),dir,speed:SPEED,size:.01,color:0xffffff,life:LIFE,extra:rig,noHit:1,
        update:(p,dt)=>{
          p.m.rotation.set(0,0,0);const t=p.t;q.copy(p.m.position).setY(0);
          rig.scale.setScalar(.05+.95*ease(t/.35));
          rig.rotation.z=Math.sin(t*1.9)*.05;rig.rotation.x=Math.cos(t*1.5)*.05;
          for(const g of tiers){g.rotation.y+=dt*g.userData.spd;
            for(const b of g.userData.bl){const u=b.userData;b.scale.set(u.sc*(1+.12*Math.sin(t*19+u.ph)),u.sc*(1+.28*Math.sin(t*23+u.ph*1.7)),u.sc)}}
          core.material.opacity=.75+.25*Math.sin(t*31);core.scale.set(1+.3*Math.sin(t*27),1,1+.3*Math.sin(t*27));
          sheath.rotation.y-=dt*6;sheath.material.opacity=.22+.08*Math.sin(t*11);
          sails.rotation.y-=dt*4.2;wheel.rotation.y-=dt*7;
          // sparks and heat shimmer streaming up the column
          if(Math.random()<dt*28){const a=rnd(0,TAU),r=rnd(.2,1.2);puff(q.clone().add(new V(Math.cos(a)*r,rnd(.2,2.8),Math.sin(a)*r)),Math.random()<.5?HOT:FIRE,{n:1,spd:.8,up:2.4,life:.45,size:.05})}
          // charred pinwheel brands behind it, some still burning
          if((stamp+=dt)>.38&&t>.25){stamp=0;decal(fx,S.charT,q,REACH*.9*rnd(.85,1),2.6,.8,0);
            if(Math.random()<.6){const a=rnd(0,TAU),r=rnd(.6,1.8);tuft(fx,q.clone().add(new V(Math.cos(a)*r,0,Math.sin(a)*r)),1.1,.8)}}
          // the crown lobs fire bombs that land as tufts inside the reach
          if((bomb+=dt)>.45&&t>.4){bomb=0;lob(fx,q.clone().setY(H-.1),q)}
          // gameplay: same pulse as the shared roaming vortex
          if((acc+=dt)>EVERY){acc=0;let any=false;
            for(const g of alive())if(g.pos.distanceTo(q)<REACH){applyFX(g,DMG,C,EL.fire.css);sickle(fx,g,q,tiers);any=true}
            if(any)sfx('fire')}
        },
        onEnd:pt=>bloom(fx,pt.clone().setY(0))});
      p.m.children[0].visible=p.m.children[1].visible=false;
    });
  };

  function lob(fx,from,ctr){
    const S=assets(),a=rnd(0,TAU),r=rnd(1,REACH-.3),to=ctr.clone().add(new V(Math.cos(a)*r,0,Math.sin(a)*r));
    const m=new THREE.Mesh(S.coalG,basic(HOT));const gl=new THREE.Mesh(S.coalG,basic(FIRE,add({opacity:.6})));gl.scale.setScalar(2);m.add(gl);
    const dur=.5;
    fx(m,dur,(f,dt,k)=>{m.position.lerpVectors(from,to,k);m.position.y=from.y*(1-k)+Math.sin(k*Math.PI)*.9;m.rotation.y+=dt*12;
      if(Math.random()<dt*20)puff(m.position,FIRE,{n:1,spd:.2,life:.25,size:.04});
      if(k>.97&&!m.userData.l){m.userData.l=1;burst(to.clone().setY(.1),HOT,6,2.4,.06);tuft(fx,to,.8,.9)}});
  }

  /* 3) impact: a vane tears off as a flame sickle, then whirls round the creature as a closing halo */
  function sickle(fx,g,q,tiers){
    const S=assets(),tier=tiers[(Math.random()*3|0)+2];
    const b0=tier.userData.bl[Math.random()*tier.userData.bl.length|0];b0.visible=false;later(.5,()=>b0.visible=true);
    const from=q.clone().setY(tier.position.y+.4);
    const s=new THREE.Mesh(S.bigG,flameMat(.95));s.position.copy(from);s.scale.setScalar(.6);
    fx(s,.22,(f,dt,k)=>{if(g.dead)return false;const to=gpos(g);s.position.lerpVectors(from,to,ease(k));s.position.y+=Math.sin(k*Math.PI)*.4;
      s.rotation.set(Math.PI/2,0,f.t*28);s.scale.setScalar(.6+.3*k);
      if(Math.random()<dt*40)puff(s.position,HOT,{n:1,spd:.3,life:.25,size:.05});
      if(k>.95&&!s.userData.h){s.userData.h=1;halo(fx,g)}});
  }
  function halo(fx,g){
    const S=assets(),hg=new THREE.Group(),bl=[];
    for(let i=0;i<3;i++){const piv=new THREE.Group();piv.rotation.y=i*TAU/3;const b=new THREE.Mesh(S.bladeG,flameMat(.95));b.rotation.set(0,Math.PI/2,.9);piv.add(b);hg.add(piv);bl.push(b)}
    lightAt(g.pos,FIRE,2.5);
    fx(hg,.5,(f,dt,k)=>{if(g.dead){burst(hg.position,HOT,8,3,.07);return false}const p=gpos(g);hg.position.copy(p).setY(p.y-.35+k*.5);hg.rotation.y-=dt*(16+k*20);
      const r=(g.r||.5)+.45-k*.35;bl.forEach(b=>{b.position.set(r,0,0);b.scale.setScalar(1.1-k*.5)});
      if(k>.96&&!hg.userData.p){hg.userData.p=1;burst(p,HOT,10,3.2,.07);puff(p,FIRE,{n:4,spd:1,up:1.5,life:.4,size:.06})}});
  }

  /* 4) linger: the vanes fold into a flame bud, the sails blow out as rings, the bud bursts upward */
  function bloom(fx,c){
    const S=assets();sfx('whoosh');
    const bud=new THREE.Group();bud.position.copy(c);const pet=[];
    for(let i=0;i<6;i++){const piv=new THREE.Group();piv.rotation.y=i*TAU/6;const b=new THREE.Mesh(S.bigG,flameMat(.95));b.position.set(.25,0,0);b.rotation.set(0,Math.PI/2,0);piv.add(b);bud.add(piv);pet.push(piv)}
    const glow=new THREE.Mesh(S.lumpG,basic(HOT,add({opacity:.6})));glow.position.y=.6;glow.scale.setScalar(.3);bud.add(glow);
    fx(bud,.75,(f,dt,k)=>{const close=ease(k/.8);bud.rotation.y+=dt*(10-8*close);
      pet.forEach(p=>{const b=p.children[0];b.position.x=.25+.6*(1-close);b.rotation.set(0,Math.PI/2,-.9*(1-close)+.35*close,'ZYX')});
      bud.scale.setScalar(2.4-1*close+.15*Math.sin(f.t*30)*close);glow.scale.setScalar(.3+.3*close);glow.material.opacity=.4+.5*close;
      if(k>.97&&!bud.userData.b){bud.userData.b=1;pop(fx,c)}});
    // the three sails unwind into rings that blow outward
    for(let i=0;i<3;i++){const r=new THREE.Mesh(S.ringG,basic(SAIL,{transparent:true,opacity:.75,depthWrite:false}));const y=.4+i*.9;
      fx(r,.9,(f,dt,k)=>{r.position.copy(c).setY(y+k*.4);r.scale.setScalar(REACH*.7+k*3);r.rotation.z=Math.sin(k*3+i)*.12;r.material.opacity=.75*(1-k)})}
  }
  function pop(fx,c){
    const S=assets();sfx('boom');sfx('fire');B.shake=Math.max(B.shake,.25);lightAt(c.clone().setY(1.2),HOT,6);
    // fountain of embers that climbs, spreads and rains back down
    for(let i=0;i<26;i++){const e=new THREE.Mesh(S.coalG,basic(i%3?HOT:FIRE));const v=new V(rnd(-2.2,2.2),rnd(5,8),rnd(-2.2,2.2));e.position.copy(c).setY(.8);e.scale.setScalar(rnd(1,1.8));
      fx(e,2,(f,dt,k)=>{v.y-=11*dt;e.position.addScaledVector(v,dt);e.rotation.y+=dt*8;
        if(Math.random()<dt*10)puff(e.position,FIRE,{n:1,spd:.1,life:.25,size:.04});
        if(e.position.y<=.05){puff(e.position.clone().setY(.1),HOT,{n:3,spd:1,up:1,life:.3,size:.04});if(Math.random()<.35)tuft(fx,e.position,.7,.6);return false}})}
    // the bud's petals are flung up and out, spinning, as the flower bursts open
    for(let i=0;i<8;i++){const b=new THREE.Mesh(S.bigG,flameMat(.95)),a=i*TAU/8,v=new V(Math.cos(a)*2.2,6.5,Math.sin(a)*2.2),sp=rnd(8,12);b.position.copy(c).setY(.9);
      fx(b,.8,(f,dt,k)=>{v.y-=9*dt;b.position.addScaledVector(v,dt);b.rotation.set(0,a+f.t*sp,-.5-k);b.scale.setScalar(1.6*(1-k*.7));b.material.opacity=.95*(1-k*k)})}
    const flare=new THREE.Mesh(S.ringG,basic(HOT,add({opacity:.9})));
    fx(flare,.45,(f,dt,k)=>{flare.position.copy(c).setY(.08);flare.scale.setScalar(.3+k*REACH);flare.material.opacity=.9*(1-k)});
    // big smouldering brand with smoke curling off it
    decal(fx,S.charT,c,REACH*1.8,3.6,.9,0);
    let sm=0;const h=new THREE.Group();
    fx(h,3,(f,dt)=>{if((sm+=dt)<.12)return;sm=0;const a=rnd(0,TAU),r=rnd(.2,REACH*.8);
      smoke(fx,c.clone().add(new V(Math.cos(a)*r,.15,Math.sin(a)*r)),{size:.1,life:1.4,op:.45});if(Math.random()<.3)puff(c.clone().add(new V(Math.cos(a)*r,.1,Math.sin(a)*r)),FIRE,{n:1,spd:.3,up:1.5,life:.4,size:.04})});
  }
})();
