// Ember Overload (Fire + Lightning + Lightning + Lightning)
// Lightning pushed so far past its limit that it melts. The staff gem grows a
// charcoal-black core with fire leaking out of its seams, and a ring gauge of
// twelve segments burns into the ground round the wizard's feet. Three
// grounding arcs (one per Lightning) crawl round the gauge, lighting it
// segment by segment from gold to orange to red, while the core heats up and
// swells. When the last segment flashes white the gauge is overloaded: the
// core's shell bursts into black shards and a fat bolt of molten lightning
// pours out of it at the first creature.
// The bolt is liquid: a thick red-orange ribbon with a white-hot core that
// grows toward its target. Once it has landed it cools like poured metal: it
// sags under its own weight, drips glowing drops onto the ground, darkens to
// cherry red and then to charcoal, and crumbles away. Each new bolt pours on
// from the last creature hit.
// Where a bolt lands, the ground under the creature fuses into a fulgurite (the
// glass that lightning makes in sand): a crown of branching glass spikes bursts
// up round its feet, lit from inside by a vein of fire, over a glowing molten
// pool. While the creature burns, short-circuit arcs keep jumping from it down
// into the spikes. Once the last bolt lands, the whole thing melts down: every
// fulgurite flashes white in the order it was made and shatters into glass
// shards and a fountain of embers, and the gauge burns out.
// Spark skips, Chain Lightning throws square links, Overcharge fires a braided
// beam, Plasma Lance is a straight needle and Ember Chain lashes a string of
// coals; Ember Overload is molten lightning that cools into glass.
// Gameplay is unchanged from the shared engine (bolt form): the first creature
// in a wide cone (range 14) or the nearest one, up to 6 hits, each jumping to
// the nearest unhit creature within 8 (or the same one again if none is left),
// 30.8 damage falling by 12% per hit, 2.5 s burn and 0.9 s stun on each hit.
// Timing tweak: a 0.5 s wind-up, and bolts are 0.17 s apart (was 0.11 s) so
// each pour can be seen. The meltdown finale does no damage.
(function(){
  const KEY='fire+lightning+lightning+lightning';
  const FLAME=0xff6a1a,EMBER=0xff9a2a,DEEP=0xc8280a,GOLD=0xffe14d,PALE=0xfff3b0,WHITE=0xffffff;
  const CHAR=0x2a1c16,GLASS=0x4a2e22,HOTGLASS=0xffa040,DARKSEG=0x2a140a;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  // Solid (non-additive) colour, so orange and black still read over bright grass.
  const sol=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const CHARGE=.5,GROW=.08,HOP=.17,MELT=.3,MAX=6,SEGS=12;
  const cA=new THREE.Color(),cB=new THREE.Color();
  const mixHex=(m,a,b,k)=>{cA.setHex(a);cB.setHex(b);m.color.copy(cA.lerp(cB,Math.max(0,Math.min(1,k))))};

  // Flat quads crossed on up to three axes along polylines, so thick bolts read at 240p.
  function ribbon(lines,w,taper){
    const pos=[],d=new V(),s=new V();
    for(const pts of lines)for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);if(d.lengthSq()<1e-6)continue;d.normalize();
      const ww=taper?w*(1-taper*i/Math.max(1,pts.length-1)):w;
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(ww/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j)*.7,rnd(-j,j)));out.push(p)}return out}
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}

  // Shared shapes, kept alive between casts.
  const coreGeo=new THREE.DodecahedronGeometry(.26,0),glowGeo=new THREE.IcosahedronGeometry(.35,0);
  const shardGeo=new THREE.TetrahedronGeometry(.09,0),dropGeo=new THREE.OctahedronGeometry(.05,0);
  const spikeGeo=new THREE.ConeGeometry(.15,1,4).translate(0,.5,0),veinGeo=new THREE.ConeGeometry(.07,1,4).translate(0,.5,0);
  const poolGeo=new THREE.CircleGeometry(1,7).rotateX(-Math.PI/2),ringGeo=new THREE.RingGeometry(.82,1,14,1).rotateX(-Math.PI/2);
  const segGeo=[];for(let i=0;i<SEGS;i++)segGeo.push(new THREE.RingGeometry(1.08,1.48,2,1,i/SEGS*TAU+.04,TAU/SEGS-.08).rotateX(-Math.PI/2));
  const keep=new Set([coreGeo,glowGeo,shardGeo,dropGeo,spikeGeo,veinGeo,poolGeo,ringGeo,...segGeo]);
  // Runs fn(t,dt,grp,a) every frame inside a game "area", with all meshes under the area's
  // obj so battle cleanup removes them.
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    const a=area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{fn(a.t,dt,grp,a);
      if(a.t>=a.life)grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();m.material.dispose()}})}});
    grp.userData.area=a;return grp}
  const tipNow=o=>typeof gem!=='undefined'?gem.getWorldPosition(new V()):o.at.clone();
  // The core floats a little above and ahead of the gem, so the hat does not hide it.
  const coreAt=o=>tipNow(o).add(new V(0,.45,0)).addScaledVector(o.dir,.35);
  const shake=v=>{if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,v)};

  // Things thrown with gravity (shell shards, glass shards, molten drops). Local to grp.
  function debris(p,n,geo,cols,spd,life,up){
    const ms=[];for(let i=0;i<n;i++){const m=new THREE.Mesh(geo,sol(cols[i%cols.length]));m.position.copy(p);
      ms.push({m,v:new V(rnd(-1,1),rnd(.2,1)+(up||0),rnd(-1,1)).normalize().multiplyScalar(spd*rnd(.6,1.2)),r:new V(rnd(-9,9),rnd(-9,9),rnd(-9,9))})}
    anim(life,ms.map(s=>s.m),(t,dt)=>{const f=Math.max(0,1-t/life);
      ms.forEach(s=>{s.v.y-=9*dt;s.m.position.addScaledVector(s.v,dt);if(s.m.position.y<.04){s.m.position.y=.04;s.v.multiplyScalar(.4);s.v.y=Math.abs(s.v.y)*.3}
        s.m.rotation.x+=s.r.x*dt;s.m.rotation.y+=s.r.y*dt;s.m.material.opacity=Math.min(1,f*2)})});
  }

  // ---------- wind-up: the overload gauge and the charcoal core ----------
  function overload(o,state){
    const base=P.pos.clone();base.y=.05;
    const segs=segGeo.map(g=>new THREE.Mesh(g,sol(DARKSEG,.55)));
    const gauge=new THREE.Group();segs.forEach(s=>gauge.add(s));gauge.rotation.y=Math.atan2(o.dir.x,o.dir.z)+Math.PI;
    anim(CHARGE+.75,[gauge],(t,dt)=>{
      gauge.position.set(0,0,0);
      segs.forEach((s,i)=>{const lit=t-(i+1)/SEGS*CHARGE*.92;
        if(t<CHARGE){if(lit<0){s.material.color.setHex(DARKSEG);s.material.opacity=.55}
          else{const c=i>=SEGS-1?WHITE:i>=8?FLAME:i>=4?EMBER:GOLD;s.material.color.setHex(lit<.04?WHITE:c);s.material.opacity=.95;
            if(lit<dt*1.5){const an=gauge.rotation.y+(i+.5)/SEGS*TAU,q=base.clone().add(new V(Math.sin(an)*1.28,.1,Math.cos(an)*1.28));
              puff(q,i>8?FLAME:GOLD,{n:3,spd:1.2,up:1.5,life:.35,size:.06,g:2});state.segP=q}}}
        else{const u=t-CHARGE;// overloaded: flash white, then burn out to char
          if(u<.08)s.material.color.setHex(WHITE);else mixHex(s.material,i%2?FLAME:DEEP,CHAR,(u-.08)/.4);
          s.material.opacity=.95*Math.max(0,1-Math.max(0,u-.4)/.35);
          if(u<.4&&Math.random()<dt*6){const an=gauge.rotation.y+(i+.5)/SEGS*TAU;puff(base.clone().add(new V(Math.sin(an)*1.28,.1,Math.cos(an)*1.28)),EMBER,{n:1,spd:.4,up:2,life:.5,size:.05})}}
      });
    },base);

    const shell=new THREE.Mesh(coreGeo,sol(CHAR)),glow=new THREE.Mesh(glowGeo,sol(GOLD,.5)),hot=new THREE.Mesh(coreGeo,add(PALE,.0));
    const arcs=[0,1,2].map(()=>({o:new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),w:new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9)),an:rnd(0,TAU)}));
    let re=0;
    anim(CHARGE+.02,[glow,shell,hot,...arcs.map(a=>a.o),...arcs.map(a=>a.w)],(t,dt)=>{
      const c=coreAt(o),k=Math.min(1,t/CHARGE);state.core=c;
      [shell,glow,hot].forEach(m=>m.position.copy(c));
      const s=.5+k*1.1+(k>.7?Math.sin(t*70)*.08*k:0);
      shell.scale.setScalar(s);shell.rotation.set(t*3,t*4.5,0);
      glow.scale.setScalar(s*(1.0+.1*k+Math.sin(t*40)*.05));glow.material.opacity=.35+.25*k;glow.rotation.set(-t*2,t*6,0);
      glow.material.color.setHex(k<.35?GOLD:k<.7?EMBER:(Math.random()<.6?FLAME:DEEP));
      hot.scale.setScalar(s*.9);hot.material.opacity=k>.85?(k-.85)*3*(Math.random()<.6?1:.3):0;
      if(Math.random()<dt*(8+30*k))puff(c,Math.random()<.5?EMBER:GOLD,{n:1,spd:1.2+k,life:.35,size:.05,g:3,up:.5});
      if((re-=dt)<=0){re=.045;
        arcs.forEach((a,i)=>{a.an+=rnd(.4,1.1);const gp=P.pos.clone().add(new V(Math.sin(a.an)*1.28,.06,Math.cos(a.an)*1.28));
          const to=i===0&&state.segP?state.segP:gp,on=Math.random()<.85;a.o.visible=a.w.visible=on;
          if(on){const pts=jag(c,to,7,.28);setGeo(a.o,ribbon([pts],.11));setGeo(a.w,ribbon([pts],.04))}})}
    });
    sfx('windup');later(.18,()=>sfx('zap'));later(.34,()=>sfx('zap'));later(.46,()=>sfx('fire'));
    later(CHARGE,()=>{const c=state.core||coreAt(o);
      debris(c,9,shardGeo,[CHAR,CHAR,DEEP],3.5,.7,.3);burst(c,FLAME,16,5,.12);burst(c,PALE,8,4,.08);
      lightAt(c,EMBER,6);sfx('boom');shake(.25)});
  }

  // ---------- a pour of molten lightning ----------
  // Grows from `from` to `to` in GROW seconds, then sags, drips, cools and crumbles.
  function moltenBolt(from,to){
    const n=10,base=jag(from,to,n,.42),L=from.distanceTo(to);
    const outer=new THREE.Mesh(new THREE.BufferGeometry(),sol(FLAME)),mid=new THREE.Mesh(new THREE.BufferGeometry(),sol(EMBER)),core=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE));
    const life=1.05,gone=new Array(n).fill(0).map(()=>rnd(.72,1.02));let re=0;
    anim(life,[outer,mid,core],(t,dt)=>{
      const f=Math.min(1,t/GROW),cool=Math.max(0,(t-.2)/.55),sag=Math.min(1,Math.max(0,t-GROW)/.6);
      if((re-=dt)>0&&t>GROW)return;re=.04;
      // Shape: jitter while hot, sag under gravity as it cools.
      const pts=base.map((p,i)=>{const u=i/n,q=p.clone();
        if(i&&i<n){if(t<.22)q.add(new V(rnd(-.08,.08),rnd(-.08,.08),rnd(-.08,.08)));
          q.y-=Math.sin(Math.PI*u)*sag*sag*Math.min(1.1,.25+L*.09);q.y=Math.max(.08,q.y)}
        return q});
      // Only the grown part while pouring; the head is white hot.
      const k=f*n,vis=[];for(let i=0;i<=Math.floor(k);i++)vis.push(pts[i]);
      if(k<n){const i=Math.floor(k);vis.push(pts[i].clone().lerp(pts[i+1],k-i))}
      // Crumbling: segments drop out one by one near the end.
      const lines=[];let cur=[];
      for(let i=0;i<vis.length;i++){cur.push(vis[i]);if(i<vis.length-1&&t>gone[Math.min(i,n-1)]){if(cur.length>1)lines.push(cur);cur=[];
          if(Math.random()<.5)puff(vis[i],DEEP,{n:1,spd:.3,life:.5,size:.05,g:6})}}
      if(cur.length>1)lines.push(cur);
      const w=.42*(1-.25*cool);
      setGeo(outer,ribbon(lines,w,.25));setGeo(mid,ribbon(lines,w*.55,.25));setGeo(core,ribbon(lines,w*.25*(1-cool),.3));
      mixHex(outer.material,FLAME,cool<.5?DEEP:CHAR,cool<.5?cool*2:(cool-.5)*2);
      mixHex(mid.material,PALE,cool<.5?FLAME:DEEP,cool<.5?cool*2:(cool-.5)*2);
      mid.material.opacity=Math.max(0,1-cool*1.3);core.material.opacity=Math.max(0,1-cool*2);
      outer.material.opacity=Math.min(1,(life-t)*5);
      // Glowing drops fall off while it is still liquid.
      if(t>GROW&&cool<.8)for(let j=0;j<2;j++)if(Math.random()<.6){const q=pts[1+(Math.random()*(n-1)|0)];puff(q,Math.random()<.6?EMBER:FLAME,{n:1,spd:.15,life:.55,size:.06,g:9})}
      if(t<GROW+.02&&vis.length)puff(vis[vis.length-1],PALE,{n:2,spd:1.5,life:.25,size:.07,g:2});
    });
    sfx('zap');sfx('fire');
  }

  // ---------- fulgurite: lightning glass fused out of the ground ----------
  function fulgurite(g,at,big,list){
    const ctr=new V(at.x,0,at.z),R=g?Math.max(.35,(g.r||.6)*.7):.3,N=big?8:6;
    const spikes=[];
    for(let i=0;i<N;i++){const an=i/N*TAU+rnd(-.25,.25),len=rnd(.85,1.5)*(big?1.2:1),tilt=rnd(.3,.7);
      const grp=new THREE.Group(),gl=new THREE.Mesh(spikeGeo,sol(HOTGLASS,.72)),vn=new THREE.Mesh(veinGeo,add(FLAME,1));
      gl.scale.set(1,len,1);vn.scale.set(1,len*.95,1);grp.add(gl);grp.add(vn);
      // A side branch two thirds up, like a real fulgurite.
      const br=new THREE.Group(),bg=new THREE.Mesh(spikeGeo,gl.material),bv=new THREE.Mesh(veinGeo,vn.material);
      bg.scale.set(.7,len*.45,.7);bv.scale.set(.7,len*.42,.7);br.add(bg);br.add(bv);br.position.y=len*.6;br.rotation.z=rnd(.5,.8)*(Math.random()<.5?1:-1);grp.add(br);
      grp.position.set(Math.sin(an)*R,-.05,Math.cos(an)*R);grp.rotation.set(0,an,0);grp.rotateX(tilt);grp.scale.set(1,.01,1);
      spikes.push({grp,gl,vn,d:rnd(0,.06),len,an})}
    const pool=new THREE.Mesh(poolGeo,sol(DEEP,.8)),rim=new THREE.Mesh(ringGeo,sol(FLAME,.9)),splash=new THREE.Mesh(ringGeo,sol(EMBER,.9));
    pool.position.y=.03;rim.position.y=.04;splash.position.y=.05;pool.scale.setScalar(R+.45);rim.scale.setScalar(R+.5);
    const arc=new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),arcW=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9));arc.visible=arcW.visible=false;
    const F={breakAt:-1,t:0};let re=0;
    const LIFE=3.4;
    anim(LIFE,[pool,rim,splash,...spikes.map(s=>s.grp),arc,arcW],(t,dt,grp,a)=>{
      F.t=t;F.area=a;
      const cool=Math.min(1,t/1.4);
      // Splash ring runs out across the ground.
      const sk=Math.min(1,t/.3);splash.scale.setScalar(.3+sk*(R+1.6));splash.material.opacity=.9*(1-sk);splash.visible=sk<1;
      mixHex(pool.material,DEEP,0x140a06,cool);pool.material.opacity=.8*(F.breakAt<0?1:Math.max(0,1-(t-F.breakAt)/.6));
      rim.material.opacity=Math.max(0,.9-cool*1.2)*(Math.random()<.85?1:.5);
      if(F.breakAt<0){
        spikes.forEach(s=>{const u=Math.max(0,t-s.d),k=Math.min(1,u/.12),ov=k<1?k:1+Math.sin(Math.min(1,(u-.12)/.15)*Math.PI)*.12;
          s.grp.scale.set(1,Math.max(.01,ov),1);
          mixHex(s.gl.material,HOTGLASS,GLASS,cool*1.3);s.vn.material.opacity=1-cool*.55;
          if(Math.random()<dt*(1.2-cool))puff(grp.localToWorld(new V(0,s.len,0).applyEuler(s.grp.rotation).add(s.grp.position)),EMBER,{n:1,spd:.2,up:1,life:.4,size:.04})});
        // Short circuits: while the creature burns, arcs jump from it into the spikes.
        if(g&&!g.dead&&g.burn>0&&(re-=dt)<=0){re=.09;const on=Math.random()<.55;arc.visible=arcW.visible=on;
          if(on){const s=spikes[Math.random()*N|0],tip=new V(0,s.len,0).applyEuler(s.grp.rotation).add(s.grp.position).add(ctr);
            const pts=jag(gpos(g),tip,5,.14).map(p=>p.sub(ctr));setGeo(arc,ribbon([pts],.07));setGeo(arcW,ribbon([pts],.025));
            if(Math.random()<.3)sfx('zap')}}
        else if(!g||g.dead||g.burn<=0)arc.visible=arcW.visible=false;
        if(t>LIFE-.45){const k=(t-(LIFE-.45))/.45;spikes.forEach(s=>s.grp.scale.y=Math.max(.01,1-k))}
      }else{ // meltdown: flash white, then shatter
        const u=t-F.breakAt;arc.visible=arcW.visible=false;rim.visible=false;
        spikes.forEach(s=>{s.grp.visible=u<.09;s.gl.material.color.setHex(WHITE);s.vn.material.color.setHex(WHITE)});
        if(u>=.09&&!F.broke){F.broke=true;const p=ctr.clone().setY(.4);
          debris(p,big?12:9,shardGeo,[GLASS,HOTGLASS,CHAR],3.2,.8,.6);
          puff(p,EMBER,{n:14,spd:2.4,up:2.2,life:.7,size:.07,g:6});puff(p,GOLD,{n:8,spd:3,up:1.5,life:.45,size:.05,g:4});
          lightAt(p,EMBER,big?6:4);sfx('crumble')}
        if(u>.7)a.life=t;
      }
    },ctr);
    // Molten splash: drops thrown out of the pool.
    debris(ctr.clone().setY(.2),big?8:6,dropGeo,[EMBER,FLAME,PALE],2.4,.55,.8);
    F.shatter=()=>{if(F.breakAt<0&&F.area&&areas.includes(F.area))F.breakAt=F.t};
    list.push(F);return F;
  }

  function strike(g,from,to,big,list){
    moltenBolt(from,to);
    later(GROW,()=>{fulgurite(g,to,big,list);burst(to,FLAME,12,4,.12);burst(to,PALE,6,3,.08);lightAt(to,EMBER,5);shake(big?.22:.12)});
  }

  CAST[KEY]=function(o){
    const c={fire:1,ice:0,lightning:3,wind:0},col=EL.fire.css,state={},list=[];
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14),hitS=new Set(),dmg=14*2.2,i=0,from=null;
    overload(o,state);
    const meltdown=()=>later(MELT,()=>{list.forEach((F,j)=>later(j*.08,()=>F.shatter()))});
    later(CHARGE,()=>{
      from=state.core||coreAt(o);
      if(!g){ // nothing to hit: the bolt pours into the ground ahead
        const p=P.pos.clone().addScaledVector(o.dir,7);p.y=.1;strike(null,from,p,true,list);meltdown();return}
      const hop=()=>{
        if(!g||i>=MAX){meltdown();return}
        const tg=g,to=gpos(tg);hitS.add(tg);
        strike(tg,from,to,i===0,list);
        later(GROW,()=>{
          if(!tg.dead)applyFX(tg,dmg,c,col);
          dmg*=.88;i++;from=gpos(tg);
          let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const d=h.pos.distanceTo(tg.pos);if(d<nd){nd=d;nx=h}}
          if(!nx&&alive().includes(tg)&&i<MAX)nx=tg;g=nx;
          later(HOP-GROW,hop);
        });
      };
      hop();
    });
  };
})();
