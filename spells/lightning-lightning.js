// Chain Lightning (lightning + lightning)
CAST['lightning+lightning']=function(o){let from=o.at,g=aimTarget(o.at,o.dir,12,1),hit=new Set(),dmg=16,i=0;
    if(!g){zap(o.at,o.at.clone().addScaledVector(o.dir,8).setY(0),0xffe14d);return}
    const hop=()=>{if(!g||i>4)return;hit.add(g);zap(from,gpos(g),0xfff07a);hurt(g,dmg,'#ffe14d');g.stun=Math.max(g.stun,.6);lightAt(g.pos,0xffe14d,3);
      from=gpos(g);dmg*=.85;i++;let n=null,nd=7;for(const h of alive())if(!hit.has(h)){const d=h.pos.distanceTo(g.pos);if(d<nd){nd=d;n=h}}g=n;later(.09,hop)};hop()};
