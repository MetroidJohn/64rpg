// Plasma Lance (fire + lightning)
CAST['fire+lightning']=function(o){proj({pos:o.at,dir:o.dir,speed:34,size:.18,shard:1,color:0xff4dd2,core:0xffffff,life:.9,pierce:1,trail:0xff8ae6,trailN:3,
    onHit:g=>{hurt(g,22,'#ff8ae6');g.burn=Math.max(g.burn,2);g.stun=Math.max(g.stun,.3);lightAt(g.pos,0xff4dd2,3)},onEnd:p=>burst(p,0xff4dd2,10)})};
