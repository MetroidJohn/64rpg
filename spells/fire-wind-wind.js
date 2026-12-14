// Ashen Cyclone (Fire + Wind + Wind)
// Look: soot curls off the staff gem while a black scorch mark burns open on the ground in front of the
// wizard. A ring of little flames springs up round its edge, then the wind catches them: they bend over,
// spiral into the middle and go out, and their smoke and ash are wound up into a whirl (wind-up).
// The cyclone is not a solid funnel but a swarm of flat, tumbling ash flakes riding a spiral up a wide,
// dark column. It burns at the foot (a crown of flame tongues and glowing hex rings) and the ash gets
// darker the higher it climbs, mixed with cinders that flare and wink out. Its top trails backwards into
// a heavy black smoke plume that sheds puffs behind it. It scorches the grass as it goes and leaves small
// fires dying along its track (travel).
// Every gust that catches a creature peels a ribbon of ash off the column that whips round the creature,
// tightens and scatters, with a spray of cinders and a puff of soot (impact).
// When it runs out the flames at its foot are snuffed out, the swarm loses its spin, and the ash flutters
// down like grey snow, the cinders cooling as they fall. It settles into a smouldering ash heap with a
// few glowing coals and a thin wisp of smoke, which crumbles away (linger).
// Gameplay is unchanged from the shared engine (storm form, 1 fire + 2 wind): a speed 3.2 vortex that
// travels along the aim for 4.8 s and every 0.4 s deals 5.12 damage (3.2 x 1.6) plus a 2.5 s burn to
// creatures within 2.5. Only change: a 0.45 s wind-up before the vortex sets off.
(function(){
  const KEY='fire+wind+wind',WIND=.45,SPEED=3.2,LIFE=4.8,EVERY=.4,REACH=2.5,DMG=3.2*1.6;
  const C={fire:1,ice:0,lightning:0,wind:2};
  const HOT=0xffe08a,MID=0xff8a2a,DEEP=0xd8360c,GALE=0xc8ffd8,SOOT=0x2a2624,SMOKE=0x3d3936;
  const ASH_COLS=[0x8d8781,0x6e6964,0x54504c,0x3f3b38,0x2f2c2a];
  const add=o=>({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,...o});
  const UP=new V(0,1,0),ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3),clamp01=x=>Math.min(1,Math.max(0,x));
  const H=3.6,FLAKES=150,CINDERS=34;
  const prof=y=>.3+Math.pow(clamp01(y/H),1.5)*1.75;   // column radius at height y

  let A=null;
  function assets(){
    if(A)return A;
    // irregular flat triangles for ash flakes
    const tri=(s)=>{const g=new THREE.BufferGeometry();const a=[];
      for(let i=0;i<3;i++){const an=i*TAU/3+rnd(-.5,.5),r=s*rnd(.6,1.1);a.push(Math.cos(an)*r,Math.sin(an)*r,0)}
      g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.computeVertexNormals();return g};
    const flakeG=[tri(.19),tri(.15),tri(.23),tri(.12)];
    const flameG=new THREE.ConeGeometry(.17,.6,5,1,true).translate(0,.3,0);
    const flameInG=new THREE.ConeGeometry(.09,.36,5,1,true).translate(0,.18,0);
    const hexRingG=new THREE.TorusGeometry(1,.05,3,6).rotateX(Math.PI/2);
    const lumpG=flat(new THREE.IcosahedronGeometry(1,0));
    const decalG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    const moundG=flat(new THREE.ConeGeometry(1,1,7,1).translate(0,.5,0));
    const coalG=new THREE.OctahedronGeometry(.07,0);
    // charred scorch: dark centre, ragged edge, swirl streaks
    const scorchT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);const g=x.createRadialGradient(32,32,2,32,32,31);
      g.addColorStop(0,'rgba(18,14,12,.95)');g.addColorStop(.55,'rgba(30,24,20,.85)');g.addColorStop(.85,'rgba(50,40,30,.4)');g.addColorStop(1,'rgba(50,40,30,0)');
      x.fillStyle=g;x.beginPath();for(let i=0;i<=14;i++){const a=i/14*TAU,r=24+Math.random()*7;x[i?'lineTo':'moveTo'](32+Math.cos(a)*r,32+Math.sin(a)*r)}x.fill();
      x.strokeStyle='rgba(90,80,72,.55)';x.lineWidth=2;
      for(let k=0;k<4;k++){x.beginPath();for(let i=0;i<=12;i++){const t=i/12,a=k*TAU/4+t*2.6,r=4+t*22;x[i?'lineTo':'moveTo'](32+Math.cos(a)*r,32+Math.sin(a)*r)}x.stroke()}});
    // ember specks on the scorch, drawn additively so they can fade on their own
    const emberT=tex(64,(x,s)=>{x.clearRect(0,0,s,s);
      for(let i=0;i<34;i++){const a=Math.random()*TAU,r=4+Math.random()*22;x.fillStyle=['#ff6a1e','#ffb050','#d8360c'][i%3];
        x.fillRect(32+Math.cos(a)*r|0,32+Math.sin(a)*r|0,i%5?1:2,i%5?1:2)}
      x.strokeStyle='rgba(255,110,30,.8)';x.lineWidth=1;
      for(let k=0;k<5;k++){x.beginPath();let px=32,py=32;x.moveTo(px,py);for(let i=0;i<4;i++){const a=k*TAU/5+rnd(-.4,.4);px+=Math.cos(a)*6;py+=Math.sin(a)*6;x.lineTo(px,py)}x.stroke()}});
    // the soot sheath: a jittered open column, ember-lit at the foot, black at the top
    const sheathG=(()=>{const g=new THREE.CylinderGeometry(prof(H),prof(0),H,9,6,true).translate(0,H/2,0);
      const pos=g.attributes.position,col=[],c=new THREE.Color(),lo=new THREE.Color(0x8a3a10),mid=new THREE.Color(0x3a3230),hi=new THREE.Color(0x1c1918);
      for(let i=0;i<pos.count;i++){const y=pos.getY(i),k=y/H,a=Math.atan2(pos.getZ(i),pos.getX(i)),r=prof(y)*rnd(.85,1.12);
        pos.setXYZ(i,Math.cos(a)*r,y+(k>0&&k<1?rnd(-.12,.12):0),Math.sin(a)*r);
        if(k<.3)c.copy(lo).lerp(mid,k/.3);else c.copy(mid).lerp(hi,(k-.3)/.7);col.push(c.r,c.g,c.b)}
      g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
      g.userData.base=Float32Array.from(pos.array);return g});
    A={sheathG,flakeG,flameG,flameInG,hexRingG,lumpG,decalG,moundG,coalG,scorchT,emberT};
    return A;
  }

  // one per cast: an area that updates and removes a list of transient meshes
  function runner(life){
    const list=[];
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt,f.t/f.life)===false){scene.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>scene.remove(f.m));
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }
  const ashMat=c=>new THREE.MeshLambertMaterial({color:c,side:THREE.DoubleSide,transparent:true,opacity:1});
  const smokeMat=(op=.85,c=SMOKE)=>{const m=new THREE.MeshLambertMaterial({color:c,flatShading:true,transparent:true,opacity:op,depthWrite:false});m.emissive=new THREE.Color(0x120c08);return m};
  function flame(){const g=new THREE.Group();
    g.add(new THREE.Mesh(assets().flameG,basic(DEEP,add({opacity:.85}))));
    const inn=new THREE.Mesh(assets().flameInG,basic(HOT,add({opacity:.95})));g.add(inn);return g}
  // a dark smoke lump that drifts, grows and fades (non additive so it reads as soot)
  function smoke(fx,pos,vel,o={}){const {size=.2,grow=1.8,life=1,op=.75,drag=.8,col=SMOKE}=o;
    const m=new THREE.Mesh(assets().lumpG,smokeMat(op,col));m.position.copy(pos);m.rotation.set(rnd(0,3),rnd(0,3),0);m.scale.set(size,size*.75,size);const v=vel.clone();
    fx(m,life,(f,dt,k)=>{m.position.addScaledVector(v,dt);v.multiplyScalar(1-dt*drag);m.scale.setScalar(size*(1+k*grow));m.scale.y*=.75;m.rotation.y+=dt;m.material.opacity=op*(1-k)})}
  function scorch(fx,pos,size,life,glow=1){
    const S=assets(),d=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.scorchT,transparent:true,depthWrite:false}));
    d.position.copy(pos).setY(.022+Math.random()*.004);d.rotation.y=rnd(0,TAU);d.scale.setScalar(size);
    fx(d,life,(f,dt,k)=>{d.material.opacity=k<.6?1:1-(k-.6)/.4});
    const e=new THREE.Mesh(S.decalG,new THREE.MeshBasicMaterial({map:S.emberT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    e.position.copy(d.position).setY(d.position.y+.002);e.rotation.y=d.rotation.y;e.scale.setScalar(size);
    fx(e,life*.7,(f,dt,k)=>{e.material.opacity=glow*(1-k)*(.7+.3*Math.sin(f.t*9+size))});
    return d;
  }

  CAST[KEY]=function(o){
    const S=assets(),fx=runner(WIND+LIFE+3.6),dir=o.dir.clone().setY(0).normalize();
    const side=new V().crossVectors(dir,UP).normalize();
    const base=o.at.clone().addScaledVector(dir,.9).setY(0);
    sfx('windup');sfx('fire');

    /* 1) wind-up: soot curls off the staff, a scorch burns open, its ring of flames is sucked in and snuffed */
    for(let i=0;i<6;i++)later(i*.06,()=>smoke(fx,o.at.clone().add(new V(rnd(-.1,.1),0,rnd(-.1,.1))),new V(rnd(-.3,.3),.9,rnd(-.3,.3)),{size:.07,grow:2,life:.6,op:.7}));
    for(let i=0;i<3;i++){const c=new THREE.Mesh(S.coalG,basic(i?MID:HOT,add()));const ph=i*TAU/3;c.position.copy(o.at);
      fx(c,WIND,(f,dt,k)=>{const a=ph+k*12,r=.35*(1-k)+.05;c.position.set(o.at.x+Math.cos(a)*r,o.at.y+.05+k*.2,o.at.z+Math.sin(a)*r);c.scale.setScalar(1.4-k*.6)})}
    const mark=scorch(fx,base,.1,WIND+LIFE*.5+1.5,1);
    fx(new THREE.Object3D(),WIND,(f,dt,k)=>{mark.scale.setScalar(.2+3.4*ease(k*1.4))});
    const ringN=8,ring=[];
    for(let i=0;i<ringN;i++){const fl=flame(),a=i*TAU/ringN;ring.push(fl);fl.scale.setScalar(.001);
      fx(fl,WIND+.05,(f,dt,k)=>{const t=f.t,pop=ease(t/.15),suck=clamp01((t-.2)/(WIND-.2));
        const ang=a+suck*suck*3.2,r=1.55*(1-suck*suck)+.1;fl.position.set(base.x+Math.cos(ang)*r,.02+suck*1.2,base.z+Math.sin(ang)*r);
        fl.rotation.set(0,-ang,0);fl.rotateZ(-.25-suck*1.1);   // leaning over, then laid flat by the wind
        const s=pop*(1-suck*.8)*(1+.15*Math.sin(t*40+i));fl.scale.set(s,s*(1+.4*Math.sin(t*30+i*2)),s);
        if(suck>.2&&Math.random()<dt*18)smoke(fx,fl.position.clone().setY(fl.position.y+.25),new V(-Math.sin(ang)*1.5,1,Math.cos(ang)*1.5),{size:.08,grow:1.6,life:.45,op:.7})})}

    later(WIND,()=>{
      sfx('wind');sfx('whoosh');lightAt(base,MID,3);
      burst(base.clone().setY(.5),MID,10,3,.09);
      for(let i=0;i<7;i++){const a=i*TAU/7;smoke(fx,base.clone().add(new V(Math.cos(a)*.4,.2,Math.sin(a)*.4)),new V(Math.cos(a)*2.2,.4,Math.sin(a)*2.2),{size:.16,grow:2,life:.7,op:.65,drag:2})}

      /* 2) the cyclone: an ash swarm on a spiral, burning at the foot, a smoke plume trailing off the top */
      const col=new THREE.Group();col.position.y=-.9;          // proj rides at y .9, column stands on the ground
      const flakes=[];
      for(let i=0;i<FLAKES;i++){const h=rnd(0,H),k=h/H,ci=Math.min(ASH_COLS.length-1,Math.floor(k*ASH_COLS.length+rnd(-.6,.6)));
        const m=new THREE.Mesh(S.flakeG[i%S.flakeG.length],ashMat(ASH_COLS[Math.max(0,ci)]));col.add(m);
        flakes.push({m,h,a:rnd(0,TAU),rj:rnd(.75,1.15),climb:rnd(.5,1.1),sp:rnd(.8,1.2),tw:new V(rnd(4,9),rnd(3,7),rnd(2,6)),cinder:false})}
      for(let i=0;i<CINDERS;i++){const m=new THREE.Mesh(S.flakeG[i%S.flakeG.length],basic(i%3?MID:HOT,add({opacity:.95})));m.scale.setScalar(.7);col.add(m);
        flakes.push({m,h:rnd(0,H*.75),a:rnd(0,TAU),rj:rnd(.6,1),climb:rnd(.8,1.4),sp:rnd(.9,1.3),tw:new V(rnd(5,10),rnd(4,8),rnd(3,7)),cinder:true,ph:rnd(0,TAU)})}
      const sheaths=[0,1].map(i=>{const g=S.sheathG(),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:i?.3:.42,depthWrite:false,side:THREE.DoubleSide}));
        if(i)m.scale.set(.82,1,.82);col.add(m);return {m,g,spin:i?-5:3.5}});
      const crown=[];for(let i=0;i<6;i++){const fl=flame();col.add(fl);crown.push({fl,a:i*TAU/6})}
      const hexes=[[.18,.55],[.5,.45],[.85,.4]].map(([y,r],i)=>{const m=new THREE.Mesh(S.hexRingG,basic(i?MID:HOT,add({opacity:.8})));m.position.y=y;m.scale.setScalar(r);col.add(m);return {m,y,r,i}});
      const plume=[];for(let i=0;i<11;i++){const m=new THREE.Mesh(S.lumpG,smokeMat(.8,i%2?SMOKE:SOOT));col.add(m);
        plume.push({m,a:i*TAU/11,s:rnd(.26,.4),ph:rnd(0,TAU),back:rnd(.1,.8),rr:rnd(1,1.7)})}
      col.scale.setScalar(.05);

      let acc=0,stamp=0,shed=0,fireDrop=0;
      const lean=(k,t)=>{const b=k*k;const sw=Math.sin(t*2.1)*.35*b,bk=-.75*b;return new V(side.x*sw+dir.x*bk,0,side.z*sw+dir.z*bk)};
      const p=proj({pos:base.clone().setY(.9),dir,speed:SPEED,size:.01,color:0xffffff,life:LIFE,extra:col,noHit:1,
        update:(p,dt)=>{
          p.m.rotation.set(0,0,0);const t=p.t,q=p.m.position.clone().setY(0);
          const grow=ease(t/.45),fade=clamp01((t-(LIFE-.4))/.4);
          col.scale.setScalar(.05+.95*grow-.12*fade);
          // ash and cinders climb the spiral, spinning faster near the ground
          for(const f of flakes){const k=f.h/H;f.h+=dt*f.climb*(1.1-.4*k);f.a+=dt*f.sp*(7.5-4*k);
            if(f.h>H){f.h=rnd(0,.3);f.a=rnd(0,TAU)}
            const r=prof(f.h)*f.rj,off=lean(f.h/H,t);
            f.m.position.set(Math.cos(f.a)*r+off.x,f.h,Math.sin(f.a)*r+off.z);
            f.m.rotation.set(t*f.tw.x+f.a,t*f.tw.y,t*f.tw.z);
            if(f.cinder){const fl=Math.max(0,Math.sin(t*6+f.ph));f.m.scale.setScalar(.25+.75*fl*(1-k*.6))}}
          // the sheath spins and bends with the lean (vertices offset by height)
          for(const sh of sheaths){sh.m.rotation.y+=dt*sh.spin;const pos=sh.g.attributes.position,b=sh.g.userData.base,ry=-sh.m.rotation.y,cs=Math.cos(ry),sn=Math.sin(ry);
            for(let i=0;i<pos.count;i++){const y=b[i*3+1],off=lean(y/H,t),ox=off.x/sh.m.scale.x,oz=off.z/sh.m.scale.z;
              pos.setXYZ(i,b[i*3]+ox*cs+oz*sn,y,b[i*3+2]-ox*sn+oz*cs)}pos.needsUpdate=true;
            sh.m.material.opacity=(sh.spin>0?.42:.3)*(.85+.15*Math.sin(t*7+sh.spin))}
          for(const c of crown){c.a+=dt*7;const r=.48;c.fl.position.set(Math.cos(c.a)*r,0,Math.sin(c.a)*r);
            c.fl.rotation.set(0,-c.a,0);c.fl.rotateZ(-.55);const s=(1+.25*Math.sin(t*23+c.a*3))*(1-.7*fade);c.fl.scale.set(s,s*(1+.3*Math.sin(t*17+c.a)),s)}
          for(const h of hexes){h.m.rotation.y+=dt*(h.i%2?-9:11);const fl=.75+.25*Math.sin(t*19+h.i*2);h.m.scale.set(h.r*fl,1,h.r*fl);h.m.material.opacity=(.35+.25*Math.sin(t*13+h.i))*(1-fade)}
          // black plume at the top, dragged backwards
          const top=lean(1,t);
          for(const s of plume){s.a+=dt*1.6;const b=Math.sin(t*3+s.ph);
            s.m.position.set(top.x-dir.x*s.back+Math.cos(s.a)*s.rr*1.1,H+.05+s.back*.3+b*.1,top.z-dir.z*s.back+Math.sin(s.a)*s.rr*1.1);
            s.m.scale.set(s.s*(1+.15*b),s.s*.8,s.s*(1+.15*b));s.m.rotation.y+=dt*.8}
          // shed smoke puffs off the plume, fling cinders off the waist
          if((shed+=dt)>.09){shed=0;const sp=q.clone().add(top).add(new V(rnd(-1,1),H+.3,rnd(-1,1))).addScaledVector(dir,-1);
            smoke(fx,sp,dir.clone().multiplyScalar(-SPEED*.6).add(new V(rnd(-.3,.3),.5,rnd(-.3,.3))),{size:.22,grow:1.6,life:1.2,op:.6,drag:.3,col:Math.random()<.5?SOOT:SMOKE})}
          if(Math.random()<dt*16){const a=rnd(0,TAU),y=rnd(.6,2.4),r=prof(y);
            puff(q.clone().add(new V(Math.cos(a)*r,y,Math.sin(a)*r)),Math.random()<.6?MID:HOT,{n:1,spd:2.2,up:.4,life:.5,size:.05,g:4})}
          if(Math.random()<dt*6){const a=rnd(0,TAU);puff(q.clone().add(new V(Math.cos(a)*REACH,.3,Math.sin(a)*REACH)),GALE,{n:1,spd:.6,life:.35,size:.05})}
          // scorch the grass, leave little fires dying along the track
          if((stamp+=dt)>.28&&t<LIFE-.2){stamp=0;scorch(fx,q.clone().addScaledVector(side,rnd(-.3,.3)),rnd(1.6,2.2),2.6,.8)}
          if((fireDrop+=dt)>.5&&t>.4&&t<LIFE-.3){fireDrop=0;const fl=flame(),at=q.clone().addScaledVector(side,rnd(-.9,.9)).addScaledVector(dir,-.6),s0=rnd(.7,1);fl.scale.setScalar(s0);
            fl.position.copy(at);fx(fl,1.3,(f,dt,k)=>{const s=s0*(1-k)*(1+.2*Math.sin(f.t*25));fl.scale.set(s,s*(1+.3*Math.sin(f.t*19)),s);
              if(k>.6&&Math.random()<dt*8)smoke(fx,at.clone().setY(.4),new V(0,.7,0),{size:.06,grow:2,life:.6,op:.55})})}
          // gameplay: same pulse as the shared roaming vortex
          if((acc+=dt)>EVERY){acc=0;let any=false;
            for(const g of alive())if(g.pos.distanceTo(q)<REACH){applyFX(g,DMG,C,EL.fire.css);lash(fx,q,g);any=true}
            if(any)sfx('fire')}
        },
        onEnd:pt=>settle(fx,p.m,col,flakes,crown,hexes,plume,sheaths,pt.clone().setY(0))});
      p.m.children[0].visible=p.m.children[1].visible=false;
      sfx('wind');
    });
  };

  /* 3) impact: a ribbon of ash peels off and whips round the creature, cinders spray, soot puffs off it */
  function lash(fx,q,g){
    const S=assets(),from=q.clone().setY(1.4),ph=rnd(0,TAU),n=9;
    for(let i=0;i<n;i++){const ember=i%3===0,m=new THREE.Mesh(S.flakeG[i%S.flakeG.length],ember?basic(MID,add()):ashMat(ASH_COLS[1+i%3]));
      const delay=i*.025;m.visible=false;
      fx(m,.75,(f,dt,k)=>{if(g.dead)return false;const t=f.t-delay;if(t<0){m.visible=false;return}m.visible=true;
        const gp=gpos(g),u=clamp01(t/.22);   // fly in from the column, then orbit and tighten
        const a=ph+i*TAU/n+t*14,r=.85-.45*clamp01((t-.2)/.35),orb=gp.clone().add(new V(Math.cos(a)*r,-.3+t*.9,Math.sin(a)*r));
        m.position.copy(from.clone().lerp(orb,ease(u)));
        if(t>.55)m.position.add(new V(Math.cos(a),0,Math.sin(a)).multiplyScalar((t-.55)*4));
        m.rotation.set(t*12+i,t*9,0);m.scale.setScalar(1.2*(1-clamp01((t-.55)/.2)))})}
    later(.2,()=>{if(g.dead)return;const gp=gpos(g);puff(gp,MID,{n:5,spd:2,up:.8,life:.35,size:.06,g:3});puff(gp,HOT,{n:2,spd:1.2,life:.25,size:.07});
      smoke(fx,gp.clone().add(new V(0,.3,0)),new V(rnd(-.2,.2),1,rnd(-.2,.2)),{size:.14,grow:2,life:.7,op:.7})});
  }

  /* 4) linger: the foot is snuffed out, ash snows down and settles into a smouldering heap */
  function settle(fx,host,col,flakes,crown,hexes,plume,sheaths,c){
    const S=assets();sfx('crumble');sfx('steam');lightAt(c,MID,1.6);
    host.updateMatrixWorld(true);
    for(const cr of crown){const w=cr.fl.getWorldPosition(new V());smoke(fx,w.setY(.3),new V(rnd(-.3,.3),.8,rnd(-.3,.3)),{size:.12,grow:2,life:.7,op:.7})}
    for(const h of hexes){const w=h.m.getWorldPosition(new V()),m=h.m;col.remove(m);m.position.copy(w);
      fx(m,.4,(f,dt,k)=>{m.scale.set(h.r*(1+k*2),1,h.r*(1+k*2));m.material.opacity=.3*(1-k)})}
    // every flake keeps a bit of its swirl, then flutters down
    const fall=flakes.map(f=>{const m=f.m,w=m.getWorldPosition(new V()),s=m.getWorldScale(new V()).x;
      const rad=w.clone().sub(c).setY(0),tan=new V(-rad.z,0,rad.x).normalize();
      return {f,m,w,s,v:tan.multiplyScalar(rnd(1.5,3)).addScaledVector(rad.normalize(),rnd(.3,1)),ph:rnd(0,TAU),vy:rnd(-.6,-1.2),landed:false}});
    for(const s of plume){const w=s.m.getWorldPosition(new V()),sc=s.m.getWorldScale(new V());
      col.remove(s.m);s.m.position.copy(w);s.m.scale.copy(sc);const v=new V(rnd(-.5,.5),.5,rnd(-.5,.5)).addScaledVector(new V(w.x-c.x,0,w.z-c.z).normalize(),.6),m=s.m,op=m.material.opacity;
      fx(m,1.8,(f,dt,k)=>{m.position.addScaledVector(v,dt);m.scale.multiplyScalar(1+dt*.5);m.material.opacity=op*(1-k)})}
    for(const sh of sheaths){const m=sh.m,w=m.getWorldPosition(new V()),op=m.material.opacity;col.remove(m);m.position.copy(w);
      fx(m,.6,(f,dt,k)=>{m.rotation.y+=dt*sh.spin*(1-k);m.scale.set(m.scale.x*(1+dt*.8),1-k*.6,m.scale.z*(1+dt*.8));m.material.opacity=op*(1-k)})}
    host.remove(col);
    const hold=new THREE.Group();
    fall.forEach(s=>{s.m.parent&&s.m.parent.remove(s.m);s.m.position.copy(s.w);s.m.scale.setScalar(s.s);hold.add(s.m)});
    fx(hold,2.6,(f,dt,k)=>{
      for(const s of fall){const m=s.m;
        if(!s.landed){s.v.multiplyScalar(1-dt*1.8);
          m.position.addScaledVector(s.v,dt);m.position.y+=s.vy*dt;   // drift down, swaying like snow
          m.position.x+=Math.sin(f.t*4+s.ph)*dt*.6;m.position.z+=Math.cos(f.t*3.3+s.ph)*dt*.6;
          m.rotation.x+=dt*3;m.rotation.z+=dt*2.2;
          if(s.f.cinder)m.scale.setScalar(Math.max(0,s.s*(1-f.t*.9)));   // cinders cool and go out as they fall
          if(m.position.y<=.04){s.landed=true;m.position.y=.035+Math.random()*.01;m.rotation.set(-Math.PI/2,0,rnd(0,TAU))}}
        if(!s.f.cinder&&k>.55)m.material.opacity=1-(k-.55)/.45}});
    // the ash heap: rises as ash settles, coals glow on it, a thin wisp of smoke, then it crumbles away
    const mound=new THREE.Mesh(S.moundG,new THREE.MeshLambertMaterial({color:0x5a5550,flatShading:true,transparent:true}));
    mound.position.copy(c);mound.rotation.y=rnd(0,TAU);mound.scale.setScalar(.001);
    fx(mound,3,(f,dt,k)=>{const up=ease(f.t/1.4),down=clamp01((f.t-2.2)/.8);
      mound.scale.set(.9*up*(1+down*.5),.38*up*(1-down),.9*up*(1+down*.5));mound.material.opacity=1-down*down;
      if(f.t>.6&&f.t<2.4&&Math.random()<dt*5)smoke(fx,c.clone().add(new V(rnd(-.1,.1),.35,rnd(-.1,.1))),new V(rnd(-.1,.1),.8,rnd(-.1,.1)),{size:.06,grow:2.5,life:1.1,op:.55,drag:.2})});
    for(let i=0;i<5;i++){const coal=new THREE.Mesh(S.coalG,basic(i%2?MID:DEEP,add())),a=i*TAU/5+rnd(-.3,.3),r=rnd(.15,.55);coal.scale.setScalar(.001);
      fx(coal,2.9,(f,dt,k)=>{const up=ease(f.t/1.4),down=clamp01((f.t-2.2)/.7);const y=.38*up*(1-r/.9)*(1-down)+.02;
        coal.position.set(c.x+Math.cos(a)*r*up,y,c.z+Math.sin(a)*r*up);
        coal.scale.setScalar((.6+.5*Math.max(0,Math.sin(f.t*5+i*1.7)))*up*(1-down));coal.material.opacity=1-down})}
    scorch(fx,c,3.2,3,.9);
  }
})();
