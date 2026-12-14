// Flame Ring (fire + wind)
CAST['fire+wind']=function(o){const ring=mesh(new THREE.TorusGeometry(1,.14,4,24).rotateX(Math.PI/2),basic(0xff7a2a,{transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),0,.3,0);
    const c=P.pos.clone();lightAt(c,0xff6a1f,5);sfx('boom');
    area({pos:c,r:0,life:.75,every:.04,obj:ring,
      onUpdate:(a,dt)=>{a.r=.5+a.t*10;ring.scale.set(a.r,1+a.t*2,a.r);ring.material.opacity=1-a.t/a.life;
        for(let i=0;i<4;i++){const an=rnd(0,TAU);puff(c.clone().add(new V(Math.cos(an)*a.r,.3,Math.sin(an)*a.r)),0xff8a2a,{n:1,spd:.8,up:2,life:.4,size:.14})}},
      onTick:(g,a)=>{a.hit=a.hit||new Set();if(a.hit.has(g))return;const d=g.pos.distanceTo(c);if(d<a.r+.6){a.hit.add(g);hurt(g,15,'#ff9a40');g.burn=3;g.kb.add(toward(c,g.pos).multiplyScalar(11))}}})};
