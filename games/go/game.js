const size = 9, n = size ** 2, komi = 7.5;
const neighbors = Array.from({length:n}, (_,i)=>[
  i >= size ? i-size : -1, i+size < n ? i+size : -1,
  i%size ? i-1 : -1, i%size < size-1 ? i+1 : -1
].filter(j=>j>=0));
const key = board => board.map(v=>v+1).join('');
function group(board, start) {
  const color=board[start], stones=new Set([start]), liberties=new Set();
  for(const i of stones) for(const j of neighbors[i]) {
    if(!board[j]) liberties.add(j);
    else if(board[j]===color) stones.add(j);
  }
  return {stones,liberties};
}
function inspect(state, move, seen) {
  if (!Number.isInteger(move)||move<0||move>=n||state.board[move]!==0) return null;
  const board=state.board.slice(), color=state.turn, checked=new Set();
  board[move]=color;
  let capture=0;
  for(const i of neighbors[move]) {
    if(board[i]!==-color||checked.has(i)) continue;
    const g=group(board,i);
    for(const j of g.stones) checked.add(j);
    if(!g.liberties.size) for(const j of g.stones) {board[j]=0;capture++;}
  }
  const own=group(board,move), hash=key(board);
  return own.liberties.size&&!seen.has(hash)?{board,own,hash,capture}:null;
}
export function score(board) {
  let black=0,white=komi;
  const inspected=new Set();
  for(let i=0;i<n;i++) {
    if(board[i]===1) {black++;continue;}
    if(board[i]===-1) {white++;continue;}
    if(inspected.has(i)) continue;
    const region=new Set([i]), borders=new Set();
    for(const p of region) for(const j of neighbors[p])
      if(board[j]) borders.add(board[j]); else region.add(j);
    for(const p of region) inspected.add(p);
    if(borders.size===1) {if(borders.has(1))black+=region.size;else white+=region.size;}
  }
  return {black, white, winner:Math.sign(black-white)};
}
function initial(){
  const board=Array(n).fill(0);
  return {board,turn:1,last:null,over:false,winner:null,passes:0,seen:[key(board)]};
}
function apply(state, move) {
  if(state.over)return null;
  if(move==='pass') {
    const passes=state.passes+1;
    const next={...state,last:move,turn:-state.turn,passes};
    if(passes<2)return next;
    const {black,white,winner}=score(state.board);
    return {...next,over:true,winner,detail:`数子：黑 ${black}，白 ${white}（含 7.5 贴目）`};
  }
  const p=inspect(state,move,new Set(state.seen));
  return p?{...state,board:p.board,turn:-state.turn,last:move,passes:0,seen:[...state.seen,p.hash]}:null;
}
function legal(state){
  if(state.over)return [];
  const seen=new Set(state.seen);
  return state.board.flatMap((v,i)=>!v&&inspect(state,i,seen)?[i]:[]);
}
function choose(state, level) {
  if(state.over)return null;
  const seen=new Set(state.seen);
  let best=null, value=-Infinity;
  const empty=state.board.filter(v=>!v).length, stronger=Number(level)>1;
  for(let i=0;i<n;i++){
    const p=inspect(state,i,seen);
    if(!p)continue;
    const x=i%size,y=Math.floor(i/size), edge=Math.min(x,y,size-1-x,size-1-y);
    const adjacent=neighbors[i].map(j=>state.board[j]);
    // Avoid filling a settled own eye, unless playing there wins a capture.
    if(!p.capture&&adjacent.every(v=>v===state.turn))continue;
    let v=p.capture*8+Math.min(4,p.own.liberties.size)*.52
      +Math.min(edge,2)*.55+(adjacent.includes(-state.turn)?1.8:0)
      +(adjacent.every(j=>!j)?0.5:0)-(p.own.liberties.size===1?5:0)
      +((i*37+state.seen.length*19)%41)*.014;
    if(stronger) {
      const analyzed=new Set();
      for(const j of neighbors[i]) if(state.board[j]===state.turn||p.board[j]===-state.turn){
        if(analyzed.has(j))continue;
        const g=group(state.board[j]===state.turn?state.board:p.board,j);
        for(const z of g.stones)analyzed.add(z);
        if(g.liberties.size===1){
          if(state.board[j]===state.turn&&p.own.liberties.size>1)v+=3.6;
          else if(p.board[j]===-state.turn)v+=2.1;
        }
      }
    }
    if(v>value){best=i;value=v;}
  }
  if(best===null||(state.last==='pass'&&empty<32&&value<3.3)|| (empty<18&&value<2.1)) return 'pass';
  return best;
}
export const game = {
  id:'go',title:'围棋',size,surface:'intersection',canPass:true,initial,legal,apply,choose,
  help:'9×9 入门围棋。黑先，提取无气的棋块；禁止自杀和重复此前出现过的棋盘。双方连续停一手后，按盘面活子与单方围住的空点数子，白贴 7.5 目。系统不自动判死，建议先提净死子再停手。',
};
