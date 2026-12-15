// Judgment Bolt (Lightning + Lightning + Lightning + Lightning)
// A verdict passed from the sky. The wizard thrusts the staff up and a gold
// thread shoots from the gem into the sky, where a huge tribunal seal opens
// over the battlefield and turns to face him: two rings ruled with twelve hour
// marks, a pair of crossed squares and a four-pointed star at the heart, ticking
// round like a clock. A pale column of light singles out the accused, then a
// giant sword of lightning (white blade, gold edge, crossguard and pommel) is
// hurled straight down out of the seal and drives into the creature. The ground
// around it is branded with a cross and a square shockwave runs out. The
// verdict then jumps: the seal throws the next sword onto the next creature,
// and a crackling arc ties each planted sword to the one before. A creature
// judged twice gets a second, crossed sword. When the last sword lands the seal
// flares white, every sword discharges one bolt back up into it, and the swords
// break apart into gold motes that drift up as the seal closes to a point.
// Spark skips a bead, Chain Lightning throws links from a cloud and Overcharge
// dumps a capacitor; Judgment Bolt is the sky passing sentence.
// Gameplay is unchanged from the shared engine: the first creature in a wide
// cone (range 14) or the nearest one, up to 6 hits jumping to the nearest unhit
// creature within 8 (or the same one again if none is left), 30.8 damage
// falling by 12% per hit, and a 1.2 s stun on each hit. Timing: the first sword
// lands after a 0.5 s wind-up and a 0.1 s fall, and hits are 0.2 s apart (was
// 0.11) so each sword can be seen. The discharge finale does no extra damage
// and runs on its own clock, so it never holds up the enemy turn.
(function(){
  const K='lightning+lightning+lightning+lightning';
  const GOLD=0xffd84a,WHITE=0xffffff,PALE=0xfff3b8,DEEP=0xc99a1a;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const sol=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const WIND=.5,FALL=.1,HOP=.2,SKY=5.4,SS=1.7;   // SS = sword scale

  // Jagged ribbon (quads crossed on up to three axes) so a bolt stays visible at 240p.
  function ribbon(pts,w){
    const pos=[],d=new V(),s=new V();
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);if(d.lengthSq()<1e-6)continue;d.normalize();
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(w/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}

  // Shared shapes, kept between casts.
  const flatG=g=>g.rotateX(-Math.PI/2);
  const bladeG=new THREE.OctahedronGeometry(1,0).scale(.2,1.05,.05);      // diamond blade, tip at y=-1.05
  const bladeGlowG=new THREE.OctahedronGeometry(1,0).scale(.34,1.2,.09);
  const guardG=new THREE.BoxGeometry(.78,.09,.1),gripG=new THREE.CylinderGeometry(.05,.05,.34,5),pommelG=new THREE.OctahedronGeometry(.11,0);
  const ringA=new THREE.RingGeometry(2.05,2.22,32),ringB=new THREE.RingGeometry(1.42,1.52,32);
  const squareG=new THREE.RingGeometry(1.12,1.26,4,1),tickG=new THREE.PlaneGeometry(.1,.34);
  const starG=(()=>{const s=new THREE.Shape();for(let i=0;i<8;i++){const a=i/8*TAU+Math.PI/2,r=i%2?.22:.85;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}return new THREE.ShapeGeometry(s)})();
  const discG=new THREE.CircleGeometry(2.05,32);
  const crossG=flatG(new THREE.PlaneGeometry(.34,2.6)),crossG2=flatG(new THREE.PlaneGeometry(2.6,.34));
  const sqWaveG=flatG(new THREE.RingGeometry(.86,1,4,1)),colG=new THREE.CylinderGeometry(.5,.62,SKY,8,1,true);
  const streakG=new THREE.PlaneGeometry(.22,1);
  const keep=new Set([bladeG,bladeGlowG,guardG,gripG,pommelG,ringA,ringB,squareG,tickG,starG,discG,crossG,crossG2,sqWaveG,colG,streakG]);

  // Runs fn(t,dt,grp) every frame inside a game "area", so battle cleanup removes the meshes.
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{if(fn(Math.min(a.t,life),dt,grp))a.t=life;
      if(a.t>=life)grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();m.material.dispose()}})}});return grp}
  const tipNow=o=>typeof gem!=='undefined'?gem.getWorldPosition(new V()):o.at.clone();
  // Faces a flat (XY) shape back toward the wizard, leaning back a little so the battle camera sees it.
  const faceBack=(grp,dir,lean)=>{grp.rotation.set(0,Math.atan2(dir.x,dir.z)+Math.PI,0);grp.rotateX(-lean)};

  // ---------- the tribunal seal ----------
  function seal(o,ctr,st){
    const outer=new THREE.Mesh(ringA,sol(GOLD,0)),inner=new THREE.Mesh(ringB,sol(PALE,0)),back=new THREE.Mesh(discG,add(DEEP,0));
    const sqA=new THREE.Mesh(squareG,sol(GOLD,0)),sqB=new THREE.Mesh(squareG,sol(PALE,0)),star=new THREE.Mesh(starG,sol(WHITE,0));
    back.position.z=-.02;sqB.rotation.z=Math.PI/4;star.position.z=.02;
    const dial=new THREE.Group();dial.add(outer);
    for(let i=0;i<12;i++){const tk=new THREE.Mesh(tickG,sol(i%3?PALE:WHITE,0));const a=i/12*TAU;tk.position.set(Math.cos(a)*1.78,Math.sin(a)*1.78,.01);tk.rotation.z=a+Math.PI/2;if(i%3===0)tk.scale.set(1.4,1.5,1);dial.add(tk)}
    const squares=new THREE.Group();squares.add(sqA,sqB);
    const face=new THREE.Group();face.add(back,dial,inner,squares,star);
    const thread=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD));
    const all=[];face.traverse(m=>{if(m.isMesh)all.push(m)});
    const pos=ctr.clone().setY(SKY-1.3);let re=0;
    const grp=anim(9,[face,thread],(t,dt)=>{
      const open=Math.min(1,Math.max(0,(t-.12)/(WIND-.12))),e=1-Math.pow(1-open,3);
      const end=st.endT>=0?t-st.endT:-1,close=end>=0?Math.min(1,Math.max(0,(end-.35)/.4)):0;
      const flare=end>=0?Math.max(0,1-Math.abs(end-.12)/.25):0;
      face.scale.setScalar(Math.max(.001,e*(1+flare*.25)*(1-close)));
      face.rotation.z=-t*.6;dial.rotation.z=Math.floor(t*6)*TAU/12*.25;squares.rotation.z=t*2.2;star.rotation.z=-t*3;
      const pulse=st.pulse=Math.max(0,(st.pulse||0)-dt*5);
      const op=Math.min(1,open*1.6)*(1-close);
      all.forEach(m=>{m.material.opacity=(m===back?.22+.35*flare:.9)*op;if(m.material.color&&m!==back)m.material.color.setHex(flare>.4||pulse>.6?WHITE:m.userData.c||(m.userData.c=m.material.color.getHex()))});
      // Gold thread from the staff gem up into the seal during the wind-up.
      if((re-=dt)<=0){re=.04;if(t<WIND+.08){const a=tipNow(o),b=pos.clone().lerp(a,Math.max(0,1-t/.14)*.98);setGeo(thread,ribbon(jag(a,b,8,.14),.07))}else thread.visible=false}
      thread.material.opacity=Math.random()<.8?1:.3;
      return end>.8;
    });
    // The thread is in world space, so the group stays at the origin and the face is placed instead.
    face.position.copy(pos);faceBack(face,o.dir,.32);
    return pos;
  }

  // ---------- one sword of judgment ----------
  // Falls from SKY to the creature in FALL seconds, plants with its tip in the ground,
  // hums while it stays, then discharges and breaks into motes at st.endT.
  function sword(o,to,st,tilt,idx){
    const glow=new THREE.Mesh(bladeGlowG,add(GOLD,.4)),blade=new THREE.Mesh(bladeG,basic(WHITE));
    const guard=new THREE.Mesh(guardG,sol(GOLD)),grip=new THREE.Mesh(gripG,sol(DEEP)),pom=new THREE.Mesh(pommelG,sol(PALE));
    guard.position.y=1.08;grip.position.y=1.3;pom.position.y=1.52;
    const sw=new THREE.Group();sw.add(glow,blade,guard,grip,pom);sw.scale.setScalar(SS);
    const streak=new THREE.Mesh(streakG,add(PALE,.0));
    const col=new THREE.Mesh(colG,add(PALE,0));col.position.y=SKY/2;
    const bolt=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,0));
    const cross=new THREE.Group(),cA=new THREE.Mesh(crossG,sol(0x1a1408,0)),cB=new THREE.Mesh(crossG2,sol(0x1a1408,0));
    const cE=new THREE.Mesh(crossG,add(GOLD,0)),cF=new THREE.Mesh(crossG2,add(GOLD,0));cE.scale.set(.45,1,.92);cF.scale.set(.92,1,.45);cE.position.y=cF.position.y=.005;
    cross.add(cA,cB,cE,cF);cross.position.y=.03;
    const wave=new THREE.Mesh(sqWaveG,add(GOLD,0));wave.position.y=.06;
    const yaw=Math.atan2(o.dir.x,o.dir.z);cross.rotation.y=wave.rotation.y=yaw+Math.PI/4;
    const ground=new V(to.x,0,to.z),y0=(1.05-.3)*SS;   // blade centre height once planted (tip a little underground)
    let re=0,landed=false,motes=0;
    // Lean so the flat of the blade faces the camera; repeat swords cross the first.
    sw.rotation.set(0,yaw,tilt);
    anim(9,[col,streak,sw,bolt,cross,wave],(t,dt)=>{
      const k=Math.min(1,t/FALL);
      col.material.opacity=t<FALL+.05?.35*Math.min(1,t/.04):Math.max(0,.35-(t-FALL-.05)*1.6);col.scale.set(1-.6*k,1,1-.6*k);
      if(!landed){sw.position.set(0,SKY+.4-(SKY+.4-y0)*k*k,0);
        streak.position.set(0,sw.position.y+1.6*SS+(1-k)*.2,0);streak.scale.set(1.6,1+k*3.5,1);streak.rotation.y=yaw;streak.material.opacity=.7*k;
        if(k>=1){landed=true;streak.visible=false;st.pulse=1}}
      const lt=landed?t-FALL:-1,end=st.endT>=0&&landed?st.now-st.endT:-1;
      if(landed){
        // Planting thud: the sword sinks a touch and wobbles.
        sw.position.y=y0-Math.min(.15,lt*1.5)+(lt<.15?Math.sin(lt*60)*.03*(1-lt/.15):0);
        cA.material.opacity=cB.material.opacity=Math.min(.7,lt*6)*(end>=0?Math.max(0,1-end/.9):1);
        const hot=Math.max(0,1-lt/.9);cE.material.opacity=cF.material.opacity=(.25+.75*hot)*(end>=0?Math.max(0,1-end/.5):1);
        const w=Math.min(1,lt/.35);wave.scale.setScalar(.4+w*2.4);wave.material.opacity=lt<.35?.9*(1-w):0;
        glow.material.opacity=(.3+Math.sin(st.now*40+idx)*.1)*(end>=0?Math.max(0,1-end/.3):1);
        if(Math.random()<dt*6&&end<0)puff(ground.clone().add(new V(rnd(-.2,.2),rnd(.3,1.6),rnd(-.2,.2))),Math.random()<.5?GOLD:WHITE,{n:1,spd:.7,life:.3,size:.05});
      }
      // Finale: one bolt from the sword up into the seal, then the sword breaks into rising motes.
      if(end>=0){
        if(end<.3&&(re-=dt)<=0){re=.04;setGeo(bolt,ribbon(jag(ground.clone().setY(2.6),st.sealPos,9,.35),.16))}
        bolt.material.opacity=end<.3?(Math.random()<.75?1:.3)*(1-end/.3):0;
        if(end>.1){const s=Math.max(0,1-(end-.1)/.35);sw.scale.set(s*SS,(1+(1-s)*.3)*SS,s*SS);sw.position.y+=(1-s)*.6;
          if(s>0&&motes<16){motes+=2;puff(ground.clone().add(new V(0,rnd(.2,1.9),0)),Math.random()<.6?GOLD:PALE,{n:2,spd:.6,up:1.6,life:.9,size:.07})}
          if(s<=0)sw.visible=false}
      }
      return end>.7;
    },ground);
  }

  CAST[K]=function(o){
    const c=countsOf(K),M=2.2,max=2+4+c.wind,dir=o.dir.clone().setY(0).normalize();
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14);
    const st={endT:-1,now:0,pulse:0};
    const ctr=(g?g.pos.clone():P.pos.clone().addScaledVector(dir,7)).addScaledVector(dir,1.6).setY(0);
    st.sealPos=seal(o,ctr,st);
    // A clock that every sword reads (st.now), and which ends the finale.
    area({pos:new V(),r:0,life:9,every:99,onUpdate:(a)=>{st.now=a.t;if(st.endT>=0&&a.t-st.endT>1)a.t=a.life}});
    sfx('windup');later(.2,()=>sfx('zap'));later(.38,()=>sfx('zap'));
    const fin=()=>{st.endT=st.now;sfx('boom');B.shake=Math.max(B.shake,.3);lightAt(st.sealPos,WHITE,8);later(.1,()=>sfx('zap'))};
    if(!g){ // Nothing to judge: three swords fall in a row along the aim.
      for(let j=0;j<3;j++)later(WIND+j*HOP,()=>{const p=P.pos.clone().addScaledVector(dir,4+j*2).setY(0);
        sword(o,p,st,0,j);later(FALL,()=>{sfx('zap');burst(p.clone().setY(.4),GOLD,10,3);B.shake=.15})});
      later(WIND+2*HOP+FALL+.25,fin);return;
    }
    let dmg=14*M,i=0,prev=null,last=null;const hitS=new Set(),count=new Map();
    const hop=()=>{
      // Pick the next creature now, after the last sword's hit has landed (same rule as the shared engine).
      if(last){let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const dd=h.pos.distanceTo(last.pos);if(dd<nd){nd=dd;nx=h}}
        if(!nx&&alive().includes(last))nx=last;g=nx}
      if(!g||i>=max){later(.25,fin);return}
      const tg=last=g;hitS.add(tg);const n=count.get(tg)||0;count.set(tg,n+1);
      const to=tg.pos.clone(),d=dmg,from=prev,ii=i;
      // Repeat verdicts on the same creature cross the earlier sword.
      sword(o,to,st,n?(n%2?.55:-.55):0,ii);zap(st.sealPos,to.clone().setY(SKY),GOLD,.3);
      later(FALL,()=>{
        applyFX(tg,d,c,'#ffe14d');lightAt(tg.pos,GOLD,5);sfx('zap');B.shake=Math.max(B.shake,.18);
        burst(gpos(tg),WHITE,10,4,.12);burst(to.clone().setY(.2),GOLD,12,3.5,.14);
        if(from)zap(from.clone().setY(1.3),to.clone().setY(1.3),PALE,.45);
      });
      prev=to;dmg*=.88;i++;later(HOP,hop)};
    later(WIND,hop);
  };
})();
