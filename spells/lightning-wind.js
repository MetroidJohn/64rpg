// Thunderhead (lightning + wind)
// Wind-up: a little green twister spins up on the staff tip, flecked with sparks.
// Travel: the twister is let go and skates across the ground in a curve to the cast point, growing as it goes,
// then shoots up into the sky, and a ring of dark, faceted storm clouds is sucked in around it and locks together.
// Linger: the thunderhead turns slowly over a ghostly funnel of wind bands with dust and debris whirling up it,
// and a ring of dust dashes circles the ground at the edge of its reach. Its belly glows brighter as it charges.
// Impact: each pulse a corkscrew bolt twists down the funnel onto a creature (or the ground), sparks are flung
// round and outward by the wind, and a spiral scorch is left behind.
// End: the clouds drift apart and shrink, and the funnel unwinds upward.
// Gameplay is unchanged: storm 6 ahead of the wizard, radius 5.5, lasts 4.6 s, every 0.45 s one random creature
// inside it takes 12 damage and a 0.4 s stun.
{
  const GOLD=0xfff07a,WHITE=0xffffff,GALE=0x9cffb0,GALE_HI=0xe8fff0,DUST=0xc8b89a;
  const CLOUD=[0x4a4566,0x5a5578,0x3e3a58],CLOUD_TOP=0x77739a;
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const LIFE=4.6,R=5.5,EVERY=.45,BASE=3.9; // cloud base height
  const glow=(c,op=1)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);

  // A polyline as flat quads crossed on up to three axes, so it stays a solid ribbon at 240p from any angle.
  function ribbon(pts,w){
    const pos=[],d=new V(),s=new V();
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a).normalize();const ww=w*(1-.5*i/(pts.length-1));
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(ww/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  // Corkscrew path from a to b: a helix that tightens as it falls, with lightning jitter on top.
  function corkscrew(a,b,phase,turns){
    const out=[],n=14,r0=Math.min(1.1,a.distanceTo(b)*.22);
    for(let i=0;i<=n;i++){const k=i/n,p=a.clone().lerp(b,k);
      if(i&&i<n){const r=r0*(1-k)*(.6+.4*Math.sin(k*Math.PI)),an=phase+k*turns*TAU;
        p.x+=Math.cos(an)*r+rnd(-.12,.12);p.z+=Math.sin(an)*r+rnd(-.12,.12);p.y+=rnd(-.1,.1)}
      out.push(p)}
    return out;
  }
  const spiralGeo=(()=>{const g=new THREE.BufferGeometry(),pos=[];const n=26,arm=2;
    for(let s=0;s<arm;s++)for(let i=0;i<n;i++){const a0=s*Math.PI+i*.32,a1=a0+.32,r0=.15+i*.045,r1=r0+.045,w=.09*(1-i/n)+.03;
      const p=(a,r,o)=>[Math.cos(a)*(r+o),0,Math.sin(a)*(r+o)];
      pos.push(...p(a0,r0,-w),...p(a0,r0,w),...p(a1,r1,w),...p(a0,r0,-w),...p(a1,r1,w),...p(a1,r1,-w))}
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g})();
  const bandGeo=new THREE.TorusGeometry(1,.05,3,9,TAU*.8).rotateX(Math.PI/2);
  const dashGeo=new THREE.BoxGeometry(.12,.04,.9);
  const chipGeo=new THREE.TetrahedronGeometry(.09,0);
  const twistGeo=new THREE.TorusGeometry(1,.07,3,8,TAU*.75).rotateX(Math.PI/2);

  CAST['lightning+wind']=function(o){
    const c=P.pos.clone().addScaledVector(o.dir,6);c.y=0;
    const at=o.at.clone(),root=new THREE.Group(),mats=[],geos=[],fx=[];
    const add=(geo,mat,parent=root)=>{const m=new THREE.Mesh(geo,mat);mats.push(mat);parent.add(m);return m};
    const L=p=>p.clone().sub(c); // world to local
    const side=new V(-o.dir.z,0,o.dir.x),travel=.4,form=.62;

    /* the little twister: 3 stacked wind loops plus a spark core, rides from the staff to the storm centre */
    const tw=new THREE.Group();root.add(tw);
    const loops=[0,1,2].map(i=>{const m=add(twistGeo,glow(i?GALE:GALE_HI,.9),tw);m.position.y=i*.28;m.scale.setScalar(.25+i*.17);return m});
    const twCore=add(new THREE.OctahedronGeometry(.12,0),glow(GOLD),tw);twCore.position.y=.3;
    const twArc=add(new THREE.BufferGeometry(),glow(GOLD,.9),tw);
    const startL=L(at),midL=L(at.clone().lerp(c,.5).addScaledVector(side,(Math.random()<.5?-1:1)*1.6).setY(0));

    /* storm cloud: an outer ring of faceted puffs, a crown on top, an inner glowing belly */
    const cloud=new THREE.Group();cloud.position.y=BASE;root.add(cloud);
    const puffs=[];
    for(let i=0;i<11;i++){const a=i/11*TAU+rnd(-.15,.15),r=rnd(1.4,2.3),s=rnd(.75,1.25);
      const m=add(flat(new THREE.IcosahedronGeometry(s,0)),lam(CLOUD[i%3]),cloud);geos.push(m.geometry);
      puffs.push({m,a,r,y:rnd(-.2,.3),sy:.62,s,spin:rnd(-.6,.6)})}
    for(let i=0;i<5;i++){const a=i/5*TAU+rnd(-.3,.3),r=rnd(0,1),s=rnd(.8,1.15);
      const m=add(flat(new THREE.IcosahedronGeometry(s,0)),lam(i?CLOUD_TOP:CLOUD[1]),cloud);geos.push(m.geometry);
      puffs.push({m,a,r,y:rnd(.55,.9),sy:.7,s,spin:rnd(-.6,.6)})}
    const belly=add(new THREE.CircleGeometry(2.1,7).rotateX(Math.PI/2),glow(GOLD,0),cloud);belly.position.y=-.45;
    const bellyHi=add(new THREE.CircleGeometry(1,6).rotateX(Math.PI/2),glow(WHITE,0),cloud);bellyHi.position.y=-.5;

    /* funnel: wind bands narrowing toward the ground, plus streaks spiralling up it */
    const bands=[];for(let i=0;i<5;i++){const k=i/4,m=add(bandGeo,glow(i%2?GALE:GALE_HI,0));m.position.y=.5+k*(BASE-1.1);
      bands.push({m,k,r:.45+k*1.45,sp:(3.4-k*1.6)*(i%2?1:1.15),ph:rnd(0,TAU)})}
    const streaks=[];for(let i=0;i<9;i++){const m=add(dashGeo,glow(GALE_HI,0));streaks.push({m,u:i/9,sp:rnd(.28,.4)})}
    const debris=[];for(let i=0;i<10;i++){const m=add(chipGeo,lam(i%3?0x7a6a52:0x5f8f3e));debris.push({m,u:Math.random(),a:rnd(0,TAU),sp:rnd(.2,.32)})}

    /* ground: a ring of dust dashes circling the edge of the storm */
    const rim=new THREE.Group();rim.position.y=.05;root.add(rim);
    const rimMat=basic(DUST,{transparent:true,opacity:0,depthWrite:false});mats.push(rimMat);
    for(let i=0;i<14;i++){const a=i/14*TAU,m=new THREE.Mesh(dashGeo,rimMat);m.scale.set(1.3,1,1.4);m.position.set(Math.cos(a)*R,0,Math.sin(a)*R);m.rotation.y=-a;rim.add(m)}

    /* one corkscrew strike from the cloud belly onto a local point */
    let flashT=0;
    function strike(toL,hitG){
      const ph=rnd(0,TAU),top=new V(rnd(-.6,.6),BASE-.5,rnd(-.6,.6));
      const outer=add(new THREE.BufferGeometry(),glow(GOLD)),inner=add(new THREE.BufferGeometry(),glow(WHITE));
      const twig=[0,1].map(()=>add(new THREE.BufferGeometry(),glow(GOLD,.8)));
      const scorch=add(spiralGeo,basic(0x120c04,{transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));
      const hot=add(spiralGeo,glow(GOLD,.9));
      scorch.position.set(toL.x,.03,toL.z);hot.position.set(toL.x,.04,toL.z);const rot=rnd(0,TAU);scorch.rotation.y=hot.rotation.y=rot;
      const ground=toL.clone().setY(.06);
      const sparks=[];for(let k=0;k<9;k++){const m=add(chipGeo,glow(k%3?GOLD:WHITE));const a=k/9*TAU;
        m.position.copy(ground);sparks.push({m,a,r:.2,v:rnd(3,5),y:rnd(.1,.6)})}
      let re=0;flashT=.22;
      fx.push({t:0,life:1.8,run(f,dt){
        const t=f.t;
        if(t<.4){if((re-=dt)<=0){re=.05;const pts=corkscrew(top,toL,ph+t*6,1.25);
            outer.geometry.dispose();outer.geometry=ribbon(pts,.34);inner.geometry.dispose();inner.geometry=ribbon(pts,.11);
            twig.forEach((m,j)=>{const i=4+j*4,p=pts[i],tg=new V(-(p.z-toL.z),0,p.x-toL.x).normalize();
              const q=[p,p.clone().addScaledVector(tg,.55).add(new V(0,-.25,0)),p.clone().addScaledVector(tg,1).add(new V(rnd(-.2,.2),-.6,rnd(-.2,.2)))];
              m.geometry.dispose();m.geometry=ribbon(q,.1)})}
          const fl=t<.1?1:(1-t/.4)*(Math.sin(t*95)>0?1:.3);outer.material.opacity=inner.material.opacity=fl;twig.forEach(m=>m.material.opacity=fl*.8)}
        else{outer.visible=inner.visible=false;twig.forEach(m=>m.visible=false)}
        // sparks are caught by the wind and flung round the strike point
        for(const s of sparks){s.a+=dt*7;s.r+=s.v*dt;s.v*=Math.pow(.15,dt);s.y+=dt*(1.2-t*2.2);if(s.y<.05)s.y=.05;
          s.m.position.set(ground.x+Math.cos(s.a)*s.r,s.y,ground.z+Math.sin(s.a)*s.r);s.m.rotation.set(t*11,t*7,0);
          s.m.material.opacity=Math.max(0,1-t/.7);s.m.visible=t<.7}
        hot.scale.setScalar(.7+t*.9);hot.rotation.y=rot-t*4;hot.material.opacity=Math.max(0,.9-t*1.4);
        scorch.scale.setScalar(Math.min(1,.4+t*5)*(hitG?1.1:.85));scorch.material.opacity=.8*Math.max(0,1-t/1.8);
        if(t>=f.life){for(const m of [outer,inner,...twig]){m.geometry.dispose();root.remove(m)}for(const m of [scorch,hot,...sparks.map(s=>s.m)])root.remove(m)}
      }});
      burst(c.clone().add(toL).setY(.3),GOLD,8,3,.09);puff(c.clone().add(toL).setY(.15),GALE,{n:6,spd:2.5,up:.6,life:.45,size:.07});
    }

    sfx('wind');
    area({pos:c,r:R,life:LIFE,every:EVERY,obj:root,
      onUpdate:(a,dt)=>{const t=a.t,end=Math.max(0,(t-(LIFE-.6))/.6);

        /* twister: wind-up on the staff, then skate along a curve to the centre and shoot up */
        if(t<form){tw.visible=true;let k=Math.min(1,t/travel),grow;
          const p=startL.clone().multiplyScalar((1-k)*(1-k)).addScaledVector(midL,2*k*(1-k));p.y=startL.y*(1-k)*(1-k);
          if(t<travel)grow=.6+k*1.2;else{const u=(t-travel)/(form-travel);grow=1.8+u*2.5;p.y+=u*BASE*.8}
          tw.position.copy(p);tw.scale.set(grow,grow*(t<travel?1:1+((t-travel)/(form-travel))*4),grow);
          loops.forEach((m,i)=>{m.rotation.y=t*(18+i*5)*(i%2?-1:1);m.material.opacity=.9*(t<travel?1:1-(t-travel)/(form-travel))});
          twCore.rotation.set(t*13,t*9,0);
          if(Math.random()<dt*25){const w=c.clone().add(p);twArc.geometry.dispose();
            twArc.geometry=ribbon([0,1,2,3].map(j=>new V(rnd(-.25,.25),.1+j*.2,rnd(-.25,.25))),.05);
            puff(w.clone().setY(Math.max(.1,w.y)),t<travel?GALE:DUST,{n:1,spd:.8,up:.5,life:.35,size:.07})}
        }else tw.visible=false;

        /* clouds: sucked in from wide and spinning, then settle, then drift apart at the end */
        const fk=ease((t-travel*.6)/(form+.25-travel*.6)),spinBoost=(1-fk)*4;
        cloud.rotation.y+=dt*(.45+spinBoost);cloud.visible=t>travel*.6;
        for(const p of puffs){const r=p.r*(1+(1-fk)*1.6+end*1.4),s=p.s*fk*(1-end*.85);
          p.m.position.set(Math.cos(p.a)*r,p.y+(1-fk)*-.8+Math.sin(t*1.3+p.a*3)*.06+end*.6,Math.sin(p.a)*r);
          p.m.scale.set(s,s*p.sy,s);p.m.rotation.y+=p.spin*dt}
        // belly glows brighter as the next pulse charges, flares on a strike
        flashT=Math.max(0,flashT-dt);const charge=Math.pow(a.acc/EVERY,3);
        belly.material.opacity=fk*(1-end)*(.12+.35*charge+(flashT>0?.5:0)*(Math.sin(t*80)>0?1:.4));
        bellyHi.material.opacity=fk*(1-end)*(flashT>0?.9:.15*charge);belly.rotation.y=-t*.8;

        /* funnel bands and streaks */
        const fv=Math.min(1,Math.max(0,(t-travel)/.4))*(1-end);
        for(const b of bands){const wob=Math.sin(t*2.2+b.k*3)*.25*(1-b.k);
          b.m.position.x=wob;b.m.position.z=Math.cos(t*1.7+b.k*2)*.2*(1-b.k);b.m.position.y=.5+b.k*(BASE-1.1)+end*1.5;
          b.m.rotation.y=b.ph+t*b.sp;const s=b.r*(1+end*.8);b.m.scale.set(s,1,s);b.m.material.opacity=fv*(.22+.12*Math.sin(t*6+b.k*5))}
        for(const s of streaks){s.u=(s.u+dt*s.sp)%1;const y=.2+s.u*(BASE-.6),r=.4+s.u*1.4,an=t*4.5+s.u*TAU*1.5+s.u*9;
          s.m.position.set(Math.cos(an)*r,y,Math.sin(an)*r);s.m.rotation.y=-an;s.m.rotation.z=.35;s.m.material.opacity=fv*.7*Math.sin(s.u*Math.PI)}
        for(const d of debris){d.u=(d.u+dt*d.sp)%1;d.a+=dt*(6-d.u*3);const y=.1+d.u*(BASE-1),r=.5+d.u*1.3;
          d.m.position.set(Math.cos(d.a)*r,y,Math.sin(d.a)*r);d.m.rotation.set(t*8+d.a,t*6,0);d.m.visible=fv>.05&&d.u<.92}
        if(fv>.2&&Math.random()<dt*10){const an=rnd(0,TAU),r=rnd(.4,1);puff(c.clone().add(new V(Math.cos(an)*r,.1,Math.sin(an)*r)),DUST,{n:1,spd:.6,up:1.2,life:.6,size:.1})}

        /* ground rim */
        rim.rotation.y=-t*.9;rimMat.opacity=fv*.55;

        for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;f.run(f,dt);if(f.t>=f.life)fx.splice(i,1)}
        if(t>=LIFE){for(const m of mats)m.dispose();for(const g of geos)g.dispose();twArc.geometry.dispose()}
      },
      onPulse:a=>{const ts=alive().filter(g=>g.pos.distanceTo(a.pos)<a.r);
        if(ts.length){const g=ts[Math.random()*ts.length|0];strike(L(gpos(g)),g);hurt(g,12,'#ffe14d');g.stun=Math.max(g.stun,.4);lightAt(g.pos,0xffe14d,4)}
        else{const an=rnd(0,TAU),r=rnd(0,a.r*.9);strike(new V(Math.cos(an)*r,0,Math.sin(an)*r),null)}sfx('zap')}});
  };
}
