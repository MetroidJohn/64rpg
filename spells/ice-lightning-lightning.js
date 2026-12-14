// Sleet Chain (Ice + Lightning + Lightning)
// Freezing rain that rides on lightning. A slanting shower of sleet pours out of
// thin air into the staff gem, which glazes over into a frosted bead while two
// forks of lightning (one per Lightning) crackle from it down into the ground.
// On release the bead leaps at the first creature as a high, arching bolt: a
// thick pale-blue strand braided with a thin gold one, drawn out behind a
// bright ice pellet. Once an arch is up it hangs in the air flickering and
// rains sleet: slanted streaks fall from all along it and bounce off the grass
// as little pellets. Every creature it lands on gets glazed: a clear ice shell
// snaps shut around it with icicles hanging off the bottom, sparks crawl over
// the glaze while it is stunned, and the shell cracks off in chips afterwards.
// A glossy sheet of black ice spreads under its feet. The bolt then arches on
// to the next creature (or loops up and back down onto the same one when it is
// the last one standing), so the cast leaves a row of arches like a bridge.
// When the last arch lands the whole row freezes white and breaks apart into
// a shower of ice pellets that bounce and skitter across the ground.
// Chain Lightning throws square links from a cloud, Overcharge is a braided
// beam with gyroscope rings and Ember Chain whips a string of coals; Sleet
// Chain is a row of raining arches that glaze what they touch.
// Gameplay is unchanged from the shared engine: the first creature in a wide
// cone (range 14) or the nearest one, up to 5 hits, each jumping to the
// nearest unhit creature within 8 (or the same one again if none is left),
// 22.4 damage falling by 12% per hit, 3 s slow and 0.6 s stun on each hit.
// Timing tweak: a 0.4 s wind-up, and each arch takes 0.17 s to land (was
// 0.11 s between hops) so the arches can be seen. The finale does no damage.
(function(){
  const KEY='ice+lightning+lightning';
  const ICE=0x8fe3ff,PALE=0xd8f6ff,WHITE=0xffffff,GOLD=0xffe14d,DEEP=0x4fa6d8;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const WIND=.4,HOP=.17,FIN=.22;

  // Jagged ribbon (quads crossed on up to three axes) so a thin bolt stays visible at 240p.
  function ribbon(pts,w){
    const pos=[],d=new V(),s=new V();
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);if(d.lengthSq()<1e-6)continue;d.normalize();
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(w/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}

  // Shared shapes, never disposed.
  const streakGeo=new THREE.BoxGeometry(.05,.44,.05);
  const pelletGeo=new THREE.OctahedronGeometry(.075,0);
  const icicleGeo=flat(new THREE.ConeGeometry(.07,.38,4).rotateX(Math.PI));
  const shellGeo=flat(new THREE.IcosahedronGeometry(1,0));
  const keep=new Set([streakGeo,pelletGeo,icicleGeo,shellGeo]);

  // Runs fn(t,dt,grp) every frame inside a game "area" (cleared on battle end).
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    let done=false;
    area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{if(done)return;fn(a.t,dt,grp);
      if(a.t>=life-1e-4){done=true;grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();m.material.dispose()}})}}});return grp}

  // A point on the arch from a to b at s (0..1). Same creature twice: a tall loop.
  function archFn(a,b){
    const d=a.distanceTo(b),self=d<.4,H=self?1.9:Math.min(2.6,1.1+.2*d);
    const side=self?new V(1,0,0).applyAxisAngle(UP,rnd(0,TAU)).multiplyScalar(.9):new V();
    return s=>{const p=a.clone().lerp(b,s);p.y+=4*s*(1-s)*H;if(self)p.addScaledVector(side,Math.sin(s*Math.PI));return p};
  }

  // Ice pellets that drop, bounce twice and skitter, then melt away.
  function pellets(list){
    const ms=[],st=[];
    for(const p of list){const m=new THREE.Mesh(pelletGeo,basic(Math.random()<.5?PALE:WHITE,{transparent:true}));m.position.copy(p);
      m.scale.setScalar(rnd(.7,1.3));ms.push(m);st.push({v:new V(rnd(-1.4,1.4),rnd(0,1.6),rnd(-1.4,1.4)),r:new V(rnd(-12,12),rnd(-12,12),0),b:0})}
    anim(1.1,ms,(t,dt)=>{ms.forEach((m,i)=>{const s=st[i];s.v.y-=11*dt;m.position.addScaledVector(s.v,dt);
      if(m.position.y<.06){m.position.y=.06;if(s.b<2){s.v.y=-s.v.y*.42;s.v.x*=.7;s.v.z*=.7;s.b++;if(s.b===1&&Math.random()<.3)puff(m.position,PALE,{n:1,spd:.6,life:.2,size:.05})}else{s.v.multiplyScalar(.85)}}
      m.rotation.x+=s.r.x*dt;m.rotation.y+=s.r.y*dt;m.material.opacity=Math.min(1,(1.1-t)*3)})});
  }

  // Glaze: a clear ice shell snaps shut around the creature, icicles hang off
  // it and sparks crawl over it while it is stunned. Then it cracks off.
  function glaze(g){
    const r=(g.r||.6)+.22,hy=g.hy||.7,sy=g.abd?.62:Math.max(.55,hy*.72);
    const mat=lam(0xc4ecff);mat.transparent=true;mat.opacity=.42;mat.emissive=new THREE.Color(0x2a6a8a);mat.depthWrite=false;
    const shell=new THREE.Mesh(shellGeo,mat);
    const rim=new THREE.Mesh(shellGeo,add(PALE,.35));rim.material.wireframe=true;
    const ics=[];for(let i=0;i<7;i++){const m=new THREE.Mesh(icicleGeo,lam(0xe4f8ff));m.material.emissive=new THREE.Color(0x3a7a9a);m.material.transparent=true;
      const a=i/7*TAU+rnd(-.2,.2);m.userData={a,l:rnd(.7,1.35),rr:rnd(.45,.8)};ics.push(m)}
    const spark=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.95)),spark2=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9));
    const life=1.7,seed=rnd(0,TAU);let re=0,cracked=false;
    const pt=()=>{const a=rnd(0,TAU),e=rnd(-1.1,1.1);return new V(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*sy,Math.sin(a)*Math.cos(e)*r)};
    anim(life,[shell,rim,...ics,spark,spark2],(t,dt,grp)=>{
      grp.visible=!g.dead;if(g.abd){g.abd.getWorldPosition(grp.position);grp.position.y-=.05}else grp.position.copy(gpos(g));
      const snapK=Math.min(1,t/.1),sc=1+(1-snapK)*.8,fade=Math.min(1,(life-t)/.25);
      shell.scale.set(r*sc,sy*sc,r*sc);rim.scale.copy(shell.scale);shell.rotation.y=rim.rotation.y=seed;
      mat.opacity=.42*fade;rim.material.opacity=.35*fade*(1-snapK*.5);
      ics.forEach(m=>{const u=m.userData,grow=Math.min(1,Math.max(0,(t-.06)/.3));
        m.position.set(Math.cos(u.a)*r*u.rr,-sy*.78-.17*u.l*grow,Math.sin(u.a)*r*u.rr);m.scale.set(1,Math.max(.01,u.l*grow),1);m.material.opacity=fade});
      if(t<life-.25){const stunned=g.stun>0;
        if((re-=dt)<=0){re=.06;if(stunned||Math.random()<.3){setGeo(spark,ribbon(jag(pt(),pt(),4,.1),.05));setGeo(spark2,ribbon(jag(pt(),pt(),3,.08),.03))}
          else{setGeo(spark,new THREE.BufferGeometry());setGeo(spark2,new THREE.BufferGeometry())}}
        spark.visible=spark2.visible=re>.025;
        if(Math.random()<dt*6)puff(grp.position.clone().add(new V(rnd(-r,r),-sy*.9,rnd(-r,r))),PALE,{n:1,spd:.2,life:.3,size:.04,g:6});
      }else{spark.visible=spark2.visible=false;
        if(!cracked){cracked=true;if(!g.dead){const c=grp.position.clone();const l=[];for(let i=0;i<9;i++)l.push(c.clone().add(pt()));pellets(l);sfx('ice')}}}
    });
    // Black ice: a glossy irregular sheet under its feet with a white glint.
    const n=7,shape=new THREE.Shape();for(let i=0;i<n;i++){const a=i/n*TAU,rr=rnd(.75,1.15)*(r+.35);i?shape.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):shape.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}
    const sheet=new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),basic(0x9ed4f0,{transparent:true,opacity:0,depthWrite:false}));
    const glint=new THREE.Mesh(new THREE.PlaneGeometry(.9,.07).rotateX(-Math.PI/2),basic(WHITE,{transparent:true,opacity:0,depthWrite:false}));glint.position.y=.01;glint.rotation.y=rnd(0,TAU);
    const edge=new THREE.Mesh(new THREE.RingGeometry(.94,1,7).rotateX(-Math.PI/2),basic(WHITE,{transparent:true,opacity:0,depthWrite:false}));
    const gp=g.pos.clone().setY(.03);
    anim(2.6,[sheet,glint,edge],(t)=>{const k=Math.min(1,t/.25),f=Math.min(1,(2.6-t)/.6);
      sheet.scale.setScalar(.3+.7*k);sheet.material.opacity=.62*k*f;
      edge.scale.setScalar((r+.35)*(.3+.9*k));edge.material.opacity=Math.max(0,.8-t*2);
      glint.position.x=Math.sin(t*1.7)*.25;glint.material.opacity=f*(.35+.35*Math.sin(t*5));
    },gp);
  }

  // One arch from a to b: grows over HOP behind a bright ice pellet, then
  // hangs, flickers and rains sleet until the finale freezes and breaks it.
  function arch(a,b,ctl){
    const f=archFn(a,b),N=16,d=b.clone().sub(a).setY(0),slant=d.lengthSq()>.01?d.normalize().multiplyScalar(.35):new V(.25,0,0);
    const outer=new THREE.Mesh(new THREE.BufferGeometry(),basic(0x5fc0f0,{transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide})),core=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.95)),gold=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.9));
    const head=new THREE.Mesh(new THREE.OctahedronGeometry(.16,0),add(WHITE)),halo=new THREE.Mesh(new THREE.OctahedronGeometry(.32,0),add(ICE,.55));
    const streaks=[];for(let i=0;i<16;i++){const m=new THREE.Mesh(streakGeo,basic(i%3?0xbfe9ff:WHITE,{transparent:true,opacity:.9}));m.visible=false;streaks.push({m,v:new V()})}
    const A={t:0,k:0,frozen:-1,broken:false,f,line:()=>{const l=[];for(let i=0;i<=N;i++)l.push(f(i/N));return l}};
    let fl=0,rain=0;
    A.grp=anim(3.2,[outer,core,gold,head,halo,...streaks.map(s=>s.m)],(t,dt)=>{
      A.t=t;A.k=Math.min(1,t/HOP);const k=A.k;
      if(A.broken){outer.visible=core.visible=gold.visible=head.visible=halo.visible=false}
      else{
        if((fl-=dt)<=0){fl=A.frozen>=0?.5:rnd(.03,.07);const m=Math.max(2,Math.ceil(N*k)),pts=[],pg=[];
          const j=A.frozen>=0?.03:.13;
          for(let i=0;i<=m;i++){const s=i/m*k,p=f(s);if(i&&i<m)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));pts.push(p);
            const q=f(s);if(i&&i<m)q.add(new V(rnd(-.2,.2),rnd(-.2,.2),rnd(-.2,.2)));pg.push(q)}
          setGeo(outer,ribbon(pts,A.frozen>=0?.24:.2));setGeo(core,ribbon(pts,.05));setGeo(gold,ribbon(pg,.06))}
        const live=A.frozen<0;
        outer.material.color.setHex(live?0x5fc0f0:0xeafaff);outer.material.opacity=live?(.6+Math.random()*.3):.95;
        gold.visible=live&&Math.random()<.75;core.visible=live?Math.random()<.85:true;
        head.visible=halo.visible=k<1;if(k<1){const p=f(k);head.position.copy(p);halo.position.copy(p);halo.rotation.set(t*14,t*11,0);
          if(Math.random()<.7)puff(p,Math.random()<.5?PALE:GOLD,{n:1,spd:1,life:.25,size:.06})}
      }
      // Sleet falls from the standing arch and bounces off the grass.
      if(k>=1&&!A.broken){rain-=dt;if(rain<=0){rain=.025;const s=streaks.find(s=>!s.m.visible);
        if(s){const p=f(rnd(.08,.92));s.m.position.copy(p);s.m.visible=true;s.v.set(slant.x*8,-8.5,slant.z*8);
          s.m.lookAt(p.clone().add(s.v));s.m.rotateX(Math.PI/2)}}}
      for(const s of streaks){if(!s.m.visible)continue;s.m.position.addScaledVector(s.v,dt);
        if(s.m.position.y<.12){s.m.visible=false;const q=s.m.position.clone().setY(.06);puff(q,PALE,{n:2,spd:.9,up:1.8,g:9,life:.32,size:.045})}}
    },new V());
    ctl.push(A);return A;
  }

  CAST[KEY]=function(o){
    const c=countsOf(KEY),cssMain=EL.ice.css;
    const tipNow=()=>typeof gem!=='undefined'?gem.getWorldPosition(new V()):o.at.clone();
    const arches=[];
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14);
    const hitS=new Set(),max=5;let dmg=22.4,i=0,from=null;

    // Wind-up: slanting sleet pours into the gem, which glazes into a frosted
    // bead, and two forks of lightning crackle from it down into the ground.
    const bead=new THREE.Mesh(shellGeo,(()=>{const m=lam(0xd4f2ff);m.emissive=new THREE.Color(0x3d86b0);m.transparent=true;return m})());
    const beadG=new THREE.Mesh(new THREE.OctahedronGeometry(1,0),add(ICE,.5));
    const forkA=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.95)),forkB=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.9));
    const fall=[];for(let j=0;j<14;j++){const m=new THREE.Mesh(streakGeo,basic(j%3?PALE:WHITE,{transparent:true,opacity:.9}));fall.push({m,s:rnd(0,1),off:new V(rnd(-1.2,1.2),0,rnd(-1.2,1.2))})}
    const frost=new THREE.Mesh(new THREE.RingGeometry(.35,.95,6,1).rotateX(-Math.PI/2),basic(PALE,{transparent:true,opacity:0,depthWrite:false}));
    let fk=0;
    anim(WIND+.08,[bead,beadG,forkA,forkB,frost,...fall.map(f=>f.m)],(t,dt)=>{
      const tip=tipNow(),k=Math.min(1,t/WIND);
      const sz=.05+.13*k;bead.position.copy(tip);beadG.position.copy(tip);bead.scale.setScalar(sz);beadG.scale.setScalar(sz*1.8*(1+Math.sin(t*50)*.15));
      bead.rotation.set(t*3,t*5,0);beadG.rotation.set(-t*4,t*6,0);
      bead.material.opacity=t>WIND?Math.max(0,1-(t-WIND)/.08):1;beadG.material.opacity=.5*bead.material.opacity;
      fall.forEach(f=>{const s=(f.s+t*2.6)%1,top=tip.clone().add(f.off).add(new V(-.5,2.4,0));
        f.m.position.copy(top.lerp(tip,s));f.m.visible=t<WIND&&s>.05;f.m.lookAt(tip);f.m.rotateX(Math.PI/2);f.m.scale.y=1-s*.5});
      const ground=P.pos.clone().setY(.03);frost.position.copy(ground);frost.rotation.y=t*1.4;frost.scale.setScalar(.4+k*.9);frost.material.opacity=t<WIND?.6*k:0;
      if((fk-=dt)<=0){fk=rnd(.04,.08);const side=new V(Math.cos(t*9)*.5,0,Math.sin(t*9)*.5);
        setGeo(forkA,ribbon(jag(tip,ground.clone().add(side),6,.14),.06));setGeo(forkB,ribbon(jag(tip,ground.clone().sub(side),6,.14),.05))}
      forkA.visible=forkB.visible=t>.12&&t<WIND&&Math.random()<.7;
      if(Math.random()<dt*30)puff(tip,Math.random()<.6?PALE:GOLD,{n:1,spd:1.4,life:.2,size:.05});
    });
    sfx('ice');later(.18,()=>sfx('zap'));

    const finale=()=>later(FIN,()=>{
      arches.forEach(A=>A.frozen=0);sfx('ice');lightAt((from||o.at),WHITE,4);
      later(.16,()=>{sfx('ice');sfx('zap');if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,.12);
        arches.forEach(A=>{A.broken=true;const l=A.line();pellets(l.filter((p,j)=>j%2===0));l.forEach((p,j)=>{if(j%4===0)puff(p,WHITE,{n:2,spd:2,life:.3,size:.06})})})})
    });

    const hop=()=>{
      if(!g||i>=max){finale();return}
      const tg=g,src=from||tipNow(),to=gpos(tg),d=dmg;
      arch(src,to,arches);sfx('zap');
      hitS.add(tg);from=to;dmg*=.88;i++;
      later(HOP,()=>{
        if(!tg.dead){applyFX(tg,d,c,cssMain);glaze(tg);lightAt(tg.pos,ICE,4);sfx('ice');burst(to,PALE,10,4,.1);puff(to,GOLD,{n:5,spd:3,life:.25,size:.06})}
        let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const dd=h.pos.distanceTo(tg.pos);if(dd<nd){nd=dd;nx=h}}
        if(!nx&&alive().includes(tg)&&i<max)nx=tg;g=nx;hop();
      });
    };

    later(WIND,()=>{const tip=tipNow();lightAt(tip,ICE,2);puff(tip,WHITE,{n:8,spd:3,life:.3,size:.07});
      if(!g){
        // No target: three arches spray out ahead and rain on empty ground.
        for(let j=0;j<3;j++){const end=o.at.clone().addScaledVector(o.dir.clone().applyAxisAngle(UP,(j-1)*.3),7+j%2).setY(.05);arch(tip,end,arches)}
        sfx('zap');later(HOP+.25,()=>finale());
      }else hop();
    });
  };
})();
