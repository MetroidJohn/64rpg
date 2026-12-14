// Sledge's battle turn and attacks.
function rockFly(from,to,dur,h,end){const rk=mesh(flat(new THREE.IcosahedronGeometry(.5,0)),lam(0xffffff,stoneT));
  area({pos:from.clone(),r:0,life:dur,every:99,obj:rk,onUpdate:a=>{const k=Math.min(1,a.t/dur);a.pos.lerpVectors(from,to,k);a.pos.y=lp(from.y,to.y,k)+Math.sin(k*Math.PI)*h;rk.rotation.x+=.25;rk.rotation.z+=.17;if(Math.random()<.5)puff(a.pos,0xb8ab92,{n:1,spd:.3,life:.4,size:.12})}});
  later(dur,end)}
function quake(c,R,col,n=30){B.shake=.4;sfx('slam');later(.05,()=>sfx('boom'));lightAt(c,0xffd9a0,3);
  for(let i=0;i<n;i++){const a=rnd(0,TAU),r=rnd(0,R);puff(c.clone().add(new V(Math.cos(a)*r,.2,Math.sin(a)*r)),i%3?col:0x6b5a44,{n:1,spd:1.2,up:2.5,life:.8,size:.16})}}
let G_FORCE=null; // tests can force Sledge's next attack: window.__game.forceBoss('sweep')
const BOSS={
  slam(g){
    const dir=P.pos.clone().sub(g.pos).setY(0);const d=dir.length();dir.normalize();
    const c=g.pos.clone().addScaledVector(dir,Math.min(Math.max(d,2.2),3)).setY(0),R=2.1,wu=1.2;
    startDodge(c,R,wu+.15,`<b>Sledge</b> raises his hammer! Get out of the red circle`);
    setMode(g,'slamUp');sfx('windup');
    later(wu,()=>{if(!okG(g)){endDodge();return nextEnemy()}setMode(g,'slamDown');sfx('whoosh');
      later(.15,()=>{endDodge();quake(c,R,0xd8c7a0,40);
        for(let i=0;i<8;i++){const a=i/8*TAU;const sh=mesh(flat(new THREE.TetrahedronGeometry(rnd(.15,.28),0)),lam(0x8a7a62),c.x+Math.cos(a)*.6,.1,c.z+Math.sin(a)*.6);sh.rotation.set(rnd(0,3),rnd(0,3),0);
          area({pos:sh.position.clone(),r:0,life:1.6,every:99,obj:sh,onUpdate:(ar,dt)=>{ar.pos.x+=Math.cos(a)*dt*1.4*(1-ar.t/1.6);ar.pos.z+=Math.sin(a)*dt*1.4*(1-ar.t/1.6);ar.pos.y=.1+Math.max(0,Math.sin(ar.t*5))*.25*(1-ar.t/1.6)}})}
        hitPlayer(c,R,[18,24]);setMode(g,'slamStuck');banner('<b>Sledge</b> tugs his hammer out of the ground…');
        later(1.15,()=>{setMode(g,null);nextEnemy()})})});
  },
  stomp(g){
    B.dz={c:P.pos.clone().setY(0),R:ROUT,t:0,wu:1.35};B.dodge=true;B.ring.copy(P.pos);ringObj.position.set(P.pos.x,.07,P.pos.z);ringObj.visible=true;
    dRing.position.set(g.pos.x,.08,g.pos.z);dRing.visible=true;
    banner(`<b>Sledge</b> flexes and lifts a foot! Step in close or get clear of the ring`);
    setMode(g,'flex');sfx('windup');later(.3,()=>sfx('slam'));
    later(1.35,()=>{if(!okG(g)){endDodge();return nextEnemy()}setMode(g,'stomp');
      later(.12,()=>{endDodge();const c=g.pos.clone().setY(0);quake(c.clone().add(new V(0,0,0)),1.2,0xd8c7a0,14);
        const wave=mesh(new THREE.TorusGeometry(1,.16,4,36).rotateX(Math.PI/2),basic(0xffe0a0,{transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
        area({pos:c.clone().setY(.2),r:0,life:.5,every:99,obj:wave,onUpdate:a=>{const r=lp(RIN,ROUT,a.t/.5);wave.scale.set(r,1,r);wave.material.opacity=1-a.t/.5;
          for(let i=0;i<3;i++){const an=rnd(0,TAU);puff(c.clone().add(new V(Math.cos(an)*r,.2,Math.sin(an)*r)),0xc9b48a,{n:1,spd:.6,up:2,life:.5,size:.15})}}});
        const d=P.pos.clone().setY(0).distanceTo(c);
        if(d>RIN-.35&&d<ROUT+.35)hitPlayer(P.pos.clone().setY(0),99,[12,16]);else hitPlayer(c,-99,[0,0]);
        setMode(g,'recover');banner('<b>Sledge</b> cracks his neck…');later(1,()=>{setMode(g,null);nextEnemy()})})});
  },
  sweep(g){
    const fwd=P.pos.clone().sub(g.pos).setY(0);if(fwd.lengthSq()<.01)fwd.set(0,0,1);fwd.normalize();const fa=Math.atan2(fwd.x,fwd.z),wu=1.3;
    startDodge(g.pos.clone().addScaledVector(fwd,2).setY(0),ARC_R,wu+.1,`<b>Sledge</b> winds up a huge swing! Get behind him or out of reach`);
    danger.visible=false;dArc.position.set(g.pos.x,.08,g.pos.z);dArc.rotation.y=fa;dArc.visible=true;
    setMode(g,'sweepUp');sfx('windup');
    later(wu,()=>{if(!okG(g)){endDodge();return nextEnemy()}setMode(g,'sweep');sfx('whoosh');B.shake=.2;
      const c=g.pos.clone().setY(0);
      for(let i=0;i<=14;i++)later(i*.018,()=>{const a=fa+ARC_HALF-(i/14)*2*ARC_HALF;for(const r of [1.6,2.6,3.6,ARC_R-.3])puff(c.clone().add(new V(Math.sin(a)*r,.35,Math.cos(a)*r)),i%2?0xd8c7a0:0xfff0d0,{n:1,spd:.9,up:1.2,life:.5,size:.15})});
      later(.16,()=>{endDodge();sfx('slam');lightAt(c,0xffd9a0,2.5);
        const v=P.pos.clone().sub(c).setY(0);let da=Math.atan2(v.x,v.z)-fa;da=Math.atan2(Math.sin(da),Math.cos(da));
        if(v.length()<ARC_R+.35&&Math.abs(da)<ARC_HALF+.12)hitPlayer(P.pos.clone().setY(0),99,[16,22]);else hitPlayer(c,-99,[0,0]);
        setMode(g,'sweepEnd');banner('<b>Sledge</b> stumbles with the swing…');later(1,()=>{setMode(g,null);nextEnemy()})})});
  },
  charge(g){
    const R=1.6,wu=1.3;let c=P.pos.clone().setY(0);
    startDodge(c,R,wu,`<b>Sledge</b> lowers his shoulder and paws the ground! Get out of the red circle`);
    setMode(g,'chargeUp');sfx('windup');later(.4,()=>sfx('crumble'));
    later(wu,()=>{if(!okG(g)){endDodge();return nextEnemy()}
      const dir=c.clone().sub(g.pos).setY(0);const len=dir.length();dir.normalize();
      const dur=Math.max(.18,len/16);g.from.copy(g.pos);g.to.copy(g.pos).addScaledVector(dir,Math.max(0,len-1));g.moveT=g.moveD=dur;
      setMode(g,'charge');sfx('whoosh');banner('<b>Sledge</b> charges! Hit 1 of 2');
      area({pos:g.pos.clone(),r:0,life:dur,every:99,onUpdate:()=>puff(g.pos.clone().setY(.2),0xc9b48a,{n:2,spd:1,up:1.5,life:.5,size:.16})});
      later(dur,()=>{danger.visible=false;quake(c,R,0xd8c7a0,16);hitPlayer(c,R,[14,18]);
        later(.35,()=>{if(!okG(g)){endDodge();return nextEnemy()}
          const v=P.pos.clone().sub(g.pos).setY(0);if(v.lengthSq()<.01)v.set(Math.sin(g.face),0,Math.cos(g.face));
          const R2=1.9,reach=Math.min(v.length(),2.6);c=g.pos.clone().addScaledVector(v.normalize(),reach).setY(0);
          B.dz={c,R:R2,t:0,wu:.85};danger.position.set(c.x,.08,c.z);danger.scale.setScalar(R2);danger.visible=true;
          setMode(g,'backUp');sfx('windup');banner('<b>Sledge</b> turns for a back swing! Hit 2 of 2');
          later(.85,()=>{if(!okG(g)){endDodge();return nextEnemy()}setMode(g,'back');sfx('whoosh');
            later(.14,()=>{endDodge();quake(c,R2,0xd8c7a0,20);hitPlayer(c,R2,[12,16]);
              setMode(g,'backEnd');later(1,()=>{setMode(g,null);nextEnemy()})})})})})});
  },
  toss(g){
    const dir=P.pos.clone().sub(g.pos).setY(0).normalize();const c1=P.pos.clone().setY(0),c2=c1.clone().addScaledVector(dir,3.1),R=1.5;
    startDodge(c1,R,1.45,`<b>Sledge</b> rips a boulder from the ground! It will bounce, so step aside`);
    danger2.position.set(c2.x,.08,c2.z);danger2.scale.setScalar(R);danger2.visible=true;
    setMode(g,'dig');sfx('crumble');later(.35,()=>{burst(g.pos.clone().addScaledVector(new V(Math.sin(g.face),0,Math.cos(g.face)),.8).add(new V(0,.2,0)),0x8a7a62,16,3)});
    later(.7,()=>{if(okG(g)){setMode(g,'lift');sfx('windup')}});
    later(1.3,()=>{if(!okG(g)){endDodge();return nextEnemy()}setMode(g,'throw');sfx('whoosh');
      later(.1,()=>{const from=g.rock.getWorldPosition(new V());
        rockFly(from,c1.clone().setY(.4),.5,2.2,()=>{danger.visible=false;quake(c1,R,0xd8c7a0,18);hitPlayer(c1,R,[14,18]);
          rockFly(c1.clone().setY(.4),c2.clone().setY(.4),.42,1.3,()=>{endDodge();quake(c2,R,0xd8c7a0,14);hitPlayer(c2,R,[8,11]);
            setMode(g,'dust');later(.9,()=>{setMode(g,null);nextEnemy()})})})})});
  }
};
function bossTurn(g){
  const to=P.pos.clone().sub(g.pos).setY(0),dist=to.length(),sf=g.slow>0?.5:1;to.normalize();
  if(g.slow>0)floatText('Slowed',g.pos,'#bff0ff');
  let pick=G_FORCE||['slam','stomp','toss','sweep','charge'][Math.random()*5|0];G_FORCE=null;
  const stop=pick==='slam'?2.3:pick==='stomp'?2.9:pick==='sweep'?2.6:pick==='charge'?(dist>9?8:dist):dist>11?9:dist;
  const move=Math.min(Math.max(0,dist-stop),g.T.move*sf);
  g.from.copy(g.pos);g.to.copy(g.pos).addScaledVector(to,move);const dur=move>.1?.4+move*.16:0;g.moveT=dur;g.moveD=dur||1;
  later(dur+.2,()=>{
    if(!okG(g))return nextEnemy();
    const d=g.pos.distanceTo(P.pos);
    if((pick==='slam'&&d>3.4)||(pick==='stomp'&&d>4.6))pick='toss';
    if(pick==='sweep'&&d>ARC_R)pick='charge';
    if(pick==='charge'&&d<2.2)pick='sweep';
    if(pick==='toss'&&d<1.6)pick='stomp';
    BOSS[pick](g);
  });
}
