// Tiny shared helpers. All game files are classic scripts sharing one global scope, loaded in order by index.html.
const $=s=>document.querySelector(s);
const V=THREE.Vector3;
const rnd=(a,b)=>a+Math.random()*(b-a);
const TAU=Math.PI*2;

