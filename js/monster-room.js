// Debug tool: the Monster room. Every enemy in TYPES (js/enemies.js), bosses included, stands idle on its own plinth.
// New creatures show up here on their own once they have a TYPES entry with build/anim; nothing to add in this file.
// Toggled by the "Monster room" button (top right), like the NPC room (js/gallery.js).
{
  const keysT=Object.keys(TYPES),gap=2.4;
  /* lay them out in one row, spaced by size; bosses at the end on a red plinth */
  keysT.sort((a,b)=>(TYPES[a].boss?1:0)-(TYPES[b].boss?1:0));
  const made=keysT.map(k=>{const parts=TYPES[k].build();return {k,T:TYPES[k],parts,w:Math.max(1.6,parts.r*2.6)}});
  const total=made.reduce((s,m)=>s+m.w,0)+gap*(made.length-1);
  const W=Math.max(16,Math.ceil(total/2)+4),D=16;
  const R=GAL.addRoom({id:'mon',btn:'dbgmon',title:'Monster room',W,D,bg:0x1a1418,spawnZ:6}),S=R.scene,label=GAL.label;
  const sign=label('Monsters',1,'#ffffff');sign.position.set(0,3.6,-D-.4);S.add(sign);
  let x=-total/2;const z=-5;
  made.forEach((m,i)=>{
    const {k,T,parts}=m,cx=x+m.w/2;x+=m.w+gap;
    const pr=m.w/2+.2;
    S.add(mesh(flat(new THREE.CylinderGeometry(pr,pr+.12,.16,10)),lam(T.boss?0xa3243a:0x3a3458,stoneT),cx,.08,z));
    const pos=new V(cx,.16,z);
    parts.o.position.copy(pos);S.add(parts.o);
    /* the same fields spawnGolem gives a battle enemy, so its idle animation runs unchanged; it never gets a mode */
    const g={...parts,T,pos,kb:new V(),hp:T.hp,max:T.hp,slow:0,stun:0,burn:0,burnAcc:0,flash:0,dead:false,t:rnd(0,9),face:0,from:new V(),to:new V(),moveT:0,moveD:1,lunge:0,mode:null,mt:0,walking:false,seed:rnd(0,7.5),landed:false,
      overworld:true,sprouted:true,age:99,gallery:true};
    const tag=label(T.name,.42,T.boss?'#ff9a9a':'#ffd65a');tag.position.set(cx,parts.barY+.55,z);S.add(tag);
    const st=label(`${k}  HP ${T.hp}${T.boss?'  boss':''}`,.28,'#c8c0e0');st.position.set(cx,parts.barY+.18,z);S.add(st);
    R.figs.push({g,pos,r:pr+.35,tick:(t,dt)=>{g.t+=dt;g.mt+=dt;T.anim(g,dt)}});
  });
}
