import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,legal,canMove,inCheck,apply,status,sameMove,search,evaluate} from '../engine.js';
function brute(s){
 const out=[];for(let f=0;f<90;f++){const p=s.board[f];if(p==='.'||(p===p.toUpperCase()?1:-1)!==s.turn)continue;
 for(let t=0;t<90;t++)if(s.board[t].toLowerCase()!=='k'&&canMove(s.board,f,t)){
  const next=apply(s,[f,t]),k=next.board.indexOf(s.turn===1?'K':'k');
  const attacked=next.board.some((q,i)=>q!=='.'&&(q===q.toUpperCase()?1:-1)===-s.turn&&canMove(next.board,i,k));
  if(!attacked)out.push([f,t]);
 }}return out;
}
const keys=m=>m.map(x=>x.join(',')).sort();
test('fast generator agrees with original exhaustive geometry on deterministic playouts',()=>{
 let seed=123456;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
 for(let game=0;game<5;game++){let s=initial();for(let ply=0;ply<70;ply++){
  const m=legal(s);assert.deepEqual(keys(m),keys(brute(s)));if(!m.length)break;s=apply(s,m[rand()%m.length]);
 }}
});
test('opening perft depth two',()=>{assert.equal(legal(initial()).reduce((n,m)=>n+legal(apply(initial(),m)).length,0),1920);});
test('capture-only moves match legal captures',()=>{const s=initial();assert.deepEqual(keys(legal(s,null,true)),keys(legal(s).filter(m=>s.board[m[1]]!=='.')));});
test('find a forced win in one',()=>{
 const s={board:Array(90).fill('.'),turn:1,last:null};for(const [i,p] of [[4,'k'],[85,'K'],[49,'P'],[12,'R'],[23,'R']])s.board[i]=p;
 assert(legal(s).some(m=>status(apply(s,m)).winner===1));
 const r=search(s,{maxDepth:2,timeMs:2000});assert(r.move);assert.equal(status(apply(s,r.move)).winner,1);
});
test('node and zero time limits return a legal fallback, keep input immutable',()=>{
 const s=initial(),snapshot=JSON.stringify(s);
 for(const options of [{maxDepth:12,maxNodes:100,timeMs:Infinity},{maxDepth:12,timeMs:0}]){
  const r=search(s,options);assert(r.stopped);assert(legal(s).some(m=>sameMove(m,r.move)));assert.equal(JSON.stringify(s),snapshot);
 }
});
test('evaluation is symmetric when flipping sides and orientation',()=>{
 let s=apply(initial(),legal(initial())[0]);
 const flipped={board:s.board.slice().reverse().map(p=>p==='.'?p:p===p.toUpperCase()?p.toLowerCase():p.toUpperCase()),turn:-s.turn};
 assert.equal(evaluate(s),evaluate(flipped));
});
