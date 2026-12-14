// Great Tornado (Wind + Wind + Wind)
// Look: the wizard sends an updraft spiralling up from the staff and a dark storm shelf churns together
// overhead in front of them. A thin rope funnel drips down out of the cloud, and when it touches the ground
// it bursts out into a huge wedge tornado with a ring of flying dirt (wind-up).
// The wedge is a solid, flat-shaded grey funnel with dark spiral bands screwing round it, hanging from a
// spinning cloud. Two small satellite whirls race round its foot, a skirt of brown dirt churns at its base,
// streaks of wind are sucked across the ground into it from the edge of its reach, and an uprooted tree,
// logs and stones orbit it (travel).
// A creature caught in it gets a pressure ring slammed round its feet while grit is torn off it and spirals
// up into the funnel (impact).
// When it runs out, the funnel ropes out: it pinches into a thin rope that bends sideways, lets go of the
// ground and is reeled back into the cloud, which breaks up and drifts away. Everything it carried rains
// down and bounces, and a swirl of flattened grass is left where it stood (linger).
// Gameplay is unchanged from the shared engine (storm form, 3 wind): a speed 3.2 twister that travels along
// the aim for 4.8s and every .4s deals 5.12 damage (3.2 x 1.6) to creatures within 2.8. A .6s wind-up comes
// first, and the life is lengthened by the same .6s, so it still travels the same distance.
{
  const GT=0x9cffb0,GT_HI=0xeafff0,CLOUD=0x2c333b,CLOUD_HI=0x3d4651,DIRT=0x8a7458,DUST=0xc8b89a;
  const STRIPES=[new THREE.Color(0xd6e4da),new THREE.Color(0x93ab9b),new THREE.Color(0x5f7769)];
  const H=3.8,RTOP=2.4,RBOT=.55,SEG_A=9,SEG_H=8;
  const glowMat=(c,op=.8)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const lamT=(c,op=1,em=0)=>{const m=new THREE.MeshLambertMaterial({color:c,transparent:true,opacity:op,side:THREE.DoubleSide});if(em)m.emissive=new THREE.Color(c).multiplyScalar(em);return m};
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const clamp01=x=>Math.min(1,Math.max(0,x));

  // The wedge: an open, jittered cylinder; each triangle gets one of three greys in a twisting stripe pattern.
  // The original vertices are kept as (angle, radius, height) so the funnel can twist, pinch and bend per frame.
  const funnelBase=(()=>{
    const g=new THREE.CylinderGeometry(RTOP,RBOT,H,SEG_A,SEG_H,true).translate(0,H/2,0).toNonIndexed();
    const p=g.attributes.position,n=p.count,orig=new Float32Array(n*3),cols=new Float32Array(n*3);
    const jit={};
    for(let i=0;i<n;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const key=Math.round(Math.atan2(z,x)*100)+'_'+Math.round(y*100);
      if(jit[key]===undefined)jit[key]=y>H-.01?1:rnd(.9,1.1); // keep the top rim round so it meets the cloud cleanly
      orig[i*3]=Math.atan2(z,x);orig[i*3+1]=Math.hypot(x,z)*jit[key];orig[i*3+2]=y}
    for(let i=0;i<n;i+=3){let a=0,y=0;for(let k=0;k<3;k++){a+=orig[(i+k)*3];y+=orig[(i+k)*3+2]}
      a/=3;y/=3;const s=((Math.floor(((a+Math.PI)/TAU)*SEG_A+y/H*4)%3)+3)%3;
      for(let k=0;k<3;k++)STRIPES[s].toArray(cols,(i+k)*3)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
    return {g,orig,n};
  })();
  const puffGeo=flat(new THREE.DodecahedronGeometry(1,0)),stoneGeo=puffGeo;
  const satGeo=new THREE.CylinderGeometry(.16,.05,1.9,5,1,true).translate(0,.95,0);
  const ringGeo=new THREE.TorusGeometry(1,.07,3,12).rotateX(Math.PI/2);
  const streakGeo=new THREE.BoxGeometry(.06,.02,.9);
  const gritGeo=new THREE.BoxGeometry(.05,.05,.35);
  const bladeGeo=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.12,0,0, .12,0,0, 0,0,1.1],3));g.computeVertexNormals();return g})();
  const trunkGeo=flat(new THREE.CylinderGeometry(.07,.1,.9,5)),crownGeo=flat(new THREE.ConeGeometry(.42,.8,6)),logGeo=flat(new THREE.CylinderGeometry(.08,.08,.8,5));

  CAST['wind+wind+wind']=function(o){
    const WIND=.6,SPEED=3.2,LIFE=4.8+WIND,END=1.9,TICK=.4,R=2.8,DMG=3.2*1.6,C={fire:0,ice:0,lightning:0,wind:3};
    const dir=o.dir.clone().setY(0).normalize(),staff=o.at.clone(),start=o.at.clone().setY(0);
    const root=new THREE.Group(),mats=[];
    const add=(geo,mat,parent=root)=>{const m=new THREE.Mesh(geo,mat);mats.push(mat);parent.add(m);return m};
    sfx('wind');

    /* the funnel */
    const fg=funnelBase.g.clone();fg.attributes.position=fg.attributes.position.clone();
    const fmat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false});
    const funnel=add(fg,fmat);funnel.frustumCulled=false;
    const inner=add(new THREE.CylinderGeometry(RTOP*.55,RBOT*.4,H,6,1,true).translate(0,H/2,0),glowMat(GT,0)); // pale glow inside the hull

    /* the storm shelf overhead: dark puffs round a low wall cloud */
    const cloud=new THREE.Group();root.add(cloud);
    const puffs=[];for(let i=0;i<18;i++){const ring=i<6?0:1;const a=i*TAU/(ring?12:6)+rnd(-.2,.2),r=ring?rnd(2.1,2.9):rnd(1.1,1.6);
      const m=add(puffGeo,lamT(i%3?CLOUD:CLOUD_HI,0),cloud);const s=ring?rnd(.7,1):rnd(.75,.95);m.scale.set(s*1.25,s*.45,s*1.05);
      puffs.push({m,a,r,y:ring?rnd(.35,.7):rnd(.05,.25),s,rot:rnd(0,TAU),drift:new V(rnd(-1,1),rnd(.2,.8),rnd(-1,1))})}
    const wall=add(new THREE.CylinderGeometry(RTOP*1.15,RTOP*1.05,.45,SEG_A,1),lamT(CLOUD,0),cloud);

    /* updraft from the staff during the wind-up */
    const updraft=[];for(let i=0;i<5;i++){const m=add(ringGeo,glowMat(i%2?GT:GT_HI,0));updraft.push({m,d:i*.08})}

    /* the foot: churning dirt skirt, satellite whirls, inflow streaks, touchdown shockwave */
    const skirt=[];for(let i=0;i<12;i++){const m=add(puffGeo,lamT(i%2?DIRT:0x6e5c46,0,.25));const s=rnd(.22,.42);m.scale.set(s,s*.7,s);
      skirt.push({m,a:i*TAU/12,r:rnd(.75,1.5),y:rnd(.1,.5),s,ph:rnd(0,TAU),sp:rnd(4,6)})}
    const sats=[0,1].map(i=>({m:add(satGeo,glowMat(i?GT:GT_HI,0)),a:i*Math.PI,ph:rnd(0,TAU)}));
    const streaks=[];for(let i=0;i<12;i++){const m=add(streakGeo,glowMat(GT_HI,0));streaks.push({m,a:rnd(0,TAU),k:rnd(0,1),sp:rnd(.55,.8)})}
    const shock=add(ringGeo,basic(DUST,{transparent:true,opacity:0,depthWrite:false}));shock.visible=false;

    /* things it picks up: a whole tree, two logs, stones */
    const debris=[];
    {const tree=new THREE.Group();root.add(tree);add(trunkGeo,lamT(0x6b4a2e),tree).position.y=-.1;
      const c1=add(crownGeo,lamT(0x4e8a3a),tree);c1.position.y=.55;const c2=add(crownGeo,lamT(0x5e9f45),tree);c2.position.y=.9;c2.scale.setScalar(.75);
      tree.scale.setScalar(.85);debris.push({m:tree,y:2.2,a:rnd(0,TAU),sp:2.4,bob:.6,spin:new V(2.5,1,3),big:1})}
    for(let i=0;i<2;i++){const m=add(logGeo,lamT(0x7a5634));debris.push({m,y:1.2+i*1.5,a:i*2+1,sp:3.2,bob:.4,spin:new V(rnd(-6,6),rnd(-4,4),rnd(-6,6))})}
    for(let i=0;i<8;i++){const m=add(stoneGeo,lamT([0x8a8178,0x6a635c,0x9b9389][i%3]));m.scale.setScalar(rnd(.07,.14));
      debris.push({m,y:rnd(.4,3.4),a:rnd(0,TAU),sp:rnd(4,6),bob:.3,spin:new V(rnd(-9,9),rnd(-9,9),rnd(-9,9))})}
    for(const d of debris){d.m.visible=false;d.v=new V();d.fall=false;d.ph=rnd(0,TAU)}

    /* left behind: a swirl of flattened grass */
    const scar=new THREE.Group();root.add(scar);scar.visible=false;
    const blades=[];for(let i=0;i<16;i++){const m=add(bladeGeo,basic(i%2?0x3b5a2a:0x2f4a22,{transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),scar);
      const a=i*TAU/16,r=.5+(i%3)*.45;m.position.set(Math.cos(a)*r,.03+i*.001,Math.sin(a)*r);m.rotation.y=-a+.5;blades.push(m)}

    const hits=[];
    function catchFx(g){const c=gpos(g);lightAt(c,GT,1.6);
      const ring=add(ringGeo,basic(DUST,{transparent:true,opacity:0,depthWrite:false}));ring.position.copy(g.pos).setY(.06);
      const grit=[];for(let k=0;k<5;k++){const m=add(gritGeo,glowMat(k%2?GT_HI:DUST,0));m.position.copy(c);grit.push({m,a:rnd(0,TAU),r0:0,y0:c.y+rnd(-.3,.3)})}
      hits.push({ring,grit,t:0,from:g.pos.clone(),s:g.r+.5});
      puff(c,DUST,{n:6,spd:2.5,life:.4,size:.07})}

    /* the driver: keeps the turn waiting like the shared engine's twister, and does the damage ticks */
    let acc=0;const pos=start.clone();
    const drv=proj({pos:o.at.clone().setY(.9),dir,speed:0,size:.01,color:GT,life:LIFE,noHit:1,
      update:(p,dt)=>{p.m.visible=false;
        if(p.t<WIND){p.vel.set(0,0,0);return}p.vel.copy(dir).multiplyScalar(SPEED);
        pos.copy(p.m.position).setY(0);acc+=dt;
        if(acc>TICK){acc=0;for(const g of alive())if(g.pos.distanceTo(pos)<R){applyFX(g,DMG,C,'#9cffb0');catchFx(g)}}}});

    let t=0,touched=false,ended=-1,spin=0,sway=rnd(0,TAU);const cpos=start.clone(),bend=new V(rnd(-1,1),0,rnd(-1,1)).normalize();
    const P3=fg.attributes.position,O=funnelBase.orig;
    area({pos:new V(),life:LIFE+END+.3,r:0,every:1e9,obj:root,onUpdate:(a,dt)=>{t+=dt;
      if(!drv.done)pos.copy(drv.m.position).setY(0);
      else if(ended<0){ended=t;sfx('wind');
        for(const d of debris){if(!d.m.visible)continue;d.fall=true;const r=1.4+d.y*.3;d.v.set(Math.cos(d.a+1.3)*r*1.6,rnd(1.5,3.5),Math.sin(d.a+1.3)*r*1.6)}
        scar.visible=true;scar.position.copy(pos).setY(0)}
      const e=ended<0?0:clamp01((t-ended)/END); // 0..1 during the finale
      cpos.lerp(pos,Math.min(1,dt*3));spin+=dt*(7+e*6);sway+=dt*1.6;

      /* wind-up: drop is how far the funnel has reached down, wedge is how wide it has burst out */
      const form=ease(t/(WIND*.55)),drop=ease((t-WIND*.35)/(WIND*.55));
      if(!touched&&t>=WIND*.9){touched=true;sfx('boom');B.shake=Math.max(B.shake,.3);lightAt(start,GT,3);
        burst(start.clone().setY(.3),DIRT,20,5,.14);puff(start.clone().setY(.2),DUST,{n:16,spd:4,up:.3,life:.6,size:.12});shock.visible=true}
      const wedge=touched?ease((t-WIND*.9)/.3):0;
      const rope=ended<0?0:ease(e/.45),lift=ended<0?0:ease((e-.4)/.5); // rope-out, then reeled into the cloud
      const yBot=H*(1-drop)+H*lift;

      /* funnel vertices: twist, pinch, sway and bend */
      const wMul=.22+.78*wedge,rMul=1-rope*.82,bendAmt=rope*1.7;
      for(let i=0;i<funnelBase.n;i++){const a0=O[i*3],r0=O[i*3+1],h=O[i*3+2]/H;
        const y=yBot+h*(H-yBot),hh=y/H;
        const r=r0*(h>.99?1:wMul*rMul+(1-wMul*rMul)*Math.pow(h,4)); // the top rim stays wide where it meets the cloud
        const ang=a0+spin*(1.3-h*.5)-h*1.1;
        const k=Math.sin((1-hh)*Math.PI*.8)*bendAmt,s=(1-hh)*.35;
        P3.setXYZ(i,cpos.x+Math.cos(ang)*r+bend.x*k+Math.sin(sway+hh*2.5)*s,y,cpos.z+Math.sin(ang)*r+bend.z*k+Math.cos(sway*.8+hh*2)*s)}
      P3.needsUpdate=true;
      const vis=(ended<0?1:1-lift)*clamp01(drop*3);
      fmat.opacity=.93*vis;funnel.visible=vis>.01;
      inner.position.set(cpos.x,yBot,cpos.z);inner.scale.set(wMul*rMul,Math.max(.01,1-yBot/H),wMul*rMul);inner.rotation.y-=dt*9;inner.material.opacity=.28*vis*wedge;

      /* cloud: gathers inward, spins, then breaks up and drifts away */
      const cf=ended<0?0:ease((e-.35)/.65);
      // keep the shelf thin while it hangs over the wizard so it never hides the battle, fuller once it moves off
      const near=.35+.65*clamp01((cpos.distanceTo(P.pos.clone().setY(0))-1.5)/3.5);
      cloud.position.set(cpos.x,H-.1,cpos.z);cloud.rotation.y+=dt*(.8+wedge*.6);
      for(const p of puffs){const gk=ease((t-p.a*.02)/(WIND*.6));const r=p.r*(1+(1-gk)*1.4)+cf*2.2;
        p.m.position.set(Math.cos(p.a)*r+p.drift.x*cf*1.5,p.y+p.drift.y*cf*1.2+Math.sin(t*2+p.a)*.06,Math.sin(p.a)*r+p.drift.z*cf*1.5);
        p.m.rotation.y=p.rot+t*.4;p.m.material.opacity=.88*gk*(1-cf)*near}
      wall.material.opacity=.95*form*(1-cf)*(.5+.5*near);wall.scale.set(1-cf*.5,1,1-cf*.5);

      /* updraft rings rising from the staff into the cloud */
      for(const u of updraft){const k=(t-u.d)/(WIND*.7);u.m.visible=k>0&&k<1;if(!u.m.visible)continue;
        u.m.position.set(staff.x+(cpos.x-staff.x)*ease(k)*.6,staff.y+(H-.3-staff.y)*ease(k),staff.z+(cpos.z-staff.z)*ease(k)*.6);
        u.m.scale.setScalar(.25+k*.6);u.m.rotation.y+=dt*10;u.m.material.opacity=.9*Math.sin(k*Math.PI)}
      if(t<WIND*.7&&Math.random()<dt*40)puff(staff.clone().add(new V(rnd(-.2,.2),0,rnd(-.2,.2))),GT_HI,{n:1,spd:.4,up:5,life:.35,size:.06});

      /* touchdown shockwave */
      if(shock.visible){const st=t-WIND*.9;shock.position.set(start.x,.05,start.z);shock.scale.setScalar(.5+ease(st/.6)*3.4);shock.material.opacity=.8*(1-st/.6);if(st>.6)shock.visible=false}

      /* foot of the tornado */
      const foot=ended<0?wedge:Math.max(0,1-e*2.2);
      for(const s of skirt){s.a+=dt*s.sp;const y=s.y+Math.sin(t*5+s.ph)*.15;s.m.position.set(cpos.x+Math.cos(s.a)*s.r*(.6+.4*foot),y,cpos.z+Math.sin(s.a)*s.r*(.6+.4*foot));
        s.m.rotation.y+=dt*3;s.m.scale.setScalar(s.s*Math.max(.01,foot));s.m.material.opacity=.9*foot}
      for(const s of sats){s.a+=dt*5.5;const r=1.75+Math.sin(t*3+s.ph)*.2;s.m.position.set(cpos.x+Math.cos(s.a)*r,0,cpos.z+Math.sin(s.a)*r);
        s.m.rotation.y-=dt*16;const flick=.6+.4*Math.sin(t*7+s.ph);s.m.scale.set(1,Math.max(.01,flick*foot),1);s.m.material.opacity=.75*foot}
      for(const s of streaks){s.k+=dt*s.sp;if(s.k>1){s.k-=1;s.a=rnd(0,TAU)}const r=R+.6-(R)*s.k,ang=s.a+s.k*1.6;
        s.m.position.set(cpos.x+Math.cos(ang)*r,.07,cpos.z+Math.sin(ang)*r);s.m.rotation.y=-ang-.35;s.m.scale.z=.6+s.k*.9;
        s.m.material.opacity=.7*Math.sin(s.k*Math.PI)*foot*(ended<0?1:0)}
      if(foot>.5&&Math.random()<dt*30){const a2=rnd(0,TAU),r=rnd(.6,1.8);puff(cpos.clone().add(new V(Math.cos(a2)*r,.1,Math.sin(a2)*r)),DUST,{n:1,spd:1.4,up:1.6,life:.55,size:.1})}
      if(foot>.5&&Math.random()<dt*14){const y=rnd(.6,H-.3),a2=rnd(0,TAU),r=RBOT+(RTOP-RBOT)*(y/H)+.15;puff(cpos.clone().add(new V(Math.cos(a2)*r,y,Math.sin(a2)*r)),GT_HI,{n:1,spd:.8,life:.3,size:.06})}

      /* debris orbiting the wedge, then flung off at the end */
      for(const d of debris){const m=d.m;
        if(!d.fall){m.visible=wedge>.7;d.a+=d.sp*dt;const y=d.y+Math.sin(t*1.3+d.ph)*d.bob,r=(RBOT+(RTOP-RBOT)*(y/H))*wMul+.35+(d.big?.3:0);
          m.position.set(cpos.x+Math.cos(d.a)*r,y,cpos.z+Math.sin(d.a)*r)}
        else{d.v.y-=dt*9;m.position.addScaledVector(d.v,dt);
          if(m.position.y<.08){m.position.y=.08;if(d.v.y<-1.5){d.v.y*=-.35;d.v.x*=.5;d.v.z*=.5;puff(m.position,DUST,{n:d.big?6:2,spd:.9,up:.5,life:.35,size:.07});if(d.big)B.shake=Math.max(B.shake,.12)}
            else{d.v.set(0,0,0);d.spin.multiplyScalar(.5);if(d.big){m.rotation.x=Math.PI/2;m.rotation.z=0}}}}
        if(!(d.fall&&d.v.lengthSq()===0)){m.rotation.x+=d.spin.x*dt;m.rotation.y+=d.spin.y*dt;m.rotation.z+=d.spin.z*dt}
        const op=Math.min(1,(a.life-t)/.5);m.traverse(c=>{if(c.material)c.material.opacity=op})}

      /* flattened grass swirl */
      if(scar.visible){const k=ease((t-ended)/.6);scar.scale.setScalar(.6+k*.6);scar.rotation.y=-k*.6;
        for(const b of blades)b.material.opacity=.7*k*Math.min(1,(a.life-t)/.6)}

      /* impacts: a pressure ring at the feet, grit torn off and spiralling into the funnel */
      for(let i=hits.length-1;i>=0;i--){const h=hits[i];h.t+=dt;const k=h.t/.6;
        h.ring.scale.setScalar(h.s*(1.6-ease(k)*1.1));h.ring.material.opacity=.85*(1-k);
        for(const g of h.grit){const q=ease(k);const ang=g.a+q*4,rr=(1-q)*.6;
          const px=h.from.x+(cpos.x-h.from.x)*q+Math.cos(ang)*rr,pz=h.from.z+(cpos.z-h.from.z)*q+Math.sin(ang)*rr;
          g.m.lookAt(px,g.y0+q*2.2,pz);g.m.position.set(px,g.y0+q*2.2,pz);g.m.material.opacity=.95*Math.sin(Math.min(1,k)*Math.PI)}
        if(k>=1){h.ring.visible=false;for(const g of h.grit)g.m.visible=false;hits.splice(i,1)}}

      if(a.t>=a.life)for(const m of mats)m.dispose();
    }});
  };
}
