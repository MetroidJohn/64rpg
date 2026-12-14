// Chain Lightning (lightning + lightning)
// A literal chain made of lightning. A small thundercloud boils up over the
// wizard and drops a bolt into the staff gem to charge it. The staff then
// throws a chain of glowing square links at the first creature: the links
// unspool along a crackling path, and each creature it reaches gets a spinning
// shackle of links clamped around its middle and a hex burn on the ground.
// The chain then leaps on from creature to creature. Once the last link lands,
// a white surge races down the whole chain from the staff to the end, the cloud
// gives one last flash, and the chain snaps into falling golden shards.
// Gameplay is unchanged: 16 damage to the first creature in the cone (range 12),
// then up to 4 more hops to the nearest unhit creature within 7, each hit doing
// 85% of the last and stunning for 0.6 s. Hops are 0.14 s apart (was 0.09) so
// each link can be seen unspooling, and the first hit lands after the 0.32 s charge.
(function(){
  const GOLD=0xffe14d,WHITE=0xffffff,PALE=0xfff6b0,VIOLET=0x9b8cff;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const CHARGE=.32,HOP=.14,LINK=.36;

  // Jagged ribbon (quads crossed on up to three axes) so a bolt stays visible at 240p.
  function ribbon(pts,w){
    const pos=[],d=new V(),s=new V();
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a).normalize();
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(w/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}
  // A point along a polyline at fraction k (0..1) of its length.
  function along(pts,k){let L=0;const ls=[];for(let i=0;i<pts.length-1;i++){const l=pts[i].distanceTo(pts[i+1]);ls.push(l);L+=l}
    let r=k*L;for(let i=0;i<ls.length;i++){if(r<=ls[i]||i===ls.length-1)return pts[i].clone().lerp(pts[i+1],Math.min(1,r/(ls[i]||1)));r-=ls[i]}return pts[0].clone()}

  // Shared shapes: a square chain link (4-sided torus stretched along its travel
  // axis), a hex burn on the ground, and a shard for the snapped chain.
  const linkGeo=new THREE.TorusGeometry(.17,.05,3,4).rotateZ(Math.PI/4).rotateY(Math.PI/2).scale(1,1,1.5);
  const hexGeo=new THREE.RingGeometry(.25,.75,6,1).rotateX(-Math.PI/2);
  const hexFill=new THREE.CircleGeometry(.75,6).rotateX(-Math.PI/2);
  const shardGeo=new THREE.TetrahedronGeometry(.09,0);
  const keep=new Set([linkGeo,hexGeo,hexFill,shardGeo]);

  // Runs fn(t,dt,grp) every frame inside a game "area" (cleared on battle end).
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{fn(a.t,dt,grp);
      if(a.t>=life)grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();m.material.dispose()}})}});return grp}

  // The thundercloud: a lumpy cluster of dark flat-shaded blobs with lightning
  // flickering inside. Rises in, rumbles, flashes at the finale, then thins out.
  function cloud(c,life,finale){
    const dark=lam(0x3a3658);dark.transparent=true;const blobs=[],glows=[];
    [[0,0,0,.75],[.7,-.08,.15,.55],[-.68,-.05,-.1,.6],[.2,.25,-.35,.5],[-.25,.2,.4,.5],[.05,-.2,.5,.45]].forEach(([x,y,z,s])=>{
      const m=new THREE.Mesh(flat(new THREE.DodecahedronGeometry(s,0)),dark);m.position.set(x,y,z);m.scale.y=.6;m.userData.b=m.position.clone();blobs.push(m);
      const gl=new THREE.Mesh(new THREE.DodecahedronGeometry(s*.8,0),add(PALE,0));gl.position.set(x,y-.05,z);gl.scale.y=.6;glows.push(gl)});
    const under=new THREE.Mesh(new THREE.CircleGeometry(1.3,6).rotateX(Math.PI/2),add(VIOLET,0));under.position.y=-.3;
    let fl=0;
    anim(life,[...blobs,...glows,under],(t,dt,grp)=>{
      const inK=Math.min(1,t/.2),outK=Math.min(1,(life-t)/.35);
      grp.scale.setScalar(.3+.7*inK*(.6+.4*outK));grp.rotation.y=t*.6;
      blobs.forEach((b,i)=>b.position.copy(b.userData.b).multiplyScalar(1+Math.sin(t*7+i)*.06));dark.opacity=outK;
      if((fl-=dt)<=0){fl=rnd(.03,.12);const big=Math.abs(t-finale)<.12;
        glows.forEach(g=>g.material.opacity=(big||Math.random()<.35)?outK*rnd(.5,1):0);
        under.material.opacity=big?.45:Math.random()*.25*outK}
    },c);
  }

  // A link-ring shackle that clamps around a stunned creature and spins.
  function shackle(g){
    const ring=[],N=6;for(let i=0;i<N;i++){const m=new THREE.Mesh(linkGeo,add(i%2?PALE:GOLD));ring.push(m)}
    const arc=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9));let re=0;
    const R=(g.r||.6)+.25,y=g.hy||.7;
    anim(1.1,[...ring,arc],(t,dt,grp)=>{
      grp.visible=!g.dead;const fade=Math.min(1,(1.1-t)*4),clamp=Math.max(0,1-t/.14);
      const c=g.pos.clone().setY(y),rr=R*(1+clamp*1.4);
      ring.forEach((m,i)=>{const a=t*4+i*TAU/N;m.position.set(c.x+Math.cos(a)*rr,c.y+Math.sin(t*14+i)*.05,c.z+Math.sin(a)*rr);
        m.lookAt(m.position.clone().add(new V(-Math.sin(a),0,Math.cos(a))));
        if(i%2)m.rotateZ(Math.PI/2);m.material.opacity=fade});
      if((re-=dt)<=0){re=.07;const i=Math.random()*N|0;setGeo(arc,ribbon(jag(ring[i].position,ring[(i+2)%N].position,4,.12),.05))}
      arc.material.opacity=fade*(re>.035?1:.2);
    });
    // Hex burn on the ground under it.
    const hex=new THREE.Mesh(hexGeo,add(GOLD,.9)),burn=new THREE.Mesh(hexFill,basic(0x14100a,{transparent:true,opacity:.7,depthWrite:false}));hex.position.y=.01;
    const gp=g.pos.clone().setY(.04);
    anim(1.6,[burn,hex],(t,dt,grp)=>{grp.rotation.y=t*.8;hex.scale.setScalar(.6+t*1.2);hex.material.opacity=Math.max(0,.9-t*1.6);burn.material.opacity=.7*Math.max(0,1-t/1.6)},gp);
  }

  // One chain segment from a to b: links unspool from a over `grow` seconds, ride a
  // crackling bolt, and all of them jitter so the chain hums with current.
  function segment(a,b,grow){
    const n=Math.max(3,Math.round(a.distanceTo(b)/LINK)),base=jag(a,b,Math.max(2,Math.round(n/3)),.35);
    const pts=[];for(let i=0;i<=n;i++)pts.push(along(base,i/n));
    const links=[];for(let i=0;i<n;i++){const m=new THREE.Mesh(linkGeo);m.visible=false;links.push(m)}
    const bolt=new THREE.Mesh(new THREE.BufferGeometry());
    return {a,b,pts,links,bolt,grow,t:0,n};
  }

  function snap(segs){
    for(const s of segs)s.links.forEach((m,i)=>{if(i%2)return;const p=m.position.clone();
      const sh=new THREE.Mesh(shardGeo,add(i%4?GOLD:PALE)),v=new V(rnd(-1.5,1.5),rnd(1,3),rnd(-1.5,1.5)),r=new V(rnd(-9,9),rnd(-9,9),0);
      anim(.7,[sh],(t,dt)=>{v.y-=9*dt;sh.position.addScaledVector(v,dt);if(sh.position.y<.05){sh.position.y=.05;v.multiplyScalar(.3)}
        sh.rotation.x+=r.x*dt;sh.rotation.y+=r.y*dt;sh.material.opacity=Math.min(1,(.7-t)*3)},new V()).children[0].position.copy(p)});
  }

  CAST['lightning+lightning']=function(o){
    const tipNow=()=>typeof gem!=='undefined'?gem.getWorldPosition(new V()):o.at.clone();
    const first=aimTarget(o.at,o.dir,12,1);
    const sky=o.at.clone().addScaledVector(o.dir,1.6).setY(3.4);
    const segs=[],matG=basic(GOLD),matW=basic(WHITE),boltM=add(PALE,.85);
    let surge=-1,ended=false,miss=!first,area_end=false;
    const FIN_DELAY=.3;

    // The master animation owns every chain link: crackle, surge, then snap.
    const surgeBead=new THREE.Mesh(new THREE.OctahedronGeometry(.22,0),add(WHITE)),surgeHalo=new THREE.Mesh(new THREE.OctahedronGeometry(.4,0),add(GOLD,.6));
    surgeBead.visible=surgeHalo.visible=false;
    const feed=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE)),feedO=new THREE.Mesh(new THREE.BufferGeometry(),add(VIOLET,.8));
    anim(3,[surgeBead,surgeHalo,feed,feedO],(t,dt,grp)=>{
      // Charge: the cloud drops a bolt into the staff gem.
      if(t<CHARGE+.06){const tip=tipNow(),k=Math.max(0,1-Math.abs(t-CHARGE*.6)/(CHARGE*.6));
        if(Math.random()<.6){const p=jag(sky.clone().setY(sky.y-.3),tip,7,.35);setGeo(feedO,ribbon(p,.24));setGeo(feed,ribbon(p,.08))}
        feed.material.opacity=feedO.material.opacity=t>CHARGE*.35?k*(Math.random()<.7?1:.3):0;
        if(Math.random()<dt*40)puff(tip,Math.random()<.5?GOLD:WHITE,{n:1,spd:2,life:.2,size:.06});
      }else feed.visible=feedO.visible=false;
      for(const s of segs){s.t+=dt;const k=Math.min(1,s.t/s.grow),shown=Math.ceil(k*s.n);
        if(s.links[0].parent!==grp){s.links.forEach(m=>{m.material=matG;grp.add(m)});grp.add(s.bolt);s.bolt.material=boltM}
        s.links.forEach((m,i)=>{if(i>=shown||ended){m.visible=false;return}m.visible=true;m.material=(i+Math.floor(t*20))%4?matG:matW;
          const p=s.pts[i].clone().lerp(s.pts[i+1],.5).add(new V(rnd(-.03,.03),rnd(-.03,.03),rnd(-.03,.03)));
          m.position.copy(p);m.lookAt(s.pts[i+1]);if(i%2)m.rotateZ(Math.PI/2);m.scale.setScalar(i===shown-1&&k<1?1.6:1)});
        if(!ended&&Math.random()<.5)setGeo(s.bolt,ribbon(jag(s.a,along(s.pts,k),Math.max(3,s.n>>1),.22),.04));
        s.bolt.visible=!ended&&Math.random()<.8;
      }
      // Surge: a white bead runs the whole chain, start to end.
      if(surge>=0&&!ended){surge+=dt;const all=[];segs.forEach((s,i)=>{if(i)all.push(...s.pts.slice(1));else all.push(...s.pts)});
        const k=Math.min(1,surge/.3);const p=along(all,k);surgeBead.visible=surgeHalo.visible=true;surgeBead.position.copy(p);surgeHalo.position.copy(p);
        surgeHalo.rotation.set(t*20,t*15,0);surgeHalo.scale.setScalar(1+Math.sin(t*80)*.3);puff(p,PALE,{n:2,spd:1.5,life:.25,size:.07});
        if(k>=1){ended=true;surgeBead.visible=surgeHalo.visible=false;snap(segs);sfx('zap');sfx('boom');lightAt(p,GOLD,5);
          burst(p,PALE,18,5,.12);if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,.15);later(.7,()=>{area_end=true})}}
      if(area_end){grp.visible=false}
    });

    let from=null,g=first,hit=new Set(),dmg=16,i=0,dur=0;
    const startSurge=()=>later(FIN_DELAY,()=>{surge=0;sfx('zap')});
    const hop=()=>{
      if(!g||i>4){startSurge();return}
      const to=gpos(g),src=from||tipNow();
      segs.push(segment(src,to,HOP*.85));sfx('zap');
      const tg=g,d=dmg;
      later(HOP*.85,()=>{if(tg.dead)return;hurt(tg,d,'#ffe14d');tg.stun=Math.max(tg.stun,.6);lightAt(tg.pos,GOLD,3);
        burst(gpos(tg),PALE,10,4,.1);shackle(tg)});
      hit.add(g);from=to;dmg*=.85;i++;
      let n=null,nd=7;for(const h of alive())if(!hit.has(h)){const dd=h.pos.distanceTo(g.pos);if(dd<nd){nd=dd;n=h}}g=n;
      later(HOP,hop);
    };
    sfx('windup');
    later(CHARGE,()=>{lightAt(tipNow(),GOLD,2.5);puff(tipNow(),WHITE,{n:8,spd:3,life:.3,size:.07});
      if(miss){const end=o.at.clone().addScaledVector(o.dir,8).setY(.5);segs.push(segment(tipNow(),end,.3));sfx('zap');later(.3,()=>startSurge())}
      else hop()});
    // The cloud's life covers the whole cast: charge + up to 5 hops + surge + snap.
    const n=miss?0:Math.min(5,1+alive().length);
    const fin=CHARGE+(miss?.3:n*HOP)+FIN_DELAY+.3;
    cloud(sky,fin+.55,fin);
  };
})();
