// Small, original synthesized board-game effects. No downloads or dependencies.
export function moveSound(capture, state, versusAI) {
 if(state.over)return versusAI&&state.winner===-1?'lose':'win';
 if(state.check)return 'check';
 return capture?'capture':'move';
}

export function createSound({makeContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)()}={}) {
 let context=null,master=null,noise=null,enabled=true,pending=null,generation=0;
 function unlock(){
  if(!enabled)return;
  try{
   if(!context||context.state==='closed'){
    context=makeContext();
    master=context.createGain();master.gain.value=.65;master.connect(context.destination);
    noise=context.createBuffer(1,Math.ceil(context.sampleRate*.09),context.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
   }
   if(context.state!=='running'){
    // Invoke resume synchronously inside a user gesture for iOS Safari.
    pending=Promise.resolve(context.resume()).catch(()=>{});
   }
  }catch{context=null;master=null;noise=null;pending=null;}
 }
 function setEnabled(value){
  enabled=!!value;generation++;
  if(master&&context){master.gain.cancelScheduledValues(context.currentTime);master.gain.setValueAtTime(enabled?.65:0,context.currentTime);}
 }
 function tone(time,freq,length,volume,type='sine',end=freq){
  const osc=context.createOscillator(),gain=context.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,time);
  osc.frequency.exponentialRampToValueAtTime(end,time+length);
  gain.gain.setValueAtTime(.0001,time);
  gain.gain.exponentialRampToValueAtTime(volume,time+.003);
  gain.gain.exponentialRampToValueAtTime(.0001,time+length);
  osc.connect(gain);gain.connect(master);
  osc.onended=()=>{osc.disconnect();gain.disconnect();};
  osc.start(time);osc.stop(time+length+.01);
 }
 function knock(time,weight=1){
  const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
  source.buffer=noise;filter.type='lowpass';filter.frequency.value=2300;filter.Q.value=.7;
  gain.gain.setValueAtTime(.27*weight,time);
  gain.gain.exponentialRampToValueAtTime(.0001,time+.055);
  source.connect(filter);filter.connect(gain);gain.connect(master);
  source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  source.start(time);source.stop(time+.065);
  tone(time,430,.075,.22*weight,'sine',250);
  tone(time,1040,.032,.085*weight,'triangle',760);
 }
 function emit(name){
  const t=context.currentTime+.008;
  switch(name){
   case 'select':tone(t,840,.045,.055,'sine',650);break;
   case 'move':knock(t,.8);break;
   case 'capture':knock(t,.85);knock(t+.048,1);break;
   case 'check':knock(t,.85);tone(t+.075,590,.12,.15,'triangle');tone(t+.18,790,.14,.13,'triangle');break;
   case 'win':knock(t,.75);[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(t+.12+i*.115,f,i===3?.34:.17,.14,'triangle'));break;
   case 'lose':knock(t,.75);[440,349.23,261.63].forEach((f,i)=>tone(t+.12+i*.15,f,i===2?.32:.18,.11,'triangle'));break;
   case 'invalid':tone(t,240,.10,.08,'triangle',160);break;
   case 'undo':tone(t,620,.07,.07,'sine',420);break;
   case 'new':tone(t,440,.10,.09,'triangle');tone(t+.09,660,.15,.09,'triangle');break;
  }
 }
 function play(name){
  if(!enabled||!context)return;
  const id=generation,started=Date.now(),ctx=context;
  const run=()=>{if(enabled&&id===generation&&context===ctx&&ctx.state==='running'&&Date.now()-started<350){try{emit(name);}catch{}}};
  if(ctx.state==='running')run();else pending?.then(run);
 }
 return {unlock,setEnabled,play};
}
