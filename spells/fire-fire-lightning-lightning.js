// Plasma Chain (Fire + Fire + Lightning + Lightning)
// A plasma bolas: two white-hot plasma balls (one per Fire) tied together by a
// braided double cord of lightning (one strand per Lightning), gold and violet.
// Wind-up: the wizard whirls the bolas over the staff, the balls swinging wider
// and faster with flame trails. Throw: it flies out spinning end over end,
// tilted toward the camera, its trails drawing a spiral and molten drips
// falling to the grass as little slag beads. On arrival it wraps the creature:
// the balls spiral in tight and fast, their trails coiling into rings, and the
// cord welds shut with a white flash and a shower of falling welding sparks.
// What is left behind is a glowing plasma shackle, a chain link welded around
// the creature. Every further hit on the same creature forges another link,
// crossed through the last, so a creature hit several times wears a short
// chain. The links crackle and drip while it burns, cool from white to cherry
// red, then drop to the ground as cooling slag rings. After the last hit the
// bolas rises and its two balls spiral into each other and fuse in a flash.
// Ember Chain is a whip of ember beads, Chain Lightning throws links from a
// cloud, Gale Chain flies a kite, Sleet Chain arches sleet bolts, Plasma Lance
// is a beam and Plasma Bomb a caged bomb; Plasma Chain is a spinning bolas
// that welds chain links onto what it hits.
// Gameplay is unchanged from the shared engine: the first creature in a wide
// cone (range 14) or the nearest one, up to 6 hits, each jumping to the
// nearest unhit creature within 8 (or the same one again if none is left),
// 30.8 damage falling by 12% per hit, 3.5 s burn and 0.6 s stun on each hit.
// Timing tweak: a 0.45 s wind-up, a short throw, then each hit takes 0.18 s
// to wrap and 0.16 s to fly on (was 0.11 s between hops). The fuse at the end
// does no damage. Six hits resolve in about 2.9 s, inside the 3.2 s turn limit.
(function(){
  const KEY='fire+fire+lightning+lightning';
  const FLAME=0xff6a1a,EMBER=0xff9a2a,DEEP=0xc8280a,GOLD=0xffe14d,PALE=0xfff3b0,WHITE=0xffffff,VIOLET=0xd9a6ff,PLASMA=0xa055ff;
  const sol=(c,o=1)=>basic(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];
  const CHARGE=.45,HOP=.16,WRAP=.18,FUSE=.22,MAX=6,TRAIL=14;

  // Flat quads crossed on up to three axes along a polyline, tapering from w0 to w1.
  function ribbon(lines,w0,w1){
    if(w1===undefined)w1=w0;const pos=[],d=new V(),s=new V();
    for(const pts of lines){const n=pts.length-1;for(let i=0;i<n;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a);if(d.lengthSq()<1e-6)continue;d.normalize();
      const wa=(w0+(w1-w0)*i/n)/2,wb=(w0+(w1-w0)*(i+1)/n)/2;
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize();
        pos.push(a.x-s.x*wa,a.y-s.y*wa,a.z-s.z*wa, a.x+s.x*wa,a.y+s.y*wa,a.z+s.z*wa, b.x+s.x*wb,b.y+s.y*wb,b.z+s.z*wb,
                 a.x-s.x*wa,a.y-s.y*wa,a.z-s.z*wa, b.x+s.x*wb,b.y+s.y*wb,b.z+s.z*wb, b.x-s.x*wb,b.y-s.y*wb,b.z-s.z*wb)}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));out.push(p)}return out}
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}

  // Shared shapes, kept alive between casts.
  const coreGeo=new THREE.IcosahedronGeometry(.15,0),shellGeo=new THREE.IcosahedronGeometry(.25,0),haloGeo=new THREE.IcosahedronGeometry(.36,0);
  const linkGeo=flat(new THREE.TorusGeometry(1,.13,4,8)),linkGlowGeo=flat(new THREE.TorusGeometry(1,.24,4,8));
  const beadGeo=new THREE.CircleGeometry(1,6).rotateX(-Math.PI/2),flashGeo=new THREE.IcosahedronGeometry(1,0);
  const ringGeo=new THREE.RingGeometry(.82,1,12,1).rotateX(-Math.PI/2);
  const keep=new Set([coreGeo,shellGeo,haloGeo,linkGeo,linkGlowGeo,beadGeo,flashGeo,ringGeo]);
  // Runs fn(t,dt,grp,a) every frame inside a game "area", so battle end clears it.
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));
    const a=area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{fn(a.t,dt,grp,a);
      if(a.t>=a.life)grp.traverse(m=>{if(m.isMesh){if(!keep.has(m.geometry))m.geometry.dispose();m.material.dispose()}})}});
    grp.userData.area=a;return grp}
  const tipNow=o=>typeof gem!=='undefined'?gem.getWorldPosition(new V()):o.at.clone();
  const shake=v=>{if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,v)};
  const body=g=>g.abd?g.abd.getWorldPosition(new V()):gpos(g);
  // Cooling colour of hot metal: k 0 = white hot, 1 = dull dark red.
  const HEAT=[new THREE.Color(PALE),new THREE.Color(GOLD),new THREE.Color(EMBER),new THREE.Color(DEEP),new THREE.Color(0x3a0c06)];
  function heat(c,k){k=Math.max(0,Math.min(.999,k))*(HEAT.length-1);const i=k|0;return c.copy(HEAT[i]).lerp(HEAT[i+1],k-i)}

  // ---------- slag: molten drips that land and cool on the grass ----------
  function slag(p,s){
    const m=new THREE.Mesh(beadGeo,basic(PALE,{transparent:true}));m.scale.setScalar(s);m.rotation.y=rnd(0,TAU);
    anim(1.9,[m],t=>{heat(m.material.color,.15+t/1.9*.85);m.material.opacity=Math.min(1,(1.9-t)*2.5)},new V(p.x,.03,p.z));
    puff(new V(p.x,.08,p.z),EMBER,{n:2,spd:.8,life:.3,size:.04,g:4,up:1});
  }
  function drip(from){const h=Math.max(.05,from.y),dt=Math.sqrt(2*h/9);
    puff(from,Math.random()<.5?EMBER:GOLD,{n:1,spd:.1,life:dt*1.1,size:.06,g:9});
    later(dt,()=>slag(from,rnd(.07,.13)))}

  // ---------- plasma shackles: welded chain links on a creature ----------
  const chains=new WeakMap();
  function forgeLink(g,dur){
    let ch=chains.get(g);
    if(!ch||!areas.includes(ch.area)||ch.fall){ch=newChain(g);chains.set(g,ch)}
    ch.area.life=Math.max(ch.area.life,ch.area.t+dur+.6);ch.until=ch.area.t+dur;
    if(ch.links.length<3){
      const i=ch.links.length,r=((g.r||.6)+.18)*(1-.14*i);
      const m=new THREE.Mesh(linkGeo,basic(WHITE,{transparent:true})),glow=new THREE.Mesh(linkGlowGeo,sol(EMBER,.35));
      const lk=new THREE.Group();lk.add(m);lk.add(glow);lk.scale.set(r,r,r*.8);ch.grp.add(lk);
      ch.links.push({lk,m,glow,i,r,born:ch.area.t});
    }else ch.links.forEach(l=>l.born=ch.area.t); // reheat the chain
  }
  function newChain(g){
    const arc=new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),arcW=new THREE.Mesh(new THREE.BufferGeometry(),add(VIOLET,.9));
    const ch={links:[],until:0,fall:false};let re=0,side=null,yaw=rnd(0,TAU);
    ch.grp=anim(1,[arc,arcW],(t,dt,grp,a)=>{
      if(!ch.fall&&(g.dead||t>=ch.until)){ch.fall=true;ch.fallT=t;ch.fallFrom=ch.links.map(l=>l.lk.position.clone());a.life=t+2.2}
      if(!side){const d=camera.position.clone().sub(g.pos).setY(0).normalize();side=new V(-d.z,0,d.x);yaw=Math.atan2(side.x,side.z)}
      const c=body(g);
      ch.links.forEach((l,j)=>{
        const age=t-l.born,k=Math.min(1,age/1.2),pulse=1+Math.max(0,1-age*6)*.5;
        if(!ch.fall){
          // Link 0 lies flat round the body, link 1 stands up through it facing the camera, link 2 lies flat above.
          const y=j===0?-.05:j===1?l.r*.75:l.r*1.45;l.lk.position.set(c.x,c.y+y+Math.sin(t*3+j)*.03,c.z);
          if(j===1)l.lk.rotation.set(0,yaw+Math.PI/2,0);else l.lk.rotation.set(Math.PI/2+Math.sin(t*2+j)*.08,0,t*.6*(j?-1:1));
          l.lk.scale.set(l.r*pulse,l.r*pulse,l.r*.8*pulse);
          heat(l.m.material.color,k*.55+Math.sin(t*20+j*2)*.03);l.glow.material.opacity=.35*(1-k*.5)+(age<.1?.4:0);
          if(Math.random()<dt*3)puff(l.lk.position.clone().add(new V(rnd(-l.r,l.r),-.05,rnd(-l.r,l.r))),EMBER,{n:1,spd:.1,life:.5,size:.04,g:8});
        }else{
          // Dropped: the link falls flat to the ground and cools into a slag ring.
          const u=t-ch.fallT,f=Math.min(1,u/.3),p0=ch.fallFrom[j];
          l.lk.position.set(p0.x+(j-1)*.25*f,Math.max(.03,p0.y-(p0.y-.03)*f*f),p0.z);
          l.lk.rotation.set(Math.PI/2,0,l.lk.rotation.z);l.lk.scale.set(l.r*(1+.15*f),l.r*(1+.15*f),l.r*.35);
          if(u>=.3&&!l.landed){l.landed=1;burst(l.lk.position.clone().setY(.1),EMBER,8,2.5,.06);sfx('fizz')}
          heat(l.m.material.color,.55+u/2.2*.45);l.m.material.opacity=Math.min(1,(a.life-t)*2);l.glow.material.opacity=.25*Math.max(0,1-u);
        }
      });
      // Crackling arcs hopping round the links.
      if((re-=dt)<=0){re=.05;const gl=[],wl=[];
        if(!ch.fall)ch.links.forEach(l=>{if(Math.random()<.45)return;const a0=rnd(0,TAU),a1=a0+rnd(.8,2.2);
          const pt=an=>new V(Math.cos(an)*l.r,Math.sin(an)*l.r,0).applyEuler(l.lk.rotation).add(l.lk.position);
          const pts=jag(pt(a0),pt(a1),4,.12);(Math.random()<.6?gl:wl).push(pts)});
        setGeo(arc,ribbon(gl,.06));setGeo(arcW,ribbon(wl,.05))}
    });
    ch.area=ch.grp.userData.area;return ch;
  }

  // ---------- the bolas ----------
  // Its centre, size, spin and tilt come from the current move (bol.go).
  function bolas(o){
    const side=new V(-o.dir.z,0,o.dir.x);
    const ball=()=>{const g=new THREE.Group(),core=new THREE.Mesh(coreGeo,basic(WHITE)),shell=new THREE.Mesh(shellGeo,sol(FLAME,.7)),halo=new THREE.Mesh(haloGeo,sol(DEEP,.35));
      g.add(halo);g.add(shell);g.add(core);g.userData={core,shell,halo,hist:[]};return g};
    const balls=[ball(),ball()];
    const cordG=new THREE.Mesh(new THREE.BufferGeometry(),sol(GOLD)),cordV=new THREE.Mesh(new THREE.BufferGeometry(),sol(VIOLET)),cordW=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE,.8));
    const trails=[0,1].map(()=>new THREE.Mesh(new THREE.BufferGeometry(),sol(EMBER,.55)));
    const trailsHot=[0,1].map(()=>new THREE.Mesh(new THREE.BufferGeometry(),sol(PALE,.6)));
    const bol={c:tipNow(o).add(new V(0,.45,0)),R:.15,th:0,tilt:.3,mv:null,dripT:0,on:true};
    let re=0;
    bol.go=(kind,opt)=>{bol.mv={kind,t0:bol.t||0,c0:bol.c.clone(),R0:bol.R,tilt0:bol.tilt,...opt}};
    bol.grp=anim(9,[...trails,...trailsHot,cordG,cordV,cordW,...balls],(t,dt,grp,a)=>{
      bol.t=t;const mv=bol.mv;if(!mv)return;
      const k=Math.min(1,(t-mv.t0)/mv.dur),e=1-(1-k)*(1-k);let rate=20;
      if(mv.kind==='whirl'){bol.c.copy(tipNow(o)).add(new V(0,.45+.15*k,0));bol.R=.15+.5*k;rate=5+19*k;bol.tilt=.25}
      else if(mv.kind==='fly'){const to=mv.to();const L=mv.c0.distanceTo(to);
        bol.c.copy(mv.c0).lerp(to,e).add(new V(0,Math.sin(Math.PI*k)*Math.min(1.6,.25+L*.12),0));bol.R=mv.R0+(.6-mv.R0)*Math.min(1,k*3);rate=24;bol.tilt=mv.tilt0+(.75-mv.tilt0)*Math.min(1,k*3);
        if((bol.dripT-=dt)<=0){bol.dripT=.045;drip(balls[Math.random()*2|0].position.clone())}}
      else if(mv.kind==='hoop'){const to=mv.to();bol.c.copy(to).add(new V(0,Math.sin(Math.PI*k)*1.3+.35*(1-Math.sin(Math.PI*k)),0));bol.R=mv.R0+(.65-mv.R0)*Math.min(1,k*3);rate=26;bol.tilt=.75}
      else if(mv.kind==='wrap'){const at=mv.to(),gr=mv.r||.6;bol.c.copy(at).add(new V(0,.35-.45*e,0));
        bol.R=(gr+.6)+((gr*.75+.12)-(gr+.6))*e;rate=24+22*k;bol.tilt=mv.tilt0*(1-e)}
      else if(mv.kind==='fuse'){bol.c.copy(mv.c0).add(new V(0,1.1*e,0));bol.R=mv.R0*(1-k)*(1-k);rate=26+40*k;bol.tilt=mv.tilt0+(1.2-mv.tilt0)*k}
      bol.th+=rate*dt;
      const w=o.dir.clone().multiplyScalar(Math.cos(bol.tilt)).addScaledVector(UP,Math.sin(bol.tilt));
      const off=side.clone().multiplyScalar(Math.cos(bol.th)*bol.R).addScaledVector(w,Math.sin(bol.th)*bol.R);
      const vis=bol.on;
      balls.forEach((b,i)=>{b.visible=vis;const p=bol.c.clone().addScaledVector(off,i?-1:1);b.position.copy(p);
        const ud=b.userData,fl=1+Math.sin(t*40+i*3)*.15;ud.shell.scale.setScalar(fl);ud.halo.scale.setScalar(1.05+Math.sin(t*23+i)*.2);
        ud.shell.material.color.setHex(Math.random()<.25?EMBER:FLAME);b.rotation.set(t*9+i,t*6,0);
        ud.hist.unshift(p.clone());if(ud.hist.length>TRAIL)ud.hist.length=TRAIL;
        if(vis&&ud.hist.length>2){setGeo(trails[i],ribbon([ud.hist],.3,.02));setGeo(trailsHot[i],ribbon([ud.hist.slice(0,6)],.13,.02))}
        trails[i].visible=trailsHot[i].visible=vis&&ud.hist.length>2;
        if(vis&&Math.random()<dt*25)puff(p,Math.random()<.6?EMBER:GOLD,{n:1,spd:.6,life:.3,size:.05,g:2});
      });
      // The cord: two strands braided round the line between the balls, re-rolled to crackle.
      cordG.visible=cordV.visible=cordW.visible=vis&&bol.R>.04;
      if((re-=dt)<=0&&vis){re=.035;const A=balls[0].position,Bp=balls[1].position,d=Bp.clone().sub(A),n=12;
        const p1=d.clone().cross(UP);if(p1.lengthSq()<1e-4)p1.set(1,0,0);p1.normalize();const p2=d.clone().cross(p1).normalize();
        const strand=ph=>{const pts=[];for(let i=0;i<=n;i++){const u=i/n,an=u*TAU*2+ph+t*30,r=Math.sin(Math.PI*u)*.1;
          const p=A.clone().addScaledVector(d,u).addScaledVector(p1,Math.cos(an)*r).addScaledVector(p2,Math.sin(an)*r);
          if(i&&i<n)p.add(new V(rnd(-.04,.04),rnd(-.04,.04),rnd(-.04,.04)));pts.push(p)}return pts};
        setGeo(cordG,ribbon([strand(0)],.09));setGeo(cordV,ribbon([strand(Math.PI)],.09));setGeo(cordW,ribbon([jag(A,Bp,6,.05)],.03))}
      cordW.material.opacity=Math.random()<.8?.8:.2;
      if(bol.ended&&!bol.closing){bol.closing=true;a.life=t+.02}
    });
    return bol;
  }

  // ---------- welds and the final fuse ----------
  function flare(p,s,col,life){
    const m=new THREE.Mesh(flashGeo,sol(col||WHITE,.95));m.scale.setScalar(.01);
    anim(life||.14,[m],t=>{const k=t/(life||.14);m.scale.setScalar(s*(.3+.7*Math.sqrt(k)));m.material.opacity=.95*(1-k);m.rotation.set(t*9,t*7,0)},p.clone());
  }
  function weld(p,big){
    flare(p,big?.6:.45,WHITE,.12);
    puff(p,WHITE,{n:big?10:7,spd:3.5,life:.55,size:.045,g:11,up:.9});
    puff(p,GOLD,{n:big?14:10,spd:3,life:.6,size:.05,g:10,up:.7});
    burst(p,FLAME,big?10:7,3,.1);lightAt(p,PALE,big?7:5);sfx('zap');sfx('fire');shake(big?.25:.16);
  }
  function fuse(p){
    flare(p,1.3,PALE,.3);flare(p,.7,WHITE,.18);
    const ring=new THREE.Mesh(ringGeo,sol(GOLD,.9)),ring2=new THREE.Mesh(ringGeo,sol(PLASMA,.7));
    anim(.4,[ring,ring2],t=>{const k=t/.4;ring.scale.setScalar(.3+3*Math.sqrt(k));ring2.scale.setScalar(.2+2.2*Math.sqrt(k));ring.material.opacity=.9*(1-k);ring2.material.opacity=.7*(1-k);ring2.rotation.z=.3},p.clone());
    for(let i=0;i<5;i++){const an=i/5*TAU+rnd(-.3,.3),g=new V(p.x+Math.cos(an)*rnd(1.2,2),0,p.z+Math.sin(an)*rnd(1.2,2));zap(p,g,i%2?GOLD:VIOLET,.3);later(.05,()=>slag(g,rnd(.12,.2)))}
    burst(p,FLAME,22,5,.14);burst(p,GOLD,14,6,.1);puff(p,WHITE,{n:14,spd:4,life:.7,size:.05,g:10,up:.5});
    lightAt(p,WHITE,9);sfx('boom');sfx('zap');shake(.32);
  }

  CAST[KEY]=function(o){
    const c={fire:2,ice:0,lightning:2,wind:0},col=EL.fire.css;
    let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14),hitS=new Set(),dmg=14*2.2,i=0,prev=null;
    const bol=bolas(o);bol.go('whirl',{dur:CHARGE});
    sfx('windup');later(.15,()=>sfx('whoosh'));later(.32,()=>{sfx('whoosh');sfx('lightning')});
    const end=()=>{bol.go('fuse',{dur:FUSE});later(FUSE,()=>{bol.on=false;bol.ended=true;fuse(bol.c.clone())})};
    later(CHARGE,()=>{
      sfx('whoosh');
      if(!g){ // nothing to hit: the bolas flies out, wraps thin air and fuses
        const p=P.pos.clone().addScaledVector(o.dir,7);p.y=.7;
        bol.go('fly',{to:()=>p,dur:.3});later(.3,()=>{bol.go('wrap',{to:()=>p,r:.4,dur:WRAP});later(WRAP,()=>{weld(p,false);end()})});return}
      const hop=first=>{
        if(!g||i>=MAX){end();return}
        const tg=g,same=tg===prev,to=()=>body(tg).add(new V(0,.05,0));hitS.add(tg);
        const L=bol.c.distanceTo(to()),dur=first?Math.min(.32,.16+L*.012):HOP;
        if(same)bol.go('hoop',{to,dur});else bol.go('fly',{to,dur});
        if(!first)sfx('whoosh');
        later(dur,()=>{
          bol.go('wrap',{to,r:tg.r||.6,dur:WRAP});sfx('lightning');
          later(WRAP,()=>{
            const at=to();
            if(!tg.dead){applyFX(tg,dmg,c,col);if(!tg.dead)forgeLink(tg,1.5+c.fire)}
            weld(at,i===0);
            dmg*=.88;i++;prev=tg;
            let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const d=h.pos.distanceTo(tg.pos);if(d<nd){nd=d;nx=h}}
            if(!nx&&alive().includes(tg)&&i<MAX)nx=tg;g=nx;hop(false);
          });
        });
      };
      hop(true);
    });
  };
})();
