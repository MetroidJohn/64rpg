// Gust (wind)
CAST['wind']=function(o){for(let i=0;i<26;i++){const d=o.dir.clone().applyAxisAngle(new V(0,1,0),rnd(-.6,.6));const p=parts[pIdx++%parts.length];p.m.visible=true;p.m.position.copy(o.at);p.v.copy(d).multiplyScalar(rnd(7,11));p.life=p.max=.5;p.g=0;p.s=.1;p.m.material.color.setHex(0x9cffb0)}
    for(const g of alive()){const v=g.pos.clone().sub(P.pos).setY(0);if(v.length()<6.5&&v.normalize().dot(o.dir)>.6){hurt(g,5,'#9cffb0');g.kb.addScaledVector(o.dir,12)}}};
