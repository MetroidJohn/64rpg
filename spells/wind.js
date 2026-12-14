// Gust (wind)
// Look: the staff tip gathers a little whirl of ribbons and leaves (wind-up), then lets go as a fan of
// crescent gale-fronts that sweep across the cone with speed lines and a dust crescent on the ground (travel).
// When the front reaches a creature it is crossed by three quick wind cuts and its leaves burst (impact),
// and the leaves then flutter down, swaying, for a moment after (linger).
// Gameplay is unchanged: 5 damage to every creature within 6.5 of the wizard inside the aim cone (dot > .6).
// All meshes live in one group owned by an area(), so nothing here blocks the battle turn.
{
  const GUST_COL=0x9cffb0,GUST_HI=0xe8fff0,DUST=0xc8b89a;
  const LEAF_COLS=[0x6fbf4a,0x9fd65a,0xd9c25a,0x4e9a3a];
  const ARC=1.85; // ~106 degrees, matches the hit cone (dot > .6)
  // Crescent ribbon: a partial torus lying flat, centred on +Z, radius 1 (scaled per frame).
  const crescent=(arc,tube,segs)=>{const g=new THREE.TorusGeometry(1,tube,3,segs,arc);g.rotateZ(-Math.PI/2-arc/2);g.rotateX(-Math.PI/2);return g};
  const frontGeo=crescent(ARC,.06,10),wideGeo=crescent(ARC*1.05,.09,10),cutGeo=crescent(2.2,.07,8),whirlGeo=crescent(2.4,.06,8);
  const lineGeo=new THREE.BoxGeometry(.05,.05,1.1);
  const leafGeo=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.17, .09,0,0, 0,0,-.15, 0,0,.17, 0,0,-.15, -.09,0,0],3));g.computeVertexNormals();return g})();
  const glowMat=(c,op=.8)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);

  CAST['wind']=function(o){
    const origin=P.pos.clone().setY(0),at=o.at.clone(),dir=o.dir.clone().setY(0).normalize();
    const face=Math.atan2(dir.x,dir.z),R0=.7,R1=6.5,WIND=.32,SPEED=14; // wind-up time, front speed (units/s)
    const root=new THREE.Group(),mats=[];
    const add=(geo,mat,parent=root)=>{const m=new THREE.Mesh(geo,mat);mats.push(mat);parent.add(m);return m};

    /* wind-up: three ribbons whirling round the staff tip, shrinking in */
    const whirl=[];for(let i=0;i<3;i++){const w=new THREE.Group();w.position.copy(at);root.add(w);
      const m=add(whirlGeo,glowMat(i?GUST_COL:GUST_HI,.85),w);w.rotation.set(rnd(-.9,.9),i*TAU/3,rnd(-.9,.9));whirl.push({w,m,spin:rnd(14,20)*(i%2?-1:1)})}

    /* leaves: start in a loose ring round the staff, get sucked in, then ride the gust */
    const leaves=[];for(let i=0;i<22;i++){const m=add(leafGeo,basic(LEAF_COLS[i%4],{side:THREE.DoubleSide,transparent:true}));
      const a=rnd(0,TAU),r=rnd(.9,1.5);m.position.set(at.x+Math.cos(a)*r,at.y+rnd(-.5,.4),at.z+Math.sin(a)*r);
      leaves.push({m,a,r,y:m.position.y-at.y,v:new V(),spin:new V(rnd(-9,9),rnd(-9,9),rnd(-9,9)),sway:rnd(0,TAU),free:false})}

    /* gale fronts: stacked crescents at different heights, slightly staggered */
    const fronts=[[.35,0,GUST_COL,wideGeo],[.75,.05,GUST_COL,frontGeo],[1.15,.1,GUST_COL,frontGeo],[1.55,.16,0xc8ffd8,frontGeo]].map(([y,d,c,geo])=>{
      const g=new THREE.Group();g.position.set(origin.x,y,origin.z);g.rotation.y=face+rnd(-.06,.06);root.add(g);const m=add(geo,glowMat(c,0),g);m.scale.y=2.6;g.visible=false;return {g,m,d}});
    const dust=new THREE.Group();dust.position.set(origin.x,.03,origin.z);dust.rotation.y=face;root.add(dust);
    const dustM=add(wideGeo,basic(DUST,{transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),dust);dustM.scale.y=.2;dust.visible=false;
    const lines=[];for(let i=0;i<10;i++){const m=add(lineGeo,glowMat(GUST_HI,0));const a=face+rnd(-ARC/2,ARC/2)*.9;
      lines.push({m,a,y:rnd(.2,1.7),d:rnd(0,.18),sp:rnd(15,20)});m.rotation.y=a;m.visible=false}

    /* who gets hit: same rule as before, timed to when the front reaches them */
    const cuts=[];
    for(const g of alive()){const v=g.pos.clone().sub(P.pos).setY(0),dist=v.length();
      if(dist<R1&&v.normalize().dot(dir)>.6){const delay=WIND+Math.max(0,dist-R0)/SPEED;
        later(delay,()=>{if(g.dead)return;hurt(g,5,'#9cffb0');lightAt(gpos(g),GUST_COL,1.6);
          // three wind cuts crossing the creature at different angles
          for(let k=0;k<3;k++){const c=new THREE.Group();c.position.copy(gpos(g));c.rotation.set(rnd(-.4,.4)+(k-1)*.9,face+rnd(-.5,.5)+Math.PI/2,(k-1)*.7);root.add(c);
            const m=add(cutGeo,glowMat(k===1?GUST_HI:GUST_COL,0),c);cuts.push({c,m,t:-k*.06,s:g.r+.35})}
          // knock a few leaves off at the creature, flung along the gust
          for(let k=0;k<6;k++){const m=add(leafGeo,basic(LEAF_COLS[k%4],{side:THREE.DoubleSide,transparent:true}));m.position.copy(gpos(g));
            leaves.push({m,v:dir.clone().multiplyScalar(rnd(2,4)).add(new V(rnd(-1.5,1.5),rnd(1.5,3.5),rnd(-1.5,1.5))),spin:new V(rnd(-9,9),rnd(-9,9),rnd(-9,9)),sway:rnd(0,TAU),free:true,born:t})}
          puff(gpos(g),GUST_HI,{n:8,spd:3.5,life:.35,size:.07})})}}

    let t=0,released=false;
    area({pos:new V(),life:2.6,r:0,every:1e9,obj:root,onUpdate:(a,dt)=>{t+=dt;
      /* wind-up */
      if(t<WIND+.08){const k=t/WIND;for(const w of whirl){w.w.rotation.y+=w.spin*dt;w.w.scale.setScalar(Math.max(.08,.8*(1-k*.7)));w.m.material.opacity=.9*Math.min(1,k*3)}
        if(Math.random()<dt*30)puff(at.clone().add(new V(rnd(-.6,.6),rnd(-.4,.4),rnd(-.6,.6))),GUST_COL,{n:1,spd:.3,life:.25,size:.05})}
      else for(const w of whirl)w.w.visible=false;
      if(!released&&t>=WIND){released=true;puff(at,GUST_HI,{n:12,spd:4,life:.3,size:.08});
        for(const l of leaves){l.free=true;const a=face+rnd(-ARC/2,ARC/2)*.8;l.v.set(Math.sin(a),0,Math.cos(a)).multiplyScalar(rnd(6,11));l.v.y=rnd(.3,1.8);l.born=t}}

      /* fronts sweep outwards, grow taller at first then thin and fade */
      for(const f of fronts){const lt=t-WIND-f.d;if(lt<0)continue;f.g.visible=lt<.75;const r=R0+SPEED*lt;const k=(r-R0)/(R1+1-R0);
        f.g.scale.set(r,1,r);f.m.scale.y=2.6*(1+Math.sin(Math.min(1,k)*Math.PI)*.7);f.m.material.opacity=.75*(k<.1?k/.1:Math.max(0,1-Math.pow((k-.1)/.9,1.6)))}
      {const lt=t-WIND;if(lt>=0){dust.visible=lt<1.1;const r=R0+SPEED*.8*Math.min(lt,.55);dust.scale.set(r,1,r);dustM.material.opacity=Math.max(0,.45*(1-lt/1.1));
        if(lt<.5&&Math.random()<dt*40){const a=face+rnd(-ARC/2,ARC/2);puff(origin.clone().add(new V(Math.sin(a)*r,.05,Math.cos(a)*r)),DUST,{n:1,spd:.8,up:.6,life:.5,size:.09})}}}
      for(const l of lines){const lt=t-WIND-l.d;if(lt<0)continue;const r=R0+l.sp*lt;l.m.visible=lt<.45;
        l.m.position.set(origin.x+Math.sin(l.a)*r,l.y,origin.z+Math.cos(l.a)*r);l.m.scale.z=1+lt*3;l.m.material.opacity=.9*(1-lt/.45)}

      /* wind cuts: flash open around the creature, then fade */
      for(const c of cuts){c.t+=dt;if(c.t<0){c.c.visible=false;continue}c.c.visible=c.t<.35;const k=c.t/.35;
        c.c.scale.setScalar(c.s*(.5+ease(k)*.9));c.m.rotation.y=k*1.2;c.m.material.opacity=k<.2?1:Math.max(0,1-(k-.2)/.8)}

      /* leaves */
      for(const l of leaves){const m=l.m;
        if(!l.free){const k=Math.min(1,t/WIND);l.a+=dt*(8+k*10);const r=l.r*(1-k*.8);
          m.position.set(at.x+Math.cos(l.a)*r,at.y+l.y*(1-k),at.z+Math.sin(l.a)*r)}
        else{const age=t-l.born;l.v.multiplyScalar(Math.pow(.18,dt));l.v.y-=dt*(age>.5?1.2:.3);
          if(l.v.y<-.9)l.v.y=-.9;l.sway+=dt*5;
          m.position.addScaledVector(l.v,dt);m.position.x+=Math.cos(l.sway)*dt*.8;m.position.z+=Math.sin(l.sway*.7)*dt*.8;
          if(m.position.y<.04){m.position.y=.04;l.v.set(0,0,0);l.spin.multiplyScalar(.9)}}
        m.rotation.x+=l.spin.x*dt;m.rotation.y+=l.spin.y*dt;m.rotation.z+=l.spin.z*dt;
        m.material.opacity=Math.min(1,(a.life-t)/.6)}

      if(a.t>=a.life)for(const m of mats)m.dispose();
    }});
  };
}
