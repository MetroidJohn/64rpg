// Fireball (fire)
// Look: five embers spiral into the staff and fuse into a faceted fireball crowned by a
// flickering comet of flame tongues that sheds falling cinders. On impact a ring of flame
// petals blooms out of the ground like a lotus, a heat ring rolls outward, smoke rises and a
// glowing hex scorch stays behind. A burned target wears a little crown of licking flames.
// Gameplay is unchanged: speed 15, 12 damage, 3 s burn.
(function(){
  const HOT=0xfff2b0,MID=0xffa030,DEEP=0xe2380e;
  const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
  // a 5-sided flame tongue: base at y=0, vertex coloured deep red at the root to pale yellow at the tip
  function flameGeo(r,h){
    const g=flat(new THREE.ConeGeometry(r,h,5,1).translate(0,h/2,0));
    const pos=g.attributes.position,col=[],a=new THREE.Color(DEEP),b=new THREE.Color(HOT),c=new THREE.Color();
    for(let i=0;i<pos.count;i++){c.copy(a).lerp(b,Math.min(1,pos.getY(i)/h));col.push(c.r,c.g,c.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
  }
  const tongueGeo=flameGeo(.11,.55),petalGeo=flameGeo(.17,1.4),crownGeo=flameGeo(.07,.38);
  const emberGeo=new THREE.TetrahedronGeometry(.07,0),cinderGeo=new THREE.CircleGeometry(.07,3);
  const smokeGeo=new THREE.IcosahedronGeometry(.3,0),ringGeo=new THREE.RingGeometry(.8,1,6).rotateX(-Math.PI/2);
  const fireM=()=>basic(0xffffff,{vertexColors:true,side:THREE.DoubleSide});
  // 16px hex scorch: charred centre, glowing rim specks (bilinear, N64 style)
  const scorchT=tex(16,(x,s)=>{x.clearRect(0,0,s,s);x.fillStyle='rgba(20,8,4,.85)';x.beginPath();
    for(let i=0;i<6;i++){const a=i*TAU/6;x[i?'lineTo':'moveTo'](8+Math.cos(a)*7.5,8+Math.sin(a)*7.5)}x.fill();
    x.fillStyle='#ff7a1a';[[3,8],[12,6],[9,13],[6,3],[13,11]].forEach(([a,b])=>x.fillRect(a,b,1,1));x.fillStyle='#ffd060';x.fillRect(8,8,1,1)});
  const scorchGeo=new THREE.PlaneGeometry(2.2,2.2).rotateX(-Math.PI/2);
  const UP=new V(0,1,0);

  // one runner per cast drives all the custom bits; areas don't hold up the turn
  function runner(life){
    const list=[];
    area({pos:new V(),r:0,life,every:99,onUpdate:(a,dt)=>{
      for(let i=list.length-1;i>=0;i--){const f=list[i];f.t+=dt;
        if(f.t>=f.life||f.tick(f,dt)===false){scene.remove(f.m);list.splice(i,1)}}
      if(a.t+dt>=a.life)list.forEach(f=>scene.remove(f.m));
    }});
    return (m,lifeS,tick)=>{scene.add(m);const f={m,t:0,life:lifeS,tick};list.push(f);return f};
  }

  CAST['fire']=function(o){
    const fx=runner(5),P0=P.pos.clone();
    // 1) wind-up: five embers spiral into the cast point
    sfx('fire');
    for(let i=0;i<5;i++){const m=new THREE.Mesh(emberGeo,basic(i%2?MID:HOT,add)),a0=i*TAU/5;
      fx(m,.26,f=>{const k=f.t/.26,at=o.at.clone().add(P.pos).sub(P0),r=.7*(1-k);
        m.position.set(at.x+Math.cos(a0+k*5)*r,at.y+Math.sin(k*Math.PI)*.25-.1,at.z+Math.sin(a0+k*5)*r);
        m.rotation.x+=.4;m.rotation.y+=.3;m.scale.setScalar(1+k)})}
    later(.26,()=>{
      const at=o.at.clone().add(P.pos).sub(P0);puff(at,HOT,{n:8,spd:3,life:.25,size:.1});lightAt(at,MID,1.8);
      // 2) flight: faceted ball + comet crown of tongues + falling cinders
      const crown=new THREE.Group(),tongues=[];
      for(let i=0;i<7;i++){const t=new THREE.Mesh(tongueGeo,fireM());
        if(i){const a=i*TAU/6;t.position.set(Math.cos(a)*.12,0,Math.sin(a)*.12);t.rotation.set(Math.sin(a)*.45,0,-Math.cos(a)*.45)}else t.scale.set(1.3,1.6,1.3);
        crown.add(t);tongues.push(t)}
      const cf=fx(crown,2,()=>{});let target=null,cin=0,wob=0;
      const pr=proj({pos:at,dir:o.dir,speed:15,size:.2,color:0xff6a1f,core:0xffe0a0,life:1.6,
        update:(p,dt)=>{
          const nw=Math.sin(p.t*16)*.07;p.m.position.y+=nw-wob;wob=nw;          // heat wobble
          p.m.children[1].scale.setScalar(1.8+Math.sin(p.t*40)*.25);
          crown.position.copy(p.m.position);crown.quaternion.setFromUnitVectors(UP,p.vel.clone().normalize().negate());
          crown.rotateY(p.t*9);
          tongues.forEach((t,i)=>{const s=(i?1:1.6)*(1+.35*Math.sin(p.t*31+i*1.7)+rnd(-.12,.12));t.scale.y=s});
          if((cin+=dt)>.035){cin=0;const c=new THREE.Mesh(cinderGeo,basic(Math.random()<.5?MID:DEEP,{...add,side:THREE.DoubleSide,opacity:1}));
            c.position.copy(p.m.position).add(new V(rnd(-.15,.15),rnd(-.1,.1),rnd(-.15,.15)));const v=new V(rnd(-.6,.6),rnd(.2,1),rnd(-.6,.6));
            fx(c,.9,(f,dt)=>{v.y-=6*dt;c.position.addScaledVector(v,dt);if(c.position.y<.03){c.position.y=.03;v.set(0,0,0);c.rotation.set(-Math.PI/2,0,c.rotation.z)}else{c.rotation.x+=dt*9;c.rotation.z+=dt*7}
              c.material.opacity=1-f.t/f.life})}
        },
        onHit:g=>{hurt(g,12,'#ff9a40');g.burn=Math.max(g.burn,3);target=g},
        onEnd:p=>{cf.life=0;impact(fx,p,target)}});
    });
  };

  // 3) impact: lotus of flame petals, rolling heat hex, smoke, scorch; 4) linger: burn crown
  function impact(fx,p,g){
    const gp=p.clone().setY(0);sfx('fire');sfx('boom');lightAt(p,0xff7a2a,3.5);B.shake=Math.max(B.shake||0,.12);
    burst(p,HOT,10,5,.14);burst(p,0xff6a1f,8,3,.2);
    // core flash
    const fl=new THREE.Mesh(new THREE.IcosahedronGeometry(.5,0),basic(HOT,{...add,opacity:1}));fl.position.copy(p);
    fx(fl,.25,f=>{const k=f.t/.25;fl.scale.setScalar(1+k*1.6);fl.material.opacity=1-k});
    // petals: two rings bloom out, lean outward, then curl in and sink
    for(let i=0;i<11;i++){const inner=i>=7,n=inner?4:7,a=(inner?i-7+.5:i)*TAU/n,lean=inner?.3:.85,d=inner?.15:.4;
      const m=new THREE.Mesh(petalGeo,fireM());m.position.set(gp.x+Math.cos(a)*d,.02,gp.z+Math.sin(a)*d);
      const ax=new V(Math.sin(a),0,-Math.cos(a)),sc=inner?1.25:1,del=inner?.05:0;
      fx(m,.95+del,f=>{const t=Math.max(0,f.t-del),k=t/.95;
        const grow=Math.min(1,t/.12),shrink=k>.45?1-(k-.45)/.55:1;
        m.scale.set(sc*(.6+.4*grow),sc*grow*shrink*(1+.15*Math.sin(t*35+i)),sc*(.6+.4*grow));
        m.quaternion.setFromAxisAngle(ax,lean*(1-k*.8)+k*-.25);m.rotateY(t*2)})}
    // rolling heat ring
    const ring=new THREE.Mesh(ringGeo,basic(MID,{...add,opacity:1,side:THREE.DoubleSide}));ring.position.copy(gp).setY(.06);
    fx(ring,.45,f=>{const k=f.t/.45;ring.scale.setScalar(.3+k*2.4);ring.material.opacity=1-k;ring.rotation.y=k*1.2});
    // smoke: flat-shaded grey puffs drifting up
    for(let i=0;i<5;i++){const s=new THREE.Mesh(smokeGeo,lam(0x3a302c));s.material.transparent=true;s.material.depthWrite=false;
      const v=new V(rnd(-.4,.4),rnd(1,1.6),rnd(-.4,.4));s.position.copy(gp).add(new V(rnd(-.4,.4),.6,rnd(-.4,.4)));
      fx(s,1.5+i*.1,(f,dt)=>{const k=f.t/f.life;s.position.addScaledVector(v,dt);s.scale.setScalar(.5+k*1.4);s.material.opacity=Math.min(1,f.t*6)*.7*(1-k);s.rotation.y+=dt})}
    // scorch hex with fading ember glow
    const sc=new THREE.Mesh(scorchGeo,basic(0xffffff,{map:scorchT,transparent:true,depthWrite:false}));sc.position.copy(gp).setY(.025);sc.rotation.y=rnd(0,TAU);
    fx(sc,3.2,f=>{const k=f.t/3.2;sc.material.opacity=k<.7?1:1-(k-.7)/.3;sc.material.color.setRGB(1,1-.4*Math.sin(f.t*6)*(1-k),1-.7*(1-k))});
    // lingering ember sparks from the scorch
    fx(new THREE.Group(),2.2,f=>{if(Math.random()<.35)puff(gp.clone().add(new V(rnd(-.5,.5),.1,rnd(-.5,.5))),Math.random()<.5?MID:HOT,{n:1,spd:.3,up:2.5,life:.6,size:.06})});
    // burn crown on the target while it burns
    if(g&&!g.dead){const crown=new THREE.Group();const fl3=[];
      for(let i=0;i<3;i++){const t=new THREE.Mesh(crownGeo,fireM());crown.add(t);fl3.push(t)}
      fx(crown,3.2,f=>{if(g.dead||g.burn<=0)return false;const h=(g.hy||.7);crown.position.set(g.pos.x,h,g.pos.z);
        fl3.forEach((t,i)=>{const a=f.t*2.5+i*TAU/3,r=(g.r||.5)*.9;t.position.set(Math.cos(a)*r,Math.sin(f.t*5+i*2)*.15,Math.sin(a)*r);
          t.scale.set(1,1+.5*Math.sin(f.t*28+i*2.1)+rnd(-.15,.15),1)})})}
  }
})();
