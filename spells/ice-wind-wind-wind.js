// Ice Maelstrom (Ice + Wind + Wind + Wind)
// Look: a whirlpool that roams the ground. Where every other wind spell is a funnel that climbs into the sky,
// this one drags everything DOWN into a hole.
// Wind-up: three spiralling streams of snow pour off the staff and corkscrew into one spot on the ground. The
// ground there gives way and a dark, spinning pool opens up with a splash.
// Travel: a basin of churning ice-cold water with three white foam arms spiralling in towards a black eye. The
// eye is a maw of icicle teeth that spins the other way. A curling wall of icy water runs round the rim, ice
// floes ride the current and speed up as they spiral in, tip over the edge of the eye and are sucked under,
// and new floes break off at the rim. Snow streaks spiral down out of the air into the eye. The pool widens
// as it moves off (wider reach).
// Impact: a frost whorl spirals up the creature from its feet and a ring of small floes locks round its feet
// (the slow).
// Finale: the pool stops spinning and freezes solid into a white whorl, the floes freeze where they are, the
// rim wall shatters into ice, and an ice spike punches up out of the frozen eye and bursts into snow. The
// frozen whorl stays for a moment, then thaws away.
// Gameplay is unchanged from the shared engine (storm form, 1 ice, 3 wind): a speed 3.2 vortex that travels
// along the aim for 5.2s and every .4s deals 7.04 damage (3.2 x 2.2) to creatures within 2.8, each hit
// slowing for 3s. A .45s wind-up comes first and the life is lengthened by the same .45s, so it still
// travels the same distance.
{
  const DEEP=0x04121d,WATER_D=0x0d3048,WATER=0x1f5f80,WATER_L=0x3f8fb2,FOAM=0xeaf8ff,ICE=0x8fe3ff,ICE_HI=0xd8f6ff;
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const clamp01=x=>Math.min(1,Math.max(0,x));
  const NR=7,NS=27,ARMS=3,TWIST=2.4;

  // The basin: a flat disc of rings x segments, one colour per triangle (flat N64 look). Three foam arms
  // follow a spiral, the water darkens towards a black eye. The frozen copy uses the same spiral as ice ridges.
  function basinGeo(frozen){
    const pos=[],col=[],c=new THREE.Color(),tmp=new THREE.Color();
    const rr=i=>i===0?0:Math.pow(i/NR,.85);
    const shade=(rm,am)=>{
      const u=(((am*ARMS/TAU)+rm*TWIST)%1+1)%1,arm=u<.2;
      if(!frozen){
        if(rm<.14)return c.setHex(DEEP);
        c.setHex(WATER_D).lerp(tmp.setHex(rm>.6?WATER_L:WATER),clamp01((rm-.14)/.7));
        if(arm)c.lerp(tmp.setHex(FOAM),.35+.55*rm);
        else if(u<.3)c.lerp(tmp.setHex(WATER_L),.35);
      }else{
        if(rm<.14)return c.setHex(0x6fb9da);
        c.setHex(0xa9dcf0).lerp(tmp.setHex(0xdff5ff),rm);
        if(arm)c.setHex(0xffffff);else if(u<.3)c.lerp(tmp.setHex(0x7cc4e2),.5);
      }
      return c};
    const push=(pts,cc)=>{for(const p of pts){pos.push(p[0],0,p[1]);col.push(cc.r,cc.g,cc.b)}};
    for(let i=0;i<NR;i++)for(let j=0;j<NS;j++){
      const a0=j/NS*TAU,a1=(j+1)/NS*TAU,r0=rr(i),r1=rr(i+1),am=(a0+a1)/2,rm=(r0+r1)/2;
      const p00=[Math.cos(a0)*r0,Math.sin(a0)*r0],p01=[Math.cos(a1)*r0,Math.sin(a1)*r0],p10=[Math.cos(a0)*r1,Math.sin(a0)*r1],p11=[Math.cos(a1)*r1,Math.sin(a1)*r1];
      const cc=shade(rm,am).clone();
      if(i===0)push([p00,p11,p10],cc);
      else{push([p00,p11,p10],cc);push([p00,p01,p11],shade(rm,am+.06).clone())}}
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    return g}
  const waterGeo=basinGeo(false),frozenGeo=basinGeo(true);

  const floeGeo=flat(new THREE.CylinderGeometry(.22,.27,.08,6));
  const toothGeo=flat(new THREE.ConeGeometry(.09,.5,4));
  const streakGeo=new THREE.BoxGeometry(.045,.045,.5);
  const spikeGeo=flat(new THREE.ConeGeometry(.34,2.4,6));
  const ringGeo=new THREE.TorusGeometry(1,.06,3,14).rotateX(Math.PI/2);
  // frost whorl: a tube along a helix of radius 1, height 1, 2.25 turns; scaled per creature
  const whorlGeo=(()=>{const pts=[];for(let i=0;i<=44;i++){const k=i/44,a=k*TAU*2.25;pts.push(new V(Math.cos(a)*(1-k*.35),k,Math.sin(a)*(1-k*.35)))}
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.05,4,false)})();

  CAST['ice+wind+wind+wind']=function(o){
    const WIND=.45,SPEED=3.2,LIFE=5.2+WIND,END=1.7,TICK=.4,R=2.8,DMG=3.2*2.2,C={fire:0,ice:1,lightning:0,wind:3};
    const dir=o.dir.clone().setY(0).normalize(),staff=o.at.clone(),start=o.at.clone().setY(0);
    const root=new THREE.Group(),mats=[],geos=[];
    const add=(geo,mat,parent=root)=>{const m=new THREE.Mesh(geo,mat);mats.push(mat);parent.add(m);return m};
    const tr=(c,op=1,extra={})=>basic(c,{transparent:true,opacity:op,depthWrite:false,...extra});
    sfx('wind');

    /* the basin: churning water, and the frozen whorl that replaces it at the end */
    const pool=new THREE.Group();root.add(pool);
    const water=add(waterGeo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false}),pool);water.position.y=.04;
    const frozen=add(frozenGeo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false}),pool);frozen.position.y=.05;

    /* the curling rim wall of icy water: an open cylinder whose top edge waves and leans inward */
    const rimG=new THREE.CylinderGeometry(1,1,1,30,2,true).translate(0,.5,0);geos.push(rimG);
    const rp=rimG.attributes.position,rimBase=[];
    {const cols=[],c=new THREE.Color();
      for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i);rimBase.push(Math.atan2(z,x),y);
        c.setHex(y>.9?FOAM:y>.4?WATER_L:WATER);cols.push(c.r,c.g,c.b)}
      rimG.setAttribute('color',new THREE.Float32BufferAttribute(cols,3))}
    const rimMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
    const rim=add(rimG,rimMat);rim.frustumCulled=false;

    /* the eye: a maw of icicle teeth pointing in and down, spinning against the current */
    const maw=new THREE.Group();root.add(maw);const teeth=[];
    for(let i=0;i<8;i++){const pv=new THREE.Group();pv.rotation.y=i/8*TAU;maw.add(pv);
      const m=add(toothGeo,lam(i%2?ICE:ICE_HI),pv);m.material.emissive=new THREE.Color(ICE).multiplyScalar(.35);m.material.transparent=true;
      m.position.set(.5,.12,0);m.rotation.z=Math.PI/2+.4;teeth.push(m)}

    /* ice floes riding the current */
    const floes=[];
    for(let i=0;i<13;i++){const m=add(floeGeo,lam(i%3?ICE_HI:0xb6e6f7));m.material.emissive=new THREE.Color(ICE).multiplyScalar(.3);m.material.transparent=true;
      floes.push({m,a:rnd(0,TAU),r:rnd(.3,1),s:rnd(.7,1.25),sink:0,spin:rnd(-2,2),hid:false,frz:null})}

    /* snow streaks spiralling down out of the air into the eye */
    const streaks=[];for(let i=0;i<16;i++){const m=add(streakGeo,tr(i%2?FOAM:ICE,0));streaks.push({m,a:rnd(0,TAU),k:rnd(0,1),sp:rnd(.45,.7),h:rnd(1.3,2.2)})}

    /* the wind-up splash ring, and the finale's ice spike */
    const splash=add(ringGeo,tr(FOAM,0));splash.visible=false;
    const spike=add(spikeGeo,lam(ICE_HI));spike.material.emissive=new THREE.Color(ICE).multiplyScalar(.45);spike.visible=false;

    /* impacts: a frost whorl spirals up the creature, small floes lock round its feet */
    const hits=[];
    function catchFx(g){
      const h=Math.max(1,(g.hy||.7)+.55),w=(g.r||.5)+.3;
      const wh=add(whorlGeo,tr(ICE_HI,0,{side:THREE.DoubleSide}));wh.position.copy(g.pos).setY(0);wh.scale.set(w,.01,w);
      const ring=[];for(let k=0;k<4;k++){const m=add(floeGeo,lam(ICE_HI));m.material.transparent=true;m.material.emissive=new THREE.Color(ICE).multiplyScalar(.4);
        const a=k/4*TAU+rnd(-.3,.3);m.position.set(g.pos.x+Math.cos(a)*w,.05,g.pos.z+Math.sin(a)*w);m.rotation.set(0,-a,.35);m.scale.setScalar(.01);ring.push(m)}
      hits.push({wh,ring,t:0,h,w,g});
      puff(gpos(g),FOAM,{n:6,spd:2,life:.4,size:.07});puff(g.pos.clone().setY(.2),ICE,{n:4,spd:1.6,up:1,life:.45,size:.06})}

    /* the driver: keeps the turn waiting like the shared engine's vortex, and does the damage ticks */
    let acc=0;const pos=start.clone();
    const drv=proj({pos:o.at.clone().setY(.9),dir,speed:0,size:.01,color:ICE,life:LIFE,noHit:1,
      update:(p,dt)=>{p.m.visible=false;
        if(p.t<WIND){p.vel.set(0,0,0);return}
        if(!p.go){p.go=1;p.m.position.addScaledVector(dir,SPEED*dt)} // first moving frame: catch up the step the loop just made with zero speed
        p.vel.copy(dir).multiplyScalar(SPEED);
        pos.copy(p.m.position).setY(0);acc+=dt;
        if(acc>TICK){acc=0;let any=false;for(const g of alive())if(g.pos.distanceTo(pos)<R){applyFX(g,DMG,C,'#8fe3ff');catchFx(g);any=true}if(any)sfx('ice')}}});

    let t=0,opened=false,ended=-1,spin=0,maws=0,wave=0;const cpos=start.clone();
    area({pos:new V(),life:LIFE+END+.2,r:0,every:1e9,obj:root,onUpdate:(a,dt)=>{t+=dt;
      if(!drv.done)pos.copy(drv.m.position).setY(0);
      else if(ended<0){ended=t;sfx('ice');for(const f of floes)f.frz=f.m.position.clone()}
      const e=ended<0?0:clamp01((t-ended)/END);
      cpos.copy(pos);

      /* wind-up: three snow streams corkscrew from the staff to the spot, then the pool opens */
      if(t<WIND){for(let s=0;s<3;s++)if(Math.random()<dt*45){const k=Math.random(),q=staff.clone().lerp(start,ease(k)),an=k*7+s*TAU/3-t*9,rr=(1-k)*.55+.08;
        q.x+=Math.cos(an)*rr;q.z+=Math.sin(an)*rr;puff(q,s===1?ICE:FOAM,{n:1,spd:.25,life:.28,size:.07})}}
      if(!opened&&t>=WIND){opened=true;sfx('wind');B.shake=Math.max(B.shake,.22);lightAt(start,ICE,3);splash.visible=true;
        burst(start.clone().setY(.25),FOAM,18,4,.12);puff(start.clone().setY(.15),ICE,{n:12,spd:3,up:.6,life:.5,size:.1})}
      if(splash.visible){const st=t-WIND;splash.position.set(start.x,.08,start.z);splash.scale.setScalar(.4+ease(st/.5)*2.6);splash.material.opacity=.9*(1-st/.5);if(st>.5)splash.visible=false}

      /* size: opens to 1.3 during the wind-up, widens to the full reach as it moves off */
      const open=ease(t/WIND),Rv=Math.max(.01,ended<0?open*1.3+(R-1.3)*ease((t-WIND)/1.1):R);
      const freeze=ended<0?0:ease(e/.3),run=1-freeze; // run = how much the water is still moving
      spin+=dt*(2.2+1.2*open)*run;maws-=dt*3.5*run;wave+=dt*9*run;

      pool.position.set(cpos.x,0,cpos.z);pool.scale.set(Rv,1,Rv);pool.rotation.y=-spin;
      const fadeOut=ended<0?1:1-clamp01((e-.72)/.28);
      water.material.opacity=.92*open*(1-freeze);frozen.material.opacity=.95*freeze*fadeOut;

      /* rim wall: waves along its top, leans inward like a curling wave, shatters at the freeze */
      const rimOn=ended<0?open:(e<.42?1:0);rim.visible=rimOn>.01;
      if(rim.visible){for(let i=0;i<rp.count;i++){const an=rimBase[i*2],lv=rimBase[i*2+1];
          const hgt=lv*(.32+.26*Math.sin(an*5-wave)+.1*Math.sin(an*3+wave*.7))*(.5+.5*open);
          const rad=Rv*(1-lv*.13);const a2=an-spin*.6;
          rp.setXYZ(i,cpos.x+Math.cos(a2)*rad,hgt,cpos.z+Math.sin(a2)*rad)}
        rp.needsUpdate=true;rimMat.opacity=.82*rimOn;
        if(ended<0&&Math.random()<dt*22){const an=rnd(0,TAU);puff(cpos.clone().add(new V(Math.cos(an)*Rv,.45,Math.sin(an)*Rv)),FOAM,{n:1,spd:.9,up:1.2,life:.4,size:.07})}}
      if(ended>=0&&e>=.42&&!a.shattered){a.shattered=true;sfx('ice');B.shake=Math.max(B.shake,.18);
        for(let k=0;k<12;k++){const an=k/12*TAU;burst(cpos.clone().add(new V(Math.cos(an)*R,.35,Math.sin(an)*R)),k%2?ICE_HI:ICE,5,3,.1)}}

      /* the maw */
      maw.position.set(cpos.x,0,cpos.z);maw.rotation.y=maws;const ms=Rv/R;maw.scale.setScalar(Math.max(.01,ms*(ended<0?1:1-ease((e-.3)/.15))));
      maw.visible=open>.05;

      /* floes: angular speed rises as they spiral in, they tip over the eye and are sucked under */
      for(const f of floes){const m=f.m;
        if(f.frz){m.position.copy(f.frz);m.material.opacity=fadeOut;if(e>.9)m.visible=false;continue}
        if(t<WIND){m.visible=false;continue}
        f.a+=dt*(.9+1.5/(f.r+.25));f.r-=dt*(.12+.2*(1-f.r));
        let tilt=0,y=.07,sc=f.s;
        if(f.r<.2){const k=clamp01((.2-f.r)/.14);tilt=.3+k*1.1;y=.07-k*.18;sc=f.s*(1-k*.9);
          if(f.r<.06){f.r=rnd(.85,1);f.a=rnd(0,TAU);f.s=rnd(.7,1.25);sc=.01;
            puff(cpos.clone().add(new V(Math.cos(f.a)*f.r*Rv,.15,Math.sin(f.a)*f.r*Rv)),FOAM,{n:3,spd:.8,up:.6,life:.35,size:.06})}}
        else tilt=.12+(1-f.r)*.2;
        const born=clamp01((t-WIND)/.35);
        m.visible=true;m.position.set(cpos.x+Math.cos(f.a)*f.r*Rv,y,cpos.z+Math.sin(f.a)*f.r*Rv);
        m.rotation.set(0,-f.a,tilt);m.rotation.y+=f.spin*t*.2;m.scale.setScalar(Math.max(.01,sc*born*(.6+.4*Rv/R)));m.material.opacity=1}

      /* snow streaks spiral down into the eye */
      for(const s of streaks){s.k+=dt*s.sp;if(s.k>1){s.k-=1;s.a=rnd(0,TAU)}
        const k=s.k,rr=Rv*(1-k)*.95+.15,ang=s.a+k*4.5,y=s.h*(1-k)+.12;
        const nx=cpos.x+Math.cos(ang+.2)*(Rv*(1-k-.04)*.95+.15),nz=cpos.z+Math.sin(ang+.2)*(Rv*(1-k-.04)*.95+.15);
        s.m.position.set(cpos.x+Math.cos(ang)*rr,y,cpos.z+Math.sin(ang)*rr);s.m.lookAt(nx,y-s.h*.04,nz);
        s.m.material.opacity=.85*Math.sin(k*Math.PI)*open*(ended<0?1:1-ease(e/.2))}

      /* finale: an ice spike punches up out of the frozen eye and bursts into snow */
      if(ended>=0){const st=e-.3;
        if(st>0&&st<.32){spike.visible=true;const k=ease(st/.07);spike.position.set(cpos.x,-1.2+k*2.2,cpos.z);spike.rotation.y+=dt*2;
          if(!a.spiked){a.spiked=true;sfx('ice');lightAt(cpos,ICE,4);puff(cpos.clone().setY(.2),FOAM,{n:10,spd:2.5,up:1.5,life:.5,size:.1})}}
        else if(st>=.32&&spike.visible){spike.visible=false;sfx('boom');B.shake=Math.max(B.shake,.3);lightAt(cpos,ICE_HI,6);
          const top=cpos.clone().setY(1.3);burst(top,ICE_HI,26,6,.16);burst(top,ICE,18,5,.12);puff(top,FOAM,{n:24,spd:2.2,up:-.3,life:1,size:.09})}}

      /* impacts */
      for(let i=hits.length-1;i>=0;i--){const h=hits[i];h.t+=dt;const k=h.t;
        h.wh.position.copy(h.g.pos).setY(0);h.wh.rotation.y+=dt*9;h.wh.scale.set(h.w*(1+k*.3),Math.max(.01,h.h*ease(k/.25)),h.w*(1+k*.3));h.wh.material.opacity=.9*(1-clamp01((k-.3)/.4));
        for(const m of h.ring){m.scale.setScalar(Math.max(.01,.55*ease(k/.15)));m.material.opacity=1-clamp01((k-.8)/.4)}
        if(k>=1.2){h.wh.visible=false;for(const m of h.ring)m.visible=false;hits.splice(i,1)}}

      if(a.t>=a.life){for(const m of mats)m.dispose();for(const g of geos)g.dispose()}
    }});
  };
}
