// Steam Cloud (fire + ice)
CAST['fire+ice']=function(o){proj({pos:o.at,dir:o.dir,speed:12,size:.2,color:0xffffff,core:0xffd0b0,life:.9,trail:0xddeeff,
    onHit:()=>{},onEnd:p=>{const c=p.clone().setY(0);const cl=new THREE.Group();
      for(let i=0;i<7;i++){const s=mesh(flat(new THREE.IcosahedronGeometry(rnd(.6,1),0)),basic(0xe8f0ff,{transparent:true,opacity:.28,depthWrite:false}),rnd(-1.3,1.3),rnd(.4,1.2),rnd(-1.3,1.3));cl.add(s)}
      sfx('steam');area({pos:c,r:3.2,life:4.5,every:.4,obj:cl,
        onUpdate:(a,dt)=>{cl.rotation.y+=dt*.6;cl.children.forEach((s,i)=>{s.position.y+=Math.sin(a.t*2+i)*dt*.3;s.material.opacity=.28*Math.min(1,(a.life-a.t)*1.5)});puff(c.clone().add(new V(rnd(-2,2),.2,rnd(-2,2))),0xffffff,{n:1,spd:.6,up:1.5,life:.8,size:.12})},
        onTick:g=>{hurt(g,3,'#e8f0ff');g.slow=Math.max(g.slow,1);g.burn=Math.max(g.burn,1)}})}})};
