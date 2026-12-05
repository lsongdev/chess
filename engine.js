export function initial(){
  const board=Array(90).fill(".");
  const back="rheakaehr";
  for(let x=0;x<9;x++){board[x]=back[x];board[81+x]=back[x].toUpperCase();}
  for(const x of [1,7]){board[18+x]="c";board[63+x]="C";}
  for(const x of [0,2,4,6,8]){board[27+x]="p";board[54+x]="P";}
  return {board,turn:1,last:null};
}

export function color(p){return !p||p==="."?0:p===p.toUpperCase()?1:-1;}

export function palace(x,y,c){return x>=3&&x<=5&&(c===1?y>=7:y<=2);}

export function canMove(b,f,t){
  if(!Number.isInteger(f)||!Number.isInteger(t)||f<0||t<0||f>=90||t>=90||f===t)return false;
  const p=b[f],c=color(p); if(!c||color(b[t])===c)return false;
  const x=f%9,y=Math.floor(f/9),u=t%9,v=Math.floor(t/9),dx=u-x,dy=v-y,a=Math.abs(dx),d=Math.abs(dy);
  switch(p.toLowerCase()){
    case "k":return (a+d===1&&palace(u,v,c))||(dx===0&&b[t].toLowerCase()==="k"&&between(b,f,t)===0);
    case "a":return a===1&&d===1&&palace(u,v,c);
    case "e":return a===2&&d===2&&(c===1?v>=5:v<=4)&&b[(y+dy/2)*9+x+dx/2]===".";
    case "h":return ((a===2&&d===1&&b[f+Math.sign(dx)]===".")||(a===1&&d===2&&b[f+9*Math.sign(dy)]==="."));
    case "r":return (dx===0||dy===0)&&between(b,f,t)===0;
    case "c":return (dx===0||dy===0)&&between(b,f,t)===(b[t]==="."?0:1);
    case "p":return (dx===0&&dy===-c)||(dy===0&&a===1&&(c===1?y<=4:y>=5));
    default:return false;
  }
}

export function between(b,f,t){
  if(f%9!==t%9&&Math.floor(f/9)!==Math.floor(t/9))return -1;
  if(f===t)return -1;
  const step=f%9===t%9?9*Math.sign(t-f):Math.sign(t-f);
  let n=0;for(let i=f+step;i!==t;i+=step)if(b[i]!==".")n++;return n;
}

export function inCheck(s,c=s.turn){
  const k=s.board.indexOf(c===1?"K":"k");if(k<0)return true;
  return s.board.some((p,f)=>color(p)===-c&&canMove(s.board,f,k));
}

export function apply(s,m){
  const [f,t]=m,b=s.board.slice();b[t]=b[f];b[f]=".";
  return {board:b,turn:-s.turn,last:[f,t]};
}

export function legal(s,f=null){
  const out=[];
  for(let i=0;i<90;i++){
    if((f!==null&&i!==f)||color(s.board[i])!==s.turn)continue;
    for(let j=0;j<90;j++){
      if(s.board[j].toLowerCase()==="k"||!canMove(s.board,i,j))continue;
      if(!inCheck(apply(s,[i,j]),s.turn))out.push([i,j]);
    }
  }return out;
}

export function status(s){
  const check=inCheck(s),moves=legal(s);
  return {check,over:moves.length===0,winner:moves.length?0:-s.turn};
}

export function sameMove(a,b){return Array.isArray(a)&&Array.isArray(b)&&a[0]===b[0]&&a[1]===b[1];}

export function replay(moves){
  const h=[initial()];for(const m of moves){const s=h[h.length-1];if(!legal(s,m?.[0]).some(x=>sameMove(x,m)))break;h.push(apply(s,m));}return h;
}

export function evaluate(s){
  const values={k:10000,r:900,c:450,h:400,e:200,a:200,p:100};
  return s.board.reduce((n,p,i)=>{const c=color(p);if(!c)return n;const y=Math.floor(i/9),x=i%9,k=p.toLowerCase();return n+c*(values[k]+(k==="p"?(c===1?9-y:y)*9:0)+("hc".includes(k)?(4-Math.abs(x-4))*6:0));},0)*s.turn;
}

export function choose(s,depth=2){
  const values={r:900,c:450,h:400,e:200,a:200,p:100,k:10000,".":0};
  const ordered=p=>legal(p).sort((a,b)=>values[p.board[b[1]].toLowerCase()]-values[p.board[a[1]].toLowerCase()]);
  function search(p,d,alpha,beta,ply){
    const moves=ordered(p);if(!moves.length)return -100000+ply;
    if(d===0)return evaluate(p);
    for(const m of moves){const n=-search(apply(p,m),d-1,-beta,-alpha,ply+1);if(n>=beta)return n;if(n>alpha)alpha=n;}return alpha;
  }
  let best=null,score=-Infinity;
  for(const m of ordered(s)){const n=-search(apply(s,m),Math.max(0,depth-1),-Infinity,-score,1);if(n>score){score=n;best=m;}}
  return best;
}
