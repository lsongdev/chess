import test from 'node:test';
import assert from 'node:assert/strict';
import {createSound,moveSound} from '../sound.js';
test('move sound priority and result perspective',()=>{
 assert.equal(moveSound(false,{},false),'move');
 assert.equal(moveSound(true,{},false),'capture');
 assert.equal(moveSound(true,{check:true},false),'check');
 assert.equal(moveSound(true,{over:true,check:true,winner:-1},false),'win');
 assert.equal(moveSound(false,{over:true,winner:-1},true),'lose');
 assert.equal(moveSound(false,{over:true,winner:1},true),'win');
});
function fake(){
 let tones=0,resumes=0;
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){}});
 const node=()=>({connect(){},disconnect(){},gain:param(),frequency:param(),Q:param(),start(){tones++;},stop(){}});
 const ctx={state:'suspended',sampleRate:1000,currentTime:0,destination:{},createGain:node,createOscillator:node,createBufferSource:node,createBiquadFilter:node,createBuffer:()=>({getChannelData:()=>new Float32Array(90)}),resume(){resumes++;this.state='running';return Promise.resolve();}};
 return {ctx,counts:()=>[tones,resumes]};
}
test('audio starts only after activation and respects mute',()=>{
 const {ctx,counts}=fake();const sound=createSound({makeContext:()=>ctx});
 sound.play('move');assert.deepEqual(counts(),[0,0]);
 sound.unlock();sound.play('move');assert.deepEqual(counts(),[3,1]);
 sound.setEnabled(false);sound.play('win');assert.deepEqual(counts(),[3,1]);
 sound.setEnabled(true);sound.unlock();sound.play('capture');assert.deepEqual(counts(),[9,1]);
});
test('unavailable audio does not break play',()=>{
 const sound=createSound({makeContext:()=>{throw Error('not supported');}});
 assert.doesNotThrow(()=>{sound.unlock();sound.play('move');sound.setEnabled(false);});
});
