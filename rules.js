export function initial(){
  const board=Array(90).fill(".");
  const back="rheakaehr";
  for(let x=0;x<9;x++){board[x]=back[x];board[81+x]=back[x].toUpperCase();}
  for(const x of [1,7]){board[18+x]="c";board[63+x]="C";}
  for(const x of [0,2,4,6,8]){board[27+x]="p";board[54+x]="P";}
  return {board,turn:1,last:null};
}

export function color(p){return !p||p==="."?0:p.charCodeAt(0)<97?1:-1;}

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

// Geometry is computed once, rather than testing 90 destinations per piece.
const inside=(x,y)=>x>=0&&x<9&&y>=0&&y<10;
const orthogonal=[[1,0],[-1,0],[0,1],[0,-1]];
const diagonal=[[1,1],[-1,1],[1,-1],[-1,-1]];
const horses=[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[-1,2],[1,-2],[-1,-2]];
const geometry=Array.from({length:90},(_,i)=>{
 const x=i%9,y=Math.floor(i/9);
 const steps=ds=>ds.filter(([a,b])=>inside(x+a,y+b)).map(([a,b])=>(y+b)*9+x+a);
 return {
  rays:orthogonal.map(([a,b])=>{const line=[];for(let u=x+a,w=y+b;inside(u,w);u+=a,w+=b)line.push(w*9+u);return line;}),
  k:steps(orthogonal),a:steps(diagonal),
  e:steps(diagonal.map(([a,b])=>[a*2,b*2])),h:steps(horses)
 };
});
export const rays=geometry.map(g=>g.rays);
const sides=Array.from({length:90},(_,i)=>({1:[i-9,...(i<45?[i%9?i-1:-1,i%9<8?i+1:-1]:[])].filter(j=>j>=0&&j<90),'-1':[i+9,...(i>=45?[i%9?i-1:-1,i%9<8?i+1:-1]:[])].filter(j=>j>=0&&j<90)}));
export function pseudoFrom(b,f,capturesOnly=false){
 const p=b[f],c=color(p),k=p.toLowerCase(),g=geometry[f],out=[];
 if(!c)return out;
 if(k==='r'||k==='c'){
  for(const ray of g.rays){let screen=false;
   for(const t of ray){const q=b[t];
    if(k==='r'){
     if(q==='.'){if(!capturesOnly)out.push(t);continue;}
     if(color(q)!==c&&q.toLowerCase()!=='k')out.push(t);break;
    }
    if(!screen){if(q!=='.')screen=true;else if(!capturesOnly)out.push(t);continue;}
    if(q!=='.'){if(color(q)!==c&&q.toLowerCase()!=='k')out.push(t);break;}
   }
  }return out;
 }
 for(const t of (k==='p'?sides[f][c]:g[k]||[])){
  if(b[t].toLowerCase()!=='k'&&(!capturesOnly||b[t]!=='.')&&canMove(b,f,t))out.push(t);
 }
 return out;
}
export function inCheck(s,c=s.turn){
 const b=s.board,k=b.indexOf(c===1?'K':'k');if(k<0)return true;
 const g=geometry[k],rook=c===1?'r':'R',cannon=c===1?'c':'C',king=c===1?'k':'K',horse=c===1?'h':'H',pawn=c===1?'p':'P',advisor=c===1?'a':'A',elephant=c===1?'e':'E';
 for(const ray of g.rays){
  let screen=false;
  for(const f of ray){const p=b[f];if(p==='.')continue;
   if(!screen){
    if(p===rook||(p===king&&(f%9===k%9||canMove(b,f,k))))return true;
    screen=true;
   }else{if(p===cannon)return true;break;}
  }
 }
 for(const f of g.h)if(b[f]===horse){
  const dx=k%9-f%9,dy=Math.floor(k/9)-Math.floor(f/9);
  if(b[f+(Math.abs(dx)===2?Math.sign(dx):9*Math.sign(dy))]==='.')return true;
 }
 for(const f of g.k)if(b[f]===pawn&&canMove(b,f,k))return true;
 // These cannot normally reach the opposing palace, but keep geometry
 // checks correct for custom analysis positions as well.
 for(const f of g.a)if(b[f]===advisor&&canMove(b,f,k))return true;
 for(const f of g.e)if(b[f]===elephant&&canMove(b,f,k))return true;
 return false;
}
export function apply(s,m){
 const [f,t]=m,b=s.board.slice();b[t]=b[f];b[f]='.';
 return {board:b,turn:-s.turn,last:[f,t]};
}
function generate(s,f,capturesOnly,firstOnly){
 const out=[],b=s.board.slice(),work={board:b,turn:s.turn};
 for(let i=f===null?0:f;i<(f===null?90:f+1);i++){
  if(color(b[i])!==s.turn)continue;
  for(const j of pseudoFrom(b,i,capturesOnly)){
   const p=b[i],q=b[j];b[j]=p;b[i]='.';
   const safe=!inCheck(work,s.turn);b[i]=p;b[j]=q;
   if(safe){if(firstOnly)return true;out.push([i,j]);}
  }
 }
 return firstOnly?false:out;
}
export function legal(s,f=null,capturesOnly=false){return generate(s,f,capturesOnly,false);}
export function hasLegal(s){return generate(s,null,false,true);}

export function status(s){
  const check=inCheck(s),moves=legal(s);
  return {check,over:moves.length===0,winner:moves.length?0:-s.turn};
}

export function sameMove(a,b){return Array.isArray(a)&&Array.isArray(b)&&a[0]===b[0]&&a[1]===b[1];}

export function replay(moves){
  const h=[initial()];for(const m of moves){const s=h[h.length-1];if(!legal(s,m?.[0]).some(x=>sameMove(x,m)))break;h.push(apply(s,m));}return h;
}

