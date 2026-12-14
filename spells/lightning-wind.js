// Thunderhead (lightning + wind)
CAST['lightning+wind']=function(o){const c=P.pos.clone().addScaledVector(o.dir,6);c.y=0;const cl=new THREE.Group();
    for(let i=0;i<8;i++){const s=mesh(flat(new THREE.IcosahedronGeometry(rnd(.7,1.2),0)),lam(0x4a4566),rnd(-2,2),5+rnd(-.3,.3),rnd(-2,2));s.scale.y=.6;cl.add(s)}
    sfx('wind');area({pos:c,r:5.5,life:4.6,every:.45,obj:cl,
      onUpdate:(a,dt)=>{cl.rotation.y+=dt*.4},
      onPulse:a=>{const ts=alive().filter(g=>g.pos.distanceTo(a.pos)<a.r);const top=a.pos.clone().add(new V(rnd(-1.5,1.5),4.7,rnd(-1.5,1.5)));
        if(ts.length){const g=ts[Math.random()*ts.length|0];zap(top,gpos(g),0xfff07a,.5);hurt(g,12,'#ffe14d');g.stun=Math.max(g.stun,.4);lightAt(g.pos,0xffe14d,4)}
        else{const an=rnd(0,TAU),r=rnd(0,a.r);zap(top,a.pos.clone().add(new V(Math.cos(an)*r,0,Math.sin(an)*r)),0xfff07a,.5)}sfx('zap')}})};
