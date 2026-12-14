// Spell dispatch table and the shared engine for 3 and 4 element mixes.
/* ---------- the spells ---------- */
// CAST[key](o) runs a spell. o.at = cast point (Vector3), o.dir = aim direction.
// Each spell can live in its own file in spells/. Any mix without its own CAST entry uses bigCast below.
const CAST={};

/* ---------- 3 and 4 element spells ---------- */
function applyFX(g,d,c,col){
  hurt(g,d,col);
  if(c.fire)g.burn=Math.max(g.burn,1.5+c.fire);
  if(c.ice)g.slow=Math.max(g.slow,2+c.ice);
  if(c.ice>=2)g.stun=Math.max(g.stun,.8);
  if(c.lightning)g.stun=Math.max(g.stun,.3*c.lightning);
}
function bigCast(k,o){
  const c=countsOf(k),n=k.split('+').length,M=n===3?1.6:2.2,form=SPELLS[k].form;
  const cols=k.split('+').map(e=>EL[e].c),cssMain=EL[k.split('+')[0]].css;
  const pick=i=>cols[i%cols.length];
  if(form==='orb'){
    const sz=.28+.05*n;let ti=0;
    proj({pos:o.at,dir:o.dir,speed:9,size:sz,color:pick(0),core:0xffffff,life:2.4,
      update:p=>{puff(p.m.position,pick(ti++),{n:2,spd:.8,life:.4,size:sz*.6})},
      onHit:()=>{},onEnd:p=>{
        const R=2.6+.6*c.wind;sfx('boom');B.shake=.35;lightAt(p,pick(0),7);
        cols.forEach((cc,i)=>burst(p,cc,18,6+i,.22));
        const ring=mesh(new THREE.TorusGeometry(1,.12,4,24).rotateX(Math.PI/2),basic(pick(1),{transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),0,.3,0);
        area({pos:p.clone().setY(0),r:0,life:.5,every:9,obj:ring,onUpdate:a=>{const s=.4+a.t/.5*R;ring.scale.set(s,1,s);ring.material.opacity=1-a.t/.5}});
        const hit=[];for(const g of alive()){const d=g.pos.distanceTo(p.clone().setY(0));if(d<R){applyFX(g,20*M*(1-d/(R*1.6)),c,cssMain);hit.push(g)}}
        if(c.lightning){let left=c.lightning;for(const g of alive()){if(left<=0)break;if(!hit.includes(g)&&g.pos.distanceTo(p)<8){zap(p,gpos(g),EL.lightning.c);applyFX(g,6*M,c,'#ffe14d');left--}}}
      }});
  }
  else if(form==='spikes'){
    const lines=c.wind?3:1,cnt=4+n,hit=new Set();sfx('ice');
    for(let L=0;L<lines;L++){const d=o.dir.clone().applyAxisAngle(new V(0,1,0),(L-(lines-1)/2)*.38);
      for(let i=0;i<cnt;i++)later(i*.07,()=>{
        const pt=P.pos.clone().addScaledVector(d,1.8+i*1.3);pt.y=0;const col=pick(i+L);
        const sp=mesh(flat(new THREE.ConeGeometry(.4+.05*n,1.6+.25*n,5)),lam(col),pt.x,-1.2,pt.z);sp.material.emissive=new THREE.Color(col).multiplyScalar(.35);sp.rotation.set(rnd(-.25,.25),rnd(0,3),rnd(-.25,.25));scene.add(sp);
        area({pos:pt,r:1.2,life:1.4,every:9,onUpdate:a=>{sp.position.y=Math.min(.7,-1.2+a.t*14);if(a.t>1.1)sp.position.y-=(a.t-1.1)*7;if(a.t>=1.39)scene.remove(sp)}});
        burst(pt,col,6,3);if(i%2===0)sfx('ice');
        for(const g of alive())if(!hit.has(g)&&g.pos.distanceTo(pt)<1.3+g.r*.5){hit.add(g);applyFX(g,13*M,c,cssMain)}
      })}
  }
  else if(form==='bolt'){
    let from=o.at,g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14),hitS=new Set(),dmg=14*M,i=0;const max=2+n+c.wind;
    if(!g){for(let j=0;j<3;j++)zap(o.at,o.at.clone().addScaledVector(o.dir.clone().applyAxisAngle(new V(0,1,0),(j-1)*.3),8).setY(0),pick(j));return}
    const hop=()=>{if(!g||i>=max)return;hitS.add(g);const to=gpos(g);zap(from,to,pick(i));zap(to.clone().add(new V(0,4,0)),to,pick(i+1),.5);
      applyFX(g,dmg,c,cssMain);lightAt(g.pos,pick(i),4);sfx('zap');if(c.fire)burst(to,EL.fire.c,8,3);
      from=to;dmg*=.88;i++;let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const d=h.pos.distanceTo(g.pos);if(d<nd){nd=d;nx=h}}
      if(!nx&&alive().includes(g)&&i<max)nx=g;g=nx;later(.11,hop)};hop();
  }
  else if(form==='storm'){
    const tw=new THREE.Group();for(let i=0;i<5;i++){const cn=mesh(new THREE.ConeGeometry(.35+i*.3,.75,7,1,true),basic(pick(i),{transparent:true,opacity:.26,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}),0,i*.6-.8,0);cn.rotation.x=Math.PI;tw.add(cn)}
    tw.scale.setScalar(1+.15*n);const at=o.at.clone();at.y=.9;let acc=0;sfx('wind');
    proj({pos:at,dir:o.dir,speed:3.2,size:.01,color:pick(0),life:3.6+.4*n,extra:tw,noHit:1,
      update:(p,dt)=>{tw.rotation.y+=dt*13;acc+=dt;const q=p.m.position.clone().setY(0);
        for(let j=0;j<2;j++){const a=rnd(0,TAU),r=rnd(.3,1.6);puff(q.clone().add(new V(Math.cos(a)*r,rnd(.2,2.6),Math.sin(a)*r)),pick(j+Math.floor(p.t*10)),{n:1,spd:1.5,life:.4,size:.09})}
        if(acc>.4){acc=0;const R=1.9+.3*c.wind;for(const g of alive())if(g.pos.distanceTo(q)<R){applyFX(g,3.2*M,c,cssMain)}
          if(c.lightning){const ts=alive().filter(g=>g.pos.distanceTo(q)<4);if(ts.length){const g=ts[Math.random()*ts.length|0];zap(q.clone().setY(3.2),gpos(g),EL.lightning.c,.4);applyFX(g,4*M,c,'#ffe14d');sfx('zap')}}}}});
  }
  else{ /* prism */
    const tg=aimTarget(o.at,o.dir,16,1.4)||nearestFoe(16);const ctr=(tg?tg.pos.clone():P.pos.clone().addScaledVector(o.dir,6)).setY(0);
    const pil=mesh(new THREE.CylinderGeometry(1.2,1.2,10,8,1,true),basic(0xffffff,{transparent:true,opacity:.3,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}),0,5,0);
    area({pos:ctr,r:0,life:1.6,every:9,obj:pil,onUpdate:a=>{pil.scale.set(1-a.t/2,1,1-a.t/2);pil.material.opacity=.35*(1-a.t/1.6);pil.rotation.y+=.1}});
    ORDER.forEach((e,i)=>{const an=i/4*TAU;const src=ctr.clone().add(new V(Math.cos(an)*5,7,Math.sin(an)*5));
      for(let j=0;j<4;j++)later(j*.12,()=>zap(src,ctr.clone().setY(.5),EL[e].c,.25))});
    sfx('discover');
    later(.6,()=>{const R=4.2;sfx('boom');B.shake=.5;lightAt(ctr,0xffffff,9);ORDER.forEach((e,i)=>burst(ctr.clone().setY(.6),EL[e].c,22,7+i,.24));
      for(const g of alive()){const d=g.pos.distanceTo(ctr);if(d<R)applyFX(g,22*M*(1-d/(R*1.8)),c,'#ffffff')}});
  }
}

