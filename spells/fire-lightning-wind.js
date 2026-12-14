// Thunder Blaze (Fire + Lightning + Wind)
// Look: a burning thunder wheel. Pale gust crescents whirl together at the staff tip, sparks jump
// between them and the wheel ignites: a faceted rim ringed with flame tongues, a white-hot hub and
// six crackling lightning spokes, held face-on to the enemy by four gusts that keep whirling around
// it (wind-up). The wheel turns, drops to the ground and rolls at the first creature, leaning into
// each leg like a coin carving a curve and leaving a burning tread of flame and char (travel).
// On contact a bolt drops out of the sky into the hub and the wheel conducts it into the creature:
// the spokes flash white, flame tongues spray out across the ground and a ring of gale rolls
// outward (impact). Then the gusts fling the wheel up in a hop to the next creature, trailing a
// lightning tether from the one it just struck, and it lands with a burning skid. When the chain
// is spent the wheel turns back toward the wizard, wobbles, topples flat and its spokes discharge
// into the ground, while the tread marks smoulder and cool to char (linger).
// Gameplay matches the shared engine's chaining bolt: up to 6 hits, 22.4 damage falling by x0.88
// each hit, 2.5 s burn and 0.3 s stun, next target is the nearest unhit creature within 8 (or the
// same one again). Timing: a 0.38 s wind-up, and hits land when the wheel arrives (0.22 to 0.5 s
// for the first roll, 0.24 to 0.4 s per hop) instead of 0.11 s apart.
(function(){
  const KEY='fire+lightning+wind';
  const HOT=0xfff2b0,FLAME=0xff8a2a,DEEP=0xe2380e,GOLD=0xffe14d,WHITE=0xffffff,GALE=0xc8ffd8,GALE2=0x7cf0a0,EMBER=0xff6a1a;
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const WU=.38,SCALE=1.25,H=.62*1.25,RIM=.5,MAX=6,SPOKES=6,TONGUES=9;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const sol=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const vcol=(o=1)=>basic(0xffffff,{vertexColors:true,transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

  // A polyline as flat quads crossed on up to three axes, so thin bolts still read at 240p.
  function ribbon(pts,w,taper=.4){
    const pos=[],d=new V(),s=new V();
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);if(d.lengthSq()<1e-6)continue;d.normalize();
      const ww=w*(1-taper*i/(pts.length-1));
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(ww/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}
  const setGeo=(m,g)=>{m.geometry.dispose();m.geometry=g};
  // vertex-coloured three-stop gradient along y (0..h)
  function grad(g,h,a,m,b){const pos=g.attributes.position,col=[],ca=new THREE.Color(a),cm=new THREE.Color(m),cb=new THREE.Color(b),c=new THREE.Color();
    for(let i=0;i<pos.count;i++){const k=clamp(pos.getY(i)/h,0,1);if(k<.5)c.copy(ca).lerp(cm,k*2);else c.copy(cm).lerp(cb,k*2-1);col.push(c.r,c.g,c.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}

  // Shared geometry (never disposed).
  const tongueGeo=grad(flat(new THREE.ConeGeometry(.13,.56,4,1).translate(0,.28,0)),.56,HOT,FLAME,DEEP);
  const groundTongueGeo=grad(flat(new THREE.ConeGeometry(.1,.5,4,1).translate(0,.25,0)),.5,HOT,FLAME,DEEP);
  const rimGeo=flat(new THREE.TorusGeometry(RIM,.075,4,12)).rotateY(Math.PI/2);
  const rimGlowGeo=new THREE.TorusGeometry(RIM,.13,4,12).rotateY(Math.PI/2);
  const innerGeo=flat(new THREE.TorusGeometry(RIM*.86,.035,3,12)).rotateY(Math.PI/2);
  const hubGeo=new THREE.OctahedronGeometry(.11,0),hubGlowGeo=new THREE.OctahedronGeometry(.18,0);
  const crescentGeo=new THREE.RingGeometry(.66,.78,10,1,0,2.3).rotateY(Math.PI/2);
  const wrapGeo=new THREE.RingGeometry(.78,.9,10,1,0,2).rotateZ(0);
  const gustRingGeo=new THREE.RingGeometry(.75,.95,12,1).rotateX(-Math.PI/2);
  const trackGeo=new THREE.PlaneGeometry(.5,.42).rotateX(-Math.PI/2);
  const discGeo=new THREE.CircleGeometry(.6,8).rotateX(-Math.PI/2);
  // 16px tread mark: ragged char band with a glowing seam (bilinear, N64 style). Its colour is
  // multiplied down over time, so the seam cools from orange to char.
  const treadT=tex(16,(x,s)=>{x.clearRect(0,0,s,s);
    for(let y=0;y<s;y++){const a=2+(Math.random()*2|0),b=13-(Math.random()*2|0);x.fillStyle='#2a160c';x.fillRect(a,y,b-a+1,1)}
    x.fillStyle='#7a2408';x.fillRect(5,0,6,s);x.fillStyle='#ff7a1a';x.fillRect(6,0,4,s);x.fillStyle='#ffd27a';
    for(let y=0;y<s;y+=3)x.fillRect(7+(y%2),y,1,2)});
  const scorchT=tex(16,(x,s)=>{x.clearRect(0,0,s,s);x.fillStyle='#2a160c';x.beginPath();
    for(let i=0;i<=12;i++){const a=i/12*TAU,r=i%2?4:7.5;x[i?'lineTo':'moveTo'](8+Math.cos(a)*r,8+Math.sin(a)*r)}x.fill();
    x.fillStyle='#a0300a';x.fillRect(6,6,4,4);x.fillStyle='#ffb040';x.fillRect(7,7,2,2)});

  // One root group per cast, owned by one area. The game clears areas (and their objects) when a
  // battle ends, so nothing is left behind; areas never hold up the turn.
  function runner(life){
    const root=new THREE.Group(),list=[];
    const ar=area({pos:new V(),r:0,life,every:99,obj:root,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){root.remove(f.m);list.splice(i,1)}}}});
    const fx=(m,lifeS,tick)=>{root.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
    fx.ar=ar;return fx;
  }

  // the thunder wheel: rim + flame tongues + lightning spokes spin; gust crescents counter-spin
  function makeWheel(){
    const w=new THREE.Group(),spin=new THREE.Group();w.add(spin);
    const rim=new THREE.Mesh(rimGeo,sol(EMBER)),rimGlow=new THREE.Mesh(rimGlowGeo,add(FLAME,.12)),inner=new THREE.Mesh(innerGeo,sol(DEEP));
    const hub=new THREE.Mesh(hubGeo,basic(WHITE)),hubGlow=new THREE.Mesh(hubGlowGeo,add(GOLD,.4));
    spin.add(rim,inner,rimGlow,hub,hubGlow);w.scale.setScalar(SCALE);
    const tongues=[];for(let i=0;i<TONGUES;i++){const a=i/TONGUES*TAU,t=new THREE.Mesh(tongueGeo,vcol());
      t.position.set(0,Math.cos(a)*RIM*1.02,Math.sin(a)*RIM*1.02);t.rotation.order='XZY';t.rotation.x=a-.35;t.rotation.z=(i%2?.5:-.5);spin.add(t);tongues.push(t)}
    const spokes=[];for(let i=0;i<SPOKES;i++){const o=new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),c=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE));
      spin.add(o,c);spokes.push({o,c,a:i/SPOKES*TAU})}
    const cres=[0,1].map(i=>{const m=new THREE.Mesh(crescentGeo,add(i?GALE2:GALE,.8));m.rotation.x=i*Math.PI;w.add(m);return m});
    // two more gusts wrap around the direction of travel, so the wheel still reads from behind
    const wraps=[0,1].map(i=>{const m=new THREE.Mesh(wrapGeo,add(i?GALE:GALE2,.7));m.rotation.z=i*Math.PI;w.add(m);return m});
    w.userData={spin,rim,inner,rimGlow,hub,hubGlow,tongues,spokes,cres,wraps,re:0};
    return w;
  }
  // ignite: 0..1 how formed the wheel is; flare: 0..1 strike flash
  function animWheel(w,t,dt,ignite,flare,spinRate){const u=w.userData;
    u.spin.rotation.x+=spinRate;
    u.cres.forEach((m,i)=>{m.rotation.x-=dt*(i?11:15);m.scale.setScalar((1.25-.25*ignite)*(1+.12*flare));m.material.opacity=.75*Math.min(1,ignite*2.5)});
    u.wraps.forEach((m,i)=>{m.rotation.z+=dt*(i?-9:12);m.scale.setScalar((1.2-.2*ignite)*(1+.15*flare));m.material.opacity=.6*Math.min(1,ignite*2.5)});
    u.tongues.forEach((tg,i)=>{const k=clamp((ignite-.35)/.5,0,1);tg.scale.set(k,k*(.75+.35*Math.sin(t*38+i*2.1))*(1+.6*flare),k)});
    u.rim.scale.setScalar(Math.max(.01,clamp(ignite*1.6-.3,0,1)));u.rimGlow.scale.setScalar(Math.max(.01,ignite*(1+.5*flare)));
    u.rimGlow.material.opacity=.12+.4*flare;u.inner.scale.setScalar(Math.max(.01,clamp(ignite*1.6-.3,0,1)));
    u.hub.scale.setScalar(Math.max(.01,ignite));u.hubGlow.scale.setScalar(Math.max(.01,ignite*(1+.25*Math.sin(t*31)+flare)));
    if((u.re-=dt)<=0){u.re=.045;const sk=clamp(ignite*1.4-.2,0,1);
      u.spokes.forEach(s=>{const a=s.a+rnd(-.15,.15),end=new V(0,Math.cos(a)*RIM*sk,Math.sin(a)*RIM*sk);
        if(sk<.05){s.o.visible=s.c.visible=false;return}s.o.visible=s.c.visible=true;
        const pts=jag(new V(),end,4,.07*sk);setGeo(s.o,ribbon(pts,.08+.06*flare,.2));setGeo(s.c,ribbon(pts,.03+.03*flare,.2))})}
    u.spokes.forEach(s=>{s.o.material.color.setHex(flare>.4?WHITE:GOLD);s.o.material.opacity=.8+.2*Math.sin(t*60+s.a*5)});
  }

  CAST[KEY]=function(o){
    const c={fire:1,lightning:1,wind:1},css=EL.fire.css;
    const fx=runner(9);
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14),hitS=new Set(),dmg=14*1.6,i=0;
    const wheel=makeWheel();
    // wheel state, driven by its own tick; legs are timed with later() so the turn waits for hits
    const W={pos:o.at.clone(),yaw:Math.atan2(o.dir.x,o.dir.z)+Math.PI/2,yawTo:Math.atan2(o.dir.x,o.dir.z)+Math.PI/2,lean:0,side:1,ignite:0,flare:0,
      leg:null,mode:'wu',lastMark:null,tether:null,exit:null,tilt:0,t:0};
    wheel.position.copy(W.pos);
    sfx('wind');sfx('windup');

    // burning tread: a char strip with a glowing seam plus a little flame tongue that dies down
    function tread(p,yaw,len=1,flame=true){
      const m=new THREE.Mesh(trackGeo,basic(0xffffff,{map:treadT,transparent:true,depthWrite:false}));
      m.position.copy(p).setY(.03+Math.random()*.004);m.rotation.y=yaw;m.scale.set(1,1,len);
      const L=3.2+rnd(0,.6);
      fx(m,L,f=>{const k=f.t/L,cool=clamp(f.t/1.4,0,1);m.material.color.setRGB(1-.6*cool,1-.75*cool,1-.75*cool);m.material.opacity=Math.min(1,(1-k)*3)});
      if(flame){const tg=new THREE.Mesh(groundTongueGeo,vcol(.95)),FL=rnd(.9,1.6),sd=rnd(0,9);tg.position.copy(p).setY(.02);tg.rotation.y=rnd(0,TAU);
        fx(tg,FL,f=>{const k=f.t/FL,s=Math.min(1,f.t*8)*(1-k);tg.scale.set(s*1.3,s*1.4*(.8+.4*Math.sin(f.t*30+sd))*Math.min(len,1.4),s*1.3);
          if(Math.random()<.08)puff(p.clone().setY(.4),Math.random()<.5?FLAME:HOT,{n:1,spd:.4,up:2.2,life:.5,size:.06})})}
    }
    // crackling tether from the last struck point to the hub while the wheel hops
    function tether(from){
      const m=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.9)),cm=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9));
      const T={from:from.clone(),fade:-1};let re=0;W.tether=T;
      fx(m,3,(f,dt)=>{if(T.fade>=0){T.fade+=dt;if(T.fade>.2)return false}
        if((re-=dt)<=0){re=.04;const to=W.pos.clone(),pts=jag(T.from,to,7,.22);setGeo(m,ribbon(pts,.1,.5));setGeo(cm,ribbon(pts,.035,.5))}
        const op=(T.fade>=0?1-T.fade/.2:1)*(Math.sin(f.t*70)>-.5?1:.35);m.material.opacity=op;cm.material.opacity=op});
      fx(cm,3,()=>m.parent?undefined:false);
    }
    // the strike: a bolt from the sky into the hub, conducted into the creature
    function strike(tg){
      const hubP=W.pos.clone(),grd=hubP.clone().setY(0),tp=tg&&!tg.dead?gpos(tg):grd.clone().addScaledVector(new V(Math.sin(W.yaw),0,Math.cos(W.yaw)),.6).setY(.4);
      const sky=hubP.clone().add(new V(rnd(-.9,.9),7.5,rnd(-.9,.9)));
      const bo=new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),bc=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE)),
        ko=new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),kc=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE)),
        fk=[0,1].map(()=>new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.8)));
      let re=0;const BL=.34;
      fx(bo,BL,(f,dt)=>{const grow=Math.min(1,f.t/.05),k=1-f.t/BL;
        if((re-=dt)<=0){re=.04;const top=sky,bot=top.clone().lerp(hubP,grow),pts=jag(top,bot,10,.45);
          setGeo(bo,ribbon(pts,.3,.55));setGeo(bc,ribbon(pts,.1,.55));
          const kp=jag(hubP,tp,4,.12);setGeo(ko,ribbon(kp,.2,.3));setGeo(kc,ribbon(kp,.08,.3));
          fk.forEach((m,j)=>{const a=pts[3+j*3],b=a.clone().add(new V(rnd(-1.4,1.4),rnd(-1.6,-.6),rnd(-1.4,1.4)));setGeo(m,ribbon(jag(a,b,4,.2),.09,.6))})}
        const op=k*(Math.sin(f.t*90)>-.4?1:.3);[bo,bc,ko,kc,...fk].forEach(m=>m.material.opacity=op);ko.visible=kc.visible=grow>=1});
      [bc,ko,kc,...fk].forEach(m=>fx(m,BL,()=>{}));
      // flame tongues sprayed out across the ground, tilted away from the hit
      for(let j=0;j<8;j++){const a=j/8*TAU+rnd(-.2,.2),t=new THREE.Mesh(groundTongueGeo,vcol()),d=new V(Math.cos(a),0,Math.sin(a)),sd=rnd(.7,1.2);
        t.position.copy(grd).setY(.02);t.rotation.order='YXZ';t.rotation.y=Math.atan2(d.x,d.z);t.rotation.x=1.05;
        fx(t,.55,f=>{const k=f.t/.55;t.position.copy(grd).addScaledVector(d,.3+ease(k*1.6)*1.5).setY(.03);const s=sd*(k<.2?k/.2:1-(k-.2)/.8)*1.6;t.scale.set(s,s*1.3,s)})}
      // gale ring rolls outward
      const ring=new THREE.Mesh(gustRingGeo,add(GALE,.9)),ring2=new THREE.Mesh(gustRingGeo,add(GALE2,.7));
      ring.position.copy(grd).setY(.08);ring2.position.copy(grd).setY(.5);
      fx(ring,.45,f=>{const k=f.t/.45,s=.5+ease(k)*2.8;ring.scale.set(s,1,s);ring.material.opacity=.9*(1-k)});
      fx(ring2,.4,f=>{const k=f.t/.4,s=.4+ease(k)*2.2;ring2.scale.set(s,1,s);ring2.rotation.y+=.2;ring2.material.opacity=.7*(1-k)});
      const sc=new THREE.Mesh(discGeo,basic(0xffffff,{map:scorchT,transparent:true,depthWrite:false}));sc.position.copy(grd).setY(.035);sc.rotation.y=rnd(0,TAU);
      fx(sc,3.4,f=>{const cool=clamp(f.t/1.2,0,1);sc.material.color.setRGB(1-.6*cool,1-.75*cool,1-.75*cool);sc.material.opacity=Math.min(1,(3.4-f.t)*2)});
      burst(tp,FLAME,12,5,.11);puff(tp,HOT,{n:6,spd:3,life:.3,size:.08});puff(grd.clone().setY(.3),GALE,{n:8,spd:3.5,life:.4,size:.08});
      lightAt(tp,GOLD,2.2);W.flare=1;sfx('zap');sfx('fire');
      if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,.12);
    }

    // a leg of travel from the current position to point b
    function leg(b,kind,dur,then){
      W.leg={a:W.pos.clone(),b:b.clone(),kind,dur,t:0,back:new V(-Math.sin(W.yaw),0,-Math.cos(W.yaw))};
      const d=b.clone().sub(W.pos).setY(0);if(kind!=='rebound'&&d.lengthSq()>.01)W.yawTo=Math.atan2(d.x,d.z);
      W.side=-W.side;W.lean=.42*W.side; // it leans into each leg like a coin carving a curve
      if(kind!=='drop')sfx('whoosh');
      later(dur,then);
    }
    function contact(tg){const d=tg.pos.clone().sub(W.pos).setY(0);if(d.lengthSq()<.04)d.set(Math.sin(W.yaw),0,Math.cos(W.yaw));d.normalize();
      return tg.pos.clone().addScaledVector(d,-tg.r*.75).setY(H)}

    const hop=()=>{
      if(!g||i>=MAX){W.mode='exit';W.exit={t:0,a:W.pos.clone()};const back=P.pos.clone().sub(W.pos).setY(0);if(back.lengthSq()>.01)W.yawTo=Math.atan2(back.x,back.z);sfx('crumble');return}
      hitS.add(g);
      if(W.tether)W.tether.fade=0;
      strike(g);if(!g.dead)applyFX(g,dmg,c,css);
      dmg*=.88;i++;
      const prev=g;let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const d=h.pos.distanceTo(prev.pos);if(d<nd){nd=d;nx=h}}
      if(!nx&&alive().includes(prev)&&i<MAX)nx=prev;
      g=nx;
      if(!g||i>=MAX){later(.12,hop);return}
      // the wheel stays on the hit for a beat, then the gusts fling it on
      const from=gpos(prev);
      later(.06,()=>{
        if(g===prev){tether(from);leg(contact(g),'rebound',.3,hop)}
        else{const b=contact(g),d=b.distanceTo(W.pos);tether(from);leg(b,'hop',clamp(d/11,.24,.4),hop)}
      });
    };

    // the wheel itself
    let last=new V();
    fx(wheel,8.5,(f,dt)=>{
      W.t+=dt;W.flare=Math.max(0,W.flare-dt*4);
      const fwd=new V(Math.sin(W.yaw),0,Math.cos(W.yaw));
      let roll=0,extra=0;
      if(W.mode==='wu'){W.ignite=ease(W.t/WU);W.pos.copy(o.at);extra=dt*(8+16*W.ignite);
        if(Math.random()<dt*20){const a=rnd(0,TAU);zap(W.pos.clone().add(new V(Math.cos(a)*.7,Math.sin(a)*.7,0).applyAxisAngle(UP,W.yaw+Math.PI/2)),W.pos,GOLD,.12)}
        if(Math.random()<dt*25)puff(W.pos.clone().add(new V(rnd(-1,1),rnd(-.6,.6),rnd(-1,1))),GALE,{n:1,spd:.6,life:.3,size:.06})}
      else if(W.leg){const L=W.leg;L.t+=dt;const k=Math.min(1,L.t/L.dur);last.copy(W.pos);
        if(L.kind==='rebound'){W.pos.copy(L.b).addScaledVector(L.back,1.7*Math.sin(Math.PI*k));W.pos.y=H+1.8*Math.sin(Math.PI*k);extra=dt*16}
        else{W.pos.lerpVectors(L.a,L.b,k);
          if(L.kind==='drop')W.pos.y=H+(L.a.y-H)*Math.pow(1-k,2)+.2*Math.abs(Math.sin(k*Math.PI*2.2))*(1-k);
          else{W.pos.y=H+(.9+L.a.distanceTo(L.b)*.1)*Math.sin(Math.PI*k);extra=dt*12}}
        roll=Math.hypot(W.pos.x-last.x,W.pos.z-last.z);
        if(W.pos.y<H+.22){if(!W.lastMark)W.lastMark=W.pos.clone();
          if(W.pos.distanceTo(W.lastMark)>.3){tread(W.pos.clone().setY(0),W.yaw);W.lastMark.copy(W.pos)}}
        else W.lastMark=null;
        if(Math.random()<dt*30)puff(W.pos.clone().addScaledVector(fwd,-.5).add(new V(0,rnd(-.4,.4),0)),Math.random()<.4?GALE:FLAME,{n:1,spd:.7,life:.35,size:.07});
        if(k>=1){if(L.kind!=='drop'){tread(W.pos.clone().setY(0),W.yaw,2.4);puff(W.pos.clone().setY(.1),GALE,{n:8,spd:2.5,life:.35,size:.07})}W.leg=null}}
      else if(W.mode==='exit'){const E=W.exit;E.t+=dt;W.ignite=1;
        if(E.t<.85){const k=ease(E.t/.85);last.copy(W.pos);W.pos.copy(E.a).addScaledVector(new V(Math.sin(W.yawTo),0,Math.cos(W.yawTo)),1.6*k);W.pos.y=H;roll=Math.hypot(W.pos.x-last.x,W.pos.z-last.z);
          W.tilt=W.lean*(1-E.t/.85)+Math.sin(E.t*20)*.35*E.t;if(!W.lastMark)W.lastMark=W.pos.clone();if(W.pos.distanceTo(W.lastMark)>.4){tread(W.pos.clone().setY(0),W.yaw,1,E.t<.5);W.lastMark.copy(W.pos)}}
        else if(E.t<1.15){const k=(E.t-.85)/.3;W.tilt=W.tilt+(Math.PI/2*W.side-W.tilt)*Math.min(1,k*k*1.4);W.pos.y=H+(.12-H)*k*k;
          if(!E.thud&&k>.9){E.thud=1;sfx('fire');puff(W.pos.clone().setY(.15),GALE,{n:12,spd:3,life:.35,size:.08});B.shake=Math.max(B.shake||0,.08)}}
        else{if(!E.dis){E.dis=1;sfx('zap');const gp=W.pos.clone().setY(.06);lightAt(gp,GOLD,2.5);
            for(let j=0;j<6;j++){const a=j/6*TAU+rnd(-.2,.2),e=gp.clone().add(new V(Math.cos(a)*rnd(1.3,1.9),0,Math.sin(a)*rnd(1.3,1.9))),m=new THREE.Mesh(new THREE.BufferGeometry(),add(j%2?WHITE:GOLD));
              let re=0;fx(m,.3,(f2,d2)=>{if((re-=d2)<=0){re=.04;setGeo(m,ribbon(jag(gp,e,5,.18).map(p=>p.setY(.08)),.12,.5))}m.material.opacity=1-f2.t/.3});tread(e,a,1,true)}
            burst(gp,FLAME,14,4,.1);burst(gp,GOLD,8,3,.08);puff(gp,GALE,{n:10,spd:3,life:.4,size:.08})}
          const k=(E.t-1.15)/.35;wheel.scale.setScalar(SCALE*Math.max(.01,1-k));if(k>=1)return false}}
      W.yaw=angLerp(W.yaw,W.yawTo,Math.min(1,dt*14));
      if(W.mode!=='exit')W.tilt+=(W.lean-W.tilt)*Math.min(1,dt*8);
      wheel.position.copy(W.pos);wheel.rotation.set(0,W.yaw,W.tilt);
      animWheel(wheel,W.t,dt,W.ignite,W.flare,roll/(RIM*SCALE)+extra);
    });

    // release
    later(WU,()=>{W.mode='go';W.ignite=1;sfx('whoosh');lightAt(o.at,GOLD,2.5);burst(o.at,FLAME,10,3,.09);
      if(!g){ // no target: the wheel rolls off ahead, a bolt finds it and it topples
        const b=o.at.clone().addScaledVector(o.dir,8).setY(H);leg(b,'drop',.55,()=>{strike(null);later(.12,hop)});return}
      const b=contact(g);leg(b,'drop',clamp(b.distanceTo(o.at)/14,.22,.5),hop)});
  };
})();
