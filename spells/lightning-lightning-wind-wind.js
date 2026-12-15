// Superstorm (Lightning + Lightning + Wind + Wind)
// Look: a supercell squall line in miniature, not a funnel or a spiral disc. The wizard stirs the staff and eight
// little storm clouds circle the gem and pinch together into a crackling dark ball (wind-up). The ball is flung
// ahead and blooms into a long horizontal ROLL CLOUD: a faceted slate tube lying across the aim that keeps
// rolling forward, with ragged scud hanging under its leading lip, a slanting curtain of rain trailing beneath it,
// a gust front kicking dust ahead of it, and two thin rope funnels (one per Wind) swaying under its ends.
// Anvil crawlers (one gold, one white per Lightning) race along its underside and light it from inside, and it
// stamps forward-bowed wet "bow echo" marks into the grass behind it (travel).
// Every pulse, a downburst slams each creature inside its reach (an expanding wind ring and a rain splash), and
// a forked bolt drops from the roll onto one creature, which is left with its own little rain cloud that drizzles
// and sparks on it (impact).
// When it runs out, the roll stops, rises and spreads flat into an anvil and fades, the ropes pull up, and a last
// bolt from far above strikes the ground, burning a branching Lichtenberg fern into the grass that cools from gold
// to scorch (linger).
// Gameplay is unchanged from the shared engine (storm form, 2 lightning, 2 wind, power 2.2): a speed 3.2 storm
// that travels along the aim for 5.2s; every .4s it deals 7.04 damage (3.2 x 2.2) and a .6s stun to creatures
// within 2.5, and zaps one random creature within 4 for 8.8 more. The wind-up plays while the storm is already
// on its way, so the turn timing is unchanged too.
{
  const SLATE=0x4b5470,SLATE_HI=0x7d87a8,SLATE_LO=0x2c3248,BOLT=0xffe14d,BOLT_HI=0xfffbe0,RAIN=0xdfe9ff,WINDC=0xeafff6,
    WET=0x22323a,DUST=0xc8b89a,SCORCH=0x2a2418;
  const HALF=1.9,ROLLY=2.15,ROLLR=.55;
  const glowMat=(c,op=.8)=>basic(c,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const clamp01=x=>Math.min(1,Math.max(0,x));
  const UP=new V(0,1,0);

  const bandT=tex(16,(x,s)=>{for(let i=0;i<s;i++){x.fillStyle=['#8890ad','#5d6683','#737c9b','#4d5571'][(i>>1)%4];x.fillRect(i,0,1,s)}
    for(let i=0;i<40;i++){x.fillStyle=Math.random()<.5?'#9aa3c2':'#434a64';x.fillRect(Math.random()*s|0,Math.random()*s|0,1,1)}});
  const tubeGeo=flat(new THREE.CylinderGeometry(ROLLR,ROLLR,HALF*2,8,1,true).rotateZ(Math.PI/2));
  const capGeo=flat(new THREE.ConeGeometry(ROLLR,.85,8,1,true));
  const shellGeo=new THREE.CylinderGeometry(ROLLR*1.18,ROLLR*1.18,HALF*2+.9,8,1,true).rotateZ(Math.PI/2);
  const scudGeo=flat(new THREE.ConeGeometry(.13,.5,4));
  const moundGeo=flat(new THREE.DodecahedronGeometry(.42,0));
  const puffGeo=flat(new THREE.IcosahedronGeometry(.14,0));
  const ballGeo=new THREE.IcosahedronGeometry(.2,0);
  const ropeGeo=new THREE.TorusGeometry(1,.3,3,8).rotateX(Math.PI/2);
  const ringGeo=new THREE.RingGeometry(.86,1,24).rotateX(-Math.PI/2);
  const bowGeo=new THREE.RingGeometry(1.25,1.6,14,1,Math.PI/2-1.05,2.1).rotateX(-Math.PI/2); // bows toward +z
  const RAINN=70;

  // A branching Lichtenberg fern as flat ground ribbons (normal blending so it keeps its colour on grass).
  function fernGeo(R){
    const pos=[];
    const seg=(a,b,w)=>{const d=b.clone().sub(a),n=new V(-d.z,0,d.x).normalize().multiplyScalar(w/2);
      const p=[a.clone().add(n),a.clone().sub(n),b.clone().add(n.clone().multiplyScalar(.6)),b.clone().sub(n.clone().multiplyScalar(.6))];
      pos.push(...p[0].toArray(),...p[1].toArray(),...p[2].toArray(),...p[1].toArray(),...p[3].toArray(),...p[2].toArray())};
    const grow=(p,ang,len,w,depth)=>{let q=p.clone();
      for(let i=0;i<len;i++){ang+=rnd(-.45,.45);const nx=q.clone().add(new V(Math.cos(ang)*.24,0,Math.sin(ang)*.24));
        if(nx.length()>R)break;seg(q,nx,w);q=nx;w*=.93;
        if(depth<3&&Math.random()<.3)grow(q,ang+(Math.random()<.5?-1:1)*rnd(.5,1),Math.floor(len*.55),w*.7,depth+1)}};
    for(let i=0;i<6;i++)grow(new V(0,0,0),i/6*TAU+rnd(-.3,.3),11,.12,0);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return g}

  CAST['lightning+lightning+wind+wind']=function(o){
    const WIND=.4,FLING=.22,SPEED=3.2,LIFE=5.2,END=1.0,LINGER=1.6,TICK=.4,R=2.5,ZR=4,M=2.2;
    const C={fire:0,ice:0,lightning:2,wind:2};
    const dir=o.dir.clone().setY(0).normalize(),staff=o.at.clone(),start=o.at.clone().setY(0);
    const yaw=Math.atan2(dir.x,dir.z);
    const root=new THREE.Group(),mats=[],geos=[];
    const own=m=>{mats.push(m);return m};
    const add=(geo,mat,parent=root)=>{const m=new THREE.Mesh(geo,own(mat));parent.add(m);return m};
    sfx('wind');

    /* wind-up: eight small storm clouds circle the gem and pinch into a crackling ball */
    const wu=new THREE.Group();root.add(wu);wu.position.copy(staff);
    const cloudlets=[];for(let i=0;i<8;i++){const m=add(puffGeo,new THREE.MeshLambertMaterial({color:i%2?SLATE_HI:SLATE,transparent:true,opacity:1}),wu);cloudlets.push(m)}
    const ball=add(ballGeo,new THREE.MeshLambertMaterial({color:SLATE_LO,emissive:0x221a00}),wu);ball.scale.setScalar(.01);
    const ballGlow=add(ballGeo,glowMat(BOLT,0),wu);

    /* the roll cloud, its rain curtain, scud and ropes, all in the storm's own frame (+z = aim) */
    const storm=new THREE.Group();root.add(storm);storm.rotation.y=yaw;storm.visible=false;
    const roll=new THREE.Group();roll.position.y=ROLLY;storm.add(roll);
    const cloudMat=own(new THREE.MeshLambertMaterial({color:0x8a90ae,map:bandT,transparent:true,opacity:1,emissive:0}));
    roll.add(new THREE.Mesh(tubeGeo,cloudMat));
    [-1,1].forEach(s=>{const c=new THREE.Mesh(capGeo,cloudMat);c.rotation.z=-s*Math.PI/2;c.position.x=s*(HALF+.42);roll.add(c)});
    /* a crest of heaped cloud riding on top of the roll (it does not turn, so the roll reads as rolling under it) */
    const crestMat=own(new THREE.MeshLambertMaterial({color:SLATE,transparent:true,opacity:1}));
    for(let i=0;i<7;i++){const m=new THREE.Mesh(moundGeo,crestMat);const k=i/6;m.position.set(-HALF+.15+k*(HALF*2-.3),ROLLY+ROLLR*.55,-.28+rnd(-.08,.08));
      const s=(.8+.5*Math.sin(k*Math.PI))*rnd(.85,1.1);m.scale.set(s*1.15,s*.8,s);m.rotation.y=rnd(0,TAU);storm.add(m)}
    const shell=add(shellGeo,glowMat(BOLT,0),storm);shell.position.y=ROLLY;
    const scudMat=own(new THREE.MeshLambertMaterial({color:SLATE,transparent:true,opacity:1}));
    const scuds=[];for(let i=0;i<9;i++){const m=new THREE.Mesh(scudGeo,scudMat);m.rotation.x=Math.PI;storm.add(m);
      scuds.push({m,x:-HALF+.2+i/8*(HALF*2-.4)+rnd(-.12,.12),s:rnd(.7,1.3),ph:rnd(0,TAU)})}
    const rainPos=new Float32Array(RAINN*6),drops=[];
    for(let i=0;i<RAINN;i++)drops.push({x:rnd(-HALF,HALF),z:rnd(-1.3,.2),y:rnd(0,ROLLY-.3),sp:rnd(6,8)});
    const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));geos.push(rainGeo);
    const rain=new THREE.LineSegments(rainGeo,own(new THREE.LineBasicMaterial({color:RAIN,transparent:true,opacity:0,depthWrite:false})));rain.frustumCulled=false;storm.add(rain);
    const ropeMat=own(basic(0xd8dcea,{transparent:true,opacity:0,depthWrite:false}));
    const ropes=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*(HALF-.15),0,.05);storm.add(g);
      const rings=[];for(let i=0;i<9;i++){const k=i/8,m=new THREE.Mesh(ropeGeo,ropeMat);const r=.06+.16*k*k;m.scale.set(r,.5,r);g.add(m);rings.push({m,k})}
      return {g,rings,s,ph:rnd(0,TAU)}});

    /* short-lived lines: crawlers under the roll, bolts, the final strike */
    const flick=[];
    function addLine(pts,col,life,parent=root){const g=new THREE.BufferGeometry().setFromPoints(pts);
      const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:col,transparent:true,depthWrite:false}));l.frustumCulled=false;parent.add(l);flick.push({l,life,max:life})}
    const jag=(a,b,n,j)=>{const pts=[];for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(new V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));pts.push(p)}return pts};
    let crawlFlip=0,flashK=0;
    function crawler(){const z=rnd(-.15,.35),y=ROLLY-ROLLR-.04,col=crawlFlip++%2?BOLT:BOLT_HI;
      const a=new V(-HALF+rnd(0,.6),y,z),b=new V(HALF-rnd(0,.6),y,z);if(Math.random()<.5)[a.x,b.x]=[b.x,a.x];
      const pts=jag(a,b,10,.09);pts.forEach(p=>p.y=Math.min(p.y,y));addLine(pts,col,.12,storm);
      for(let k=0;k<2;k++){const s=pts[2+(Math.random()*7|0)];addLine(jag(s,s.clone().add(new V(rnd(-.3,.3),-rnd(.3,.6),rnd(-.2,.2))),3,.06),col,.1,storm)}
      flashK=Math.max(flashK,.5)}
    function forkBolt(from,to,col,life=.24){const main=jag(from,to,12,.22);addLine(main,col,life);addLine(main.map(p=>p.clone().add(new V(rnd(-.04,.04),0,rnd(-.04,.04)))),BOLT_HI,life);
      for(let k=0;k<2;k++){const s=main[3+(Math.random()*6|0)],d=to.clone().sub(s);d.applyAxisAngle(UP,rnd(-1,1)).multiplyScalar(rnd(.3,.5));d.y*=.6;
        addLine(jag(s,s.clone().add(d),4,.12),col,life*.8)}}

    /* per-creature effects: downburst rings, personal rain clouds; ground marks */
    const fx=[],clouds=new Map();
    function downburst(g){const m=add(ringGeo,glowMat(WINDC,0));m.position.set(g.pos.x,.06,g.pos.z);fx.push({kind:'ring',g,m,t:0,max:.42,r:g.r});
      for(let i=0;i<8;i++){const a=i/8*TAU;puff(g.pos.clone().add(new V(Math.cos(a)*(g.r+.2),.12,Math.sin(a)*(g.r+.2))),i%2?RAIN:WINDC,{n:1,spd:1.4,up:1.6,life:.35,size:.06})}}
    function personalCloud(g){let f=clouds.get(g);
      if(!f){const grp=new THREE.Group();root.add(grp);const mat=own(new THREE.MeshLambertMaterial({color:SLATE,transparent:true,opacity:1}));
        [[-.17,0,0,1],[.15,.02,.03,.9],[0,.1,-.05,1.15]].forEach(([x,y,z,s])=>{const m=new THREE.Mesh(puffGeo,mat);m.position.set(x,y,z);m.scale.setScalar(s*1.25);grp.add(m)});
        const p=new Float32Array(6*6),rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(p,3));geos.push(rg);
        const rl=new THREE.LineSegments(rg,own(new THREE.LineBasicMaterial({color:RAIN,transparent:true,opacity:.8,depthWrite:false})));rl.frustumCulled=false;grp.add(rl);
        f={grp,mat,rg,ry:Array.from({length:6},()=>rnd(0,.7)),rx:Array.from({length:6},()=>[rnd(-.2,.2),rnd(-.12,.12)]),t:0,spark:0};clouds.set(g,f)}
      f.t=0;f.spark=.12;return f}
    function bowMark(){const m=add(bowGeo,basic(WET,{transparent:true,opacity:.42,depthWrite:false}));m.position.set(cpos.x,.025,cpos.z);m.rotation.y=yaw;
      m.scale.setScalar(rnd(.9,1.1));fx.push({kind:'mark',m,t:0,max:2.4})}

    /* the fern left by the last strike */
    const fern=add(fernGeo(2.6),basic(BOLT,{transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));fern.visible=false;geos.push(fern.geometry);

    /* the driver: keeps the turn waiting exactly like the shared engine's storm, and does the damage ticks */
    let acc=0;const pos=start.clone(),cpos=start.clone();
    const drv=proj({pos:start.clone().setY(.9),dir,speed:SPEED,size:.01,color:SLATE,life:LIFE,noHit:1,
      update:(p,dt)=>{p.m.visible=false;
        pos.copy(p.m.position).setY(0);acc+=dt;
        if(acc>TICK){acc=0;
          for(const g of alive())if(g.pos.distanceTo(pos)<R){applyFX(g,3.2*M,C,EL.lightning.css);downburst(g)}
          const ts=alive().filter(g=>g.pos.distanceTo(pos)<ZR);
          if(ts.length){const g=ts[Math.random()*ts.length|0];
            const from=storm.visible?storm.localToWorld(new V(rnd(-HALF*.7,HALF*.7),ROLLY-ROLLR,0)):pos.clone().setY(2.4);
            forkBolt(from,gpos(g),BOLT);applyFX(g,4*M,C,'#ffe14d');personalCloud(g);lightAt(g.pos,BOLT,3.5);flashK=1;sfx('zap')}}}});

    let t=0,bloomT=-1,ended=-1,struck=false,bowAcc=0,crAcc=0;
    area({pos:new V(),life:LIFE+END+LINGER,r:0,every:1e9,obj:root,onUpdate:(a,dt)=>{t+=dt;
      if(!drv.done)pos.copy(drv.m.position).setY(0);
      else if(ended<0)ended=t;
      const e=ended<0?0:clamp01((t-ended)/END);
      cpos.lerp(pos,Math.min(1,dt*10));

      /* wind-up and fling */
      if(t<WIND+FLING){
        const k=clamp01(t/WIND);
        cloudlets.forEach((m,i)=>{const an=i/8*TAU+t*(6+k*10),r=.95-.8*ease(k);m.position.set(Math.cos(an)*r,Math.sin(t*9+i)*.12*(1-k)+.15,Math.sin(an)*r);
          m.scale.setScalar(1-.6*k);m.material.opacity=1-clamp01((k-.85)/.15)});
        ball.scale.setScalar(.2+1.1*ease(k));ballGlow.scale.setScalar(1.5+1.3*k+.3*Math.sin(t*40));ballGlow.material.opacity=k*.45;
        if(Math.random()<dt*14*k){const a1=cloudlets[Math.random()*8|0].position,a2=cloudlets[Math.random()*8|0].position;
          addLine(jag(a1.clone().add(staff),a2.clone().add(staff),4,.06),Math.random()<.5?BOLT:BOLT_HI,.07)}
        if(t>=WIND){const f=clamp01((t-WIND)/FLING),dst=cpos.clone().setY(ROLLY);wu.position.lerpVectors(staff,dst,f);wu.position.y+=Math.sin(f*Math.PI)*.8;
          if(!a.flung){a.flung=1;sfx('whoosh')}}
      }else if(bloomT<0){bloomT=t;wu.visible=false;storm.visible=true;sfx('wind');sfx('boom');B.shake=Math.max(B.shake,.2);
        const c=cpos.clone().setY(ROLLY);burst(c,SLATE_HI,14,4,.2);burst(c,BOLT,10,5,.1);lightAt(c,BOLT,5)}

      /* the storm */
      if(storm.visible){
        const grow=ease((t-bloomT)/.55),over=1+.12*Math.sin(clamp01((t-bloomT)/.55)*Math.PI);
        storm.position.set(cpos.x,e*1.1,cpos.z);
        const sx=grow*over*(1+.45*e),sy=grow*over*(1-.6*e),sz=grow*over*(1+.35*e);storm.scale.set(sx,sy,sz);
        const fade=1-clamp01((e-.35)/.65),live=ended<0;
        roll.rotation.x+=dt*(3.2*(1-e));
        cloudMat.opacity=fade;scudMat.opacity=fade;crestMat.opacity=fade;crestMat.emissive.setRGB(.35*flashK,.3*flashK,.05*flashK);
        flashK=Math.max(0,flashK-dt*5);cloudMat.emissive.setRGB(.5*flashK,.42*flashK,.08*flashK);
        shell.material.opacity=.32*flashK*fade;shell.rotation.x=roll.rotation.x;
        scuds.forEach(s=>{s.m.position.set(s.x,ROLLY-ROLLR*.75+Math.sin(t*4+s.ph)*.05,.32+Math.sin(t*3+s.ph)*.05);s.m.scale.set(s.s,s.s*(1+.2*Math.sin(t*5+s.ph)),s.s);s.m.rotation.z=Math.sin(t*3+s.ph)*.25});
        /* rain: slanting forward with the wind */
        const rOp=.6*grow*(live?1:1-clamp01(e/.5));rain.material.opacity=rOp;
        for(let i=0;i<RAINN;i++){const d=drops[i];d.y-=dt*d.sp;d.z+=dt*.9;
          if(d.y<0){if(live&&grow>.9&&Math.random()<.25){const w=storm.localToWorld(new V(d.x,.05,d.z));puff(w,RAIN,{n:1,spd:.6,up:1.2,life:.2,size:.04})}
            d.y=ROLLY-ROLLR-rnd(0,.2);d.z=rnd(-1.3,.2);d.x=rnd(-HALF,HALF)}
          rainPos.set([d.x,d.y,d.z,d.x,Math.max(0,d.y-.42),d.z+.16],i*6)}
        rainGeo.attributes.position.needsUpdate=true;
        /* rope funnels under the ends */
        ropeMat.opacity=.62*grow*fade;
        ropes.forEach(rp=>{rp.g.scale.y=Math.max(.01,1-ease(e*1.6));
          rp.rings.forEach(({m,k},i)=>{m.position.set(Math.sin(t*3+rp.ph+k*2.4)*.2*(1-k),(ROLLY-ROLLR)*k+.05,Math.cos(t*2.6+rp.ph+k*2)*.14*(1-k));m.rotation.y+=dt*14})});
        if(live&&grow>.8){
          if(Math.random()<dt*20){const rp=ropes[Math.random()*2|0];puff(storm.localToWorld(new V(rp.s*(HALF-.15),.1,.05)),DUST,{n:1,spd:1.2,up:.8,life:.35,size:.07})}
          if(Math.random()<dt*26)puff(storm.localToWorld(new V(rnd(-HALF,HALF),.15,rnd(1,1.7))),Math.random()<.7?DUST:WINDC,{n:1,spd:1.4,up:.5,life:.3,size:.06})
          crAcc+=dt;if(crAcc>.15){crAcc=0;crawler()}
          bowAcc+=dt;if(bowAcc>.34){bowAcc=0;bowMark()}}
      }

      /* the last strike and the fern */
      if(ended>=0&&!struck&&e>=.32){struck=true;const c=cpos.clone();
        forkBolt(c.clone().setY(8.5),c.clone().setY(0),BOLT,.34);forkBolt(c.clone().add(new V(rnd(-.4,.4),8.5,rnd(-.4,.4))),c.clone().setY(0),BOLT_HI,.28);
        sfx('boom');sfx('zap');B.shake=Math.max(B.shake,.4);lightAt(c,BOLT_HI,8);burst(c.clone().setY(.3),BOLT,22,6,.12);burst(c.clone().setY(.2),WINDC,12,4,.1);
        fern.visible=true;fern.position.set(c.x,.03,c.z);fern.rotation.y=rnd(0,TAU);a.fernT=t}
      if(fern.visible){const k=t-a.fernT,fade=Math.min(1,(a.life-t)/.8);
        fern.material.color.setHex(BOLT).lerp(new THREE.Color(SCORCH),clamp01(k/1.1));fern.material.opacity=Math.min(1,k/.08)*.85*fade;
        if(Math.random()<dt*10*fade&&k<1)puff(fern.position.clone().add(new V(rnd(-1.6,1.6),.08,rnd(-1.6,1.6))),BOLT,{n:1,spd:1,up:1.4,life:.25,size:.05})}

      /* short-lived lines */
      for(let i=flick.length-1;i>=0;i--){const f=flick[i];f.life-=dt;f.l.material.opacity=Math.max(0,f.life/f.max);
        if(f.life<=0){f.l.parent.remove(f.l);f.l.geometry.dispose();f.l.material.dispose();flick.splice(i,1)}}

      /* per-creature effects and ground marks */
      for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;const k=f.t/f.max;
        if(f.kind==='ring'){f.m.position.x=f.g.pos.x;f.m.position.z=f.g.pos.z;f.m.scale.setScalar(f.r+.2+1.3*ease(k));f.m.material.opacity=.85*(1-k)}
        else f.m.material.opacity=.42*(1-k*k);
        if(k>=1){f.m.visible=false;fx.splice(i,1)}}
      for(const [g,f] of clouds){f.t+=dt;const life=1.4,k=f.t/life;
        if(k>=1||g.dead){f.grp.visible=false;clouds.delete(g);continue}
        const c=gpos(g).add(new V(0,.85,0));f.grp.position.copy(c);f.grp.scale.setScalar(ease(f.t/.15)*(1-clamp01((k-.8)/.2)));
        f.mat.emissive.setRGB(f.spark*3,f.spark*2.5,0);f.spark=Math.max(0,f.spark-dt);
        const P3=f.rg.attributes.position;
        for(let j=0;j<6;j++){f.ry[j]+=dt*3.2;if(f.ry[j]>.75)f.ry[j]=0;const [x,z]=f.rx[j];P3.setXYZ(j*2,x,-.1-f.ry[j],z);P3.setXYZ(j*2+1,x,-.32-f.ry[j],z)}
        P3.needsUpdate=true;
        if(Math.random()<dt*3){f.spark=.15;addLine(jag(c.clone().add(new V(0,-.12,0)),gpos(g),4,.08),BOLT,.08);sfx('zap')}}

      if(a.t>=a.life){for(const f of flick){f.l.parent&&f.l.parent.remove(f.l);f.l.geometry.dispose();f.l.material.dispose()}flick.length=0;
        for(const m of mats)m.dispose();for(const g of geos)g.dispose()}
    }});
  };
}
