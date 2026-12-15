// Icy Hurricane (Ice + Lightning + Wind + Wind)
// Look: a hurricane whose eyewall is made of icicles. The wizard holds up the staff and a ring of six little
// icicles circles the gem, closing in and speeding up as the pressure drops, with a crackle of sparks; then the
// ring snaps down to the ground in front of the wizard (wind-up).
// There it spins up into an hourglass: two strands of icicles race round a shared helix, wide at the foot, pinched
// at the waist and flared at the top, every icicle pointing the way it flies. A lid of slate storm cloud turns
// over it, and down the open eye hangs a flickering thread of lightning with a ball of it pulsing at the waist.
// Sleet streaks round the wall, and the foot of the storm combs the grass into a spiral of rime feathers that
// trails behind it (travel).
// Every pulse, each creature inside the reach is caught in a little orbit of three icicles and a sleet flurry,
// and for the zap one icicle in the wall turns gold, breaks out and flies at the creature with the bolt riding it,
// shattering on contact (impact).
// When it runs out the whole storm freezes in place: the spin stops dead, the icicles go white and the cloud
// hangs still for a moment. A bolt drops down the eye, the frozen hourglass bursts and its icicles fly out and
// plant themselves point-up in a ring round the spot, the cloud lifts away, and the ring of icicles cracks and
// melts into the grass while the rime spiral fades (linger).
// Gameplay is unchanged from the shared engine (storm form, 1 ice, 1 lightning, 2 wind, 4 elements so x2.2):
// a speed 3.2 vortex that travels along the aim for 5.2s; every .4s it deals 7.04 damage (3.2 x 2.2), a 3s slow
// and a .3s stun to creatures within 2.5, and zaps one random creature within 4 for 8.8 more. The .4s wind-up
// plays while the vortex is already on its way, so the timing is unchanged too.
{
  const ICE=0x9fe6ff,ICE_HI=0xe8fbff,ICE_DK=0x4f9fd0,BOLT=0xffe14d,BOLT_HI=0xfffbe0,CLOUD=0x5c6878,CLOUD_HI=0x8a96a8,RIME=0xdff4ff,SLEET=0xc8e8ff;
  const PER=17,TWIST=1.5,H=3.1,MARKS=150;
  const glowMat=(c,op=.8)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const flatMat=(c,op=.9)=>basic(c,{transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide});
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const clamp01=x=>Math.min(1,Math.max(0,x));
  const UP=new V(0,1,0);

  const icicleGeo=flat(new THREE.ConeGeometry(.15,.85,5));          // points along +y
  const smallIcGeo=flat(new THREE.ConeGeometry(.09,.46,4));
  const plantGeo=flat(new THREE.ConeGeometry(.14,.8,5).translate(0,.4,0));
  const cloudGeo=flat(new THREE.DodecahedronGeometry(.55,0));
  const ballGeo=new THREE.IcosahedronGeometry(.17,0);
  const featherGeo=new THREE.PlaneGeometry(.1,.5).rotateX(-Math.PI/2);
  const waistR=s=>.5+1.25*Math.pow(2*s-1,2);                       // hourglass profile, s = 0 foot .. 1 top
  const sleeveGeo=new THREE.LatheGeometry(Array.from({length:9},(_,i)=>{const s=i/8;return new THREE.Vector2(.5+1.25*Math.pow(2*s-1,2),.15+s*H)}),9);
  const cRime=new THREE.Color(RIME),cDim=new THREE.Color(0x9fc4d8),cTmp=new THREE.Color();

  CAST['ice+lightning+wind+wind']=function(o){
    const WIND=.4,SPEED=3.2,LIFE=5.2,FREEZE=.45,LINGER=1.6,TICK=.4,R=2.5,ZR=4,M=2.2;
    const C={fire:0,ice:1,lightning:1,wind:2};
    const dir=o.dir.clone().setY(0).normalize(),staff=o.at.clone(),start=o.at.clone().setY(0),land=start.clone().addScaledVector(dir,SPEED*WIND);
    const root=new THREE.Group(),mats=[],geos=[];
    const add=(geo,mat,parent=root)=>{const m=new THREE.Mesh(geo,mat);mats.push(mat);parent.add(m);return m};
    const iceMat=()=>{const m=lam(ICE);m.emissive=new THREE.Color(ICE_DK).multiplyScalar(.6);m.transparent=true;return m};
    sfx('wind');sfx('ice');

    /* wind-up: a ring of six icicles round the gem, closing in as the pressure drops */
    const ring=[];for(let i=0;i<6;i++){const m=add(smallIcGeo,iceMat());m.visible=false;ring.push(m)}

    /* the eyewall: two strands of icicles on one hourglass helix */
    const storm=new THREE.Group();root.add(storm);storm.scale.setScalar(.01);
    const ics=[];
    for(let k=0;k<2;k++)for(let i=0;i<PER;i++){const s=i/(PER-1)+(k?.5/(PER-1):0);const m=add(icicleGeo,iceMat(),storm);
      ics.push({m,s:Math.min(1,s),k,sc:rnd(.8,1.25)*(.75+.5*Math.abs(2*s-1)),gold:0,out:false})}
    /* a faint sleeve of driven sleet that gives the hourglass its outline */
    const sleeves=[0,1].map(i=>{const m=add(sleeveGeo,flatMat(i?ICE_HI:SLEET,i?.1:.16),storm);m.scale.set(i?.9:1,1,i?.9:1);return m});
    /* cloud lid */
    const clouds=[];for(let i=0;i<9;i++){const m=add(cloudGeo,lam(i%3?CLOUD:CLOUD_HI),storm);m.material.transparent=true;
      const a=i/9*TAU;clouds.push({m,a,r:rnd(1.4,2.1),y:H+rnd(.25,.55),sq:rnd(.45,.6),sz:rnd(.9,1.35),sp:rnd(.0,.6)})}
    /* eye: lightning thread and a ball at the waist */
    const EYE=12;const eyeGeo=[0,1].map(()=>{const g=new THREE.BufferGeometry().setFromPoints(Array.from({length:EYE},()=>new V()));geos.push(g);return g});
    const eye=eyeGeo.map((g,k)=>{const m=new THREE.LineBasicMaterial({color:k?BOLT_HI:BOLT,transparent:true,depthWrite:false});mats.push(m);const l=new THREE.Line(g,m);l.frustumCulled=false;storm.add(l);return l});
    const ball=add(ballGeo,glowMat(BOLT,.85),storm),ballCore=add(ballGeo,basic(BOLT_HI),storm);ballCore.scale.setScalar(.5);

    /* rime feather spiral on the grass */
    const markMat=new THREE.MeshBasicMaterial({transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide});mats.push(markMat);
    const marks=new THREE.InstancedMesh(featherGeo,markMat,MARKS);marks.frustumCulled=false;root.add(marks);
    const mAge=new Float32Array(MARKS).fill(-1),dummy=new THREE.Object3D();let mIdx=0;
    for(let i=0;i<MARKS;i++){dummy.position.set(0,-5,0);dummy.scale.setScalar(.001);dummy.updateMatrix();marks.setMatrixAt(i,dummy.matrix);marks.setColorAt(i,cRime)}
    function feather(p,ang){const i=mIdx++%MARKS;dummy.position.set(p.x,.02+(i%7)*.002,p.z);dummy.rotation.set(0,ang,0);dummy.scale.set(rnd(.8,1.3),1,rnd(.8,1.4));
      dummy.updateMatrix();marks.setMatrixAt(i,dummy.matrix);mAge[i]=0;marks.instanceMatrix.needsUpdate=true}

    /* finale: planted ring of icicles */
    const planted=[];for(let i=0;i<14;i++){const m=add(plantGeo,iceMat());m.visible=false;planted.push({m,from:new V(),to:new V(),tilt:rnd(.25,.5),sc:rnd(.8,1.3),a:0})}

    /* short-lived lines, flying icicles and per-creature orbits (all under root, so victory cleanup takes them) */
    const flick=[],darts=[],fx=[];
    function addLine(pts,col,life){for(let k=0;k<2;k++){const g=new THREE.BufferGeometry().setFromPoints(pts.map(p=>k?p.clone().add(new V(rnd(-.05,.05),rnd(-.05,.05),rnd(-.05,.05))):p));
      const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:k?BOLT_HI:col,transparent:true,depthWrite:false}));l.frustumCulled=false;root.add(l);flick.push({l,life,max:life})}}
    function jag(a,b,n=9,j=.22){const pts=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));pts.push(p)}return pts}
    function dart(g){// one icicle in the wall turns gold and flies at the creature with the bolt
      const cand=ics.filter(c=>!c.gold&&c.s>.25&&c.s<.8);const c=cand.length?cand[Math.random()*cand.length|0]:ics[0];c.gold=.5;
      const from=new V();c.m.getWorldPosition(from);const to=gpos(g);
      const m=add(icicleGeo,basic(BOLT_HI));m.position.copy(from);m.scale.setScalar(1.2);
      const glow=add(icicleGeo,glowMat(BOLT,.7),m);glow.scale.setScalar(1.8);
      darts.push({m,from,to,t:0,max:.13});addLine(jag(from,to),BOLT,.24)}
    function orbit(g){const grp=new THREE.Group();root.add(grp);const ms=[];
      for(let j=0;j<3;j++){const m=add(smallIcGeo,iceMat(),grp);ms.push(m)}
      fx.push({g,grp,ms,t:0,max:.6,r:g.r+.35,ph:rnd(0,TAU)});puff(gpos(g),SLEET,{n:6,spd:1.8,life:.35,size:.06})}

    /* the driver: keeps the turn waiting like the shared engine's twister, and does the damage ticks */
    let acc=0;const pos=start.clone(),cpos=land.clone();
    const drv=proj({pos:start.clone().setY(.9),dir,speed:SPEED,size:.01,color:ICE,life:LIFE,noHit:1,
      update:(p,dt)=>{p.m.visible=false;
        pos.copy(p.m.position).setY(0);acc+=dt;
        if(acc>TICK){acc=0;
          for(const g of alive())if(g.pos.distanceTo(pos)<R){applyFX(g,3.2*M,C,'#8fe3ff');orbit(g)}
          const ts=alive().filter(g=>g.pos.distanceTo(pos)<ZR);
          if(ts.length){const g=ts[Math.random()*ts.length|0];dart(g);applyFX(g,4*M,C,'#ffe14d');lightAt(g.pos,BOLT,3);sfx('zap')}}}});

    let t=0,landed=false,frozen=-1,burst2=false,ended=-1,spin=0,eyeAcc=0,markAcc=0,wspd=0;const tan=new V();
    area({pos:new V(),life:LIFE+FREEZE+LINGER,r:0,every:1e9,obj:root,onUpdate:(a,dt)=>{t+=dt;
      if(!drv.done)pos.copy(drv.m.position).setY(0);
      else if(ended<0){ended=t;frozen=t;sfx('ice');lightAt(cpos,ICE_HI,4)}
      if(landed&&ended<0)cpos.lerp(pos,Math.min(1,dt*8));

      /* wind-up ring round the gem */
      ring.forEach((m,i)=>{if(t>=WIND){m.visible=false;return}m.visible=true;
        const wk=t/WIND,an=t*(8+22*wk)+i*TAU/6;
        if(wk<.75){const r=.75-.4*ease(wk/.75);m.position.set(staff.x+Math.cos(an)*r,staff.y+1.35+.1*Math.sin(an*2),staff.z+Math.sin(an)*r);
          tan.set(-Math.sin(an),0,Math.cos(an));m.quaternion.setFromUnitVectors(UP,tan);m.scale.setScalar(.6+.6*ease(wk/.75))}
        else{const k=(wk-.75)/.25,tg=land.clone().add(new V(Math.cos(i*TAU/6)*.6,.2,Math.sin(i*TAU/6)*.6));const top=staff.clone().setY(staff.y+1.35);m.position.copy(top).lerp(tg,k*k);
          m.quaternion.setFromUnitVectors(UP,tg.clone().sub(top).normalize())}
        if(Math.random()<dt*14)puff(m.position,i%2?BOLT:ICE_HI,{n:1,spd:.9,life:.2,size:.05})});
      if(t<WIND*.75&&Math.random()<dt*10){const c=staff.clone().setY(staff.y+1.35),a2=rnd(0,TAU);addLine(jag(c,c.clone().add(new V(Math.cos(a2)*.6,rnd(-.2,.2),Math.sin(a2)*.6)),4,.1),BOLT,.08)}
      if(!landed&&t>=WIND){landed=true;sfx('wind');sfx('ice');B.shake=Math.max(B.shake,.18);lightAt(land,ICE,4);
        puff(land.clone().setY(.2),SLEET,{n:14,spd:4,up:.3,life:.45,size:.07})}

      /* the storm body */
      const isFrozen=frozen>=0;
      const grow=landed?ease((t-WIND)/.4):0;
      wspd=isFrozen?0:(4.2);spin+=dt*wspd;
      if(!burst2){storm.visible=landed;storm.position.set(cpos.x,0,cpos.z);
        storm.scale.set(grow,grow*(1+.04*Math.sin(t*9)),grow)}
      const fk=isFrozen?clamp01((t-frozen)/.15):0;
      for(const c of ics){if(c.out)continue;
        const th=spin*(1+.35*(1-Math.abs(2*c.s-1)))+c.s*TAU*TWIST+(c.k?Math.PI:0);   // waist spins faster
        const r=waistR(c.s)*(1+.05*Math.sin(t*6+c.s*9)),y=.15+c.s*H;
        c.m.position.set(Math.cos(th)*r,y,Math.sin(th)*r);
        tan.set(-Math.sin(th)*r,H/(TWIST*TAU),Math.cos(th)*r).normalize();c.m.quaternion.setFromUnitVectors(UP,tan);
        c.m.scale.set(c.sc,c.sc*1.15,c.sc);
        if(c.gold>0)c.gold-=dt;
        const em=c.m.material.emissive;
        if(c.gold>0){em.setHex(BOLT).multiplyScalar(.9);c.m.material.color.setHex(BOLT_HI)}
        else{c.m.material.color.setHex(ICE);em.setHex(ICE_DK).multiplyScalar(.6);if(fk>0){em.lerp(new THREE.Color(ICE_HI),fk);c.m.material.color.lerp(new THREE.Color(0xffffff),fk)}}}
      sleeves.forEach((m,i)=>{m.rotation.y=spin*(i?-1.3:1);m.material.opacity=(i?.1:.16)*(1-fk*.2);m.visible=!burst2});
      for(const cl of clouds){const a2=cl.a+spin*.45;cl.m.position.set(Math.cos(a2)*cl.r,cl.y+Math.sin(t*1.7+cl.a)*.06,Math.sin(a2)*cl.r);
        cl.m.scale.set(cl.sz*1.2,cl.sz*cl.sq,cl.sz);cl.m.rotation.y=-a2;cl.m.material.opacity=1;
        if(fk>0)cl.m.material.emissive=new THREE.Color(0x6c8aa8).multiplyScalar(fk)}
      // eye: lightning thread down the middle and the ball at the waist
      eyeAcc+=dt;if(eyeAcc>.05&&!isFrozen){eyeAcc=0;eyeGeo.forEach(g=>{const P3=g.attributes.position;
        for(let i=0;i<EYE;i++){const s=i/(EYE-1),j=i&&i<EYE-1?.16:0;P3.setXYZ(i,rnd(-j,j),H+.25-s*(H+.2),rnd(-j,j))}P3.needsUpdate=true})}
      eye.forEach(l=>{l.visible=landed&&grow>.6&&!isFrozen&&Math.random()>.15});
      ball.position.set(0,.15+.5*H,0);ballCore.position.copy(ball.position);
      ball.scale.setScalar(1+.35*Math.sin(t*23)+.2*Math.random());ball.visible=ballCore.visible=landed&&!isFrozen;
      // sleet streaks and the rime spiral
      if(landed&&!isFrozen&&grow>.5){
        if(Math.random()<dt*30){const s=rnd(0,1),th=spin+rnd(0,TAU),r=waistR(s)+rnd(-.1,.25);
          const p=new V(cpos.x+Math.cos(th)*r,.15+s*H,cpos.z+Math.sin(th)*r);puff(p,Math.random()<.85?SLEET:BOLT,{n:1,spd:.6,life:.3,size:.05})}
        markAcc+=dt;if(markAcc>.045){markAcc=0;for(let k=0;k<2;k++){const th=spin+k*Math.PI,r=waistR(0)*.95;
          feather(new V(cpos.x+Math.cos(th)*r,0,cpos.z+Math.sin(th)*r),-th)}}}

      /* finale: frozen pause, bolt down the eye, burst into a planted ring */
      if(isFrozen&&!burst2&&t-frozen>=FREEZE){burst2=true;const c=cpos.clone();
        sfx('zap');sfx('boom');sfx('ice');B.shake=Math.max(B.shake,.35);lightAt(c,BOLT_HI,7);
        addLine(jag(c.clone().setY(H+.6),c.clone().setY(.05),12,.25),BOLT,.4);addLine(jag(c.clone().setY(H+.6),c.clone().setY(.05),12,.3),BOLT,.3);
        burst(c.clone().setY(1.4),ICE_HI,24,6,.12);burst(c.clone().setY(.5),BOLT,10,5,.08);
        for(const ic of ics){ic.out=true;ic.m.visible=false;const w=new V();ic.m.getWorldPosition(w);puff(w,ICE_HI,{n:1,spd:3,life:.4,size:.07})}
        eye.forEach(l=>l.visible=false);ball.visible=ballCore.visible=false;
        planted.forEach((pl,i)=>{const an=i/planted.length*TAU+rnd(-.12,.12),rr=rnd(1.7,2.4);pl.from.set(c.x,rnd(.8,2.6),c.z);pl.to.set(c.x+Math.cos(an)*rr,0,c.z+Math.sin(an)*rr);pl.a=an;pl.m.visible=true})}
      if(burst2){const k=t-frozen-FREEZE;
        storm.position.y=k*1.4;clouds.forEach(cl=>{cl.m.material.opacity=clamp01(1-k/.9);cl.r+=dt*.8});
        if(k>.9)storm.visible=false;
        planted.forEach(pl=>{const f=clamp01(k/.22);
          pl.m.position.copy(pl.from).lerp(pl.to,f);pl.m.position.y=pl.from.y*(1-f)+Math.sin(f*Math.PI)*.6;
          const out=new V(Math.cos(pl.a),0,Math.sin(pl.a));
          pl.m.quaternion.setFromUnitVectors(UP,f<1?out.clone().add(new V(0,.35-1.2*f,0)).normalize():UP.clone().addScaledVector(out,pl.tilt).normalize());
          if(f>=1&&!pl.landedFx){pl.landedFx=true;puff(pl.to.clone().setY(.1),SLEET,{n:4,spd:1.5,life:.3,size:.05})}
          const melt=clamp01((k-.9)/(LINGER-.7));
          pl.m.scale.set(pl.sc*(1-.6*melt),pl.sc*(1-melt*.97)+.001,pl.sc*(1-.6*melt));pl.m.material.opacity=1-melt*melt;
          if(melt>0&&melt<1&&Math.random()<dt*3)puff(pl.to.clone().setY(.15),RIME,{n:1,spd:.4,up:.8,life:.35,size:.05})})}

      /* rime feathers: bright when fresh, dimming; fade at the end */
      let any=false;for(let i=0;i<MARKS;i++){if(mAge[i]<0)continue;any=true;mAge[i]+=dt;cTmp.copy(cRime).lerp(cDim,clamp01(mAge[i]/1.4));marks.setColorAt(i,cTmp)}
      if(any&&marks.instanceColor)marks.instanceColor.needsUpdate=true;
      markMat.opacity=.85*clamp01((a.life-t)/1);

      /* bolts, darts and orbits */
      for(let i=flick.length-1;i>=0;i--){const f=flick[i];f.life-=dt;f.l.material.opacity=Math.max(0,f.life/f.max);
        if(f.life<=0){root.remove(f.l);f.l.geometry.dispose();f.l.material.dispose();flick.splice(i,1)}}
      for(let i=darts.length-1;i>=0;i--){const d=darts[i];d.t+=dt;const k=clamp01(d.t/d.max);d.m.position.copy(d.from).lerp(d.to,k);
        d.m.quaternion.setFromUnitVectors(UP,d.to.clone().sub(d.from).normalize());
        if(k>=1){root.remove(d.m);burst(d.to,ICE_HI,10,4,.08);puff(d.to,BOLT,{n:5,spd:2.5,life:.25,size:.06});darts.splice(i,1)}}
      for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;const k=f.t/f.max,h=(f.g.hy||.7);f.grp.position.set(f.g.pos.x,0,f.g.pos.z);
        f.ms.forEach((m,j)=>{const an=f.ph+t*11+j*TAU/3,r=f.r*(1-.3*k);m.position.set(Math.cos(an)*r,h+.15*Math.sin(an*2),Math.sin(an)*r);
          tan.set(-Math.sin(an),0,Math.cos(an));m.quaternion.setFromUnitVectors(UP,tan);m.scale.setScalar(1.2*Math.sin(Math.min(1,k)*Math.PI)+.01)});
        if(Math.random()<dt*14)puff(f.grp.position.clone().setY(h+rnd(-.2,.3)),SLEET,{n:1,spd:.8,life:.25,size:.05});
        if(k>=1){root.remove(f.grp);fx.splice(i,1)}}

      if(a.t>=a.life){for(const f of flick){f.l.geometry.dispose();f.l.material.dispose()}flick.length=0;
        for(const m of mats)m.dispose();for(const g of geos)g.dispose();marks.dispose()}
    }});
  };
}
