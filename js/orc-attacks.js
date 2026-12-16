// Orc Brute's three attacks. Each turn he picks one at random:
//  smash  - Club Smash: heaves the club overhead and brings it down on one big red circle in front of him.
//  belly  - Belly Flop: slaps his belly, leaps and flops belly-first onto the player's spot.
//  frenzy - Club Frenzy: roars, then 4 wild swings from alternating sides; each re-aims a red circle at
//           the player (like Fangcat's swipes). The dodge ring stays where the combo started.
let ORC_FORCE=null; // tests can force his next attack: window.__game.forceOrc('frenzy')
const ORC_REACH=2.2; // how far in front of him the club head lands
const ORC_ATK={
  smash(g){
    const dir=P.pos.clone().sub(g.pos).setY(0);if(dir.lengthSq()<.01)dir.set(Math.sin(g.face),0,Math.cos(g.face));dir.normalize();
    const c=g.pos.clone().addScaledVector(dir,ORC_REACH).setY(0),R=1.5,wu=1.05;
    startDodge(c,R,wu+.13,`<b>${g.T.name}</b> heaves his club overhead! Get out of the red circle`);
    setMode(g,'smashUp');sfx('windup');later(.55,()=>okG(g)&&sfx('grunt'));
    later(wu,()=>{if(!okG(g)){endDodge();return nextEnemy()}setMode(g,'smash');sfx('whoosh');
      later(.13,()=>{endDodge();quake(c,R,0xb8a27a,34);g.jig=1;hitPlayer(c,R,[12,16]);
        setMode(g,'smashEnd');banner(`<b>${g.T.name}</b> hefts his club back up…`);later(1,()=>{setMode(g,null);nextEnemy()})})});
  },
  belly(g){
    const R=1.8,wu=1.0;const c=P.pos.clone().setY(0);
    startDodge(c,R,wu+.55,`<b>${g.T.name}</b> slaps his belly… he's going to flop on you! Get out of the red circle`);
    setMode(g,'bellyUp');sfx('grunt');later(.12,()=>sfx('slap'));later(.6,()=>sfx('slap'));
    later(wu,()=>{if(!okG(g)){endDodge();return nextEnemy()}
      const dir=c.clone().sub(g.pos).setY(0);const len=dir.length();if(len<.01)dir.set(Math.sin(g.face),0,Math.cos(g.face));dir.normalize();
      g.airT=.55;g.from.copy(g.pos);g.to.copy(g.pos).addScaledVector(dir,Math.max(0,len-1.05));g.moveT=g.moveD=g.airT;
      setMode(g,'bellyAir');sfx('whoosh');banner(`<b>${g.T.name}</b> belly flops!`);
      later(g.airT,()=>{endDodge();setMode(g,'bellyLand');quake(c,R,0xb8a27a,30);sfx('flop');g.jig=1;hitPlayer(c,R,[10,14]);
        later(.2,()=>banner(`<b>${g.T.name}</b> wobbles back to his feet…`));
        later(1.1,()=>{setMode(g,'bellyGetUp');later(.8,()=>{setMode(g,null);nextEnemy()})})})});
  },
  frenzy(g){
    const R=1.3,N=4,roar=1.05,win=.6;
    let c=P.pos.clone().setY(0);
    startDodge(c,R,roar,`<b>${g.T.name}</b> roars into a frenzy! Dodge 4 club swings`);
    g.side=1;setMode(g,'frUp');sfx('roar');
    const swing=i=>{
      if(!okG(g)){endDodge();return nextEnemy()}
      setMode(g,'frHit');sfx('whoosh');
      later(.11,()=>{
        danger.visible=false;B.shake=.15;sfx('thud');g.jig=1;
        for(let j=0;j<12;j++){const a=rnd(0,TAU),r=rnd(0,R*.8);puff(c.clone().add(new V(Math.cos(a)*r,.15,Math.sin(a)*r)),j%3?0xb8a27a:0x6b5a44,{n:1,spd:.8,up:1.6,life:.55,size:.13})}
        hitPlayer(c,R,[4,7]);
        if(P.hp<=0){endDodge();setMode(g,null);return later(.5,nextEnemy)}
        if(i<N-1)later(.25,()=>{
          if(!okG(g)){endDodge();return nextEnemy()}
          c=P.pos.clone().setY(0);
          const back=g.pos.clone().sub(c).setY(0);if(back.lengthSq()<.01)back.set(0,0,1);back.normalize();
          g.from.copy(g.pos);g.to.copy(c).addScaledVector(back,ORC_REACH);g.moveT=g.moveD=.25;
          g.side=-g.side;B.dz={c,R,t:0,wu:win};danger.position.set(c.x,.08,c.z);danger.scale.setScalar(R);danger.visible=true;
          setMode(g,'frAim');sfx('grunt');banner(`<b>${g.T.name}</b> winds up again! Swing ${i+2} of ${N}`);
          later(win,()=>swing(i+1));
        });
        else later(.35,()=>{endDodge();setMode(g,'frEnd');banner(`<b>${g.T.name}</b> is out of breath…`);later(1.5,()=>{setMode(g,null);nextEnemy()})});
      });
    };
    later(roar,()=>{if(okG(g))banner(`<b>${g.T.name}</b> swings! Swing 1 of ${N}`);swing(0)});
  }
};
ATTACK.orc=g=>{const k=ORC_FORCE||['smash','belly','frenzy'][Math.random()*3|0];ORC_FORCE=null;ORC_ATK[k](g)};
