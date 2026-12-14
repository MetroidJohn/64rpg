// Inferno Orb (fire + fire)
CAST['fire+fire']=function(o){proj({pos:o.at,dir:o.dir,speed:8,size:.42,color:0xff4a10,core:0xffd070,life:2.4,trail:0xff6a1f,trailN:3,
    onHit:()=>{},onEnd:p=>{burst(p,0xff5a10,40,8,.25);burst(p,0xffd070,20,5,.2);lightAt(p,0xff5a10,6);sfx('boom');
      for(const g of alive()){const d=g.pos.distanceTo(p.clone().setY(0));if(d<3.4){hurt(g,32*(1-d/5),'#ff9a40');g.burn=4;g.kb.add(toward(p,g.pos).multiplyScalar(9))}}}})};
