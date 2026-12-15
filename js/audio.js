// Tiny synth for sound effects.
/* ---------- tiny synth ---------- */
let ac=null,noiseBuf=null;
function sfx(kind){
  if(!ac)return;const t=ac.currentTime,out=ac.destination;
  const env=(g,a,d,v=.2)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.001,t+a+d)};
  const osc=(type,f0,f1,d,v)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);env(g,.005,d,v);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)};
  const nz=(ft,f0,f1,d,v)=>{const s=ac.createBufferSource();s.buffer=noiseBuf;const f=ac.createBiquadFilter();f.type=ft;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);const g=ac.createGain();env(g,.01,d,v);s.connect(f).connect(g).connect(out);s.start(t);s.stop(t+d+.05)};
  ({fire:()=>nz('lowpass',1800,300,.35,.35),ice:()=>osc('triangle',1800,700,.2,.15),lightning:()=>{osc('sawtooth',900,120,.18,.08);nz('highpass',3000,5000,.15,.15)},
    wind:()=>nz('bandpass',400,1600,.4,.4),pick:()=>osc('square',660,880,.06,.05),boom:()=>nz('lowpass',900,60,.7,.6),crumble:()=>nz('lowpass',600,80,.5,.4),
    steam:()=>nz('highpass',2000,800,.8,.15),zap:()=>nz('highpass',2500,6000,.12,.12),fizz:()=>osc('square',200,90,.15,.06),windup:()=>osc('square',110,440,.7,.05),whoosh:()=>nz('bandpass',600,2400,.3,.35),spit:()=>{osc('square',260,900,.07,.06);nz('bandpass',1400,500,.12,.2)},lick:()=>nz('bandpass',2500,1800,.5,.12),shine:()=>[1568,2093,2637].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t+i*.05);g.gain.linearRampToValueAtTime(.05,t+i*.05+.01);g.gain.exponentialRampToValueAtTime(.001,t+i*.05+.3);o.connect(g).connect(out);o.start(t+i*.05);o.stop(t+i*.05+.35)}),slash:()=>nz('highpass',3000,1200,.12,.3),slam:()=>nz('lowpass',500,50,.6,.7),
    hit:()=>{nz('lowpass',700,90,.3,.5);osc('square',220,80,.2,.08)},
    encounter:()=>[784,622,523,392,311].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(0,t+i*.06);g.gain.linearRampToValueAtTime(.06,t+i*.06+.01);g.gain.exponentialRampToValueAtTime(.001,t+i*.06+.2);o.connect(g).connect(out);o.start(t+i*.06);o.stop(t+i*.06+.25)}),
    discover:()=>[523,659,784,1047].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(0,t+i*.08);g.gain.linearRampToValueAtTime(.06,t+i*.08+.01);g.gain.exponentialRampToValueAtTime(.001,t+i*.08+.25);o.connect(g).connect(out);o.start(t+i*.08);o.stop(t+i*.08+.3)})
  })[kind]?.();
}
$('#go').addEventListener('click',()=>{
  $('#start').remove();canvas.focus();
  try{ac=new (window.AudioContext||window.webkitAudioContext)();noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){ac=null}
});

