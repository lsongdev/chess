import {legal,hasLegal,inCheck,apply} from './rules.js?v=20261206.5';
import {evaluate,VALUES} from './evaluation.js?v=20261206.5';

export const LEVELS=Object.freeze({
 1:{maxDepth:1,timeMs:180,quiescence:false},
 2:{maxDepth:3,timeMs:650},
 3:{maxDepth:7,timeMs:1500},
 4:{maxDepth:14,timeMs:3500}
});
const MATE=100000,INF=110000,MAX_PLY=64;
const EXACT=1,LOWER=2,UPPER=3;
const ABORT=Symbol('search budget');
const now=()=>performance.now();
const pieces='KRAEHCPkraehcp';
let seed=0x782f1d39;
function rand(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;}
const hashKeys=Array.from({length:2},()=>Array.from({length:pieces.length},()=>Uint32Array.from({length:90},rand)));
const turnKeys=[rand(),rand()];
function hash(s){
 let a=s.turn===-1?turnKeys[0]:0,b=s.turn===-1?turnKeys[1]:0;
 for(let i=0;i<90;i++){const k=pieces.indexOf(s.board[i]);if(k<0)continue;a^=hashKeys[0][k][i];b^=hashKeys[1][k][i];}
 return [a>>>0,b>>>0];
}
function nextHash(s,m,h){
 const [f,t]=m,p=pieces.indexOf(s.board[f]),q=pieces.indexOf(s.board[t]);
 return h.map((x,i)=>(x^turnKeys[i]^hashKeys[i][p][f]^hashKeys[i][p][t]^(q<0?0:hashKeys[i][q][t]))>>>0);
}
const positionKey=h=>h[0]+':'+h[1];
const moveCode=m=>m[0]*90+m[1]+1;
const decode=n=>[Math.floor((n-1)/90),(n-1)%90];
const pack=(s,ply)=>s>MATE-1000?s+ply:s< -MATE+1000?s-ply:s;
const unpack=(s,ply)=>s>MATE-1000?s-ply:s< -MATE+1000?s+ply:s;

export function search(s,{maxDepth=6,timeMs=1000,maxNodes=Infinity,quiescence=true,history=[],onDepth}={}){
 const started=now(),deadline=started+Math.max(0,timeMs);
 const rootMoves=legal(s),rootHash=hash(s);
 let nodes=0,depth=0,score=0,bestMove=rootMoves[0]||null,stopped=false;
 const result=()=>({move:bestMove,score,depth,nodes,elapsedMs:Math.round(now()-started),stopped});
 if(!bestMove){score=-MATE;return result();}
 const size=1<<17,mask=size-1;
 const locksA=new Uint32Array(size),locksB=new Uint32Array(size),flags=new Uint8Array(size),depths=new Uint8Array(size),scores=new Int32Array(size),movesTT=new Uint16Array(size);
 const killers=Array.from({length:MAX_PLY},()=>[0,0]);
 const heuristics=[new Int32Array(8101),new Int32Array(8101)];
 const path=new Map();
 for(const old of history){const k=positionKey(hash(old));path.set(k,(path.get(k)||0)+1);}
 function checkBudget(force=false){
  if(nodes>=maxNodes||((force||(nodes&63)===0)&&now()>=deadline))throw ABORT;
 }
 function visit(){nodes++;checkBudget();}
 function add(h){const k=positionKey(h);path.set(k,(path.get(k)||0)+1);return k;}
 function remove(k){const n=path.get(k)-1;if(n)path.set(k,n);else path.delete(k);}
 function captureRank(p,m){const a=p.board[m[0]].toLowerCase(),b=p.board[m[1]].toLowerCase();return b==='.'?0:1000000+VALUES[b]*32-VALUES[a];}
 function ordered(p,moves,ply,tt=0){
  const h=heuristics[p.turn===1?0:1],ks=killers[Math.min(ply,MAX_PLY-1)];
  return moves.map(m=>{const code=moveCode(m);return [m,code===tt?10000000:captureRank(p,m)||(code===ks[0]?900000:code===ks[1]?800000:h[code])];}).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
 }
 function cutoff(p,m,ply,d){
  if(p.board[m[1]]!=='.')return;
  const code=moveCode(m),k=killers[ply],h=heuristics[p.turn===1?0:1];
  if(k&&k[0]!==code){k[1]=k[0];k[0]=code;}
  h[code]=Math.min(700000,h[code]+d*d*16);
 }
 function qsearch(p,h,alpha,beta,ply,remaining,alreadyEntered=false){
  if(!alreadyEntered)visit();
  const k=alreadyEntered?null:add(h);
  try{
   const check=inCheck(p);
   // Most horizon nodes are quiet. Do not enumerate every quiet move
   // just to search captures; one legal move suffices for stalemate detection.
   const all=check?legal(p):null;
   if(check?!all.length:!hasLegal(p))return -MATE+ply;
   if((path.get(positionKey(h))||0)>=3)return 0;
   if(ply>=MAX_PLY-1)return evaluate(p);
   let value=check?-INF:evaluate(p);
   if(!check){if(value>=beta)return value;if(value>alpha)alpha=value;if(remaining<=0)return value;}
   const candidates=check?all:legal(p,null,true);
   for(const m of ordered(p,candidates,ply)){
    const child=apply(p,m),nh=nextHash(p,m,h);
    let n;
    if(remaining<=-4){visit();n=hasLegal(child)?-evaluate(child):MATE-ply-1;}
    else n=-qsearch(child,nh,-beta,-alpha,ply+1,remaining-1);
    if(n>value)value=n;if(n>alpha)alpha=n;if(alpha>=beta)break;
   }
   return value;
  }finally{if(k!==null)remove(k);}
 }
 function negamax(p,h,d,alpha,beta,ply){
  visit();const k=add(h);
  try{
   const count=path.get(k);
   if(count>=3){if(!hasLegal(p))return -MATE+ply;return 0;}
   if(d<=0||ply>=MAX_PLY-1){
    if(quiescence)return qsearch(p,h,alpha,beta,ply,8,true);
    return hasLegal(p)?evaluate(p):-MATE+ply;
   }
   const index=h[0]&mask,hit=flags[index]&&locksA[index]===h[0]&&locksB[index]===h[1],tt=hit?movesTT[index]:0;
   // A repeated path is history-sensitive; do not use its TT bounds.
   if(hit&&count===1&&depths[index]>=d){
    const n=unpack(scores[index],ply),flag=flags[index];
    if(flag===EXACT||(flag===LOWER&&n>=beta)||(flag===UPPER&&n<=alpha))return n;
   }
   const all=legal(p);if(!all.length)return -MATE+ply;
   const orig=alpha;let value=-INF,chosen=0,first=true;
   for(const m of ordered(p,all,ply,tt)){
    const child=apply(p,m),nh=nextHash(p,m,h);
    let n;
    if(first)n=-negamax(child,nh,d-1,-beta,-alpha,ply+1);
    else{
     n=-negamax(child,nh,d-1,-alpha-1,-alpha,ply+1);
     if(n>alpha&&n<beta)n=-negamax(child,nh,d-1,-beta,-alpha,ply+1);
    }
    first=false;
    if(n>value){value=n;chosen=moveCode(m);}
    if(n>alpha)alpha=n;
    if(alpha>=beta){cutoff(p,m,ply,d);break;}
   }
   if(count===1&&(!hit||d>=depths[index]||flags[index]!==EXACT)){
    locksA[index]=h[0];locksB[index]=h[1];depths[index]=d; scores[index]=pack(value,ply);movesTT[index]=chosen;
    flags[index]=value<=orig?UPPER:value>=beta?LOWER:EXACT;
   }
   return value;
  }finally{remove(k);}
 }
 // Keep a legal, sensible fallback even if a very small budget expires.
 bestMove=ordered(s,rootMoves,0)[0];
 const rootKey=add(rootHash);
 try{
  for(let d=1;d<=Math.min(MAX_PLY-2,Math.max(1,maxDepth));d++){
   checkBudget(true);
   let alpha=-INF,move=null,first=true;
   for(const m of ordered(s,rootMoves,0,moveCode(bestMove))){
    checkBudget(true);
    const child=apply(s,m),h=nextHash(s,m,rootHash);
    let n;
    if(first)n=-negamax(child,h,d-1,-INF,-alpha,1);
    else{
     n=-negamax(child,h,d-1,-alpha-1,-alpha,1);
     if(n>alpha)n=-negamax(child,h,d-1,-INF,-alpha,1);
    }
    first=false;
    if(n>alpha){alpha=n;move=m;}
   }
   bestMove=move;score=alpha;depth=d;onDepth?.(result());
   if(Math.abs(score)>MATE-1000)break;
  }
 }catch(e){if(e!==ABORT)throw e;stopped=true;}finally{remove(rootKey);}
 return result();
}
// Backwards-compatible fixed-depth entry point used by existing callers.
export function choose(s,depth=2){return search(s,{maxDepth:depth,timeMs:Infinity}).move;}
