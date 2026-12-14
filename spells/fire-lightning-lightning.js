// Ember Chain (Fire + Lightning + Lightning)
// A necklace of live coals strung together on lightning. Two forked bolts (one
// per Lightning) drop out of the sky onto the staff gem, one from each side, and
// forge a red-hot coal there that swells and spits sparks. On release the coal
// unspools into a string of glowing ember beads, each bead tied to the next by
// a little crackling gold arc, and the string lashes out like a whip: it bows
// up and snakes sideways in flight, then snaps straight as the head bead hits.
// Every hit is a firecracker pop: an eight point star of flame and gold spikes,
// a flash, and an eight point scorch on the ground. A few cinders stick to the
// creature and orbit it, crackling, for as long as it burns. The necklace then
// lashes on to the next creature while the part already thrown hangs, sagging
// and sparking, between the creatures it has hit. Once the last lash lands, the
// whole string goes off like a string of firecrackers, bead after bead from the
// staff to the far end, and the final bead bursts in a big pop.
// Fireball is a ball, Spark skips along the ground, Plasma Lance is a straight
// beam, Chain Lightning throws square links from a cloud and Overcharge is a
// braided beam with gyroscope rings; Ember Chain is a whipping string of coals.
// Gameplay is unchanged from the shared engine: the first creature in a wide
// cone (range 14) or the nearest one, up to 5 hits, each jumping to the
// nearest unhit creature within 8 (or the same one again if none is left),
// 22.4 damage falling by 12% per hit, 2.5 s burn and 0.6 s stun on each hit.
// Timing tweak: a 0.42 s wind-up, and each lash takes 0.2 s (was 0.11 s
// between hops) so the whip can be seen. The firecracker finale does no damage
// and is capped at 0.85 s so the whole cast ends inside the 3.2 s turn limit.
(function(){
  const KEY='fire+lightning+lightning';
  const FLAME=0xff6a1a,EMBER=0xff9a2a,DEEP=0xc8280a,GOLD=0xffe14d,PALE=0xfff3b0,WHITE=0xffffff;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  // Solid (non-additive) colour, so orange still reads as orange over bright grass.
  const sol=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const CHARGE=.42,LASH=.2,FINALE=.28,POP=.032,MAX=5,SPACING=.48;

  // Flat quads crossed on up to three axes along polylines, so thin arcs still read at 240p.
  function ribbon(lines,w){
    const pos=[],d=new V(),s=new V();
    for(const pts of lines)for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);if(d.lengthSq()<1e-6)continue;d.normalize();
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(w/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}

  // Shared shapes, kept alive between casts.
  const beadGeo=new THREE.IcosahedronGeometry(.13,0),glowGeo=new THREE.IcosahedronGeometry(.26,0);
  const coalGeo=new THREE.DodecahedronGeometry(.16,0);
  const starFill=new THREE.CircleGeometry(1,8).rotateX(-Math.PI/2),starRim=new THREE.RingGeometry(.8,1,8,1).rotateX(-Math.PI/2);
  const keep=new Set([beadGeo,glowGeo,coalGeo,starFill,starRim]);
  // Runs fn(t,dt,grp,a) every frame inside a game "area" (cleared on battle end).
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    const a=area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{fn(a.t,dt,grp,a);
      if(a.t>=a.life)grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();m.material.dispose()}})}});
    grp.userData.area=a;return grp}
  const tipNow=o=>typeof gem!=='undefined'?gem.getWorldPosition(new V()):o.at.clone();
  const shake=v=>{if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,v)};

  // An eight point scorch burned into the ground, with a hot orange rim.
  function scorch(p,s){
    const burn=new THREE.Mesh(starFill,basic(0x120804,{transparent:true,opacity:.7,depthWrite:false}));
    const rim=new THREE.Mesh(starRim,add(EMBER,.9));rim.position.y=.01;
    const grp=anim(1.8,[burn,rim],t=>{burn.material.opacity=.7*Math.max(0,1-t/1.8);rim.material.opacity=Math.max(0,.9-t*.9)*(Math.random()<.8?1:.4)},new V(p.x,.035,p.z));
    grp.rotation.y=rnd(0,TAU);grp.scale.setScalar(s);
  }
  // Firecracker pop: a star of jagged flame and gold spikes that snaps open and fades.
  function pop(p,s,spikes){
    const N=spikes||8,ms=[0,1].map(k=>new THREE.Mesh(new THREE.BufferGeometry(),k?add(WHITE):sol(FLAME))),gs=new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD));
    const dirs=[];for(let i=0;i<N;i++){const a=i/N*TAU+rnd(-.2,.2),e=rnd(-.5,.9);dirs.push(new V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)))}
    const life=.26+.08*s;let re=0;
    anim(life,[ms[0],gs,ms[1]],(t,dt)=>{
      const k=Math.min(1,t/.07),f=Math.max(0,1-t/life);
      if((re-=dt)<=0){re=.035;
        const fl=[],gl=[],wl=[];
        dirs.forEach((d,i)=>{const L=s*(.5+.9*k)*(i%2?.75:1.1),end=p.clone().addScaledVector(d,L),pts=jag(p.clone().addScaledVector(d,L*.15*k),end,3,.06*s);
          (i%2?gl:fl).push(pts);if(i%2===0)wl.push(pts.slice(0,3))});
        setGeo(ms[0],ribbon(fl,.16*s*(.5+.5*f)));setGeo(gs,ribbon(gl,.11*s*(.5+.5*f)));setGeo(ms[1],ribbon(wl,.05*s))}
      ms[0].material.opacity=gs.material.opacity=f;ms[1].material.opacity=f*(t<.1?1:.5);
    });
  }
  function bang(p,big){
    pop(p,big?1.6:1.1);burst(p,FLAME,big?18:12,big?5:4,.14);burst(p,GOLD,big?12:8,5,.09);
    puff(p,EMBER,{n:8,spd:2,life:.7,size:.05,g:5,up:1.2});lightAt(p,EMBER,big?7:5);
    scorch(new V(p.x,0,p.z),big?1.4:1);sfx('fire');sfx('zap');shake(big?.3:.14);
  }

  // Cinders that stick to a burning creature: three coals orbit it, crackling.
  const stuck=new WeakMap();
  function cinders(g,dur){
    const old=stuck.get(g);
    if(old&&areas.includes(old)&&!old.gone){old.life=Math.max(old.life,old.t+dur);old.pump=1;return}
    const coals=[0,1,2].map(i=>{const m=new THREE.Group();m.add(new THREE.Mesh(beadGeo,basic(i===1?GOLD:FLAME)));m.add(new THREE.Mesh(glowGeo,add(EMBER,.45)));m.scale.setScalar(.75);return m});
    const arc=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD));let re=0;
    const grp=anim(dur,[...coals,arc],(t,dt,grp,a)=>{
      if(g.dead&&!a.gone){a.gone=true;a.life=Math.min(a.life,t+.25)}
      a.pump=Math.max(0,(a.pump||0)-dt*4);
      const c=gpos(g),R=((g.r||.6)+.22)*(1+.4*a.pump),f=Math.min(1,(a.life-t)*4);
      const ps=coals.map((m,i)=>{const an=t*(3.2+i*.7)+i*TAU/3,p=c.clone().add(new V(Math.cos(an)*R,Math.sin(t*4+i*2)*.25+(i-1)*.15,Math.sin(an)*R));
        m.position.copy(p);m.rotation.set(t*7+i,t*5,0);m.scale.setScalar(.75*f*(1+Math.sin(t*30+i*3)*.15));return p});
      if((re-=dt)<=0){re=.07;const i=Math.random()*3|0;arc.visible=Math.random()<.55;
        if(arc.visible)setGeo(arc,ribbon([jag(ps[i],c.clone().add(new V(rnd(-.2,.2),rnd(-.2,.3),rnd(-.2,.2))),4,.1)],.04))}
      if(Math.random()<dt*10)puff(ps[Math.random()*3|0],EMBER,{n:1,spd:.5,life:.45,size:.04,g:3});
    });
    stuck.set(g,grp.userData.area);
  }

  // ---------- wind-up: two bolts forge a coal on the staff gem ----------
  function forge(o){
    const side=new V(-o.dir.z,0,o.dir.x);
    const coal=new THREE.Mesh(coalGeo,basic(FLAME)),hot=new THREE.Mesh(beadGeo,basic(PALE)),halo=new THREE.Mesh(glowGeo,add(EMBER,.5));
    const bolts=[0,1].map(i=>({m:new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),c:new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE)),
      at:i*.15,top:P.pos.clone().addScaledVector(side,(i?1:-1)*rnd(2.2,2.8)).add(new V(0,7,0)).addScaledVector(o.dir,rnd(-.6,.6))}));
    let re=0;
    anim(CHARGE+.02,[coal,hot,halo,...bolts.map(b=>b.m),...bolts.map(b=>b.c)],(t,dt)=>{
      const tip=tipNow(o),k=Math.min(1,t/CHARGE);
      [coal,hot,halo].forEach(m=>m.position.copy(tip));
      const s=.3+k*1.5+Math.sin(t*45)*.08*k;coal.scale.setScalar(s);hot.scale.setScalar(s*.75*(Math.random()<.5?1:.6));halo.scale.setScalar(s*(1.1+Math.sin(t*30)*.15));
      coal.rotation.set(t*6,t*9,0);coal.material.color.setHex(k>.6&&Math.random()<.3?EMBER:FLAME);
      if(Math.random()<dt*(10+30*k))puff(tip,Math.random()<.6?EMBER:GOLD,{n:1,spd:1.6,life:.35,size:.05,g:4,up:.6});
      bolts.forEach(b=>{const u=t-b.at,on=u>=0&&u<.16;b.m.visible=b.c.visible=on&&Math.random()<.85;
        if(on&&(re<=0||u<.02)){const pts=jag(b.top,tip,8,.45);setGeo(b.m,ribbon([pts],.22));setGeo(b.c,ribbon([pts],.07))}
        if(on&&!b.hit){b.hit=1;sfx('zap');burst(tip,GOLD,10,4,.08);lightAt(tip,GOLD,4)}});
      if((re-=dt)<=0)re=.04;
    });
    sfx('windup');later(.3,()=>sfx('fire'));
  }

  // ---------- the necklace ----------
  // anchors: points the string is tied to (staff tip, then each creature hit).
  // segs: one per lash, from anchor i to anchor i+1, each with its own beads.
  function necklace(o){
    const N={anchors:[],segs:[],t:0,popAt:-1,ended:false};
    const arcG=new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),arcW=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9));
    let re=0;
    N.grp=anim(8,[arcG,arcW],(t,dt,grp,a)=>{
      N.t=t;N.area=a;
      N.anchors.forEach(an=>{if(an.g&&!an.g.dead)an.p.copy(gpos(an.g));else if(an.tip&&N.popAt<0)an.p.copy(tipNow(o))});
      const vis=[];
      N.segs.forEach((s,si)=>{
        const A=N.anchors[si].p,Bp=N.anchors[si+1].p,k=Math.min(1,(t-s.ts)/LASH),f=1-(1-k)*(1-k),since=Math.max(0,t-s.ts-LASH);
        const d=Bp.clone().sub(A),L=d.length(),loop=L<.6;
        const lat=loop?new V(-o.dir.z,0,o.dir.x):new V(-d.z,0,d.x).normalize();
        const n=s.beads.length,line=[];
        s.beads.forEach((b,i)=>{
          const u=n>1?i/(n-1):1,uf=u*f;let p;
          if(loop){ // the same creature twice: the string flips a hoop over it
            const an=uf*TAU;p=A.clone().addScaledVector(lat,Math.sin(an)*.9).add(new V(0,(1-Math.cos(an))*.7,0));
          }else{
            const env=Math.sin(Math.PI*uf);
            p=A.clone().addScaledVector(d,uf)
              .addScaledVector(lat,env*Math.sin(uf*TAU*1.5-k*9)*.9*(1-k)*Math.min(1,L/3))
              .addScaledVector(UP,env*(1.3*(1-k)*Math.min(1,L/3)-.4*Math.min(1,since*5)*Math.min(1,L/4)))
              .addScaledVector(lat,Math.sin(Math.PI*u)*Math.sin(t*22+si)*.12*Math.exp(-since*4)*(k>=1?1:0));
          }
          p.y=Math.max(.12,p.y);
          b.p.copy(p);b.m.position.copy(p);
          if(b.popped){b.m.visible=false;return}
          b.m.visible=true;
          const head=i===n-1&&k<1,fl=1+Math.sin(t*25+i*1.7+si)*.15;
          b.m.scale.setScalar((head?1.7:1)*fl*(u<=f+.001?1:.3));b.m.rotation.set(t*5+i,t*7+i,0);
          b.core.material.color.setHex(head?PALE:(Math.sin(t*14+i*2.3)>.6?EMBER:FLAME));
          line.push(b);
          if(Math.random()<dt*1.4)puff(p,EMBER,{n:1,spd:.4,life:.5,size:.035,g:3});
          if(head&&Math.random()<dt*50)puff(p,Math.random()<.5?GOLD:EMBER,{n:1,spd:.9,life:.3,size:.06,g:2});
        });
        vis.push(line);
      });
      // Arcs between neighbouring beads, re-rolled often so they crackle.
      if((re-=dt)<=0){re=.04;const gl=[],wl=[];
        vis.forEach(line=>{for(let i=0;i<line.length-1;i++){const a=line[i],b=line[i+1];if(a.popped||b.popped||Math.random()<.12)continue;
          const pts=jag(a.p,b.p,3,.07);gl.push(pts);if(Math.random()<.3)wl.push(pts)}});
        setGeo(arcG,ribbon(gl,.05));setGeo(arcW,ribbon(wl,.025))}
      arcG.material.opacity=Math.random()<.85?1:.5;
      if(N.ended&&!N.closing){N.closing=true;a.life=t+.05}
    });
    // Starts a new lash from the last anchor to anchor `to`.
    N.lash=to=>{const A=N.anchors[N.anchors.length-1].p;N.anchors.push(to);
      const L=A.distanceTo(to.p),n=L<.6?9:Math.max(4,Math.min(16,Math.round(L/SPACING)));
      const beads=[];for(let i=0;i<n;i++){const m=new THREE.Group(),core=new THREE.Mesh(beadGeo,basic(FLAME));m.add(core);m.add(new THREE.Mesh(glowGeo,add(DEEP,.55)));
        m.position.copy(A);N.grp.add(m);beads.push({m,core,p:A.clone(),popped:false})}
      N.segs.push({ts:N.t,beads});sfx('whoosh');sfx('lightning')};
    // Firecracker string: every bead pops in order, staff end first.
    N.popAll=done=>{const all=[];N.segs.forEach(s=>s.beads.forEach(b=>all.push(b)));N.popAt=N.t;
      const gap=Math.min(POP,.85/Math.max(1,all.length));
      all.forEach((b,j)=>later(j*gap,()=>{if(!N.area||!areas.includes(N.area))return;b.popped=true;const last=j===all.length-1;
        if(last){bang(b.p,true)}
        else{pop(b.p,.45,6);puff(b.p,Math.random()<.5?GOLD:FLAME,{n:4,spd:2.2,life:.35,size:.06,g:3});if(j%3===0)sfx('zap');if(j%4===1)sfx('fizz');
          if(j%5===0)lightAt(b.p,EMBER,2.5)}
        if(last){N.ended=true;done&&done()}}));
      if(!all.length){N.ended=true;done&&done()}};
    return N;
  }

  CAST[KEY]=function(o){
    const c={fire:1,ice:0,lightning:2,wind:0},col=EL.fire.css;
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14),hitS=new Set(),dmg=14*1.6,i=0;
    forge(o);
    later(CHARGE,()=>{
      const N=necklace(o);N.anchors.push({tip:true,p:tipNow(o)});
      const finale=()=>later(FINALE,()=>N.popAll());
      if(!g){ // nothing to hit: the string lashes out ahead and goes off on its own
        const p=P.pos.clone().addScaledVector(o.dir,7);p.y=.45;
        N.lash({p});later(LASH,()=>{bang(p,false);finale()});return}
      const hop=()=>{
        if(!g||i>=MAX){finale();return}
        const tg=g;hitS.add(tg);N.lash({g:tg,p:gpos(tg)});
        later(LASH,()=>{
          const at=gpos(tg);
          if(!tg.dead){applyFX(tg,dmg,c,col);cinders(tg,1.5+c.fire)}
          bang(at,false);
          dmg*=.88;i++;
          let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const d=h.pos.distanceTo(tg.pos);if(d<nd){nd=d;nx=h}}
          if(!nx&&alive().includes(tg)&&i<MAX)nx=tg;g=nx;hop();
        });
      };
      hop();
    });
  };
})();
