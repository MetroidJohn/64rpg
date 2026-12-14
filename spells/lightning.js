// Spark (lightning)
CAST['lightning']=function(o){const g=aimTarget(o.at,o.dir,11,.8);
    if(g){zap(o.at,gpos(g),0xffe14d);hurt(g,11,'#ffe14d');g.stun=Math.max(g.stun,.7);lightAt(g.pos,0xffe14d,3)}
    else zap(o.at,o.at.clone().addScaledVector(o.dir,7).setY(0),0xffe14d)};
