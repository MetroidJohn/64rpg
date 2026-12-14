// Spark (lightning)
// A skipping-stone spark. The staff gem crackles and spits out a small spinning
// bead of lightning that skips across the ground in zigzag hops, scorching a star
// at every touchdown. On the last hop a bolt cracks down from the sky onto the
// target, forks flare out along the ground, and a crown of three spinning sparks
// circles the creature's head while it is stunned.
// Gameplay is unchanged: 11 damage and a 0.7 s stun on the first creature in a
// narrow cone (range 11). The hit lands when the sky bolt strikes.
(function(){
  const GOLD=0xffe14d,WHITE=0xffffff,PALE=0xfff6b0;
  const add=(c,o=1)=>basic(c,{transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const UP=new V(0,1,0),AX=[new V(1,0,0),UP,new V(0,0,1)];

  // A jagged polyline built as flat quads crossed on up to three axes, so the bolt
  // reads as a solid ribbon from any camera angle (1 px lines vanish at 240p).
  function ribbon(pts,w){
    const pos=[],d=new V(),s=new V();
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];d.subVectors(b,a).normalize();
      const ww=w*(1-.55*i/(pts.length-1));
      for(const ax of AX){s.crossVectors(d,ax);if(s.length()<.35)continue;s.normalize().multiplyScalar(ww/2);
        pos.push(a.x-s.x,a.y-s.y,a.z-s.z, a.x+s.x,a.y+s.y,a.z+s.z, b.x+s.x,b.y+s.y,b.z+s.z,
                 a.x-s.x,a.y-s.y,a.z-s.z, b.x+s.x,b.y+s.y,b.z+s.z, b.x-s.x,b.y-s.y,b.z-s.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g;
  }
  function jag(a,b,n,j){const out=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j)*.4,rnd(-j,j)));out.push(p)}return out}
  function setGeo(m,g){m.geometry.dispose();m.geometry=g}

  // Runs fn(t,dt) every frame inside a game "area" (cleared on battle end), owning grp.
  function anim(life,kids,fn,pos){const grp=new THREE.Group();kids.forEach(k=>grp.add(k));area({pos:pos||new V(),obj:grp,life,every:99,onUpdate:(a,dt)=>{fn(a.t,dt,grp);if(a.t>=life)grp.traverse(m=>{if(m.isMesh){if(m.geometry!==starGeo)m.geometry.dispose();m.material.dispose()}})}});return grp}

  // Flat 6-point scorch star with a hot rim, fading out.
  const starGeo=(()=>{const s=new THREE.Shape();for(let i=0;i<12;i++){const a=i/12*TAU,r=i%2?.16:.55;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}return new THREE.ShapeGeometry(s).rotateX(-Math.PI/2)})();
  function scorch(p,s){
    const burn=new THREE.Mesh(starGeo,basic(0x120c04,{transparent:true,opacity:.85,depthWrite:false}));
    const hot=new THREE.Mesh(starGeo,add(GOLD,.9));hot.scale.setScalar(.7);hot.position.y=.01;
    const rot=rnd(0,TAU);
    const grp=anim(1.8,[burn,hot],t=>{
      burn.material.opacity=.85*Math.max(0,1-t/1.8);hot.material.opacity=Math.max(0,1-t*1.1);hot.scale.setScalar(.7+t*.5)},new V(p.x,.04,p.z));
    grp.rotation.y=rot;grp.scale.setScalar(s);
  }

  // Three little sparks orbiting the head while stunned, with arcs snapping between them.
  function crown(g){
    const geo=new THREE.TetrahedronGeometry(.13,0),bits=[0,1,2].map(()=>new THREE.Mesh(geo,add(PALE)));
    const arc=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.9));let re=0;
    anim(1.7,[...bits,arc],(t,dt,grp)=>{
      const fade=Math.min(1,(1.7-t)*3),c=g.pos.clone().setY((g.barY||1.8)-.25);
      grp.visible=!g.dead;
      const ps=bits.map((b,i)=>{const a=t*5.5+i*TAU/3;b.position.set(c.x+Math.cos(a)*.5,c.y+Math.sin(t*9+i*2)*.06,c.z+Math.sin(a)*.5);
        b.rotation.set(t*9+i,t*13,0);b.material.opacity=fade;return b.position});
      if((re-=dt)<=0){re=.09;const i=Math.random()*3|0;setGeo(arc,ribbon(jag(ps[i],ps[(i+1)%3],4,.12),.07))}
      arc.material.opacity=fade*(re>.045?1:.3);
    });
  }

  // Bolt from the sky onto p, plus ground forks radiating from it.
  function skyBolt(p){
    const top=p.clone().add(new V(rnd(-1.2,1.2),7.5,rnd(-1.2,1.2)));
    const outer=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD)),inner=new THREE.Mesh(new THREE.BufferGeometry(),add(WHITE));
    const forks=[];for(let i=0;i<6;i++){const a=i/6*TAU+rnd(-.3,.3),L=rnd(1,1.8);
      forks.push({end:p.clone().add(new V(Math.cos(a)*L,0,Math.sin(a)*L)).setY(.06),m:new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD))})}
    let re=0;
    anim(.55,[outer,inner,...forks.map(f=>f.m)],(t,dt)=>{
      if((re-=dt)<=0){re=.045;const pts=jag(top,p,10,.45);setGeo(outer,ribbon(pts,.32));setGeo(inner,ribbon(pts,.1));
        forks.forEach(f=>setGeo(f.m,ribbon(jag(p.clone().setY(.06),f.end,4,.25).map(q=>q.setY(.06)),.12)))}
      const k=Math.max(0,1-t/.55),fl=t<.12?1:k*(Math.sin(t*90)>0?1:.35);
      outer.material.opacity=fl;inner.material.opacity=fl;forks.forEach(f=>{f.m.material.opacity=k*k})});
  }

  CAST['lightning']=function(o){
    const g=aimTarget(o.at,o.dir,11,.8);
    const end=g?g.pos.clone():o.at.clone().addScaledVector(o.dir,7);end.y=0;
    const tip=(typeof gem!=='undefined'?gem.getWorldPosition(new V()):o.at.clone());
    // Zigzag hop path along the ground: 3 touchdowns, alternating left and right.
    const start=o.at.clone().setY(0),side=new V(-o.dir.z,0,o.dir.x),N=3,pads=[];
    const dist=start.distanceTo(end),zig=Math.min(.9,dist*.12);
    for(let i=1;i<=N;i++){const q=start.clone().lerp(end,i/N);if(i<N)q.addScaledVector(side,(i%2?1:-1)*zig);pads.push(q)}

    // The bead: white core, gold shell, a spinning triangle halo and crackling arcs.
    const core=new THREE.Mesh(new THREE.OctahedronGeometry(.14,0),basic(WHITE));
    const shell=new THREE.Mesh(new THREE.OctahedronGeometry(.28,0),add(GOLD,.7));
    const halo=new THREE.Mesh(new THREE.RingGeometry(.3,.4,3,1),add(PALE,.9));
    const arcs=[0,1,2].map(()=>new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD)));
    const trail=new THREE.Mesh(new THREE.BufferGeometry(),add(GOLD,.8));
    const CH=.28,HOP=.17,T=CH+HOP*N;let re=0,pad=0,trailPts=[];
    const at=new V();
    anim(T+.05,[core,shell,halo,trail,...arcs],(t,dt)=>{
      let r=1;
      if(t<CH){ // charge at the staff gem: halo collapses inward, bead swells
        const k=t/CH;at.copy(typeof gem!=='undefined'?gem.getWorldPosition(new V()):tip);
        r=.4+k*.8;halo.scale.setScalar(2.6-2*k);halo.material.opacity=.3+.7*k;
        if(Math.random()<dt*30)puff(at,GOLD,{n:1,spd:1.6,life:.2,size:.05});
      }else{ // skipping hops
        const hr=Math.floor((t-CH)/HOP),h=Math.min(N-1,hr),k=Math.min(1,(t-CH-h*HOP)/HOP);
        const a=h?pads[h-1]:tip,b=pads[h];
        at.copy(a).lerp(b,k);at.y=(h?0:a.y*(1-k))+Math.sin(k*Math.PI)*(.8-h*.15)+.2;
        {while(pad<Math.min(hr,N-1)){const q=pads[pad];scorch(q,.7+pad*.12);burst(q.clone().setY(.15),GOLD,6,3,.09);sfx('zap');pad++}}
        halo.scale.setScalar(.8);halo.material.opacity=.6;
        trailPts.push(at.clone());if(trailPts.length>7)trailPts.shift();
      }
      core.position.copy(at);shell.position.copy(at);halo.position.copy(at);
      shell.scale.setScalar(r*(1+Math.sin(t*60)*.25));core.scale.setScalar(r);
      shell.rotation.set(t*14,t*11,0);core.rotation.y=-t*20;
      halo.lookAt(camera.position);halo.rotateZ(t*12);
      if((re-=dt)<=0){re=.05;
        arcs.forEach(m=>{const d=new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).setLength(rnd(.3,.55)*r);setGeo(m,ribbon(jag(at.clone(),at.clone().add(d),3,.1),.05))});
        if(trailPts.length>2)setGeo(trail,ribbon(trailPts.map(q=>q.clone().add(new V(rnd(-.06,.06),rnd(-.06,.06),rnd(-.06,.06)))),.09))}
    });
    sfx('zap');
    // Impact: the hop lands, the sky answers.
    later(T,()=>{
      const p=g&&!g.dead?g.pos.clone():end.clone();p.y=0;
      skyBolt(p);scorch(p,1.5);sfx('zap');later(.05,()=>sfx('zap'));
      burst(p.clone().setY(.5),PALE,16,5,.12);puff(p.clone().setY(.2),GOLD,{n:10,spd:4,life:.35,size:.08});
      lightAt(p,GOLD,5);if(typeof B!=='undefined')B.shake=Math.max(B.shake||0,.12);
      if(g&&!g.dead){hurt(g,11,'#ffe14d');g.stun=Math.max(g.stun,.7);if(!g.dead)crown(g)}
    });
  };
})();
