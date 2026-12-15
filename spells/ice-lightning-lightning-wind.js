// Hail Chain (Ice + Lightning + Lightning + Wind)
// One charged hailstone, juggled by a storm's updraft. Real hail grows by
// riding up and down inside a thundercloud, picking up a new layer of ice on
// every trip, and that is the whole spell. A twin spiral updraft rises around
// the wizard and carries ice motes up to a point above the hat, where they
// freeze into a small faceted hailstone with gold lightning crawling inside.
// On release the stone is flung up a corkscrew of wind (a pale spiral trail is
// left in the air), hangs at the top of the loop, and a bolt leaps down from
// it a moment before it slams onto the creature from straight above. On
// impact: a wind gust ring, a dent in the grass littered with hail pellets
// that slowly melt, and a "hail rosary": a ring of hail beads that orbits the
// creature, stitched together by crackling gold arcs while it is stunned,
// before the beads drop and bounce. The stone rebounds up the next corkscrew
// and gains a new layer of ice with every hit (clear and milky shells, like a
// cut hailstone, plus knobbly lumps), so by the last hit it is a big onion of
// ice. Then the updraft throws it high one last time, lightning cracks it
// open from the inside, its layers fly apart as nested shells and it falls as
// a shower of hail over everything it struck.
// Chain Lightning throws links from a cloud, Sleet Chain leaves raining arches,
// Gale Chain flies a kite and Ember Chain whips a string of coals: Hail Chain
// is a single stone that grows as it bounces.
// Gameplay is unchanged from the shared engine: the first creature in a wide
// cone (range 14) or the nearest one, then up to 7 hits in all, each on the
// nearest unhit creature within 8 (or the same one again if none is left),
// 30.8 damage falling by 12% per hit, 3 s slow and 0.6 s stun on each hit.
// Timing tweak: a 0.4 s wind-up, then each corkscrew takes 0.27 s before the
// hit (was 0.11 s between hops), so the last of 7 hits lands at about 2.3 s.
// The finale and melting hail run on their own clock and never hold the turn.
(function(){
  const KEY='ice+lightning+lightning+wind';
  const ICE=0x8fe3ff,PALE=0xd8f6ff,WHITE=0xffffff,GOLD=0xffe14d,MINT=0xe2fff0,DENT=0x34522a;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const WIND=.4,HOP=.27,SPLIT=.62,MAXL=7;

  // Jagged ribbon (quads crossed on up to three axes) so a thin line stays
  // visible at 240p. ends[i] = vertex count after segment i (for setDrawRange).
  function ribbon(pts,w,ends){
    const pos=[],d=new V(),s=new V();
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);
      if(d.lengthSq()>1e-6){d.normalize();
        for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(w/2);
          pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                   a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
      if(ends)ends.push(pos.length/3)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}

  // Shared shapes, never disposed.
  const pelletGeo=new THREE.OctahedronGeometry(.07,0);
  const beadGeo=flat(new THREE.IcosahedronGeometry(.1,0));
  const shellGeo=flat(new THREE.IcosahedronGeometry(1,0));
  const knobGeo=flat(new THREE.OctahedronGeometry(1,0));
  const keep=new Set([pelletGeo,beadGeo,shellGeo,knobGeo,shadowGeo]);

  // Runs fn(t,dt,grp) every frame inside a game "area" (so battle end clears it).
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    let done=false;
    area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{if(done)return;fn(a.t,dt,grp);
      if(a.t>=life-1e-4){done=true;grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();if(m.material!==shadowMat)m.material.dispose()}})}}});return grp}

  // The updraft loop from a to b: a corkscrew up to the top of the loop above
  // b, then a straight drop onto b. Same creature twice: a loop in place.
  function loopFn(a,b){
    const apex=Math.min(4.3,Math.max(a.y,b.y)+2.5),ph=rnd(0,TAU),spin=Math.random()<.5?1:-1;
    const f=s=>{
      if(s<SPLIT){const u=s/SPLIT,e=u*u*(3-2*u),R=.8*Math.sin(u*Math.PI),an=ph+spin*u*TAU*1.15;
        const p=a.clone().lerp(b,e);p.y=a.y+(apex-a.y)*Math.sin(u*Math.PI/2);p.x+=Math.cos(an)*R;p.z+=Math.sin(an)*R;return p}
      const u=(s-SPLIT)/(1-SPLIT);return new V(b.x,apex-(apex-b.y)*u*u,b.z)};
    f.apex=new V(b.x,apex,b.z);return f;
  }

  // The pale corkscrew of wind left behind the stone; drawn as it flies, then fades.
  function trail(f){
    const pts=[];for(let i=0;i<=34;i++)pts.push(f(i/34*SPLIT));
    const ends=[],m=new THREE.Mesh(ribbon(pts,.11,ends),basic(MINT,{transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide}));
    const ends2=[],w=new THREE.Mesh(ribbon(pts.map((p,i)=>p.clone().add(new V(0,.12*Math.sin(i*.9),0))),.04,ends2),add(WHITE,.5));
    m.geometry.setDrawRange(0,0);w.geometry.setDrawRange(0,0);
    anim(HOP*SPLIT+.55,[m,w],(t)=>{const k=Math.min(1,t/(HOP*SPLIT)),seg=Math.floor(k*(ends.length-1));
      m.geometry.setDrawRange(0,ends[seg]||0);w.geometry.setDrawRange(0,ends2[seg]||0);
      const fade=t<HOP*SPLIT?1:Math.max(0,1-(t-HOP*SPLIT)/.55);m.material.opacity=.6*fade;w.material.opacity=.5*fade;
      if(t>HOP*SPLIT){const s=1+(t-HOP*SPLIT)*.25;m.scale.set(1,s,1)}});
  }

  // Hail pellets that fall (or sit), bounce twice and melt.
  function pellets(list,life){
    const ms=[],st=[];
    for(const q of list){const m=new THREE.Mesh(pelletGeo,lam(Math.random()<.5?PALE:WHITE));m.material.emissive=new THREE.Color(0x4a7a96);m.material.transparent=true;
      m.position.copy(q.p);m.scale.setScalar(rnd(.7,1.4));ms.push(m);st.push({v:q.v||new V(),r:new V(rnd(-9,9),rnd(-9,9),0),b:q.v?0:3})}
    anim(life,ms,(t,dt)=>{ms.forEach((m,i)=>{const s=st[i];
      if(s.b<3){s.v.y-=12*dt;m.position.addScaledVector(s.v,dt);m.rotation.x+=s.r.x*dt;m.rotation.y+=s.r.y*dt;
        if(m.position.y<.06){m.position.y=.06;if(s.b<2){s.v.y=-s.v.y*.38;s.v.x*=.6;s.v.z*=.6;if(s.b===0)puff(m.position,PALE,{n:1,spd:.7,up:1,life:.22,size:.05})}else s.v.set(0,0,0);s.b++}}
      const melt=Math.min(1,(life-t)/.6);m.material.opacity=melt;if(s.b>=3)m.scale.y=Math.max(.2,m.scale.x*melt)})});
  }

  // A dent in the grass where the stone slammed down, littered with hail.
  function dent(p){
    const n=8,shape=new THREE.Shape();for(let i=0;i<n;i++){const a=i/n*TAU,r=rnd(.45,.65);i?shape.lineTo(Math.cos(a)*r,Math.sin(a)*r):shape.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
    const pit=new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),basic(DENT,{transparent:true,opacity:0,depthWrite:false}));
    const rim=new THREE.Mesh(new THREE.RingGeometry(.62,.8,8).rotateX(-Math.PI/2),basic(PALE,{transparent:true,opacity:0,depthWrite:false}));rim.position.y=.005;
    const gust=new THREE.Mesh(new THREE.RingGeometry(.9,1,20).rotateX(-Math.PI/2),basic(MINT,{transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));gust.position.y=.25;
    anim(2.6,[pit,rim,gust],(t)=>{const k=Math.min(1,t/.08),f=Math.min(1,(2.6-t)/.7);
      pit.material.opacity=.55*k*f;rim.material.opacity=.7*k*f*Math.max(.3,1-t);
      const g=Math.min(1,t/.35);gust.scale.setScalar(.4+g*1.4);gust.material.opacity=.8*(1-g);gust.visible=g<1;gust.rotation.y=t*4},p.clone().setY(.03));
    const l=[];for(let i=0;i<7;i++){const a=rnd(0,TAU),r=rnd(.15,.75);l.push({p:p.clone().add(new V(Math.cos(a)*r,.06,Math.sin(a)*r))})}
    pellets(l,2.4);
  }

  // Hail rosary: a ring of hail beads orbiting the creature, stitched by gold
  // arcs while it is stunned. Then the beads drop and bounce.
  function rosary(g){
    const r=(g.r||.6)+.38,n=6,beads=[];
    for(let i=0;i<n;i++){const m=new THREE.Mesh(beadGeo,lam(0xeef9ff));m.material.emissive=new THREE.Color(0x3d7da0);beads.push(m)}
    const arc=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.95)),arc2=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.8));
    const life=1.6,drop=beads.map(()=>({v:null,b:0}));let re=0;const tilt=rnd(-.25,.25);
    anim(life+.5,[...beads,arc,arc2],(t,dt)=>{
      const c=g.abd?g.abd.getWorldPosition(new V()):gpos(g),open=Math.min(1,t/.12),spin=t*5;
      const pts=[];
      beads.forEach((m,i)=>{const d=drop[i];
        if(t<life&&!g.dead){const a=i/n*TAU+spin,rr=r*(1.5-.5*open);
          m.position.set(c.x+Math.cos(a)*rr,c.y+Math.sin(a*2)*.08+Math.cos(a)*tilt*rr,c.z+Math.sin(a)*rr);m.rotation.set(t*7,t*9,0);pts.push(m.position.clone())}
        else{if(!d.v)d.v=new V(rnd(-1,1),rnd(.5,1.5),rnd(-1,1));if(d.b<3){d.v.y-=12*dt;m.position.addScaledVector(d.v,dt);
          if(m.position.y<.09){m.position.y=.09;d.b++;d.v.y=-d.v.y*.35;d.v.x*=.6;d.v.z*=.6;if(d.b===1)puff(m.position,PALE,{n:1,spd:.6,life:.2,size:.05})}}
          m.scale.setScalar(Math.max(.01,Math.min(1,(life+.5-t)/.3)))}});
      const live=pts.length===n&&(g.stun>0||t<.3);
      if(live&&(re-=dt)<=0){re=.05;const loop=[],loop2=[];
        for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];jag(a,b,3,.09).forEach((p,j)=>{if(j<3)loop.push(p)});if(i%2===0)jag(a,b,2,.12).forEach(p=>loop2.push(p))}
        loop.push(pts[0].clone());setGeo(arc,ribbon(loop,.05));setGeo(arc2,ribbon(loop2,.03))}
      arc.visible=live&&re>.015;arc2.visible=live&&Math.random()<.6;
    });
  }

  CAST[KEY]=function(o){
    const c=countsOf(KEY),cssMain=EL.ice.css;
    const tipNow=()=>typeof gem!=='undefined'?gem.getWorldPosition(new V()):o.at.clone();
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14);
    const hitS=new Set(),hitPts=[],max=MAXL;let dmg=14*2.2,i=0;

    /* ---------- the hailstone: nested shells that grow by one per hit ---------- */
    const shells=[];
    for(let L=0;L<=MAXL;L++){let mat;
      if(L===0){mat=lam(0xf6fcff);mat.emissive=new THREE.Color(0x52809a)}
      else if(L%2){mat=lam(0xbfe8ff);mat.transparent=true;mat.opacity=.34;mat.emissive=new THREE.Color(0x24607e);mat.depthWrite=false}
      else{mat=lam(0xffffff);mat.transparent=true;mat.opacity=.5;mat.emissive=new THREE.Color(0x46708a);mat.depthWrite=false}
      const m=new THREE.Mesh(shellGeo,mat);m.rotation.set(rnd(0,TAU),rnd(0,TAU),0);m.visible=L===0;m.renderOrder=MAXL-L;
      m.userData={born:-1,v:new V(),r:.16+.045*L};shells.push(m)}
    const knobs=[];for(let j=0;j<12;j++){const m=new THREE.Mesh(knobGeo,lam(0xf2faff));m.material.emissive=new THREE.Color(0x4a7a96);
      m.userData={d:new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(),l:j%(MAXL+1)};m.visible=false;knobs.push(m)}
    const vein=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.95)),vein2=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9));
    const glow=new THREE.Mesh(shellGeo,add(ICE,.28));
    const shadow=new THREE.Mesh(shadowGeo,shadowMat.clone());
    const S={pos:tipNow().add(new V(0,1.45,0)),layers:0,f:null,pt:0,mode:'form',ft:0,spin:0,start:null};
    let ve=0;
    const rad=()=>shells[S.layers].userData.r;
    const addLayer=()=>{if(S.layers>=MAXL)return;S.layers++;const m=shells[S.layers];m.visible=true;m.userData.born=0;
      knobs.forEach(k=>{if(k.userData.l<=S.layers)k.visible=true})};

    anim(WIND+HOP*max+2.4,[...shells,...knobs,vein,vein2,glow,shadow],(t,dt)=>{
      // position
      if(S.mode==='form'){S.pos.copy(tipNow()).add(new V(0,1.45,0))}
      else if(S.mode==='fly'){S.pt+=dt;S.pos.copy(S.f(Math.min(1,S.pt/HOP)))}
      else if(S.mode==='fin'){S.ft+=dt;const k=Math.min(1,S.ft/.38);S.pos.copy(S.start).y+=2.4*(1-(1-k)*(1-k))}
      S.spin+=dt*(S.mode==='fin'?24:9);
      const R=rad(),formK=S.mode==='form'?Math.min(1,t/WIND):1,broke=S.mode==='fin'&&S.ft>.42;
      shells.forEach((m,L)=>{if(!m.visible)return;const u=m.userData;
        if(!broke){let sc=u.r*formK;if(u.born>=0){u.born+=dt;sc*=1+Math.max(0,1-u.born/.14)*.7}
          m.position.copy(S.pos);m.scale.setScalar(Math.max(.01,sc));m.rotation.y+=dt*(L%2?4:-3);m.rotation.x+=dt*(2+L*.4);
          if(u.born>=0&&u.born<.14)m.material.emissive.setHex(0xbfeaff);else if(L)m.material.emissive.setHex(L%2?0x24607e:0x46708a)}
        else{// the layers fly apart as nested shells
          if(!u.burst){u.burst=1;m.material.transparent=true;m.material.depthWrite=false;m.material.needsUpdate=true}const bt=S.ft-.42,k=Math.min(1,bt/.55);
          m.scale.setScalar(u.r*(1+bt*(3+L*.9)));
          m.material.opacity=(L?(L%2?.34:.5):.9)*(1-k);m.material.wireframe=L>0&&L%2===0;if(k>=1)m.visible=false}});
      knobs.forEach(k=>{if(!k.visible)return;if(broke){k.visible=false;return}
        const kr=R*formK;k.position.copy(S.pos).addScaledVector(k.userData.d.clone().applyAxisAngle(UP,S.spin*.4),kr*.92);k.scale.setScalar(Math.max(.01,kr*.32));k.rotation.set(t*3,t*2,0)});
      glow.visible=!broke;glow.position.copy(S.pos);glow.scale.setScalar(R*formK*1.7*(1+.12*Math.sin(t*40)));glow.rotation.set(-t*5,t*6,0);
      // lightning crawling inside the stone
      if((ve-=dt)<=0){ve=.05;const p=()=>S.pos.clone().add(new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(R*formK*.95));
        setGeo(vein,ribbon(jag(p(),p(),4,R*.3),.045));setGeo(vein2,ribbon(jag(p(),p(),3,R*.25),.03))}
      vein.visible=!broke&&Math.random()<.8;vein2.visible=!broke&&Math.random()<.6;
      shadow.visible=!broke&&S.mode!=='form';shadow.position.set(S.pos.x,.03,S.pos.z);
      const h=Math.max(0,S.pos.y);shadow.scale.setScalar((R*2+.2)*(1+h*.08));shadow.material.opacity=.38*Math.max(.25,1-h*.15);
      if(!broke&&S.mode==='fly'&&Math.random()<dt*40)puff(S.pos,Math.random()<.6?PALE:MINT,{n:1,spd:.6,life:.3,size:.06});
      if(S.mode==='fin'&&!S.popped&&S.ft>.42){S.popped=1;finaleBurst()}
    });

    // Wind-up: a twin spiral updraft rises round the wizard and carries ice
    // motes up above the hat, where they freeze into the hailstone.
    const draft=[0,1].map(j=>new THREE.Mesh(new THREE.BufferGeometry(),basic(MINT,{transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide})));
    const motes=[];for(let j=0;j<14;j++){const m=new THREE.Mesh(pelletGeo,basic(j%3?PALE:WHITE));m.userData={s:rnd(0,1),a:rnd(0,TAU),r:rnd(.7,1.2)};motes.push(m)}
    anim(WIND+.06,[...draft,...motes],(t)=>{
      const top=tipNow().add(new V(0,1.45,0)),base=P.pos.clone().setY(.1),k=Math.min(1,t/WIND),fade=t>WIND?0:1;
      draft.forEach((m,j)=>{const pts=[];for(let q=0;q<=26;q++){const u=q/26,a=j*Math.PI+u*TAU*1.6-t*9,r=1.1*(1-u*.85);
          pts.push(base.clone().lerp(top,u).add(new V(Math.cos(a)*r,0,Math.sin(a)*r)))}
        setGeo(m,ribbon(pts,.09));m.material.opacity=.55*Math.min(1,t/.1)*fade});
      motes.forEach(m=>{const u=m.userData,s=(u.s+t*2.2)%1,a=u.a+s*TAU*1.6+t*4,r=u.r*(1-s*.9);
        m.position.copy(base).lerp(top,s).add(new V(Math.cos(a)*r,0,Math.sin(a)*r));m.visible=fade>0;m.rotation.set(t*8,t*6,0)});
      if(Math.random()<.4)puff(base.clone().add(new V(rnd(-1,1),0,rnd(-1,1))),MINT,{n:1,spd:.3,up:2,life:.3,size:.05});
    });
    sfx('wind');later(.15,()=>sfx('ice'));later(.3,()=>sfx('zap'));

    // Finale: thrown high one last time, cracked open by lightning, layers fly
    // apart and it falls as a shower of hail over everything it struck.
    const finaleBurst=()=>{
      const p=S.pos.clone();sfx('zap');sfx('ice');lightAt(p,WHITE,5);
      for(let j=0;j<3;j++){const a=j/3*TAU+rnd(0,1);zap(p,p.clone().add(new V(Math.cos(a)*1.4,rnd(-.6,.8),Math.sin(a)*1.4)),j%2?WHITE:GOLD,.25)}
      burst(p,WHITE,16,5,.08);burst(p,GOLD,8,4,.06);
      const spots=hitPts.length?hitPts:[p.clone().setY(0)],l=[];
      for(let j=0;j<30;j++){const s=spots[j%spots.length],a=rnd(0,TAU),r=rnd(0,1.4);
        l.push({p:new V(s.x+Math.cos(a)*r,p.y+rnd(-.3,1.2),s.z+Math.sin(a)*r),v:new V(rnd(-.4,.4),rnd(-2,0),rnd(-.4,.4))})}
      pellets(l,1.7);
    };
    const finale=()=>{S.mode='fin';S.ft=0;S.start=S.pos.clone();sfx('wind')};

    const hop=()=>{
      if(!g||i>=max){finale();return}
      const tg=g,src=S.pos.clone(),to=gpos(tg),d=dmg,f=loopFn(src,to);
      S.f=f;S.pt=0;S.mode='fly';trail(f);sfx('wind');
      hitS.add(tg);dmg*=.88;i++;
      later(HOP*SPLIT,()=>{if(!tg.dead){zap(f.apex,to,GOLD,.3);sfx('zap')}});
      later(HOP,()=>{
        if(!tg.dead){applyFX(tg,d,c,cssMain);rosary(tg);dent(tg.pos);hitPts.push(tg.pos.clone());lightAt(tg.pos,ICE,4);sfx('ice');
          B.shake=Math.max(B.shake||0,.1);burst(to,PALE,10,4,.09);puff(to,GOLD,{n:5,spd:3,life:.25,size:.06})}
        addLayer();
        let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const dd=h.pos.distanceTo(tg.pos);if(dd<nd){nd=dd;nx=h}}
        if(!nx&&alive().includes(tg)&&i<max)nx=tg;g=nx;hop();
      });
    };

    later(WIND,()=>{lightAt(S.pos,ICE,2);puff(S.pos,WHITE,{n:8,spd:3,life:.3,size:.07});
      if(!g){
        // No target: one corkscrew onto empty ground ahead, then it bursts.
        const end=o.at.clone().addScaledVector(o.dir,7).setY(.3),f=loopFn(S.pos.clone(),end);
        S.f=f;S.pt=0;S.mode='fly';trail(f);sfx('wind');
        later(HOP,()=>{dent(end.clone().setY(0));hitPts.push(end.clone().setY(0));addLayer();sfx('ice');finale()});
      }else hop();
    });
  };
})();
