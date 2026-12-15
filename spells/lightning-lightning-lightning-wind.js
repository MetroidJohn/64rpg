// Skybreaker Chain (Lightning + Lightning + Lightning + Wind)
// The wizard pries the night sky open. Three spiralling gusts climb off the
// staff and wedge into one point overhead until it cracks like a pane of
// glass. The crack then races across the sky in a jagged zigzag, from one
// creature's head to the next, and every time it reaches a new spot the sky
// breaks: a thick white-gold bolt falls through the gap, a star of cracked
// glass is stamped on the ground, and loose panes of night sky (dark violet,
// with stars in them and gold edges) tumble down on the wind and stick into
// the grass around the creature. Stunned creatures wear a little crown of
// sky shards that turns over their head. When the chain runs out, a rising
// gust lifts every fallen pane back up into its hole and the crack seals with
// a white seam that fades away.
// Damage, reach, statuses and hop count match the shared engine's bolt form
// (bigCast): 7 hops, 14 x 2.2 damage falling by 12% each hop, nearest new
// creature within 8, the same creature again when nobody else is left.
// Timing: 0.5 s wind-up, then a hop every 0.2 s (the turn hands over ~1.9 s).
CAST['lightning+lightning+lightning+wind']=function(o){
  const k='lightning+lightning+lightning+wind',c=countsOf(k),M=2.2,max=2+4+c.wind,css=EL.lightning.css;
  const GOLD=0xffe14d,WHITE=0xf4fbff,PANE=0x2b2160,MINT=0xe2fff0,SKYY=3.95,WU=.5,HOP=.2;
  const UP=new V(0,1,0),side=new V(-o.dir.z,0,o.dir.x),wind=side.clone().multiplyScalar(1.6).addScaledVector(o.dir,.6);
  const root=new THREE.Group(),jobs=[];let T=0;
  const job=(fn,dur=9)=>jobs.push({fn,t:0,dur});
  const add=m=>{root.add(m);return m};
  const glowM=(col,op=.55)=>basic(col,{transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false});
  // a box stretched between two points
  const boxG=new THREE.BoxGeometry(1,1,1);
  function bar(a,b,th,mat){const m=add(new THREE.Mesh(boxG,mat));placeBar(m,a,b,th);return m}
  function placeBar(m,a,b,th){const d=b.clone().sub(a),L=Math.max(.001,d.length());m.position.copy(a).addScaledVector(d,.5);
    m.quaternion.setFromUnitVectors(UP,d.divideScalar(L));m.scale.set(th,L,th)}
  // textures, made once
  const tex=CAST._sbTex||(CAST._sbTex=(()=>{
    const mk=(s,f)=>{const cv=document.createElement('canvas');cv.width=cv.height=s;f(cv.getContext('2d'),s);const t=new THREE.CanvasTexture(cv);t.magFilter=THREE.LinearFilter;return t};
    const star=mk(64,(x,s)=>{x.translate(s/2,s/2);x.strokeStyle='#fff3b0';x.lineWidth=2.4;x.lineCap='round';
      for(let i=0;i<9;i++){const a=i/9*TAU+Math.random()*.3;let r=0,px=0,py=0;x.beginPath();x.moveTo(0,0);
        while(r<29){r+=5+Math.random()*5;const j=a+(Math.random()-.5)*.5;px=Math.cos(j)*r;py=Math.sin(j)*r;x.lineTo(px,py)}x.stroke()}
      x.lineWidth=1.6;x.strokeStyle='#ffffff';for(const R of [10,19]){x.beginPath();for(let i=0;i<9;i++){const a0=i/9*TAU+.1,a1=a0+TAU/9-.18;x.moveTo(Math.cos(a0)*R,Math.sin(a0)*R);x.lineTo(Math.cos(a1)*(R+2),Math.sin(a1)*(R+2))}x.stroke()}
      const g=x.createRadialGradient(0,0,0,0,0,9);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,240,150,0)');x.fillStyle=g;x.fillRect(-9,-9,18,18)});
    const pane=mk(32,(x,s)=>{x.fillStyle='#2b2160';x.fillRect(0,0,s,s);const g=x.createLinearGradient(0,0,s,s);g.addColorStop(0,'rgba(120,100,220,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,s,s);
      x.fillStyle='#fff';for(let i=0;i<7;i++){const r=Math.random()<.3?2:1;x.fillRect(Math.random()*s|0,Math.random()*s|0,r,r)}});
    return {star,pane}})());
  const paneGeo=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,.34,0,-.26,-.2,0,.3,-.16,0],3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute([.5,1,0,0,1,.1],2));g.computeVertexNormals();return g})();
  const paneEdge=new THREE.EdgesGeometry(paneGeo);
  const paneMat=basic(0xffffff,{map:tex.pane,side:THREE.DoubleSide}),edgeMat=new THREE.LineBasicMaterial({color:GOLD});
  function mkPane(s){const m=new THREE.Group();m.add(new THREE.Mesh(paneGeo,paneMat));m.add(new THREE.LineSegments(paneEdge,edgeMat));m.scale.setScalar(s);return add(m)}

  /* ---------- the rift ---------- */
  const castFrom=P.pos.clone().setY(0);
  const S=P.pos.clone().addScaledVector(o.dir,1.6).setY(SKYY+.35);
  const nodes=[S];const panes=[];const riftBars=[];
  function riftTo(N){ // jagged crack from last node to N, drawn over 0.1 s
    const A=nodes[nodes.length-1],pts=[A];nodes.push(N);
    for(let i=1;i<4;i++){const p=A.clone().lerp(N,i/4);p.addScaledVector(side,rnd(-.5,.5));p.y+=rnd(-.25,.25);pts.push(p)}pts.push(N);
    const segs=[];for(let i=0;i<pts.length-1;i++){
      const core=bar(pts[i],pts[i],.07,basic(WHITE,{transparent:true})),glow=bar(pts[i],pts[i],.26,glowM(GOLD,.5));
      const seg={a:pts[i],b:pts[i+1],core,glow};segs.push(seg);riftBars.push(seg);
      if(Math.random()<.7){const br=pts[i+1].clone().addScaledVector(side,rnd(-.7,.7)).add(new V(0,rnd(-.4,.4),0)).addScaledVector(o.dir,rnd(-.4,.4));
        const sc=bar(pts[i+1],pts[i+1],.04,basic(WHITE,{transparent:true}));riftBars.push({a:pts[i+1],b:br,core:sc,glow:null,late:1});segs.push({a:pts[i+1],b:br,core:sc,late:1})}}
    job(t=>{const u=Math.min(1,t/.1),n=segs.length;segs.forEach((s,i)=>{const f=Math.max(0,Math.min(1,u*n-i));const e=s.a.clone().lerp(s.b,s.late?Math.max(0,u*2-1):f);
      placeBar(s.core,s.a,e,s.late?.04:.07);if(s.glow)placeBar(s.glow,s.a,e,.26)});return u<1},.12);
    // shards break loose from the hole
    for(let i=0;i<5;i++){const pn=mkPane(rnd(.7,1.15)),home=N.clone().add(new V(rnd(-.35,.35),rnd(-.15,.15),rnd(-.35,.35)));pn.position.copy(home);
      pn.rotation.set(rnd(0,TAU),rnd(0,TAU),rnd(0,TAU));const sp=new V(rnd(-1,1),rnd(.2,1.2),rnd(-1,1)),rs=new V(rnd(-6,6),rnd(-6,6),rnd(-6,6));
      const P2={m:pn,home,state:'fall',land:null,lq:null};panes.push(P2);
      job((t,dt)=>{if(P2.state!=='fall')return false;sp.y-=9*dt;sp.addScaledVector(wind.clone().sub(sp).setY(0),dt*1.5);pn.position.addScaledVector(sp,dt);
        pn.rotation.x+=rs.x*dt;pn.rotation.y+=rs.y*dt;pn.rotation.z+=rs.z*dt;
        if(pn.position.y<=.12){pn.position.y=.12;P2.state='stuck';pn.rotation.x=rnd(-.5,.5)+(Math.random()<.5?0:Math.PI);pn.rotation.z=rnd(-.6,.6);
          puff(pn.position,0xd8ccff,{n:3,spd:1,up:1,life:.3,size:.06});P2.land=pn.position.clone();P2.lq=pn.quaternion.clone();return false}return true},3)}
  }
  function bolt(N,to){ // thick falling bolt, flickers for .3 s
    const pts=[N];for(let i=1;i<6;i++){const p=N.clone().lerp(to,i/6);p.x+=rnd(-.35,.35);p.z+=rnd(-.35,.35);pts.push(p)}pts.push(to);
    const bs=[];for(let i=0;i<pts.length-1;i++){bs.push(bar(pts[i],pts[i+1],.11,basic(WHITE,{transparent:true})),bar(pts[i],pts[i+1],.4,glowM(GOLD,.6)))}
    zap(N,to,GOLD,.45);
    job(t=>{const k=1-t/.3;bs.forEach((b,i)=>{b.material.opacity=Math.max(0,k*(i%2?.6:1)*(.6+.4*Math.sin(t*90+i)))});
      if(t>=.3){bs.forEach(b=>root.remove(b));return false}return true},.32)}
  function stamp(at){ // cracked-glass star on the ground
    const d=add(mesh(new THREE.PlaneGeometry(2.6,2.6).rotateX(-Math.PI/2),basic(0xffffff,{map:tex.star,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),at.x,.05,at.z));
    d.rotation.y=rnd(0,TAU);d.scale.setScalar(.4);
    job(t=>{d.scale.setScalar(Math.min(1,.4+t*6));d.material.opacity=t<1.4?1:Math.max(0,1-(t-1.4)/.8);if(t>=2.2){root.remove(d);return false}return true},2.3)}
  const crowned=new Set();
  function crown(g){ // ring of tiny shards turning over a stunned head
    if(crowned.has(g))return;crowned.add(g);const cr=new THREE.Group();add(cr);
    for(let i=0;i<4;i++){const p=new THREE.Group();p.add(new THREE.Mesh(paneGeo,paneMat));p.add(new THREE.LineSegments(paneEdge,edgeMat));p.scale.setScalar(.45);
      const a=i/4*TAU;p.position.set(Math.cos(a)*.42,0,Math.sin(a)*.42);p.rotation.y=-a;cr.add(p)}
    job((t,dt)=>{const on=!g.dead&&g.stun>0&&!sealing;cr.visible=on;if(!on&&t>.2){root.remove(cr);crowned.delete(g);return false}
      const h=g.abd?g.abd.getWorldPosition(new V()):gpos(g);cr.position.set(h.x,(g.abd?h.y:g.hy)+.75+Math.sin(t*5)*.05,h.z);cr.rotation.y+=dt*3;return true},4)}

  /* ---------- wind-up: gusts pry the sky open ---------- */
  sfx('wind');
  const dashes=[];for(let s=0;s<3;s++)for(let i=0;i<16;i++){const m=bar(castFrom,castFrom,.06,glowM(MINT,0));dashes.push({m,s,u:i/16})}
  job(t=>{const head=Math.min(1,t/(WU*.85));dashes.forEach(d=>{const u=d.u,on=u<=head,age=head-u;
    const ang=u*3*Math.PI+d.s*TAU/3+t*5,r=.95*(1-u)+.2;const base=castFrom.clone().lerp(S.clone().setY(0),u);
    const a=base.clone().add(new V(Math.cos(ang)*r,.9+u*(S.y-.9),Math.sin(ang)*r)),a2=ang+.35,b=base.clone().add(new V(Math.cos(a2)*r,.9+(u+.04)*(S.y-.9),Math.sin(a2)*r));
    placeBar(d.m,a,b,.06);d.m.material.opacity=on?Math.max(0,.85-age*1.4)*(t<WU?1:Math.max(0,1-(t-WU)*5)):0});
    if(t>=WU+.2){dashes.forEach(d=>root.remove(d.m));return false}return true},WU+.25);
  const pry=add(mesh(new THREE.OctahedronGeometry(.18,0),basic(WHITE)));pry.position.copy(S);const pryG=add(mesh(new THREE.OctahedronGeometry(.18,0),glowM(GOLD,.6)));pryG.position.copy(S);
  job(t=>{const s=.3+Math.min(1,t/WU)*1.2+Math.sin(t*40)*.15;pry.scale.setScalar(s);pryG.scale.setScalar(s*2.4);pry.rotation.y+=.3;
    if(t>WU*.6&&Math.random()<.4)puff(S,MINT,{n:1,spd:1.2,life:.3,size:.07});
    if(t>=WU){root.remove(pry);root.remove(pryG);return false}return true},WU+.05);
  later(WU*.55,()=>sfx('windup'));
  // a few spokes crack around the pry point at the end of the wind-up
  later(WU-.06,()=>{sfx('shine');lightAt(S,WHITE,3);for(let i=0;i<6;i++){const a=i/6*TAU+rnd(0,.4),e=S.clone().addScaledVector(side,Math.cos(a)*.7).add(new V(0,Math.sin(a)*.55,0));
    const sc=bar(S,e,.04,basic(WHITE,{transparent:true}));riftBars.push({a:S,b:e,core:sc,glow:null,late:1})}});

  /* ---------- the chain (same rules as bigCast's bolt form) ---------- */
  let g=aimTarget(o.at,o.dir,14,1.2)||nearestFoe(14),hitS=new Set(),dmg=14*M,i=0,sealing=false;
  const finale=()=>{ // gust lifts the panes home and the crack seals
    job((t,dt)=>{if(t<.02)sfx('wind');
      panes.forEach(p=>{if(p.state==='fall'){p.state='stuck';p.land=p.m.position.clone();p.lq=p.m.quaternion.clone()}
        const u=Math.min(1,Math.max(0,(t-.05)/.45)),e=u*u*(3-2*u);p.m.position.copy(p.land).lerp(p.home,e);p.m.position.addScaledVector(side,Math.sin(e*Math.PI)*.8);
        p.m.rotation.y+=dt*8*(1-e);if(u>=1)p.m.visible=false;if(Math.random()<.05&&u<1)puff(p.m.position,MINT,{n:1,spd:.5,life:.25,size:.06})});
      if(t>=.5&&!sealing){sealing=true;sfx('shine');lightAt(nodes[nodes.length-1],WHITE,4)}
      if(sealing){const s=Math.max(0,1-(t-.5)/.35);riftBars.forEach(b=>{b.core.material.color.setHex(0xffffff);b.core.scale.x=b.core.scale.z=(b.late?.04:.11)*s;
        if(b.glow){b.glow.material.opacity=.8*s;b.glow.scale.x=b.glow.scale.z=.4*s}})}
      return t<.9},.95)};
  const hop=()=>{
    if(!g||i>=max){later(.25,finale);return}
    const tg=g;hitS.add(tg);const to=gpos(tg),N=to.clone().setY(SKYY).addScaledVector(side,rnd(-.3,.3));
    riftTo(N);sfx('lightning');
    later(.1,()=>{bolt(N,to);applyFX(tg,dmg,c,css);lightAt(tg.pos,GOLD,5);sfx('zap');B.shake=Math.max(B.shake,.14);stamp(tg.pos);
      burst(to,GOLD,8,4,.12);burst(to,0xd8ccff,6,3,.1);if(tg.stun>0)crown(tg);dmg*=.88});
    i++;let nx=null,nd=8;for(const h of alive())if(!hitS.has(h)){const d=h.pos.distanceTo(tg.pos);if(d<nd){nd=d;nx=h}}
    // like bigCast, the last creature standing takes the leftover hops (checked after this hit lands)
    if(!nx&&i<max)nx=tg;g=nx;later(HOP,()=>{if(g===tg&&tg.dead)g=null;hop()})};
  if(!g){later(WU,()=>{const N=S.clone().addScaledVector(o.dir,5);riftTo(N);
    later(.1,()=>{for(let j=0;j<3;j++)bolt(N,N.clone().setY(0).addScaledVector(o.dir.clone().applyAxisAngle(UP,(j-1)*.3),2+j));sfx('zap');stamp(N.clone().setY(0))});
    later(.45,finale)})}
  else later(WU,hop);

  area({pos:new V(),r:0,life:4.2,every:9,obj:root,onUpdate:(a,dt)=>{T+=dt;
    for(let j=jobs.length-1;j>=0;j--){const jb=jobs[j];jb.t+=dt;const keep=jb.fn(jb.t,dt);if(!keep||jb.t>=jb.dur)jobs.splice(j,1)}
    if(a.t>=a.life-.02){root.clear()}}});
};
