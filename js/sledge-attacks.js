// Sledge's battle turn and attacks.
function rockFly(from,to,dur,h,end){const rk=mesh(flat(new THREE.IcosahedronGeometry(.5,0)),lam(0xffffff,stoneT));
  area({pos:from.clone(),r:0,life:dur,every:99,obj:rk,onUpdate:a=>{const k=Math.min(1,a.t/dur);a.pos.lerpVectors(from,to,k);a.pos.y=lp(from.y,to.y,k)+Math.sin(k*Math.PI)*h;rk.rotation.x+=.25;rk.rotation.z+=.17;if(Math.random()<.5)puff(a.pos,0xb8ab92,{n:1,spd:.3,life:.4,size:.12})}});
  later(dur,end)}
function quake(c,R,col,n=30){B.shake=.4;sfx('slam');later(.05,()=>sfx('boom'));lightAt(c,0xffd9a0,3);
  for(let i=0;i<n;i++){const a=rnd(0,TAU),r=rnd(0,R);puff(c.clone().add(new V(Math.cos(a)*r,.2,Math.sin(a)*r)),i%3?col:0x6b5a44,{n:1,spd:1.2,up:2.5,life:.8,size:.16})}}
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
  let pick=['slam','stomp','toss'][Math.random()*3|0];
  const stop=pick==='slam'?2.3:pick==='stomp'?2.9:dist>11?9:dist;
  const move=Math.min(Math.max(0,dist-stop),g.T.move*sf);
  g.from.copy(g.pos);g.to.copy(g.pos).addScaledVector(to,move);const dur=move>.1?.4+move*.16:0;g.moveT=dur;g.moveD=dur||1;
  later(dur+.2,()=>{
    if(!okG(g))return nextEnemy();
    const d=g.pos.distanceTo(P.pos);
    if((pick==='slam'&&d>3.4)||(pick==='stomp'&&d>4.6))pick='toss';
    if(pick==='toss'&&d<1.6)pick='stomp';
    BOSS[pick](g);
  });
}
