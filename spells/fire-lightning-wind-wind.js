// Blazing Tempest (Fire + Lightning + Wind + Wind)
// Look: not one funnel but a carousel of three fire devils. The wizard spins the staff and three flame motes
// whirl round its gem, trailing sparks (wind-up). They dive down in front of the wizard and each one roars up
// into a slim, twisted column of flame with tongues of fire climbing round it. The three devils waltz round a
// shared eye, each also spinning on its own axis, while a jagged triangle of lightning is strung between their
// tips and turns with them. Two pale gust bands (one per Wind) sweep a ring of embers round them at the edge of
// their reach. Wherever a devil dances it brands the grass, so the walking carousel leaves a braid of three
// interlaced scorch loops behind it that glows orange and cools to soot (travel).
// Every pulse, each creature inside the reach gets a collar of flame tongues licking up round it, and the
// devil nearest the zapped creature leans out and whips a bolt from its tip onto it (impact).
// When it runs out, the devils spiral into the eye and climb into one tall pillar of fire. A crown of lightning
// bursts out of its top and arcs down to the ground, the pillar thins away, embers rain back down, and the
// braided scorch trail smoulders with a few last flickers before it fades (linger).
// Gameplay is unchanged from the shared engine (storm form, 1 fire, 1 lightning, 2 wind, 4 elements so x2.2):
// a speed 3.2 vortex that travels along the aim for 5.2s; every .4s it deals 7.04 damage (3.2 x 2.2), a 2.5s
// burn and a .3s stun to creatures within 2.5, and zaps one random creature within 4 for 8.8 more. The .4s
// wind-up plays while the vortex is already on its way, so the timing is unchanged too.
{
  const FIRE=0xff7a1c,FIRE_HI=0xffd24a,EMBER=0xffa63a,BOLT=0xffe14d,BOLT_HI=0xfffbe0,GUST=0xe2fff0,SOOT=0x2a201a,HOT=0xff8a2a;
  const ORB=1.45,NDEV=3,MARKS=170;
  const glowMat=(c,op=.8)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const flatMat=(c,op=.9)=>basic(c,{transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide});
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const clamp01=x=>Math.min(1,Math.max(0,x));

  // A twisted, open column of flame: dark red at the foot, orange, then yellow at the tip.
  function columnGeo(r0,r1,h,twist,cLow,cMid,cTop){
    const g=new THREE.CylinderGeometry(r1,r0,h,6,5,true).translate(0,h/2,0).toNonIndexed();
    const p=g.attributes.position,col=[],a=new THREE.Color(cLow),b=new THREE.Color(cMid),c=new THREE.Color(cTop);
    for(let i=0;i<p.count;i++){const y=p.getY(i),k=y/h,th=k*twist,x=p.getX(i),z=p.getZ(i);
      p.setXYZ(i,x*Math.cos(th)-z*Math.sin(th),y,x*Math.sin(th)+z*Math.cos(th));
      const cc=k<.5?a.clone().lerp(b,k*2):b.clone().lerp(c,(k-.5)*2);col.push(cc.r,cc.g,cc.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}
  const outerGeo=columnGeo(.44,.16,2.5,2.2,0x9a1c08,FIRE,FIRE_HI);
  const innerGeo=columnGeo(.22,.06,2.2,-2.6,0xff5a10,FIRE_HI,0xfff2b0);
  const pillarGeo=columnGeo(1.05,.5,1,3.2,0x9a1c08,FIRE,0xfff2b0);
  const tongueGeo=flat(new THREE.ConeGeometry(.14,.56,4));
  const moteGeo=new THREE.IcosahedronGeometry(.12,0),emberGeo=new THREE.OctahedronGeometry(.06,0);
  const bandGeo=new THREE.TorusGeometry(2.45,.045,3,18,1.5).rotateX(Math.PI/2);
  const markGeo=new THREE.CircleGeometry(.19,6).rotateX(-Math.PI/2);
  const cHot=new THREE.Color(HOT),cSoot=new THREE.Color(SOOT),cTmp=new THREE.Color();

  CAST['fire+lightning+wind+wind']=function(o){
    const WIND=.4,SPEED=3.2,LIFE=5.2,END=1.0,LINGER=1.5,TICK=.4,R=2.5,ZR=4,M=2.2;
    const C={fire:1,ice:0,lightning:1,wind:2};
    const dir=o.dir.clone().setY(0).normalize(),staff=o.at.clone(),start=o.at.clone().setY(0),land=start.clone().addScaledVector(dir,SPEED*WIND);
    const root=new THREE.Group(),mats=[],geos=[];
    const add=(geo,mat,parent=root)=>{const m=new THREE.Mesh(geo,mat);mats.push(mat);parent.add(m);return m};
    sfx('wind');sfx('fire');

    /* wind-up: three flame motes whirl round the staff gem */
    const motes=[0,1,2].map(i=>add(moteGeo,flatMat(i===1?FIRE_HI:FIRE,0)));

    /* the three fire devils */
    const vcol=op=>{const m=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide});mats.push(m);return m};
    const devils=[];
    for(let i=0;i<NDEV;i++){
      const grp=new THREE.Group();root.add(grp);const body=new THREE.Group();grp.add(body);
      const outer=new THREE.Mesh(outerGeo,vcol(.85));body.add(outer);
      const inner=new THREE.Mesh(innerGeo,vcol(.95));body.add(inner);
      const tongues=[];for(let j=0;j<4;j++)tongues.push({m:add(tongueGeo,flatMat(j%2?FIRE_HI:EMBER,.9),body),s:j/4,ph:rnd(0,TAU)});
      grp.scale.setScalar(.01);
      devils.push({grp,body,outer,inner,tongues,ph:i/NDEV*TAU,wob:rnd(0,TAU),lean:0,leanT:0,leanDir:new V(1,0,0),mark:0,top:new V()})}

    /* the lightning triangle strung between their tips */
    const TRI=19;
    const triGeo=[0,1].map(()=>{const g=new THREE.BufferGeometry().setFromPoints(Array.from({length:TRI},()=>new V()));geos.push(g);return g});
    const tri=triGeo.map((g,k)=>{const m=new THREE.LineBasicMaterial({color:k?BOLT_HI:BOLT,transparent:true,depthWrite:false});mats.push(m);const l=new THREE.Line(g,m);l.frustumCulled=false;l.visible=false;root.add(l);return l});

    /* gust bands sweeping a ring of embers at the edge of the reach */
    const bands=[0,1].map(i=>{const m=add(bandGeo,glowMat(GUST,0));m.position.y=i?1.05:.35;m.rotation.y=i*Math.PI;return m});
    const embers=[];for(let i=0;i<20;i++){const m=add(emberGeo,flatMat(i%3?EMBER:FIRE_HI,0));embers.push({m,a:rnd(0,TAU),r:rnd(2.1,2.6),y:rnd(.15,1.4),sp:rnd(3.2,4.6),ph:rnd(0,TAU)})}

    /* braided scorch trail: one instanced mesh, colours cool from orange to soot */
    const markMat=new THREE.MeshBasicMaterial({transparent:true,opacity:.8,depthWrite:false});mats.push(markMat);
    const marks=new THREE.InstancedMesh(markGeo,markMat,MARKS);marks.frustumCulled=false;root.add(marks);
    const mAge=new Float32Array(MARKS).fill(-1),dummy=new THREE.Object3D();let mIdx=0;
    for(let i=0;i<MARKS;i++){dummy.position.set(0,-5,0);dummy.scale.setScalar(.001);dummy.updateMatrix();marks.setMatrixAt(i,dummy.matrix);marks.setColorAt(i,cSoot)}
    function brand(p){const i=mIdx++%MARKS;dummy.position.set(p.x,.02+(i%7)*.002,p.z);dummy.rotation.set(0,rnd(0,TAU),0);dummy.scale.set(rnd(.8,1.25),1,rnd(.8,1.25));
      dummy.updateMatrix();marks.setMatrixAt(i,dummy.matrix);mAge[i]=0;marks.instanceMatrix.needsUpdate=true}

    /* finale: pillar of fire and a crown of lightning */
    const pillar=new THREE.Mesh(pillarGeo,vcol(0));pillar.visible=false;root.add(pillar);

    /* short-lived lines and per-creature flame collars */
    const flick=[],fx=[];
    function addLine(pts,col,life){for(let k=0;k<2;k++){const g=new THREE.BufferGeometry().setFromPoints(pts.map(p=>k?p.clone().add(new V(rnd(-.05,.05),rnd(-.05,.05),rnd(-.05,.05))):p));
      const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:k?BOLT_HI:col,transparent:true,depthWrite:false}));l.frustumCulled=false;scene.add(l);flick.push({l,life,max:life})}}
    function whip(from,to){const pts=[],n=10,mid=from.clone().lerp(to,.5).add(new V(0,.5,0));
      for(let i=0;i<=n;i++){const s=i/n,a=from.clone().lerp(mid,s),b=mid.clone().lerp(to,s),p=a.lerp(b,s);if(i&&i<n)p.add(new V(rnd(-.22,.22),rnd(-.22,.22),rnd(-.22,.22)));pts.push(p)}
      addLine(pts,BOLT,.24);puff(to,BOLT,{n:8,spd:3,life:.3,size:.08})}
    function collar(g){const grp=new THREE.Group();root.add(grp);const ts=[];
      for(let j=0;j<6;j++){const m=add(tongueGeo,flatMat(j%2?FIRE_HI:FIRE,.95),grp);ts.push(m)}
      fx.push({g,grp,ts,t:0,max:.55,r:g.r+.3,ph:rnd(0,TAU)});puff(gpos(g),EMBER,{n:4,spd:1.5,up:1,life:.35,size:.07})}

    /* the driver: keeps the turn waiting like the shared engine's twister, and does the damage ticks */
    let acc=0;const pos=start.clone(),cpos=land.clone();
    const drv=proj({pos:start.clone().setY(.9),dir,speed:SPEED,size:.01,color:FIRE,life:LIFE,noHit:1,
      update:(p,dt)=>{p.m.visible=false;
        pos.copy(p.m.position).setY(0);acc+=dt;
        if(acc>TICK){acc=0;
          for(const g of alive())if(g.pos.distanceTo(pos)<R){applyFX(g,3.2*M,C,'#ff9a3a');collar(g)}
          const ts=alive().filter(g=>g.pos.distanceTo(pos)<ZR);
          if(ts.length){const g=ts[Math.random()*ts.length|0];
            let best=devils[0],bd=1e9;for(const d of devils){const dd=d.top.distanceTo(gpos(g));if(dd<bd){bd=dd;best=d}}
            best.leanT=.32;best.leanDir.copy(g.pos).sub(best.grp.position).setY(0).normalize();
            whip(best.top.clone(),gpos(g));applyFX(g,4*M,C,'#ffe14d');lightAt(g.pos,BOLT,3);sfx('zap')}}}});

    let t=0,landed=false,merged=false,ended=-1,spin=0,triAcc=0,markAcc=0;const crownAt=new V();
    area({pos:new V(),life:LIFE+END+LINGER,r:0,every:1e9,obj:root,onUpdate:(a,dt)=>{t+=dt;
      if(!drv.done)pos.copy(drv.m.position).setY(0);
      else if(ended<0)ended=t;
      const e=ended<0?0:clamp01((t-ended)/END);
      if(landed)cpos.lerp(pos,Math.min(1,dt*8));

      /* wind-up: motes whirl round the gem, then dive to the landing point */
      motes.forEach((m,i)=>{if(t>=WIND){m.visible=false;return}
        const wk=t/WIND,an=t*16+i*TAU/3,r=.22+.25*ease(wk/.7);
        if(wk<.7){m.position.set(staff.x+Math.cos(an)*r,staff.y+.15+Math.sin(t*9+i)*.08,staff.z+Math.sin(an)*r);m.scale.setScalar(.5+ease(wk/.7))}
        else{const k=(wk-.7)/.3,tgt=land.clone().add(new V(Math.cos(i*TAU/3)*ORB,.1,Math.sin(i*TAU/3)*ORB));m.position.copy(staff).lerp(tgt,k*k)}
        m.material.opacity=.95;if(Math.random()<dt*25)puff(m.position,i?EMBER:BOLT,{n:1,spd:1.2,life:.2,size:.05})});
      if(!landed&&t>=WIND){landed=true;sfx('fire');sfx('boom');B.shake=Math.max(B.shake,.22);lightAt(land,FIRE,5);
        burst(land.clone().setY(.3),FIRE,16,5,.12);puff(land.clone().setY(.2),GUST,{n:10,spd:4,up:.2,life:.45,size:.08})}

      /* the carousel */
      const grow=landed?ease((t-WIND)/.35):0,inward=ended<0?0:ease(e/.5),live=landed&&!merged;
      spin+=dt*(3.3+inward*9);
      for(let i=0;i<NDEV;i++){const d=devils[i];
        const r=ORB*(1+.2*Math.sin(t*2.1+d.wob))*(1-inward),an=spin+d.ph;
        d.grp.position.set(cpos.x+Math.cos(an)*r,0,cpos.z+Math.sin(an)*r);
        d.grp.scale.set(grow*(1-.4*inward),grow*(1+.6*inward)*(1+.06*Math.sin(t*23+i)),grow*(1-.4*inward));d.grp.visible=live;
        d.body.rotation.y+=dt*(13+i);d.inner.rotation.y-=dt*7;
        if(d.leanT>0)d.leanT-=dt;const lk=d.leanT>0?Math.sin((1-d.leanT/.32)*Math.PI):0;
        const ax=new V(d.leanDir.z,0,-d.leanDir.x);d.grp.quaternion.setFromAxisAngle(ax,.55*lk);
        d.top.set(0,2.45,0).applyQuaternion(d.grp.quaternion).multiply(d.grp.scale).add(d.grp.position);
        d.tongues.forEach(tg=>{tg.s=(tg.s+dt*1.3)%1;const ta=tg.ph+t*9+tg.s*5,tr=.38-.2*tg.s;
          tg.m.position.set(Math.cos(ta)*tr,.1+tg.s*2.25,Math.sin(ta)*tr);tg.m.scale.setScalar(1.1-.8*tg.s);tg.m.rotation.set(Math.sin(ta)*.4,ta,Math.cos(ta)*.4)});
        if(live&&grow>.5&&Math.random()<dt*10)puff(d.top,i%2?EMBER:FIRE_HI,{n:1,spd:.8,up:1.4,life:.4,size:.06});
        if(live&&grow>.6&&ended<0){d.mark+=dt;if(d.mark>.09){d.mark=0;brand(d.grp.position)}}}

      /* lightning triangle between the tips */
      triAcc+=dt;if(live&&grow>.7&&triAcc>.05){triAcc=0;
        triGeo.forEach((g,k)=>{const P3=g.attributes.position;let n=0;
          for(let s=0;s<NDEV;s++){const A=devils[s].top,Bp=devils[(s+1)%NDEV].top;
            for(let j=0;j<6;j++){const f=j/6,p=A.clone().lerp(Bp,f);if(j)p.add(new V(rnd(-.16,.16),rnd(-.2,.12),rnd(-.16,.16)));P3.setXYZ(n++,p.x,p.y,p.z)}}
          P3.setXYZ(n,devils[0].top.x,devils[0].top.y,devils[0].top.z);P3.needsUpdate=true})}
      tri.forEach(l=>{l.visible=live&&grow>.7&&Math.random()>.12});

      /* gust bands and embers */
      bands.forEach((m,i)=>{m.position.x=cpos.x;m.position.z=cpos.z;m.rotation.y-=dt*(i?7:9);m.material.opacity=live?.45*grow*(.7+.3*Math.sin(t*8+i)):0;
        const s=1-inward*.8;m.scale.set(s,1,s)});
      for(const em of embers){em.a-=dt*em.sp*(1+inward*2);const r=em.r*(1-inward*.8);
        em.m.position.set(cpos.x+Math.cos(em.a)*r,em.y+Math.sin(t*4+em.ph)*.15+inward*1.2,cpos.z+Math.sin(em.a)*r);em.m.rotation.y+=dt*10;em.m.material.opacity=live?grow*.95:0}
      if(live&&grow>.9&&Math.random()<dt*18){const a2=rnd(0,TAU),r=rnd(2,2.6);puff(cpos.clone().add(new V(Math.cos(a2)*r,rnd(.2,1),Math.sin(a2)*r)),GUST,{n:1,spd:.9,life:.3,size:.05})}

      /* merge into a pillar of fire with a crown of lightning */
      if(ended>=0&&!merged&&e>=.5){merged=true;const c=cpos.clone();sfx('boom');sfx('zap');sfx('fire');B.shake=Math.max(B.shake,.35);lightAt(c,FIRE_HI,7);
        pillar.visible=true;pillar.position.set(c.x,0,c.z);crownAt.set(c.x,4.4,c.z);
        burst(c.clone().setY(.5),FIRE,20,6,.13);
        for(let i=0;i<7;i++){const an=i/7*TAU+rnd(-.2,.2),pts=[];
          for(let j=0;j<=10;j++){const s=j/10,rr=s*(R+.3),h=4.4+Math.sin(s*Math.PI)*.9-s*4.35;pts.push(new V(c.x+Math.cos(an)*rr+(j?rnd(-.18,.18):0),Math.max(.05,h),c.z+Math.sin(an)*rr+(j?rnd(-.18,.18):0)))}
          addLine(pts,BOLT,.45)}}
      if(merged){const k=(t-ended-END*.5)/.9;
        if(k<1){const up=ease(k/.35);pillar.scale.set((1-.8*ease(k))*(1+.15*Math.sin(t*40)),.3+4.1*up,(1-.8*ease(k))*(1+.15*Math.sin(t*40)));pillar.rotation.y+=dt*10;pillar.material.opacity=.9*(1-k*k);
          if(Math.random()<dt*40)puff(pillar.position.clone().setY(rnd(.5,4.2)),Math.random()<.5?FIRE_HI:EMBER,{n:1,spd:1.4,up:.5,life:.45,size:.08});
          if(k>.2&&Math.random()<dt*14){const a2=rnd(0,TAU),rr=rnd(.3,R);puff(new V(crownAt.x+Math.cos(a2)*rr,rnd(2.5,4),crownAt.z+Math.sin(a2)*rr),EMBER,{n:1,spd:.2,g:3,life:.8,size:.07})}}
        else pillar.visible=false}

      /* scorch braid: hot orange cooling to soot, fades at the very end */
      let anyMark=false;for(let i=0;i<MARKS;i++){if(mAge[i]<0)continue;anyMark=true;mAge[i]+=dt;cTmp.copy(cHot).lerp(cSoot,clamp01(mAge[i]/1.1));marks.setColorAt(i,cTmp)}
      if(anyMark&&marks.instanceColor)marks.instanceColor.needsUpdate=true;
      const fade=clamp01((a.life-t)/.9);markMat.opacity=.8*fade;
      if(ended>=0&&Math.random()<dt*12*fade){let i=Math.random()*MARKS|0;if(mAge[i]>=0){marks.getMatrixAt(i,dummy.matrix);const q=new V().setFromMatrixPosition(dummy.matrix);
        puff(q.setY(.12),Math.random()<.6?EMBER:FIRE,{n:1,spd:.5,up:1.6,life:.4,size:.06})}}

      /* short-lived lines */
      for(let i=flick.length-1;i>=0;i--){const f=flick[i];f.life-=dt;f.l.material.opacity=Math.max(0,f.life/f.max);
        if(f.life<=0){scene.remove(f.l);f.l.geometry.dispose();f.l.material.dispose();flick.splice(i,1)}}

      /* flame collars licking up round each hit creature */
      for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;const k=f.t/f.max;f.grp.position.set(f.g.pos.x,0,f.g.pos.z);
        f.ts.forEach((m,j)=>{const an=f.ph+t*6+j*TAU/6,r=f.r*(1-.25*k);m.position.set(Math.cos(an)*r,.15+k*(f.g.hy||.7)*1.1+.1*Math.sin(j*2+t*20),Math.sin(an)*r);
          m.scale.set(1,1.4*Math.sin(Math.min(1,k)*Math.PI)+.01,1);m.rotation.set(-Math.sin(an)*.35,0,Math.cos(an)*.35);m.material.opacity=.95*(1-k*k)});
        if(k>=1){f.grp.visible=false;fx.splice(i,1)}}

      if(a.t>=a.life){for(const f of flick){scene.remove(f.l);f.l.geometry.dispose();f.l.material.dispose()}flick.length=0;
        for(const m of mats)m.dispose();for(const g of geos)g.dispose();marks.dispose()}
    }});
  };
}
