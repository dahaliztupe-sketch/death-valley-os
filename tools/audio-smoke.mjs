// offline check: the music module runs against a fake AudioContext without throwing
const mk=()=>({connect(){return this},disconnect(){},start(){},stop(){},gain:{value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){}},frequency:{value:0},detune:{value:0},type:''});
let t=0; const ctx={get currentTime(){return t},createGain:mk,createOscillator:mk,createBiquadFilter:mk,destination:{}};
globalThis.localStorage={getItem:()=>null,setItem(){}};
const m=await import('../js/lib/music.js');
m.startMusic(ctx); for(const [d,a] of [[false,1],[false,3],[true,2]]){m.setDark(d);m.setAct(a);m.setTension(d?0.3:1);for(let i=0;i<40;i++){t+=0.12;await new Promise(r=>setTimeout(r,125));}}
for(const k of ['ok','sad','dark'])m.stinger(k); m.stopMusic(); console.log('audio ok');process.exit(0)
