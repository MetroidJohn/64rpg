// Blizzard (ice + wind)
CAST['ice+wind']=function(o){const disk=mesh(new THREE.RingGeometry(4.2,5,20).rotateX(-Math.PI/2),basic(0xbff0ff,{transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false}),0,.05,0);sfx('wind');
    area({pos:P.pos.clone(),r:5,life:5,every:.35,follow:1,obj:disk,
      onUpdate:(a,dt)=>{disk.rotation.y+=dt;for(let i=0;i<3;i++){const an=rnd(0,TAU),r=rnd(1,5);const p=parts[pIdx++%parts.length];p.m.visible=true;p.m.position.set(a.pos.x+Math.cos(an)*r,rnd(.2,3),a.pos.z+Math.sin(an)*r);p.v.set(-Math.sin(an)*4,-1.5,Math.cos(an)*4);p.life=p.max=.7;p.g=0;p.s=.08;p.m.material.color.setHex(0xeaf8ff)}},
      onTick:g=>{hurt(g,2.5,'#bff0ff');g.slow=Math.max(g.slow,1.5)}})};
