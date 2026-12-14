// Frost Shard (ice)
CAST['ice']=function(o){proj({pos:o.at,dir:o.dir,speed:21,size:.14,shard:1,color:0x8fe3ff,core:0xe8fbff,life:1.3,trail:0xbff0ff,
    onHit:g=>{hurt(g,9,'#bff0ff');g.slow=Math.max(g.slow,3)},onEnd:p=>burst(p,0xbff0ff,10)})};
