// Glacier Spikes (ice + ice)
CAST['ice+ice']=function(o){for(let i=0;i<6;i++)later(i*.08,()=>{
    const c=P.pos.clone().addScaledVector(o.dir,2+i*1.5);c.y=0;
    const sp=mesh(flat(new THREE.ConeGeometry(.45,1.8,5)),lam(0xbfeeff),c.x,-.9,c.z);sp.material.emissive=new THREE.Color(0x2a6a9a);sp.rotation.set(rnd(-.2,.2),rnd(0,3),rnd(-.2,.2));scene.add(sp);
    area({pos:c,r:1.3,life:1.4,every:9,obj:null,onUpdate:(a,dt)=>{sp.position.y=Math.min(.75,-.9+a.t*14);if(a.t>1.1)sp.position.y-=(a.t-1.1)*6;if(a.t>=1.39)scene.remove(sp)}});
    burst(c,0xbff0ff,8,4);sfx('ice');
    for(const g of alive())if(g.pos.distanceTo(c)<1.4){hurt(g,16,'#bff0ff');g.stun=Math.max(g.stun,1.6);g.slow=3}})};
