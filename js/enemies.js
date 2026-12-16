// Enemy types table and spawning.
const TYPES={
  moth:{name:'Dustwing Moth',hp:42,dmg:[8,12],move:4,ranged:1,build:buildMoth,anim:animMoth},
  cat:{name:'Fangcat',hp:55,dmg:[4,6],move:10,build:buildCat,anim:animCat},
  sapling:{name:'Spitting Sapling',hp:40,dmg:[2,4],move:0,atk:'sap',range:99,build:buildSapling,anim:animSapling},
  orc:{name:'Orc Brute',hp:70,dmg:[12,16],move:6,atk:'orc',build:buildOrc,anim:animOrc},
  sledge:{name:'Sledge',hp:260,dmg:[18,24],move:5,boss:1,xp:50,build:buildSledge,anim:animSledge}
};
function spawnGolem(type,pos){
  const T=TYPES[type],parts=T.build();
  parts.o.position.copy(pos);scene.add(parts.o);
  const bar=document.createElement('div');bar.className=T.boss?'bar boss':'bar';bar.innerHTML='<i></i>';$('#fx').appendChild(bar);
  const g={...parts,T,bar,pos:pos.clone(),kb:new V(),hp:T.hp,max:T.hp,slow:0,stun:0,burn:0,burnAcc:0,flash:0,dead:false,t:rnd(0,9),face:0,from:new V(),to:new V(),moveT:0,moveD:1,lunge:0,mode:null,mt:0,walking:false,seed:rnd(0,7.5),landed:false};
  golems.push(g);return g;
}
function clearGolems(){for(const g of golems){scene.remove(g.o);g.bar.remove()}golems.length=0}
const alive=()=>golems.filter(g=>!g.dead);

