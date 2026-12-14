// Flame Ring (fire + wind)
// Look: a hex sigil burns into the ground under the wizard while two twisting ribbons, one of
// flame and one of pale wind, spiral up around them into a little fire tornado (wind-up).
// The tornado slams down and bursts outward as a spinning wall of wind-swept flame tongues,
// crowned by two rings of gale, with flaming streaks racing ahead and a charred band dragged
// along the ground behind it (travel). Every creature it reaches is wrapped in its own small
// fire twister that coils up its body (impact). Afterwards the burnt ring smoulders, three ember
// dust devils wander along it and grey ash flakes sway down (linger).
// Gameplay is unchanged: ring grows from 0.5 at 10 units/s for 0.75 s around the wizard,
// 15 damage and a 3 s burn to each creature it reaches. The only change is a 0.4 s wind-up
// before the ring leaves; hits are scheduled with later() so the turn waits for them.
{
  const HOT=0xfff2b0,MID=0xffa030,DEEP=0xe2380e,GALE=0xc8ffd8,GALE2=0x9cffb0,CHAR=0x24160e,ASH=0x6a625c;
  const add=o=>({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,...o});
  const UP=new V(0,1,0),ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const WIND=.4,R0=.5,SPEED=10,GROW=.75;

  // vertex-coloured gradient from a (y=0) to b (y=h)
  function grad(g,h,a,b,m){const pos=g.attributes.position,col=[],ca=new THREE.Color(a),cb=new THREE.Color(b),cm=new THREE.Color(m===undefined?a:m),c=new THREE.Color();
    for(let i=0;i<pos.count;i++){const k=Math.min(1,Math.max(0,pos.getY(i)/h));if(m===undefined)c.copy(ca).lerp(cb,k);else if(k<.5)c.copy(ca).lerp(cm,k*2);else c.copy(cm).lerp(cb,k*2-1);col.push(c.r,c.g,c.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}
  // 5-sided flame tongue, base at y=0
  const tongueGeo=grad(flat(new THREE.ConeGeometry(.16,1,5,1).translate(0,.5,0)),1,DEEP,HOT,MID);
  // a tapering helix ribbon (3-sided tube) rising from y=0 to y=h
  function helixGeo(turns,r,h,tube,a,b,phase=0,m){
    const pts=[];for(let i=0;i<=24;i++){const k=i/24,an=phase+k*turns*TAU,rr=r*(1-.45*k);pts.push(new V(Math.cos(an)*rr,k*h,Math.sin(an)*rr))}
    return grad(flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,tube,3,false)),h,a,b,m)}
  const whirlFire=helixGeo(2.2,1.25,2.6,.09,DEEP,HOT,0,MID),whirlWind=helixGeo(2.2,1.45,2.9,.06,GALE2,0xffffff,Math.PI);
  const twistFire=helixGeo(1.6,1,1,.07,DEEP,HOT,0,MID),twistWind=helixGeo(1.6,1.15,1.1,.045,GALE2,0xffffff,Math.PI);
  const devilGeo=helixGeo(2,.32,1.3,.05,DEEP,MID);
  const galeGeo=new THREE.BoxGeometry(.05,.05,1);
  const sigilGeo=new THREE.RingGeometry(.82,1,6).rotateX(-Math.PI/2),sigilIn=new THREE.RingGeometry(.4,.5,6,1,0).rotateX(-Math.PI/2).rotateY(Math.PI/6);
  const charGeo=new THREE.RingGeometry(.91,1,36,1).rotateX(-Math.PI/2),edgeGeo=new THREE.RingGeometry(.975,1,36,1).rotateX(-Math.PI/2);
  const streakGeo=new THREE.BoxGeometry(.06,.06,1);
  const ashGeo=new THREE.CircleGeometry(.08,3);

  CAST['fire+wind']=function(o){
    const c=P.pos.clone().setY(0),root=new THREE.Group(),mats=[],fx=[];
    const put=(geo,mat,parent=root)=>{const m=new THREE.Mesh(geo,mat);mats.push(mat);parent.add(m);return m};
    // tiny scheduler: f(t,dt) runs from `start` for `life` seconds, then its mesh is hidden
    const run=(start,life,m,f)=>{if(m)m.visible=false;fx.push({start,life,m,f})};
    let t=0;

    /* ---- wind-up: hex sigil + rising fire tornado ---- */
    sfx('fire');later(.15,()=>sfx('wind'));
    const sig=put(sigilGeo,basic(MID,add({opacity:0}))),sig2=put(sigilIn,basic(HOT,add({opacity:0})));
    sig.position.set(c.x,.04,c.z);sig2.position.set(c.x,.045,c.z);
    run(0,WIND+.5,sig,(k,lt)=>{const s=lt<WIND?.4+1.2*ease(lt/WIND):1.6+(lt-WIND)*3;sig.scale.setScalar(s);sig2.scale.setScalar(s*1.1);
      sig.rotation.y=lt*2;sig2.rotation.y=-lt*3;const op=lt<WIND?Math.min(1,lt*6):Math.max(0,1-(lt-WIND)/.5);sig.material.opacity=op*.9;sig2.material.opacity=op});
    const tw=new THREE.Group();tw.position.copy(c);root.add(tw);const hf=put(whirlFire,basic(0xffffff,{vertexColors:true,transparent:true,opacity:0,side:THREE.DoubleSide}),tw),hw=put(whirlWind,basic(0xffffff,add({vertexColors:true,opacity:0})),tw);
    run(0,WIND+.12,tw,(k,lt,dt)=>{const w=Math.min(1,lt/WIND);tw.rotation.y-=dt*(10+w*16);
      // the twister rises out of the ground, tightens, then is slammed back down at release
      const sy=lt<WIND?ease(w*1.4):Math.max(.05,1-(lt-WIND)/.12),sr=1-.35*w;tw.scale.set(sr,sy,sr);
      hf.material.opacity=Math.min(1,lt*5);hw.material.opacity=Math.min(.55,lt*4);
      if(Math.random()<dt*45){const an=rnd(0,TAU),r=rnd(1.4,2.4);puff(c.clone().add(new V(Math.cos(an)*r,.1,Math.sin(an)*r)),Math.random()<.5?MID:DEEP,{n:1,spd:.3,up:3,life:.35,size:.07})}});

    /* ---- travel: wall of flame tongues ---- */
    const front=new THREE.Group();front.position.copy(c);root.add(front);
    const tongueM=basic(0xffffff,{vertexColors:true,transparent:true,opacity:1,side:THREE.DoubleSide});mats.push(tongueM);
    const tongues=[];for(let i=0;i<30;i++){const pv=new THREE.Group(),m=new THREE.Mesh(tongueGeo,tongueM);pv.add(m);front.add(pv);
      tongues.push({pv,m,a:i*TAU/30+rnd(-.05,.05),h:rnd(.8,1.25),ph:rnd(0,TAU),inner:i%2})}
    // two rings of gale dashes riding above the flames, spinning the other way
    const gales=[[1.05,GALE,0],[1.6,GALE2,.5]].map(([y,col,off])=>{const g=new THREE.Group();g.position.y=y;front.add(g);const mat=basic(col,add({opacity:0}));
      const d=[];for(let i=0;i<16;i++){const m=put(galeGeo,mat,g);d.push({m,a:(i+off)*TAU/16})}return {g,mat,d}});
    const streaks=[];for(let i=0;i<14;i++){const m=put(streakGeo,basic(i%3?MID:HOT,add({opacity:0})));const a=rnd(0,TAU);m.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));
      streaks.push({m,a,y:rnd(.15,1.3),sp:rnd(12,15),d:rnd(0,.15)});m.visible=false}
    const charM=put(charGeo,basic(CHAR,{transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide})),edgeM=put(edgeGeo,basic(DEEP,add({opacity:0})));
    charM.position.set(c.x,.028,c.z);edgeM.position.set(c.x,.032,c.z);
    const rAt=lt=>R0+SPEED*Math.min(lt,GROW);
    run(WIND,GROW+.25,front,(k,lt,dt)=>{const r=rAt(lt),kk=Math.min(1,lt/GROW),fade=lt<GROW?1:1-(lt-GROW)/.25;
      front.rotation.y+=dt*2.4;   // the whole wall swirls as it rolls out
      for(const q of tongues){const lean=.55+.35*kk,rr=r+(q.inner?-.18:0);q.pv.position.set(Math.cos(q.a)*rr,0,Math.sin(q.a)*rr);q.pv.rotation.y=-q.a;
        q.m.rotation.set(.45,0,-lean);   // swept outward and sideways by the gale
        const hgt=q.h*(q.inner?1.2:1.8)*(1.15-.65*kk)*(1+.3*Math.sin(t*30+q.ph)+rnd(-.1,.1))*fade;q.m.scale.set(1+kk,Math.max(.01,hgt),1+kk)}
      gales.forEach((g,i)=>{const gr=r+.3+i*.25;g.g.rotation.y=-t*(5+i*2);g.mat.opacity=(i?.45:.6)*fade*Math.min(1,lt*8);
        for(const q of g.d){q.m.position.set(Math.cos(q.a)*gr,Math.sin(t*14+q.a*3)*.1,Math.sin(q.a)*gr);q.m.rotation.y=-q.a;q.m.scale.z=gr*TAU/16*.55}});
      tongueM.opacity=fade;
      if(lt<GROW)for(let i=0;i<4;i++){const an=rnd(0,TAU);puff(c.clone().add(new V(Math.cos(an)*r,.3,Math.sin(an)*r)),Math.random()<.6?MID:HOT,{n:1,spd:.8,up:2,life:.4,size:.12})}});
    for(const s of streaks)run(WIND+s.d,.55,s.m,(k,lt)=>{const r=R0+.3+s.sp*lt;s.m.position.set(c.x+Math.cos(s.a)*r,s.y,c.z+Math.sin(s.a)*r);s.m.scale.z=1+lt*3;s.m.material.opacity=.9*(1-k)});
    // charred band dragged behind the front; it stays and smoulders when the ring stops
    run(WIND,3.6,null,(k,lt)=>{const r=rAt(lt);charM.visible=edgeM.visible=true;const s=Math.max(.6,r-.25);charM.scale.set(s,1,s);edgeM.scale.set(s*1.01,1,s*1.01);
      charM.material.opacity=Math.min(.7,lt*4)*(k<.65?1:1-(k-.65)/.35);
      edgeM.material.opacity=lt<GROW?.9:Math.max(0,.9*(1-(lt-GROW)/1.4))*(.75+.25*Math.sin(lt*14))});
    later(WIND,()=>{sfx('whoosh');sfx('boom');lightAt(c.clone().setY(.4),0xff7a2a,5);B.shake=Math.max(B.shake||0,.16);
      burst(c.clone().setY(.5),HOT,14,5,.14);puff(c.clone().setY(.2),GALE,{n:10,spd:4,life:.3,size:.08})});

    /* ---- linger: ember dust devils + falling ash ---- */
    const R1=rAt(GROW)-.25;
    for(let i=0;i<3;i++){const d=new THREE.Group();root.add(d);const m=put(devilGeo,basic(0xffffff,add({vertexColors:true,opacity:0})),d);const a0=i*TAU/3+rnd(-.3,.3),dirn=i%2?1:-1;
      run(WIND+GROW+.05+i*.12,1.7,d,(k,lt,dt)=>{const a=a0+dirn*lt*.35;d.position.set(c.x+Math.cos(a)*R1,0,c.z+Math.sin(a)*R1);d.rotation.y+=dt*14;
        const g=Math.min(1,lt/.25);d.scale.set(1,g*(1-.4*k),1);m.material.opacity=g*(1-Math.pow(k,2));
        if(Math.random()<dt*14)puff(d.position.clone().setY(rnd(.2,1.1)),Math.random()<.5?MID:DEEP,{n:1,spd:.6,up:1.5,life:.4,size:.06})})}
    for(let i=0;i<22;i++){const m=put(ashGeo,basic(MID,{transparent:true,opacity:1,side:THREE.DoubleSide,depthWrite:false}));
      const a=rnd(0,TAU),r=rnd(1,R1+.5),p=new V(c.x+Math.cos(a)*r,rnd(1.6,3),c.z+Math.sin(a)*r),sw=rnd(0,TAU),spin=new V(rnd(-6,6),rnd(-6,6),rnd(-6,6)),col=new THREE.Color(),ca=new THREE.Color(MID),cb=new THREE.Color(ASH);
      run(WIND+.2+r/SPEED,rnd(1.6,2.4),m,(k,lt,dt)=>{p.y=Math.max(.04,p.y-dt*.9);m.position.set(p.x+Math.cos(sw+lt*4)*.3,p.y,p.z+Math.sin(sw+lt*3)*.3);
        m.rotation.x+=spin.x*dt;m.rotation.y+=spin.y*dt;m.rotation.z+=spin.z*dt;m.material.color.copy(col.copy(ca).lerp(cb,Math.min(1,k*2.5)));m.material.opacity=k<.75?1:1-(k-.75)/.25})}

    /* ---- hits: same rule as before, timed to when the ring reaches each creature ---- */
    for(const g of alive()){const d=g.pos.clone().setY(0).distanceTo(c),reach=Math.min(g.r,.6),lt=(d-R0-reach)/SPEED;
      if(lt>GROW)continue;
      later(WIND+Math.max(0,lt),()=>{if(g.dead)return;hurt(g,15,'#ff9a40');g.burn=Math.max(g.burn,3);g.kb.add(toward(c,g.pos).multiplyScalar(11));
        const gp=gpos(g);lightAt(gp,MID,2.2);burst(gp,HOT,10,4,.12);puff(gp,GALE,{n:6,spd:3,life:.3,size:.07});sfx('fire');
        // a little fire twister coils up the creature
        const tw=new THREE.Group();root.add(tw);const h=(g.hy||.7)*2+.5,s=(g.r||.5)+.25;
        const m1=put(twistFire,basic(0xffffff,{vertexColors:true,transparent:true,opacity:1,side:THREE.DoubleSide}),tw),m2=put(twistWind,basic(0xffffff,add({vertexColors:true,opacity:.5})),tw);
        run(t,1.1,tw,(k,lt,dt)=>{tw.position.copy(g.pos).setY(0);tw.rotation.y-=dt*18;tw.scale.set(s*(1+k*.4),h*ease(lt/.25),s*(1+k*.4));
          m1.material.opacity=1-k*k;m2.material.opacity=.5*(1-k);
          if(Math.random()<dt*25)puff(g.pos.clone().setY(rnd(.2,h)),Math.random()<.5?MID:HOT,{n:1,spd:.6,up:2.5,life:.35,size:.08})})})}

    area({pos:new V(),r:0,life:WIND+GROW+3.7,every:1e9,obj:root,onUpdate:(a,dt)=>{t+=dt;
      for(const f of fx){const lt=t-f.start;if(lt<0)continue;if(lt>f.life){if(f.m)f.m.visible=false;continue}
        if(f.m)f.m.visible=true;f.f(lt/f.life,lt,dt)}
      if(a.t+dt>=a.life)for(const m of mats)m.dispose();
    }});
  };
}
