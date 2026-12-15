// Eye of the Sky (Wind + Wind + Wind + Wind)
// Look: the sky itself opens an eye and stares down. Every other wind spell is a funnel or a disc that spins
// UP off the ground; this one is a downdraft that presses DOWN from a cloud, and the wind is the sky's gaze.
// Wind-up: four pale gust streams (one per Wind) corkscrew up off the staff, and a bank of flat-shaded cloud
// puffs gathers out of nowhere above the spot in front of the wizard, with its lids shut in a thin line.
// Then the eye snaps open with a gust: an almond of cloud lids around a pale sky-white eyeball, with a blue
// iris of swirling cloud spokes, a mint rim and a dark pupil with a glint. A downburst ring drops to the ground.
// Travel: the eye drifts along the aim, always facing the wizard, and its pupil follows the nearest creature.
// Under it hangs a faint cone of falling air: streamlines rain down out of the pupil and spread out, and
// at the foot rings of wind burst outward across the grass (a downburst, not a twister). The pressure
// flattens the grass into a live crop-circle at its foot, and every other pulse it leaves a pressed
// crop-circle glyph behind (ring, inner circle, centre, three satellite dots), so it leaves a trail of them.
// It blinks once on the way.
// Impact: the eye glances at each creature it catches: a thin shaft of light drops from the pupil onto it,
// two pressure rings press down over it from above and squash flat at its feet, and grass dust spits out.
// Finale: the eye squeezes shut, which lets go one last big downburst (a wide outflow ring, a dust ring and a
// pressed crop-circle seal at the spot), then the clouds drift apart and fade and the glyphs fade out.
// Gameplay is unchanged from the shared engine (storm form, 4 wind): a speed 3.2 vortex that travels along the
// aim for 5.2s and every .4s deals 7.04 damage (3.2 x 2.2) to creatures within 3.1. A .45s wind-up comes
// first and the life is lengthened by the same .45s, so it still travels the same distance.
{
  const MINT=0x9cffb0,PALE=0xe2fff0,SKYW=0xeef7ff,IRIS_D=0x245f9a,IRIS=0x4f9ad0,IRIS_L=0xa9dcff,PUPIL=0x0b1830;
  const CLOUD=0xf4f8fc,CLOUD_G=0xb9c6d4,STRAW=0xe4eca0,STRAW_D=0xb8cf6e;
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const clamp01=x=>Math.min(1,Math.max(0,x));
  const EYE_Y=3.9,HW=1.55,HH=.72,ES=.72; // eye height, almond half-width and half-height

  // sclera: an almond (two parabolas), unit half-height so it can be squashed to blink
  const scleraGeo=(()=>{const s=new THREE.Shape(),N=14;
    for(let i=0;i<=N;i++){const x=-HW+i/N*2*HW,y=1-(x/HW)*(x/HW);i?s.lineTo(x,y):s.moveTo(x,y)}
    for(let i=N-1;i>0;i--){const x=-HW+i/N*2*HW,y=-(1-(x/HW)*(x/HW));s.lineTo(x,y)}
    return new THREE.ShapeGeometry(s)})();
  // iris: rings x spokes, one colour per triangle, light cloud spokes swirling round a dark core, mint rim
  const irisGeo=(()=>{const pos=[],col=[],c=new THREE.Color(),tmp=new THREE.Color(),NR=3,NS=18,RAD=.62;
    const rr=[0,.42,.75,.9,1];
    const shade=(i,j)=>{if(i===3)return c.setHex(MINT);
      c.setHex(i===0?IRIS_D:i===1?IRIS:IRIS);if((j+i)%3===0)c.lerp(tmp.setHex(IRIS_L),.75);else if(i===2)c.lerp(tmp.setHex(IRIS_L),.25);return c};
    for(let i=0;i<=NR;i++)for(let j=0;j<NS;j++){
      const tw=i*.35,a0=j/NS*TAU+tw,a1=(j+1)/NS*TAU+tw,b0=j/NS*TAU+tw+.35,b1=(j+1)/NS*TAU+tw+.35,r0=rr[i]*RAD,r1=rr[i+1]*RAD;
      const P=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];const p00=P(a0,r0),p01=P(a1,r0),p10=P(b0,r1),p11=P(b1,r1);
      const cc=shade(i,j).clone(),tri=pts=>{for(const p of pts){pos.push(p[0],p[1],0);col.push(cc.r,cc.g,cc.b)}};
      tri([p00,p10,p11]);if(i)tri([p00,p11,p01])}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g})();
  const pupilGeo=new THREE.CircleGeometry(.25,10),glintGeo=new THREE.CircleGeometry(.075,4);
  const puffGeo=flat(new THREE.IcosahedronGeometry(1,0));
  const coneGeo=new THREE.CylinderGeometry(.18,1,1,16,1,true).translate(0,-.5,0);
  const streakGeo=new THREE.BoxGeometry(.045,.6,.045);
  const ringGeo=new THREE.TorusGeometry(1,.05,3,28).rotateX(Math.PI/2);
  const flatRing=(a,b,n=32)=>new THREE.RingGeometry(a,b,n).rotateX(-Math.PI/2);
  const gRingO=flatRing(.86,1),gRingI=flatRing(.46,.56),gDisc=new THREE.CircleGeometry(.2,12).rotateX(-Math.PI/2),gDot=new THREE.CircleGeometry(.12,8).rotateX(-Math.PI/2);
  const shaftGeo=new THREE.CylinderGeometry(.05,.14,1,6,1,true).translate(0,-.5,0);
  const UP=new V(0,1,0);

  CAST['wind+wind+wind+wind']=function(o){
    const WIND=.45,SPEED=3.2,LIFE=5.2+WIND,END=1.6,TICK=.4,R=3.1,DMG=3.2*2.2,C={fire:0,ice:0,lightning:0,wind:4};
    const dir=o.dir.clone().setY(0).normalize(),staff=o.at.clone(),start=o.at.clone().setY(0);
    const root=new THREE.Group(),mats=[];
    const add=(geo,mat,parent=root)=>{const m=new THREE.Mesh(geo,mat);mats.push(mat);parent.add(m);return m};
    const tr=(c,op=1,extra={})=>basic(c,{transparent:true,opacity:op,depthWrite:false,...extra});
    sfx('wind');

    /* the eye: billboarded to face the camera; lids and cloud bank are puffs */
    const eye=new THREE.Group();root.add(eye);
    const ball=new THREE.Group();eye.add(ball); // squashed in y to blink
    const sclera=add(scleraGeo,tr(SKYW,0,{side:THREE.DoubleSide}),ball);sclera.renderOrder=5;
    const irisG=new THREE.Group();ball.add(irisG);irisG.position.z=.02;
    const iris=add(irisGeo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),irisG);iris.renderOrder=6;
    const pupil=add(pupilGeo,tr(PUPIL,0,{side:THREE.DoubleSide}),irisG);pupil.position.z=.01;pupil.renderOrder=7;
    const glint=add(glintGeo,tr(0xffffff,0,{side:THREE.DoubleSide}),irisG);glint.position.set(.1,.1,.02);glint.renderOrder=8;
    const lids=[];
    const NU=9,NL=7;
    for(let i=0;i<NU+NL;i++){const up=i<NU,k=up?i/(NU-1):(i-NU+.5)/NL,x=-HW*1.08+k*2*HW*1.08;
      const m=add(puffGeo,lam(up?CLOUD:0xdfe7ef),eye);m.material.emissive=new THREE.Color(up?0x9fb2c4:0x7f92a6);m.material.transparent=true;
      const s=(up?.27:.22)*(1.15-.45*Math.abs(x/HW))+rnd(0,.05);m.rotation.set(rnd(0,3),rnd(0,3),0);lids.push({m,up,x,s,ph:rnd(0,TAU)})}
    const bank=[];
    for(let i=0;i<12;i++){const a=i/12*TAU+rnd(-.15,.15),m=add(puffGeo,lam(i%3?CLOUD_G:CLOUD),eye);m.material.emissive=new THREE.Color(0x5d6c7c);m.material.transparent=true;
      m.rotation.set(rnd(0,3),rnd(0,3),0);bank.push({m,a,rx:HW+.3+rnd(0,.2),ry:HH+.35+rnd(0,.2),s:rnd(.26,.38),from:new V(rnd(-4,4),rnd(-1,2),rnd(-2,1)),drift:new V(Math.cos(a)*rnd(1.5,2.5),Math.sin(a)*rnd(.6,1.2)+.4,rnd(-.5,.5))})}

    /* the gaze: a faint cone of falling air, streamlines raining out of the pupil */
    const cone=add(coneGeo,tr(PALE,0,{side:THREE.DoubleSide}));cone.renderOrder=2;
    const streaks=[];for(let i=0;i<22;i++){const m=add(streakGeo,tr(i%3?PALE:0xffffff,0));streaks.push({m,a:rnd(0,TAU),k:rnd(0,1),sp:rnd(.9,1.4),rf:rnd(.35,.95)})}

    /* the foot: outflow rings bursting across the grass, a live crop-circle being pressed */
    const outs=[];for(let i=0;i<3;i++){const m=add(ringGeo,tr(PALE,0));outs.push({m,k:i/3})}
    const live=new THREE.Group();root.add(live);
    const liveO=add(gRingO,tr(STRAW,0),live),liveI=add(gRingI,tr(STRAW,0),live),liveD=add(gDisc,tr(STRAW,0),live);
    liveO.position.y=.035;liveI.position.y=.036;liveD.position.y=.037;
    const sweep=[];for(let i=0;i<3;i++){const m=add(new THREE.RingGeometry(.6,.84,12,1,0,1.7).rotateX(-Math.PI/2),tr(STRAW_D,0),live);m.position.y=.034;m.rotation.y=i/3*TAU;sweep.push(m);mats.push({dispose:()=>m.geometry.dispose()})}

    /* glyphs pressed into the grass behind it */
    const glyphs=[];
    function stamp(p,size,big){
      const g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=rnd(0,TAU);root.add(g);
      const y=.02+glyphs.length*.0004,parts=[];
      const mk=(geo,col,yy,x=0,z=0)=>{const m=add(geo,tr(col,0),g);m.position.set(x,y+yy,z);parts.push(m);return m};
      mk(gRingO,STRAW,0);mk(gRingI,STRAW,.0001);mk(gDisc,STRAW_D,.0002);
      for(let k=0;k<3;k++){const a=k/3*TAU;mk(gDot,STRAW,.0001,Math.cos(a)*1.22,Math.sin(a)*1.22);}
      if(big)for(let k=0;k<3;k++){const a=k/3*TAU+TAU/6;mk(gDot,STRAW_D,.0001,Math.cos(a)*.72,Math.sin(a)*.72)}
      glyphs.push({g,parts,t:0,size,life:big?END:2.4});
      puff(p.clone().setY(.15),STRAW,{n:5,spd:1.6,life:.4,size:.06});
    }

    /* impacts: a glance of light from the pupil, pressure rings pressing down over the creature */
    const hits=[];const pupilW=new V();
    function glance(g){
      const top=gpos(g).setY((g.hy||.7)+1.3),w=(g.r||.5)+.35;
      const shaft=add(shaftGeo,tr(0xffffff,0));shaft.renderOrder=9;
      const rings=[0,1].map(k=>{const m=add(ringGeo,tr(k?PALE:MINT,0));m.scale.setScalar(.01);return m});
      hits.push({g,shaft,rings,t:0,top,w});
      lightAt(g.pos,PALE,2.5);
    }

    /* the driver: keeps the turn waiting like the shared engine's vortex, and does the damage ticks */
    let acc=0,ticks=0;const pos=start.clone();
    const drv=proj({pos:o.at.clone().setY(.9),dir,speed:0,size:.01,color:MINT,life:LIFE,noHit:1,
      update:(p,dt)=>{p.m.visible=false;
        if(p.t<WIND){p.vel.set(0,0,0);return}
        if(!p.go){p.go=1;p.m.position.addScaledVector(dir,SPEED*dt)} // first moving frame: catch up the step the loop just made at zero speed
        p.vel.copy(dir).multiplyScalar(SPEED);
        pos.copy(p.m.position).setY(0);acc+=dt;
        if(acc>TICK){acc=0;ticks++;let any=false;
          for(const g of alive())if(g.pos.distanceTo(pos)<R){applyFX(g,DMG,C,EL.wind.css);glance(g);any=true}
          if(any)sfx('wind');if(ticks%2===1)stamp(pos,1,false)}}});

    let t=0,opened=false,ended=-1,swirl=0;const cpos=start.clone(),look=new V(0,-.1,0),tmpQ=new THREE.Quaternion(),tmpV=new V();
    area({pos:new V(),life:LIFE+END+.2,r:0,every:1e9,obj:root,onUpdate:(a,dt)=>{t+=dt;
      if(!drv.done)pos.copy(drv.m.position).setY(0);
      else if(ended<0){ended=t;sfx('boom');B.shake=Math.max(B.shake,.3);lightAt(cpos,PALE,5);stamp(cpos,R*.8,true);
        a.bigOut=0;burst(cpos.clone().setY(.2),STRAW,20,5,.1);for(let k=0;k<16;k++){const an=k/16*TAU;puff(cpos.clone().add(new V(Math.cos(an)*.6,.15,Math.sin(an)*.6)),PALE,{n:1,spd:3,life:.5,size:.08})}}
      const e=ended<0?0:clamp01((t-ended)/END);
      cpos.copy(pos);
      const ec=cpos.clone().setY(EYE_Y);

      /* how open the eye is: shut line during the wind-up, snaps open, one blink, squeezes shut at the end */
      let lid;
      if(t<WIND)lid=.04;
      else if(ended<0){const s=t-WIND;lid=.04+.96*ease(s/.28);const b=s-2.5;if(b>0&&b<.24)lid=b<.08?1-b/.08*.95:.05+.95*ease((b-.08)/.16)}
      else lid=Math.max(.02,1-ease(e/.13));
      const gather=ease(t/WIND),fade=ended<0?1:1-clamp01((e-.25)/.6),gazeOn=(ended<0?clamp01((t-WIND)/.3):1-ease(e/.15));

      /* wind-up: four gust streams corkscrew from the staff up to the eye */
      if(t<WIND){for(let s=0;s<4;s++)if(Math.random()<dt*40){const k=Math.random(),q=staff.clone().lerp(ec,ease(k)),an=k*8+s*TAU/4+t*6,rr=(1-k)*.5+.12;
        q.x+=Math.cos(an)*rr;q.z+=Math.sin(an)*rr;puff(q,s%2?PALE:MINT,{n:1,spd:.25,life:.3,size:.07})}}
      if(!opened&&t>=WIND){opened=true;sfx('wind');B.shake=Math.max(B.shake,.2);lightAt(ec,SKYW,4);a.bigOut=0;
        puff(ec,0xffffff,{n:10,spd:2.2,life:.4,size:.1});puff(start.clone().setY(.2),STRAW,{n:10,spd:2.6,life:.45,size:.08})}

      /* eye pose: face the camera, tilt a touch to look down */
      eye.position.copy(ec);eye.quaternion.copy(camera.quaternion);eye.rotateX(-.22);eye.scale.setScalar(ES);
      ball.scale.set(1,HH*lid,1);
      sclera.material.opacity=.95*gather*fade;
      /* the iris squashes with the lid so it never sticks out of a half-shut eye */
      swirl+=dt*.9;iris.rotation.z=swirl;
      const ir=Math.min(1,HH*lid/.62);irisG.scale.set(1,ir/(HH*lid),1);
      iris.material.opacity=pupil.material.opacity=glint.material.opacity=(lid>.12?1:0)*fade*gather;

      /* the pupil follows the nearest creature */
      let tg=null,bd=7;for(const g of alive()){const d=g.pos.distanceTo(cpos);if(d<bd){bd=d;tg=g}}
      tmpV.copy(tg?gpos(tg):cpos).sub(ec);tmpQ.copy(eye.quaternion).invert();tmpV.applyQuaternion(tmpQ);
      const lx=Math.max(-.75,Math.min(.75,tmpV.x*.35)),ly=Math.max(-.14,Math.min(.1,tmpV.y*.06));
      look.x+=(lx-look.x)*Math.min(1,dt*6);look.y+=(ly-look.y)*Math.min(1,dt*6);
      irisG.position.x=look.x;irisG.position.y=look.y/(HH*Math.max(lid,.05))*Math.min(1,lid*1.5);
      eye.updateMatrixWorld(true);pupil.getWorldPosition(pupilW);

      /* lids and the cloud bank */
      for(const l of lids){const m=l.m,y=HH*lid*(1-(l.x/HW)*(l.x/HW))*(l.up?1:-1),bob=Math.sin(t*3+l.ph)*.03;
        let px=l.x,py=y+(l.up?.12:-.1)+bob,pz=.12,s=l.s;
        if(t<WIND){const k=gather;px*=k;py*=k}
        if(ended>=0&&e>.25){const k=ease((e-.25)/.6);px+=l.x*k*1.2;py+=(l.up?1:-.5)*k*.8;s*=1+k*.4}
        m.position.set(px,py,pz);m.scale.setScalar(Math.max(.01,s*(t<WIND?gather:1)));m.rotation.y+=dt*.3;m.material.opacity=fade}
      for(const b of bank){const m=b.m;const home=new V(Math.cos(b.a)*b.rx,Math.sin(b.a)*b.ry,-.25);
        let p=t<WIND?b.from.clone().lerp(home,gather):home.clone();p.y+=Math.sin(t*1.5+b.a*3)*.05;
        if(ended>=0&&e>.25)p.addScaledVector(b.drift,ease((e-.25)/.6));
        m.position.copy(p);m.scale.setScalar(Math.max(.01,b.s*gather*(1+(ended>=0?e*.5:0))));m.rotation.x+=dt*.15;m.material.opacity=fade}

      /* the gaze cone and its falling streamlines */
      const Rv=Math.max(.01,ended<0?(.9+(R-.9)*ease((t-WIND)/.6))*clamp01(t/WIND):R);
      cone.position.set(cpos.x,EYE_Y-.1,cpos.z);cone.scale.set(Rv,EYE_Y-.1,Rv);cone.rotation.y=swirl*.5;
      cone.material.opacity=.16*gazeOn;
      for(const s of streaks){s.k+=dt*s.sp;if(s.k>1){s.k-=1;s.a=rnd(0,TAU);s.rf=rnd(.35,.95)}
        const k=s.k,rr=.15+(Rv*s.rf-.15)*k*k,an=s.a+k*1.1,y=(EYE_Y-.25)*(1-k)+.1;
        s.m.position.set(cpos.x+Math.cos(an)*rr,y,cpos.z+Math.sin(an)*rr);
        const n2=new V(cpos.x+Math.cos(an+.05)*(rr+.2*k),y-.4,cpos.z+Math.sin(an+.05)*(rr+.2*k));
        s.m.quaternion.setFromUnitVectors(UP,s.m.position.clone().sub(n2).normalize());
        s.m.material.opacity=.85*Math.sin(k*Math.PI)*gazeOn}

      /* downburst rings at the foot */
      for(const r of outs){r.k=(r.k+dt*1.6)%1;const k=r.k;r.m.position.set(cpos.x,.12+.1*(1-k),cpos.z);r.m.scale.set(Math.max(.01,.4+Rv*1.05*k),1,Math.max(.01,.4+Rv*1.05*k));r.m.material.opacity=.75*(1-k)*gazeOn;
        if(k>.9&&ended<0&&t>WIND&&Math.random()<dt*20){const an=rnd(0,TAU);puff(cpos.clone().add(new V(Math.cos(an)*Rv,.12,Math.sin(an)*Rv)),STRAW,{n:1,spd:1.2,life:.35,size:.06})}}
      if(a.bigOut!==undefined){a.bigOut+=dt;const k=a.bigOut/.6,ro=a.bigRing||(a.bigRing=add(ringGeo,tr(0xffffff,0)));
        const at=ended<0?start:cpos,sc=Math.max(.01,.5+k*(ended<0?R:R*1.8));ro.position.set(at.x,.15,at.z);ro.scale.set(sc,2,sc);ro.material.opacity=.9*(1-k);
        if(k>=1){ro.material.opacity=0;a.bigOut=undefined}}

      /* the live crop-circle being pressed under it */
      live.position.set(cpos.x,0,cpos.z);live.rotation.y=-swirl*1.6;live.scale.setScalar(Math.max(.01,Rv*.97));
      liveO.material.opacity=.7*gazeOn;liveI.material.opacity=.6*gazeOn;liveD.material.opacity=.6*gazeOn;for(const m of sweep)m.material.opacity=.65*gazeOn;

      /* glyphs left behind */
      for(let i=glyphs.length-1;i>=0;i--){const gl=glyphs[i];gl.t+=dt;const k=gl.t;
        gl.g.scale.setScalar(Math.max(.01,gl.size*ease(k/.18)));gl.g.rotation.y+=dt*(k<.18?6:0);
        const op=.85*(1-clamp01((k-gl.life*.55)/(gl.life*.45)));for(const m of gl.parts)m.material.opacity=op;
        if(k>=gl.life){root.remove(gl.g);for(const m of gl.parts)m.material.dispose();glyphs.splice(i,1)}}

      /* impacts */
      for(let i=hits.length-1;i>=0;i--){const h=hits[i];h.t+=dt;const k=h.t,foot=h.g.pos.clone().setY(.06);
        const tip=gpos(h.g),len=pupilW.distanceTo(tip);
        h.shaft.position.copy(pupilW);h.shaft.quaternion.setFromUnitVectors(UP,pupilW.clone().sub(tip).normalize());h.shaft.scale.set(1,len,1);
        h.shaft.material.opacity=.75*(1-clamp01(k/.3));
        h.rings.forEach((m,j)=>{const kk=clamp01((k-j*.08)/.3),y=h.top.y*(1-ease(kk))+.06,s=h.w*(1.6-.6*ease(kk))*(kk>=1?1+(k-j*.08-.3)*3:1);
          m.position.set(h.g.pos.x,y,h.g.pos.z);m.scale.set(Math.max(.01,s),1,Math.max(.01,s));m.material.opacity=.9*(kk<=0?0:1)*(1-clamp01((k-j*.08-.3)/.25))});
        if(!h.pf&&k>.3){h.pf=1;puff(foot,STRAW,{n:6,spd:2,life:.35,size:.06});puff(foot,PALE,{n:4,spd:1.5,life:.3,size:.07})}
        if(k>=.7){for(const m of[h.shaft,...h.rings]){root.remove(m);m.material.dispose()}hits.splice(i,1)}}

      if(a.t>=a.life){for(const m of mats)m.dispose()}
    }});
  };
}
