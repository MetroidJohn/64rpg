// Thunder Vortex (Lightning + Wind + Wind)
// Look: not a funnel but a living hurricane seen from above. The wizard whirls the staff and two wind rings
// spin round its gem while a spark ball swells inside them (wind-up). The ball is hurled down in front of
// the wizard, a thunderclap cracks, and two flat spiral arms of wind (one per Wind) unroll out of it across
// the ground into a wide, bowl-shaped storm disc with a smaller, counter-spinning pair of arms above it.
// The disc roams along the aim. At its eye a crackling spark core hovers on a flickering spindle of lightning
// that joins it to the ground, beads of current race out along the arms, crackles run down whole arms, and
// it scuffs dark spiral skid marks into the grass behind it (travel).
// Every pulse, the wind lashes each creature inside its reach with a spinning crescent gust, and the eye
// flings a curling bolt that bends round with the spin onto one creature, which is left with a ring of
// static sparks tightening round its middle (impact).
// When it runs out, the arms wind back into the eye, the core swells and pops: jagged lightning spokes race
// out across the ground and a dark, glassy spiral is left burnt into the grass, still spitting a few static
// sparks before it fades (linger).
// Gameplay is unchanged from the shared engine (storm form, 1 lightning, 2 wind): a speed 3.2 vortex that
// travels along the aim for 4.8s; every .4s it deals 5.12 damage (3.2 x 1.6) and a .3s stun to creatures
// within 2.5, and zaps one random creature within 4 for 6.4 more. The .4s wind-up plays while the vortex is
// already on its way (the ball lands where it is when the first pulse fires), so even the timing is unchanged.
{
  const WINDC=0x9cffb0,WIND_HI=0xeafff6,BOLT=0xffe14d,BOLT_HI=0xfffbe0,SCORCH=0x26302b,GLASS=0x5f8f86;
  const RV=2.6; // drawn radius of the disc (reach is 2.5)
  const glowMat=(c,op=.8)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const clamp01=x=>Math.min(1,Math.max(0,x));

  // One spiral arm as a flat ribbon. Its triangles are ordered from the eye outward, so drawing only the
  // first part of it (setDrawRange) makes it unroll. The outer end lifts a little, so the disc is a shallow bowl.
  const SEG=26,TURN=1.55*Math.PI;
  const armPt=(s,a0)=>{const th=a0+s*TURN,r=.3+(RV-.3)*Math.pow(s,.85);return [Math.cos(th)*r,.05+.32*s*s,Math.sin(th)*r,th]};
  function armGeo(a0,cIn,cOut){
    const pos=[],col=[],ci=new THREE.Color(cIn),co=new THREE.Color(cOut);
    const edge=(s,side)=>{const [x,y,z,th]=armPt(s,a0);const w=(.1+.42*s)*side;return [x+Math.cos(th)*w,y,z+Math.sin(th)*w]};
    for(let i=0;i<SEG;i++){const s0=i/SEG,s1=(i+1)/SEG;
      const a=edge(s0,-1),b=edge(s0,1),c=edge(s1,-1),d=edge(s1,1);
      pos.push(...a,...b,...c,...b,...d,...c);
      const k0=ci.clone().lerp(co,s0),k1=ci.clone().lerp(co,s1);
      for(const k of [k0,k0,k1,k0,k1,k1])col.push(k.r,k.g,k.b)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}
  const armGeos=[armGeo(0,0xffffff,0xb4ffd2),armGeo(Math.PI,0xffffff,0xb4ffd2)];
  const shadeGeos=[armGeo(0,0x2c5a4c,0x1d3d34),armGeo(Math.PI,0x2c5a4c,0x1d3d34)];
  const scarGeos=[armGeo(0,0x1a201d,SCORCH),armGeo(Math.PI,0x1a201d,SCORCH)];
  const coreGeo=new THREE.IcosahedronGeometry(.22,0),beadGeo=new THREE.OctahedronGeometry(.07,0);
  const ringGeo=new THREE.TorusGeometry(1,.06,3,14).rotateX(Math.PI/2);
  const gustGeo=new THREE.TorusGeometry(1,.07,3,9,2.3).rotateX(Math.PI/2);
  const skidGeo=new THREE.TorusGeometry(.8,.07,2,8,2.6).rotateX(Math.PI/2);
  const leafGeo=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.07,0,0, .07,0,0, 0,0,.16],3));g.computeVertexNormals();return g})();

  CAST['lightning+wind+wind']=function(o){
    const WIND=.4,SPEED=3.2,LIFE=4.8,END=1.0,LINGER=1.4,TICK=.4,R=2.5,ZR=4,M=1.6;
    const C={fire:0,ice:0,lightning:1,wind:2};
    const dir=o.dir.clone().setY(0).normalize(),staff=o.at.clone(),start=o.at.clone().setY(0),land=start.clone().addScaledVector(dir,SPEED*WIND);
    const root=new THREE.Group(),mats=[],geos=[];
    const add=(geo,mat,parent=root)=>{const m=new THREE.Mesh(geo,mat);mats.push(mat);parent.add(m);return m};
    const lineMat=c=>{const m=new THREE.LineBasicMaterial({color:c,transparent:true,opacity:1,depthWrite:false});mats.push(m);return m};
    sfx('wind');

    /* wind-up: two wind rings whirl round the staff gem, a spark ball swells between them */
    const wrings=[0,1].map(i=>{const m=add(ringGeo,glowMat(i?WINDC:WIND_HI,0));m.position.copy(staff);return m});
    const ball=add(coreGeo,glowMat(BOLT,0));ball.position.copy(staff);ball.scale.setScalar(.01);

    /* the disc: two low arms and a smaller counter-spinning pair above */
    const disc=new THREE.Group(),upper=new THREE.Group();root.add(disc);root.add(upper);
    const armMat=()=>new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
    const own=g=>{const c=g.clone();geos.push(c);return c};
    const arms=armGeos.map(g=>add(own(g),armMat(),disc));
    const uppers=armGeos.map(g=>add(own(g),armMat(),upper));upper.scale.set(-.55,.6,.55);
    const shades=shadeGeos.map(g=>{const m=add(own(g),armMat(),disc);m.position.y=-.03;m.scale.set(1.08,1,1.08);m.rotation.y=-.12;return m});
    for(const a of [...arms,...uppers,...shades])a.geometry.setDrawRange(0,0);
    const rim=add(ringGeo,glowMat(WINDC,0),disc);rim.scale.set(RV,1,RV);rim.position.y=.38;

    /* the eye: spark core on a flickering spindle of lightning */
    const core=add(coreGeo,glowMat(BOLT,0)),coreIn=add(coreGeo,glowMat(BOLT_HI,0));
    const column=add(new THREE.CylinderGeometry(.07,.13,2.1,5,1,true).translate(0,1.05,0),glowMat(BOLT,0));
    const spGeo=[0,1].map(()=>{const g=new THREE.BufferGeometry().setFromPoints(Array.from({length:9},()=>new V()));geos.push(g);return g});
    const spindle=spGeo.map((g,i)=>{const l=new THREE.Line(g,lineMat(i?BOLT_HI:BOLT));root.add(l);l.visible=false;l.frustumCulled=false;return l});

    /* beads of current riding out along the arms, and leaves caught in the spin */
    const beads=[];for(let i=0;i<6;i++){const m=add(beadGeo,glowMat(i%2?BOLT:BOLT_HI,0));beads.push({m,arm:i%2,s:i/6,sp:rnd(.7,1)})}
    const leaves=[];for(let i=0;i<10;i++){const m=add(leafGeo,basic(i%2?0x4e8a3a:0x6aa84f,{transparent:true,opacity:0,side:THREE.DoubleSide}));
      leaves.push({m,a:rnd(0,TAU),r:rnd(.8,RV),y:rnd(.15,.9),sp:rnd(2.5,4),ph:rnd(0,TAU)})}

    /* short-lived lines: arm crackles, curling bolts, ground spokes */
    const flick=[];
    function addLine(pts,col,life){for(let k=0;k<2;k++){const g=new THREE.BufferGeometry().setFromPoints(pts.map(p=>k?p.clone().add(new V(rnd(-.04,.04),rnd(-.04,.04),rnd(-.04,.04))):p));
      const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:k?BOLT_HI:col,transparent:true,depthWrite:false}));l.frustumCulled=false;scene.add(l);flick.push({l,life,max:life})}}
    function crackle(arm){const pts=[];const a0=disc.rotation.y,sc=disc.scale.x;
      for(let i=0;i<=10;i++){const s=i/10;const [x,y,z]=armPt(s,arm*Math.PI);const ca=Math.cos(-a0),sa=Math.sin(-a0);
        pts.push(new V(cpos.x+(x*ca-z*sa)*sc+rnd(-.12,.12),y+.08+rnd(0,.12),cpos.z+(x*sa+z*ca)*sc+rnd(-.12,.12)))}
      addLine(pts,BOLT,.12)}
    function curlBolt(from,to){const d=to.clone().sub(from),len=d.length();const side=new V(-d.z,0,d.x).normalize().multiplyScalar(-len*.45*spinDir);
      const ctl=from.clone().lerp(to,.5).add(side).setY(Math.max(from.y,to.y)+.6),pts=[];
      for(let i=0;i<=14;i++){const s=i/14,a=from.clone().lerp(ctl,s),b=ctl.clone().lerp(to,s),p=a.lerp(b,s);
        if(i&&i<14)p.add(new V(rnd(-.15,.15),rnd(-.15,.15),rnd(-.15,.15)));pts.push(p)}
      addLine(pts,BOLT,.26);puff(to,BOLT,{n:8,spd:3,life:.3,size:.08})}

    /* static ring on a zapped creature, crescent gust on a lashed one, skid marks on the ground */
    const fx=[];
    function staticRing(g){const grp=new THREE.Group();root.add(grp);const sp=[0,1,2].map(i=>add(beadGeo,glowMat(i?BOLT:BOLT_HI,1),grp));
      const ln=add(ringGeo,glowMat(BOLT,.6),grp);fx.push({kind:'static',g,grp,sp,ln,t:0,max:.9,r:g.r+.45})}
    function gust(g){const m=add(gustGeo,glowMat(WIND_HI,0));m.position.copy(g.pos).setY((g.hy||.7)*.6);m.rotation.y=rnd(0,TAU);
      fx.push({kind:'gust',g,m,t:0,max:.42,r:g.r+.55});puff(gpos(g),WIND_HI,{n:3,spd:1.6,life:.3,size:.06})}
    function skid(){const m=add(skidGeo,basic(SCORCH,{transparent:true,opacity:.45,depthWrite:false}));m.position.set(cpos.x,.025,cpos.z);m.rotation.y=rnd(0,TAU);m.scale.setScalar(rnd(.8,1.3));
      fx.push({kind:'skid',m,t:0,max:1.8})}

    /* the burnt spiral left behind */
    const scar=new THREE.Group();root.add(scar);scar.visible=false;
    const scars=scarGeos.map(g=>add(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),scar));
    const glints=[];for(let i=0;i<6;i++){const m=add(beadGeo,glowMat(GLASS,0),scar);const s=rnd(.15,.95),[x,,z]=armPt(s,(i%2)*Math.PI);m.position.set(x,.04,z);m.scale.set(1.4,.3,1.4);glints.push(m)}

    /* the driver: keeps the turn waiting like the shared engine's twister, and does the damage ticks */
    let acc=0,spinDir=1;const pos=start.clone(),cpos=land.clone();
    const drv=proj({pos:start.clone().setY(.9),dir,speed:SPEED,size:.01,color:WINDC,life:LIFE,noHit:1,
      update:(p,dt)=>{p.m.visible=false;
        pos.copy(p.m.position).setY(0);acc+=dt;
        if(acc>TICK){acc=0;
          for(const g of alive())if(g.pos.distanceTo(pos)<R){applyFX(g,3.2*M,C,'#9cffb0');gust(g)}
          const ts=alive().filter(g=>g.pos.distanceTo(pos)<ZR);
          if(ts.length){const g=ts[Math.random()*ts.length|0];curlBolt(cpos.clone().setY(1),gpos(g));applyFX(g,4*M,C,'#ffe14d');staticRing(g);lightAt(g.pos,BOLT,3);sfx('zap')}}}});

    let t=0,landed=false,popped=false,ended=-1,skidAcc=0,crAcc=0,spAcc=0;
    area({pos:new V(),life:LIFE+END+LINGER,r:0,every:1e9,obj:root,onUpdate:(a,dt)=>{t+=dt;
      if(!drv.done)pos.copy(drv.m.position).setY(0);
      else if(ended<0)ended=t;
      const e=ended<0?0:clamp01((t-ended)/END);
      if(landed)cpos.lerp(pos,Math.min(1,dt*8));

      /* wind-up */
      const wk=clamp01(t/WIND);
      wrings.forEach((m,i)=>{const on=t<WIND;m.visible=on;if(!on)return;m.position.copy(staff);
        m.rotation.set(i?.5+t*3:-.5-t*3,t*(i?14:-14),i?.3:-.3);m.scale.setScalar(.15+.35*ease(wk));m.material.opacity=.9*Math.sin(wk*Math.PI*.9+.2)});
      if(t<WIND*.75){ball.position.copy(staff);ball.scale.setScalar(.3+1.1*ease(t/(WIND*.75))*(1+.15*Math.sin(t*60)));ball.material.opacity=.95;
        if(Math.random()<dt*30)puff(staff,BOLT,{n:1,spd:2,life:.18,size:.05})}
      else if(t<WIND){const k=(t-WIND*.75)/(WIND*.25);ball.position.copy(staff).lerp(land.clone().setY(.15),k*k);ball.material.opacity=.95}
      else ball.visible=false;
      if(!landed&&t>=WIND){landed=true;sfx('boom');B.shake=Math.max(B.shake,.25);lightAt(land,BOLT,4);
        burst(land.clone().setY(.3),BOLT,14,5,.1);puff(land.clone().setY(.2),WIND_HI,{n:14,spd:4,up:.2,life:.5,size:.1})}

      /* the disc */
      const unroll=landed?ease((t-WIND)/.45):0,collapse=ended<0?0:ease(e/.5),alive_=landed&&!popped;
      const spin=7+collapse*16;disc.rotation.y-=dt*spin*spinDir;upper.rotation.y+=dt*(spin*.8)*spinDir;
      const dsc=Math.max(.02,1-collapse*.96);disc.scale.set(dsc,1,dsc);
      disc.position.set(cpos.x,0,cpos.z);upper.position.set(cpos.x,1.05+Math.sin(t*3)*.08,cpos.z);upper.scale.set(-.55*dsc,.6,.55*dsc);
      const n=Math.floor(SEG*unroll)*6;
      arms.forEach(m=>{m.geometry.setDrawRange(0,n);m.material.opacity=alive_?.9:0});
      uppers.forEach(m=>{m.geometry.setDrawRange(0,n);m.material.opacity=alive_?.55:0});
      shades.forEach(m=>{m.geometry.setDrawRange(0,n);m.material.opacity=alive_?.45:0});
      rim.material.opacity=alive_?.35*unroll*(1-collapse)*(.7+.3*Math.sin(t*9)):0;

      /* eye */
      const cy=1.0+Math.sin(t*4)*.08,cs=(1+.6*collapse*collapse)*(1+.18*Math.sin(t*47));
      core.position.set(cpos.x,cy,cpos.z);coreIn.position.copy(core.position);
      core.scale.setScalar(alive_?unroll*cs*1.5:0);coreIn.scale.setScalar(alive_?unroll*cs*.7:0);
      core.material.opacity=.75;coreIn.material.opacity=1;core.rotation.y+=dt*9;core.rotation.x+=dt*5;
      spAcc+=dt;if(alive_&&unroll>.3&&spAcc>.05){spAcc=0;spGeo.forEach(g=>{const P3=g.attributes.position;
        for(let i=0;i<9;i++){const h=i/8*2.1,j=i===0||i===8?0:.18;P3.setXYZ(i,cpos.x+rnd(-j,j),h,cpos.z+rnd(-j,j))}P3.needsUpdate=true})}
      spindle.forEach(l=>{l.visible=alive_&&unroll>.3&&Math.random()>.15});
      column.position.set(cpos.x,0,cpos.z);column.scale.set(1+.4*Math.sin(t*37),unroll,1+.4*Math.sin(t*37));column.material.opacity=alive_?.55*unroll*(.6+.4*Math.random()):0;

      /* beads, crackles, leaves, skid marks */
      for(const b of beads){b.s+=dt*b.sp*(1+collapse*3)*(ended<0?1:-1);if(b.s>1)b.s-=1;if(b.s<0)b.s+=1;
        const [x,y,z]=armPt(b.s,b.arm*Math.PI),ca=Math.cos(-disc.rotation.y),sa=Math.sin(-disc.rotation.y);
        b.m.position.set(cpos.x+(x*ca-z*sa)*dsc,y+.12,cpos.z+(x*sa+z*ca)*dsc);b.m.material.opacity=alive_&&b.s<unroll?.95:0;b.m.rotation.y+=dt*12}
      crAcc+=dt;if(alive_&&unroll>.9&&crAcc>.16){crAcc=0;crackle(Math.random()<.5?0:1)}
      for(const l of leaves){l.a-=dt*l.sp*spinDir*(1+collapse*2);const r=l.r*dsc;l.m.position.set(cpos.x+Math.cos(l.a)*r,l.y+Math.sin(t*5+l.ph)*.12,cpos.z+Math.sin(l.a)*r);
        l.m.rotation.set(t*7+l.ph,-l.a,t*5);l.m.material.opacity=alive_?unroll:0}
      if(alive_&&unroll>.9&&Math.random()<dt*24){const a2=rnd(0,TAU),r=rnd(1,RV)*dsc;puff(cpos.clone().add(new V(Math.cos(a2)*r,.1,Math.sin(a2)*r)),WIND_HI,{n:1,spd:.9,up:.6,life:.35,size:.06})}
      skidAcc+=dt;if(alive_&&unroll>.9&&ended<0&&skidAcc>.3){skidAcc=0;skid()}

      /* the pop */
      if(ended>=0&&!popped&&e>=.5){popped=true;const c=cpos.clone();sfx('boom');sfx('zap');B.shake=Math.max(B.shake,.35);lightAt(c,BOLT,7);
        burst(c.clone().setY(1),BOLT,22,7,.13);burst(c.clone().setY(.4),WIND_HI,16,5,.12);
        for(let i=0;i<7;i++){const an=i/7*TAU+rnd(-.2,.2),pts=[];for(let j=0;j<=8;j++){const r=j/8*(R+.6);pts.push(new V(c.x+Math.cos(an)*r+(j?rnd(-.2,.2):0),.06,c.z+Math.sin(an)*r+(j?rnd(-.2,.2):0)))}addLine(pts,BOLT,.4)}
        scar.visible=true;scar.position.set(c.x,.02,c.z);scar.rotation.y=disc.rotation.y}
      if(scar.visible){const k=ease((t-ended-END*.5)/.25),fade=Math.min(1,(a.life-t)/.8);
        scars.forEach(m=>{m.geometry.setDrawRange(0,SEG*6);m.material.opacity=.72*k*fade});
        glints.forEach((m,i)=>m.material.opacity=fade*(.5+.5*Math.sin(t*6+i*2)));
        if(Math.random()<dt*10*fade){const i=Math.random()*glints.length|0,q=glints[i].getWorldPosition(new V());puff(q.setY(.1),BOLT,{n:2,spd:1.2,up:1.5,life:.25,size:.05})}}

      /* short-lived lines */
      for(let i=flick.length-1;i>=0;i--){const f=flick[i];f.life-=dt;f.l.material.opacity=Math.max(0,f.life/f.max);
        if(f.life<=0){scene.remove(f.l);f.l.geometry.dispose();f.l.material.dispose();flick.splice(i,1)}}

      /* per-creature effects and skid marks */
      for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;const k=f.t/f.max;
        if(f.kind==='static'){const c=gpos(f.g);f.grp.position.copy(c);const r=f.r*(1-.55*ease(k));
          f.sp.forEach((m,j)=>{const an=t*14+j*TAU/3;m.position.set(Math.cos(an)*r,Math.sin(t*20+j)*.08,Math.sin(an)*r)});
          f.ln.scale.set(r,1,r);f.ln.material.opacity=.6*(1-k);f.sp.forEach(m=>m.material.opacity=1-k*k);
          if(Math.random()<dt*14)puff(c,BOLT,{n:1,spd:1.5,life:.15,size:.04})}
        else if(f.kind==='gust'){f.m.position.x=f.g.pos.x;f.m.position.z=f.g.pos.z;f.m.rotation.y-=dt*14*spinDir;
          f.m.scale.setScalar(f.r*(1.3-.4*ease(k)));f.m.material.opacity=.9*Math.sin(Math.min(1,k)*Math.PI)}
        else f.m.material.opacity=.45*(1-k);
        if(k>=1){(f.grp||f.m).visible=false;fx.splice(i,1)}}

      if(a.t>=a.life){for(const f of flick){scene.remove(f.l);f.l.geometry.dispose();f.l.material.dispose()}flick.length=0;
        for(const m of mats)m.dispose();for(const g of geos)g.dispose()}
    }});
  };
}
