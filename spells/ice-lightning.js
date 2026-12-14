// Shatter Storm (ice + lightning)
CAST['ice+lightning']=function(o){for(let i=-2;i<=2;i++){const d=o.dir.clone().applyAxisAngle(new V(0,1,0),i*.17);
    proj({pos:o.at,dir:d,speed:19,size:.12,shard:1,color:0xd8ff7a,core:0xe8fbff,life:1.1,trail:0xffe14d,
      onHit:g=>{hurt(g,9,'#d8ff7a');g.stun=Math.max(g.stun,.8);g.slow=2;zap(gpos(g).add(new V(0,1.2,0)),gpos(g),0xffe14d,.2)},onEnd:p=>burst(p,0xd8ff7a,6)})}};
