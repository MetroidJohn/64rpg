// Firebolt Gale (Fire + Lightning + Lightning + Wind)
// A burning storm boomerang. Three flame crescents (blades) whirl round above the
// staff, sparks jump between their tips, and a mint gust ring spins up at the
// wizard's feet. The blades lock together into a three-armed boomerang of red-hot
// iron with crackling gold lightning edges, and the gale throws it.
// It flies in wide, wind-bent curves (never straight lines), spinning flat and
// leaning, dragging a long tapering ribbon of flame that the wind bends sideways,
// with pale gale streaks racing alongside. Each time it slices through a creature:
// both lightning points fire (a bolt from the blade and one out of the sky), a
// ring of fire crescents whirls round the creature, and a crescent-shaped burn is
// slashed into the ground along the cut, glowing orange before it chars. Then the
// wind banks it round in a new curve to the next creature.
// When the chain is spent, the gale carries it all the way back round to the
// wizard, who catches it at the staff in a gold flash and a gust ring, and the
// flame ribbon left hanging in the air is blown downwind into embers.
// Chain Lightning throws links from a cloud, Ember Chain whips a string of beads,
// Gale Chain flies a kite, Plasma Chain throws bolas: Firebolt Gale is the only one
// that is thrown and comes back.
// Gameplay is unchanged from the shared engine (bolt form): the first creature in a
// wide cone (range 14) or the nearest one, then up to 7 hits in all, each on the
// nearest unhit creature within 8 (or the same one again if none is left), 30.8
// damage falling by 12% per hit, 2.5 s burn and 0.6 s stun on each hit. Timing
// tweak: a 0.4 s wind-up and a 0.26 s first flight, then hits 0.22 s apart (was
// 0.11) so each curve can be followed. A full 7-hit chain resolves in about 2 s.
(function(){
  const KEY='fire+lightning+lightning+wind';
  const RED=0xd8381c,ORANGE=0xff8a1e,YELLOW=0xffd23a,GOLD=0xffe14d,WHITE=0xffffff,MINT=0xe2fff0,CHAR=0x2a1d12,IRON=0x5a2a18;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const norm=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0);
  const CHARGE=.4,FLY0=.26,HOP=.22,BACK=.42,FLY_Y=.95;

  // One blade: a flat crescent, extruded thin, lying in the XZ plane, pointing along +X.
  function bladeShape(s){const sh=new THREE.Shape();
    sh.moveTo(0,-.1*s);sh.quadraticCurveTo(.45*s,-.32*s,.82*s,.06*s);sh.quadraticCurveTo(.42*s,-.08*s,0,.12*s);sh.lineTo(0,-.1*s);return sh}
  const bladeGeo=flat(new THREE.ExtrudeGeometry(bladeShape(1),{depth:.07,bevelEnabled:false,curveSegments:4}).rotateX(Math.PI/2).translate(0,.035,0));
  const edgeGeo=new THREE.ShapeGeometry(bladeShape(1.18),4).rotateX(Math.PI/2);
  const hubGeo=flat(new THREE.CylinderGeometry(.14,.14,.12,6));
  const crescGeo=new THREE.TorusGeometry(1,.09,3,10,2.2).rotateX(Math.PI/2);
  const burnGeo=new THREE.RingGeometry(.55,1.05,10,1,0,2.3).rotateX(-Math.PI/2);
  const glowGeo=new THREE.RingGeometry(.68,.92,10,1,.1,2.1).rotateX(-Math.PI/2);
  const streakGeo=new THREE.PlaneGeometry(1.1,.05);
  const keep=new Set([bladeGeo,edgeGeo,hubGeo,crescGeo,burnGeo,glowGeo,streakGeo]);

  // Runs fn(t,dt,grp) every frame inside a game "area", so battle cleanup removes it.
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{fn(a.t,dt,grp);
      if(a.t>=life)grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();m.material.dispose()}})}});return grp}

  // The boomerang model: three iron blades round a hub, fire-orange glow, lightning edges.
  function makeRang(){
    const r=new THREE.Group(),edges=[];
    const iron=new THREE.MeshLambertMaterial({color:IRON,emissive:new THREE.Color(ORANGE).multiplyScalar(.75)});
    for(let i=0;i<3;i++){const y=i/3*TAU;
      const b=new THREE.Mesh(bladeGeo,iron);b.rotation.y=y;r.add(b);
      const e=new THREE.Mesh(edgeGeo,add(i?GOLD:YELLOW,.8));e.rotation.y=y;e.position.y=.03;r.add(e);edges.push(e)}
    r.add(new THREE.Mesh(hubGeo,lam(YELLOW)));
    r.userData.edges=edges;return r;
  }
  const tipsOf=(r,spin)=>[0,1,2].map(i=>{const a=spin+i/3*TAU+.2;return new V(Math.cos(a)*.78,0,-Math.sin(a)*.78)});

  // Flame ribbon trail: a tapering strip through the last positions, bent by the wind.
  function makeTrail(){
    const N=26,pts=[],geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array((N-1)*18),3));
    const col=new Float32Array((N-1)*18);const cA=new THREE.Color(YELLOW),cB=new THREE.Color(RED),tmp=new THREE.Color();
    for(let i=0;i<N-1;i++)for(let k=0;k<6;k++){const f=(i+(k===2||k===4||k===5?1:0))/(N-1);tmp.copy(cA).lerp(cB,f);col.set([tmp.r,tmp.g,tmp.b],(i*6+k)*3)}
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));
    m.frustumCulled=false;
    const tr={m,pts,N,push(p){pts.unshift(p.clone());if(pts.length>N)pts.pop()},
      rebuild(){const a=geo.attributes.position.array;a.fill(0);
        for(let i=0;i<pts.length-1;i++){const p=pts[i],q=pts[i+1];const w0=.32*(1-i/N),w1=.32*(1-(i+1)/N);
          // the strip stands up (vertical width) so it reads from the camera behind the wizard
          const v=[p.x,p.y-w0,p.z, p.x,p.y+w0,p.z, q.x,q.y+w1,q.z, p.x,p.y-w0,p.z, q.x,q.y+w1,q.z, q.x,q.y-w1,q.z];a.set(v,i*18)}
        geo.attributes.position.needsUpdate=true}};
    return tr;
  }

  // Wind-up: three flame crescents whirl in above the staff and lock into the boomerang.
  function windup(at,dir){
    const c=at.clone().add(new V(0,.95,0)).addScaledVector(dir,.2);
    const bl=[0,1,2].map(i=>new THREE.Mesh(crescGeo,norm(i===1?YELLOW:ORANGE,0)));
    anim(CHARGE,bl,(t,dt,grp)=>{const k=t/CHARGE;
      bl.forEach((m,i)=>{const r=.9*(1-k)+.12,a=t*(11+i)+i/3*TAU;m.position.set(Math.cos(a)*r*.6,Math.sin(t*9+i)*.12*(1-k),Math.sin(a)*r*.6);
        const s=.55*(1-k)+.3;m.scale.set(s,1,s);m.rotation.y=-a;m.material.opacity=Math.min(1,k*3)});
      if(Math.random()<.35)zap(c.clone().add(new V(rnd(-.4,.4),rnd(-.1,.2),rnd(-.4,.4))),c.clone().add(new V(rnd(-.4,.4),rnd(-.1,.2),rnd(-.4,.4))),GOLD,.12);
      if(Math.random()<.6)puff(c.clone().add(new V(rnd(-.3,.3),0,rnd(-.3,.3))),Math.random()<.5?ORANGE:RED,{n:1,spd:.5,life:.3,size:.07,up:1});
    },c);
    gustRing(P.pos.clone().setY(.08),1.6,CHARGE+.1,true);
    return c;
  }

  // A pale gust ring on the ground (inward for the wind-up, outward for the catch).
  function gustRing(p,R,life,inward){
    const arcs=[0,1,2,3].map(i=>new THREE.Mesh(crescGeo,norm(i%2?MINT:WHITE,0)));
    anim(life,arcs,(t)=>{const k=t/life,s=inward?R*(1-k*.7):R*(.3+k);
      arcs.forEach((m,i)=>{m.scale.set(s,1,s);m.rotation.y=(inward?-1:1)*t*7+i*TAU/4;m.position.y=.05+i*.05;m.material.opacity=.75*Math.sin(Math.PI*k)})},p);
  }

  // Wind streaks racing alongside the flight.
  function streak(p,d){
    const m=new THREE.Mesh(streakGeo,norm(MINT,.8));const side=new V(d.z,0,-d.x).multiplyScalar(rnd(-.9,.9));
    const v=d.clone().multiplyScalar(rnd(5,8)),yaw=Math.atan2(d.x,d.z)+Math.PI/2;
    anim(.3,[m],(t,dt,grp)=>{grp.position.addScaledVector(v,dt);m.rotation.set(0,yaw,0);m.scale.set(1+t*3,1,1);m.material.opacity=.8*(1-t/.3)},
      p.clone().add(side).add(new V(0,rnd(-.4,.5),0)));
  }

  // A ring of fire crescents whirling round a struck creature.
  function fireWhirl(g){
    const ms=[0,1,2].map(i=>new THREE.Mesh(crescGeo,norm(i===0?YELLOW:i===1?ORANGE:RED,1)));
    const base=g.pos.clone().setY(0),h=(g.hy||.7);
    anim(.55,ms,(t)=>{const k=t/.55;
      ms.forEach((m,i)=>{const s=(g.r||.6)+.35+k*.9;m.scale.set(s,1,s);m.position.y=h*.4+i*.28+k*.6;m.rotation.y=t*(10+i*3)+i*2;m.material.opacity=1-k})},base);
  }

  // Crescent burn slashed into the ground along the cut.
  function burnMark(p,d){
    const ch=new THREE.Mesh(burnGeo,norm(CHAR,.75)),gl=new THREE.Mesh(glowGeo,norm(ORANGE,1));ch.position.y=.03;gl.position.y=.045;
    const life=2.4,yaw=Math.atan2(d.x,d.z)+Math.PI*.35;
    anim(life,[ch,gl],(t,dt,grp)=>{grp.rotation.y=yaw;const s=Math.min(1,t/.1);grp.scale.set(s,1,s);
      gl.material.color.setHex(t<.15?YELLOW:ORANGE);gl.material.opacity=Math.max(0,1-t/1.2);
      ch.material.opacity=.75*Math.min(1,(life-t)/.7);
      if(t<1&&Math.random()<.2)puff(grp.position.clone().add(new V(rnd(-.6,.6),.1,rnd(-.6,.6))),0x777068,{n:1,spd:.3,life:.6,size:.08,up:1.2})},p.clone().setY(0));
  }

  // Curved flight from a to b: a quadratic bezier bowed sideways by the wind.
  function curve(a,b,bend){
    const d=b.clone().sub(a);d.y=0;const L=Math.max(.5,d.length());const side=new V(d.z,0,-d.x).normalize();
    const c=a.clone().lerp(b,.5).addScaledVector(side,bend*Math.min(3,L*.45));c.y=FLY_Y+.6;
    return u=>{const v=1-u;return new V(v*v*a.x+2*v*u*c.x+u*u*b.x,v*v*a.y+2*v*u*c.y+u*u*b.y,v*v*a.z+2*v*u*c.z+u*u*b.z)};
  }

  CAST[KEY]=function(o){
    const c=countsOf(KEY),n=4,M=2.2,max=2+n+c.wind;
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14),hitS=new Set(),dmg=14*M,i=0;
    sfx('windup');
    const start=windup(o.at,o.dir),windDir=new V(o.dir.z,0,-o.dir.x);

    // The flying boomerang and its trail live in one runner for the whole cast.
    const spinner=makeRang(),rang=new THREE.Group(),trail=makeTrail();spinner.scale.setScalar(1.5);rang.add(spinner);rang.visible=false;const tilt=new V();
    const leg={fn:null,t0:0,dur:1,done:null};let spin=0,prev=start.clone(),bendSign=1,last=0,ending=false,endT=0,trailLife=0;
    let rt=0;
    anim(9,[rang,trail.m],(t,dt)=>{rt=t;
      if(leg.fn){
        const u=Math.min(1,(t-leg.t0)/leg.dur),p=leg.fn(u);
        const d=p.clone().sub(prev);d.y=0;
        rang.position.copy(p);spin+=dt*26;
        // lean the spinning disc halfway toward the camera so all three blades read from behind the wizard
        tilt.copy(camera.position).sub(p).normalize().add(UP).normalize();rang.quaternion.setFromUnitVectors(UP,tilt);spinner.rotation.set(0,spin,.18*Math.sin(t*5));
        spinner.userData.edges.forEach((e,k)=>{e.material.opacity=Math.random()<.25?.25:.85;e.material.color.setHex(Math.random()<.3?WHITE:GOLD)});
        trail.push(p);
        if(d.lengthSq()>1e-6){const dn=d.clone().normalize();if(Math.random()<.5)streak(p,dn)}
        if(Math.random()<.7){const tp=tipsOf(rang,spin)[Math.random()*3|0].multiplyScalar(1.5).applyQuaternion(rang.quaternion).add(p);puff(tp,Math.random()<.5?ORANGE:YELLOW,{n:1,spd:.6,life:.3,size:.08})}
        if(Math.random()<.18){const tps=tipsOf(rang,spin).map(q=>q.multiplyScalar(1.5).applyQuaternion(rang.quaternion).add(p));zap(tps[0],tps[1],GOLD,.08)}
        prev=p;
        if(u>=1){const f=leg.done;leg.fn=null;f&&f()}
      }else if(ending){
        // trail left hanging: the wind blows it downwind as it burns out
        trailLife+=dt;for(const q of trail.pts){q.x+=windDir.x*dt*2.2;q.z+=windDir.z*dt*2.2;q.y+=dt*.5}
        if(trail.pts.length>2&&Math.random()<.5)trail.pts.pop();
        if(Math.random()<.6&&trail.pts.length){const q=trail.pts[Math.random()*trail.pts.length|0];puff(q,Math.random()<.5?ORANGE:RED,{n:1,spd:.6,life:.4,size:.06,up:.6})}
        trail.m.material.opacity=Math.max(0,.85-trailLife*1.4);
        if(trailLife>.65)trail.pts.length=0;
      }
      trail.rebuild();
    });

    const fly=(to,dur,bend,done)=>{const from=rang.visible?rang.position.clone():start.clone();rang.visible=true;
      if(!rang.parent)return;leg.fn=curve(from,to,bend);leg.t0=rt;leg.dur=dur;leg.done=done};

    const catchIt=()=>{
      rang.visible=false;ending=true;const cp=P.pos.clone().addScaledVector(o.dir,.6);cp.y=1.4;
      lightAt(cp,GOLD,3.5);burst(cp,GOLD,10,3,.12);sfx('shine');gustRing(P.pos.clone().setY(.08),.6,.5,false);
    };
    const goHome=()=>{const home=P.pos.clone().addScaledVector(o.dir,.6);home.y=1.4;sfx('whoosh');
      fly(home,BACK,bendSign*1.3,catchIt)};

    const strike=()=>{
      const to=gpos(g);hitS.add(g);
      zap(rang.position.clone(),to,i%2?GOLD:YELLOW);zap(to.clone().add(new V(0,4,0)),to,GOLD,.5);
      applyFX(g,dmg,c,'#ffb43a');lightAt(g.pos,ORANGE,4);sfx('zap');sfx('slash');burst(to,ORANGE,8,3);
      fireWhirl(g);{const cut=to.clone().sub(prev).setY(0);burnMark(g.pos,cut.lengthSq()>1e-4?cut.normalize():o.dir)}
      dmg*=.88;i++;
      let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const d=h.pos.distanceTo(g.pos);if(d<nd){nd=d;nx=h}}
      if(!nx&&alive().includes(g)&&i<max)nx=g;
      if(!nx||i>=max){later(.02,goHome);return}
      const prevG=g;g=nx;bendSign=-bendSign;
      // same creature again: loop out wide and come back through it
      const tgt=gpos(g).setY(FLY_Y);
      fly(g===prevG?gpos(g).addScaledVector(windDir,bendSign*2.2).setY(FLY_Y+.5):tgt,g===prevG?HOP*.5:HOP,bendSign,g===prevG?()=>fly(gpos(g).setY(FLY_Y),HOP*.5,bendSign):null);
      later(HOP,strike);
    };

    if(!g){ // nothing to hit: a wide loop out and back
      later(CHARGE,()=>{sfx('whoosh');const far=o.at.clone().addScaledVector(o.dir,8).setY(FLY_Y);
        fly(far,.5,1,()=>fly(P.pos.clone().addScaledVector(o.dir,.6).setY(1.4),.5,-1,catchIt))});
      return;
    }
    later(CHARGE,()=>{sfx('whoosh');sfx('fire');fly(gpos(g).setY(FLY_Y),FLY0,1,null);later(FLY0,strike)});
  };
})();
