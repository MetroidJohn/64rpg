// Elements, the 69 spell recipes (names, costs) and the grimoire.
/* ---------- elements & spells ---------- */
const EL={
  fire:{name:'Fire',c:0xff6a1f,css:'#ff6a1f',k:'1'},
  ice:{name:'Ice',c:0x8fe3ff,css:'#8fe3ff',k:'2'},
  lightning:{name:'Lightning',c:0xffe14d,css:'#ffe14d',k:'3'},
  wind:{name:'Wind',c:0x9cffb0,css:'#9cffb0',k:'4'}
};
const ORDER=['fire','ice','lightning','wind'];
const keyOf=(a,b)=>b?[a,b].sort((x,y)=>ORDER.indexOf(x)-ORDER.indexOf(y)).join('+'):a;
const SPELLS={
  fire:{name:'Fireball',cost:8},
  ice:{name:'Frost Shard',cost:8},
  lightning:{name:'Spark',cost:8},
  wind:{name:'Gust',cost:8},
  'fire+fire':{name:'Inferno Orb',cost:24},
  'ice+ice':{name:'Glacier Spikes',cost:24},
  'lightning+lightning':{name:'Chain Lightning',cost:24},
  'wind+wind':{name:'Cyclone',cost:24},
  'fire+ice':{name:'Steam Cloud',cost:22},
  'fire+lightning':{name:'Plasma Lance',cost:22},
  'fire+wind':{name:'Flame Ring',cost:22},
  'ice+lightning':{name:'Shatter Storm',cost:22},
  'ice+wind':{name:'Blizzard',cost:26},
  'lightning+wind':{name:'Thunderhead',cost:26}
};
const mixKey=arr=>arr.slice().sort((x,y)=>ORDER.indexOf(x)-ORDER.indexOf(y)).join('+');
const BIG={
 'fire+fire+fire':'Sunfall Orb','fire+fire+ice':'Scald Meteor','fire+fire+lightning':'Plasma Bomb','fire+fire+wind':'Wildfire Burst',
 'fire+ice+ice':'Frostfire Spires','fire+ice+lightning':'Tri-Spark Burst','fire+ice+wind':'Steam Tempest','fire+lightning+lightning':'Ember Chain',
 'fire+lightning+wind':'Thunder Blaze','fire+wind+wind':'Ashen Cyclone','ice+ice+ice':'Glacier Wall','ice+ice+lightning':'Frozen Current',
 'ice+ice+wind':'Hail Lances','ice+lightning+lightning':'Sleet Chain','ice+lightning+wind':'Crackling Frost','ice+wind+wind':'Whiteout',
 'lightning+lightning+lightning':'Overcharge','lightning+lightning+wind':'Gale Chain','lightning+wind+wind':'Thunder Vortex','wind+wind+wind':'Great Tornado',
 'fire+fire+fire+fire':'Supernova','fire+fire+fire+ice':'Molten Comet','fire+fire+fire+lightning':'Solar Flare','fire+fire+fire+wind':'Phoenix Burst',
 'fire+fire+ice+ice':'Boiling Spires','fire+fire+ice+lightning':'Scorchfrost Bomb','fire+fire+ice+wind':'Smog Meteor','fire+fire+lightning+lightning':'Plasma Chain',
 'fire+fire+lightning+wind':'Blazing Thunder','fire+fire+wind+wind':'Wildfire Nova','fire+ice+ice+ice':'Magma Glacier','fire+ice+ice+lightning':'Shatterflame Spires',
 'fire+ice+ice+wind':'Mist Spires','fire+ice+lightning+lightning':'Thermal Chain','fire+ice+lightning+wind':'Prism Nova','fire+ice+wind+wind':'Steam Cyclone',
 'fire+lightning+lightning+lightning':'Ember Overload','fire+lightning+lightning+wind':'Firebolt Gale','fire+lightning+wind+wind':'Blazing Tempest','fire+wind+wind+wind':'Fire Tornado',
 'ice+ice+ice+ice':'Absolute Zero','ice+ice+ice+lightning':'Crystal Current','ice+ice+ice+wind':'Avalanche','ice+ice+lightning+lightning':'Frozen Lightning',
 'ice+ice+lightning+wind':'Frostcrack Field','ice+ice+wind+wind':'Polar Vortex','ice+lightning+lightning+lightning':'Sleet Overload','ice+lightning+lightning+wind':'Hail Chain',
 'ice+lightning+wind+wind':'Icy Hurricane','ice+wind+wind+wind':'Ice Maelstrom','lightning+lightning+lightning+lightning':'Judgment Bolt','lightning+lightning+lightning+wind':'Skybreaker Chain',
 'lightning+lightning+wind+wind':'Superstorm','lightning+wind+wind+wind':'Charged Typhoon','wind+wind+wind+wind':'Eye of the Sky'};
const TIE={'fire+ice+lightning':'orb','fire+ice+wind':'storm','fire+lightning+wind':'bolt','ice+lightning+wind':'spikes','fire+fire+ice+ice':'spikes','fire+fire+lightning+lightning':'bolt','fire+fire+wind+wind':'orb','ice+ice+lightning+lightning':'spikes','ice+ice+wind+wind':'storm','lightning+lightning+wind+wind':'storm','fire+ice+lightning+wind':'prism'};
const FORM={fire:'orb',ice:'spikes',lightning:'bolt',wind:'storm'};
function countsOf(k){const c={fire:0,ice:0,lightning:0,wind:0};k.split('+').forEach(e=>c[e]++);return c}
function formOf(k){if(TIE[k])return TIE[k];const c=countsOf(k);let best=null;for(const e of ORDER)if(!best||c[e]>c[best])best=e;return FORM[best]}
const FORMTXT={orb:'exploding orb',spikes:'erupting ice spires',bolt:'chaining bolt',storm:'roaming vortex',prism:'four-beam nova'};
function describe(k){const c=countsOf(k),f=[];if(c.fire)f.push('burns');if(c.ice)f.push(c.ice>1?'freezes':'slows');if(c.lightning)f.push('stuns');if(c.wind)f.push('wider reach');return FORMTXT[formOf(k)]+' · '+f.join(', ')}
Object.keys(BIG).forEach(k=>{const n=k.split('+').length;SPELLS[k]={name:BIG[k],cost:n===3?36:50,form:formOf(k)}});
const TOTAL=Object.keys(SPELLS).length;
const known=new Set();

