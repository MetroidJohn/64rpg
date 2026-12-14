// Cyclone (wind + wind)
// Look: wind gathers in a spiral round the staff, then a streamer whips down to the ground in front of the
// wizard and a tornado screws itself up out of the earth with a dust shockwave (wind-up).
// The funnel is a snaking column of stacked, counter-spinning bands wrapped in bright helix ribbons. Stones
// and grass clumps orbit it, climb the spiral and get flung off the top, while a spiral of dust skids
// along the ground at its foot (travel).
// A creature it catches is wrapped in rising wind rings and pelted with grit on every tick (impact).
// When it runs out, the funnel lifts off the ground, pinches thin, and blows apart into a ring of wind at
// the top, and the debris it was carrying rains down and bounces (linger).
// Gameplay is unchanged: a slow (speed 4) twister that travels along the aim and ticks 4 damage plus a
// .35s stun every .3s to creatures within 1.6. A short .4s wind-up comes first, and its life is lengthened
// by the same .4s so it still travels the same distance.
{
  const CY=0x9cffb0,CY_HI=0xe8fff0,CY_DEEP=0x4fd08a,DUST=0xc8b89a;
  const STONE_COLS=[0x8a8178,0x6a635c,0x9b9389,0x7a6a58],GRASS_COLS=[0x5e8f45,0x6fbf4a,0x416a30];
  const H=3.4,BANDS=7,BH=H/BANDS;
  const prof=y=>.32+Math.pow(Math.max(0,y)/H,1.35)*1.7; // funnel radius at height y
  const glowMat=(c,op=.8)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  // one band of the funnel: an open 8-sided frustum
  const bandGeos=[];for(let i=0;i<BANDS;i++)bandGeos.push(new THREE.CylinderGeometry(prof((i+1)*BH),prof(i*BH),BH*1.08,8,1,true).translate(0,BH/2,0));
  // helix ribbon following the funnel profile, low poly
  const helixGeo=(turns,phase)=>{const pts=[];for(let i=0;i<=40;i++){const k=i/40,y=k*H,a=phase+k*turns*TAU,r=prof(y)*1.04;pts.push(new V(Math.cos(a)*r,y,Math.sin(a)*r))}
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.045,3,false)};
  const helixGeos=[helixGeo(2.2,0),helixGeo(2.2,TAU/3),helixGeo(2.2,TAU*2/3)];
  // flat spiral arm for the ground
  const armGeo=(()=>{const pts=[];for(let i=0;i<=16;i++){const k=i/16,a=k*Math.PI*1.3,r=.4+k*1.8;pts.push(new V(Math.cos(a)*r,0,Math.sin(a)*r))}
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),16,.09,3,false).scale(1,.15,1)})();
  const ringGeo=new THREE.TorusGeometry(1,.06,3,14).rotateX(Math.PI/2);
  const wrapGeo=new THREE.TorusGeometry(1,.05,3,10,Math.PI*1.4).rotateX(Math.PI/2);
  const streamerGeo=new THREE.BoxGeometry(.07,.07,1).translate(0,0,.5);
  const stoneGeo=flat(new THREE.DodecahedronGeometry(1,0)),grassGeo=new THREE.ConeGeometry(.5,1,3,1);
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);

  CAST['wind+wind']=function(o){
    const WIND=.4,SPEED=4,LIFE=4.5+WIND,END=1.3;
    const dir=o.dir.clone().setY(0).normalize(),staff=o.at.clone();
    const start=o.at.clone().setY(0);
    const root=new THREE.Group(),mats=[];
    const add=(geo,mat,parent=root)=>{const m=new THREE.Mesh(geo,mat);mats.push(mat);parent.add(m);return m};

    /* the twister: a column of bands that each follow a snaking centre line */
    const tw=new THREE.Group();tw.position.copy(start);root.add(tw);
    const bands=[];for(let i=0;i<BANDS;i++){const g=new THREE.Group();tw.add(g);g.position.y=i*BH;
      const m=add(bandGeos[i],glowMat(i%2?CY_DEEP:CY,0),g);bands.push({g,m,spin:(i%2?-1:1)*(9-i*.6),y:i*BH})}
    const ribbons=helixGeos.map((geo,i)=>{const m=add(geo,glowMat(i?CY:CY_HI,0),tw);return m});
    const core=add(new THREE.CylinderGeometry(.5,.12,H*.9,6,1,true).translate(0,H*.45,0),glowMat(CY_DEEP,0),tw);
    /* ground: dust skirt, spiral arms, shockwave ring */
    const foot=new THREE.Group();foot.position.copy(start).setY(.04);root.add(foot);
    const arms=[0,1,2].map(i=>{const m=add(armGeo,basic(DUST,{transparent:true,opacity:0,depthWrite:false}),foot);m.rotation.y=i*TAU/3;return m});
    const skirt=add(new THREE.CircleGeometry(1.25,10).rotateX(-Math.PI/2),basic(0x5a4a38,{transparent:true,opacity:0,depthWrite:false}),foot);
    const shock=add(ringGeo,basic(DUST,{transparent:true,opacity:0,depthWrite:false}),foot);
    /* wind-up: streamers spiralling into the staff tip, then one whipping down to the ground */
    const gather=[];for(let i=0;i<8;i++){const m=add(streamerGeo,glowMat(i%2?CY:CY_HI,0));gather.push({m,a:i*TAU/8,r:rnd(1.2,1.7),y:rnd(-.6,.6)})}
    const whip=add(streamerGeo,glowMat(CY_HI,0));
    /* debris riding the spiral */
    const debris=[];for(let i=0;i<16;i++){const stone=i%3!==2;
      const m=add(stone?stoneGeo:grassGeo,lam(stone?STONE_COLS[i%4]:GRASS_COLS[i%3]));m.material.transparent=true;m.scale.setScalar(stone?rnd(.06,.13):rnd(.1,.16));if(!stone)m.scale.y*=2;
      m.visible=false;debris.push({m,y:rnd(0,H),a:rnd(0,TAU),sp:rnd(5,9),rise:rnd(.9,1.6),v:new V(),fall:false,spin:new V(rnd(-8,8),rnd(-8,8),rnd(-8,8))})}
    /* top burst and catch wraps */
    const top=add(ringGeo,glowMat(CY,0));top.visible=false;
    const wraps=[];

    /* the driver: keeps the turn waiting like the old projectile, and does the damage ticks */
    let acc=0,pos=start.clone(),sway=rnd(0,TAU);
    const drv=proj({pos:o.at.clone().setY(.8),dir,speed:0,size:.01,color:CY,life:LIFE,noHit:1,
      update:(p,dt)=>{p.m.visible=false;
        if(p.t<WIND){p.vel.set(0,0,0);return}p.vel.copy(dir).multiplyScalar(SPEED);
        pos.copy(p.m.position).setY(0);acc+=dt;
        if(acc>.3){acc=0;for(const g of alive())if(g.pos.distanceTo(pos)<1.6){hurt(g,4,'#9cffb0');g.stun=Math.max(g.stun,.35);catchFx(g)}}}});

    function catchFx(g){const c=gpos(g);lightAt(c,CY,1.4);
      for(let k=0;k<2;k++){const w=new THREE.Group();w.position.copy(g.pos);root.add(w);const m=add(wrapGeo,glowMat(k?CY:CY_HI,0),w);
        wraps.push({w,m,t:-k*.08,r:g.r+.35,y0:.1,y1:(g.hy||.7)*2+.4,spin:(k?-1:1)*14})}
      puff(c,DUST,{n:5,spd:2.5,life:.35,size:.06});puff(c,CY_HI,{n:3,spd:2,life:.25,size:.05})}

    let t=0,landed=false,ended=-1;
    area({pos:new V(),life:LIFE+END+.2,r:0,every:1e9,obj:root,onUpdate:(a,dt)=>{t+=dt;
      if(!drv.done)pos.copy(drv.m.position).setY(0);else if(ended<0){ended=t;sfx('wind');top.visible=true;top.position.copy(pos).setY(H+.2);
        for(const d of debris){d.fall=true;const r=prof(d.y);d.v.set(Math.cos(d.a+1.4)*d.sp*r*.35,rnd(1,3),Math.sin(d.a+1.4)*d.sp*r*.35)}
        puff(pos.clone().setY(H),CY_HI,{n:14,spd:4,life:.5,size:.09})}
      const e=ended<0?0:(t-ended)/END; // 0..1 during the finale
      tw.position.copy(pos);foot.position.set(pos.x,.04,pos.z);

      /* wind-up */
      const wk=Math.min(1,t/WIND);
      for(const s of gather){s.m.visible=t<WIND;if(!s.m.visible)continue;s.a+=dt*14;const r=s.r*(1-wk*.85);
        s.m.position.set(staff.x+Math.cos(s.a)*r,staff.y+s.y*(1-wk),staff.z+Math.sin(s.a)*r);s.m.lookAt(staff);s.m.scale.z=.5+r*.4;s.m.material.opacity=Math.min(1,wk*3)*.9}
      {const k=(t-WIND*.6)/(WIND*.4);whip.visible=k>0&&k<1.6;if(whip.visible){whip.position.copy(staff);whip.lookAt(start);
        whip.scale.z=staff.distanceTo(start)*Math.min(1,k);whip.material.opacity=k<1?.95:Math.max(0,1-(k-1)/.6)}}

      /* funnel grows out of the ground at touchdown, then lifts away at the end */
      const grow=ease((t-WIND*.85)/.35),lift=ended<0?0:ease(e)*2.6,pinch=1-.7*ease(e*1.4),fade=ended<0?1:Math.max(0,1-e*1.3);
      if(!landed&&t>=WIND*.85){landed=true;sfx('wind');B.shake=Math.max(B.shake,.2);puff(start.clone().setY(.2),DUST,{n:16,spd:3.5,up:.4,life:.5,size:.1});lightAt(start,CY,2)}
      sway+=dt*2.2;
      for(const b of bands){const h=b.y/H;const ox=Math.sin(sway+h*2.4)*h*.45,oz=Math.cos(sway*.8+h*2)*h*.3;
        b.g.position.set(ox,(b.y*grow)+lift,oz);b.g.scale.set(Math.max(.15,grow)*pinch*(1+h*e*.6),Math.max(.01,grow),Math.max(.15,grow)*pinch*(1+h*e*.6));
        b.g.rotation.y+=b.spin*dt*(1+e*2);b.m.material.opacity=(b.y?.2:.34)*Math.min(1,grow*1.5)*fade*(.85+Math.sin(t*20+b.y*3)*.15)}
      for(let i=0;i<ribbons.length;i++){const r=ribbons[i];r.rotation.y+=dt*(13+i)*(1+e*2);r.position.y=lift;r.scale.set(pinch,Math.max(.01,grow),pinch);r.material.opacity=.85*Math.min(1,grow*1.5)*fade}
      core.rotation.y-=dt*6;core.position.y=lift;core.scale.set(pinch,Math.max(.01,grow),pinch);core.material.opacity=.35*grow*fade;

      /* ground */
      const gk=ended<0?Math.min(1,grow):Math.max(0,1-e*1.6);
      for(const m of arms){m.rotation.y-=dt*7;m.material.opacity=.55*gk}
      foot.rotation.y=0;skirt.material.opacity=.28*gk;
      {const st=t-WIND*.85;shock.visible=st>0&&st<.55;if(shock.visible){shock.scale.setScalar(.4+ease(st/.55)*2.6);shock.material.opacity=.8*(1-st/.55)}}
      if(ended<0&&grow>.5&&Math.random()<dt*28){const a=rnd(0,TAU),r=rnd(.6,1.4);puff(pos.clone().add(new V(Math.cos(a)*r,.08,Math.sin(a)*r)),DUST,{n:1,spd:1.2,up:1.2,life:.5,size:.09})}
      if(ended<0&&grow>.5&&Math.random()<dt*16){const y=rnd(.3,H),a=rnd(0,TAU),r=prof(y);puff(pos.clone().add(new V(Math.cos(a)*r,y,Math.sin(a)*r)),CY_HI,{n:1,spd:.6,life:.3,size:.05})}

      /* debris */
      for(const d of debris){const m=d.m;
        if(!d.fall){m.visible=grow>.6;d.a+=d.sp*dt;d.y+=d.rise*dt;
          if(d.y>H){ // flung off the top: re-enter at the foot
            puff(pos.clone().add(new V(Math.cos(d.a)*prof(H),H,Math.sin(d.a)*prof(H))),CY,{n:1,spd:1.5,life:.3,size:.06});d.y=0;d.a=rnd(0,TAU)}
          const h=d.y/H,r=prof(d.y)*1.08;m.position.set(pos.x+Math.cos(d.a)*r+Math.sin(sway+h*2.4)*h*.45,d.y,pos.z+Math.sin(d.a)*r+Math.cos(sway*.8+h*2)*h*.3)}
        else{d.v.y-=dt*9;m.position.addScaledVector(d.v,dt);
          if(m.position.y<.06){m.position.y=.06;if(d.v.y<-1.5){d.v.y*=-.35;d.v.x*=.5;d.v.z*=.5;puff(m.position,DUST,{n:2,spd:.8,up:.5,life:.3,size:.05})}else d.v.set(0,0,0);d.spin.multiplyScalar(.6)}}
        m.material.opacity=Math.min(1,(a.life-t)/.4);m.rotation.x+=d.spin.x*dt;m.rotation.y+=d.spin.y*dt;m.rotation.z+=d.spin.z*dt}

      /* top burst ring */
      if(top.visible){const k=e;top.scale.set(1.4+ease(k)*2.4,1,1.4+ease(k)*2.4);top.position.y=H+.2+lift*.6;top.material.opacity=Math.max(0,.6*(1-k*1.4));top.rotation.y+=dt*4}

      /* catch wraps: rings that spin up the creature */
      for(const w of wraps){w.t+=dt;if(w.t<0){w.w.visible=false;continue}const k=w.t/.45;w.w.visible=k<1;if(!w.w.visible)continue;
        w.w.position.y=w.y0+(w.y1-w.y0)*ease(k);w.w.scale.setScalar(w.r*(1.1-k*.5));w.w.rotation.y+=w.spin*dt;w.m.material.opacity=k<.2?k/.2:1-(k-.2)/.8}

      if(a.t>=a.life)for(const m of mats)m.dispose();
    }});
  };
}
