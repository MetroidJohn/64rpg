// Cyclone (wind + wind)
CAST['wind+wind']=function(o){const tw=new THREE.Group();for(let i=0;i<4;i++){const c=mesh(new THREE.ConeGeometry(.3+i*.25,.7,7,1,true),basic(0x9cffb0,{transparent:true,opacity:.35,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}),0,i*.55-.7,0);c.rotation.x=Math.PI;tw.add(c)}
    const at=o.at.clone();at.y=.8;let acc=0;
    proj({pos:at,dir:o.dir,speed:4,size:.01,color:0x9cffb0,life:4.5,extra:tw,noHit:1,
      update:(p,dt)=>{tw.rotation.y+=dt*12;acc+=dt;puff(p.m.position.clone().setY(rnd(.1,2)),0x9cffb0,{n:1,spd:2,life:.4,size:.08});
        for(const g of alive()){const v=p.m.position.clone().setY(0).sub(g.pos);const d=v.length();if(d<4.5){g.kb.addScaledVector(v.normalize(),dt*14)}}
        if(acc>.3){acc=0;for(const g of alive())if(g.pos.distanceTo(p.m.position.clone().setY(0))<1.6){hurt(g,4,'#9cffb0');g.stun=Math.max(g.stun,.35)}}}})};
