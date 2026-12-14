// Fireball (fire)
CAST['fire']=function(o){proj({pos:o.at,dir:o.dir,speed:15,size:.2,color:0xff6a1f,core:0xffe0a0,life:1.6,trail:0xff8a2a,
    onHit:g=>{hurt(g,12,'#ff9a40');g.burn=Math.max(g.burn,3)},onEnd:p=>{burst(p,0xff6a1f,12);lightAt(p,0xff7a2a,2)}})};
