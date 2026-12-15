import { initial, color, legal, apply, status, sameMove, search, LEVELS } from '../engine.js?v=20261210.7';
const names={R:'車',H:'馬',E:'相',A:'仕',K:'帥',C:'炮',P:'兵',r:'車',h:'馬',e:'象',a:'士',k:'將',c:'砲',p:'卒'};
const side=c=>c===1?'红方':'黑方';
function notation(s,m){
 const [f,t]=m,p=s.board[f],c=color(p),x=f%9,y=Math.floor(f/9),u=t%9,v=Math.floor(t/9);
 const num=n=>c===1?'一二三四五六七八九'[n-1]:String(n);
 const file=x=>num(c===1?9-x:x+1);
 const peers=s.board.map((q,i)=>q===p&&i%9===x?i:-1).filter(i=>i>=0).sort((a,b)=>c*(a-b));
 const prefix=peers.length===2?(peers[0]===f?'前':'后')+names[p]:peers.length===3?['前','中','后'][peers.indexOf(f)]+names[p]:names[p]+file(x);
 const action=y===v?'平':(v-y)*c<0?'进':'退';
 return prefix+action+(y===v||'hea'.includes(p.toLowerCase())?file(u):num(Math.abs(y-v)));
}
function piece(state,index){
  const value=state.board[index];
  return names[value]?{name:names[value],color:color(value)}:null;
}
function play(state,move){
  if(!Array.isArray(move)||move.length!==2||!move.every(Number.isInteger))return null;
  return legal(state,move[0]).some(candidate=>sameMove(candidate,move))?apply(state,move):null;
}
function choose(state,level=2,history=[]){
  return search(state,{...(LEVELS[level]||LEVELS[2]),history}).move??null;
}
export const game={
  id:'xiangqi',title:'中国象棋',size:9,surface:'xiangqi',canPass:false,
  initial,legal,apply:play,status,choose,notation,piece,side,sameMove,
  help:'红方先行。先点选己方棋子，再选择合法落点。将死和困毙均判负；重复三次时提示双方协商。',
};
