import {color,pseudoFrom,rays} from './rules.js?v=20261206.5';

// Values are expressed in centipawns; king scores are handled by search.
export const VALUES={k:0,r:900,c:450,h:430,e:210,a:210,p:100,'.':0};
const center=x=>4-Math.abs(x-4);
export function evaluate(s){
 const b=s.board;let total=0,heavy=0;
 for(const p of b)if('rch'.includes(p.toLowerCase())&&p!=='.')heavy++;
 const middle=Math.min(1,heavy/8);
 for(let i=0;i<90;i++){
  const p=b[i],c=color(p);if(!c)continue;
  const k=p.toLowerCase(),x=i%9,y=Math.floor(i/9),rank=c===1?9-y:y,central=center(x);
  let n=VALUES[k];
  switch(k){
   case 'p':
    n+=rank*5+(rank>=5?35+central*10:central*3);
    // Connected crossed soldiers are hard to dislodge.
    if(rank>=5&&((x>0&&b[i-1]===p)||(x<8&&b[i+1]===p)))n+=20;
    if(rank===9)n-=18;break;
   case 'h':{
    const m=pseudoFrom(b,i).length;
    n+=central*12+Math.min(rank,7)*5+m*9-(m<=2?35:0);break;
   }
   case 'r':{
    let mobility=0;
    for(const ray of rays[i])for(const t of ray){if(b[t]!=='.'){if(color(b[t])!==c)mobility++;break;}mobility++;}
    n+=mobility*4+central*5+Math.min(rank,8)*4;
    if(rank===0)n-=12;break;
   }
   case 'c':n+=central*9+Math.min(rank,6)*4+pseudoFrom(b,i).length*3;
    n+=Math.round((middle-.5)*32);break;
   case 'a':n+=x===4?13:0;break;
   case 'e':n+=central*4;break;
   case 'k':{
    let guards=0,pressure=0;
    for(const j of [i-1,i+1,i-9,i+9])if(j>=0&&j<90&&Math.abs(j%9-x)+Math.abs(Math.floor(j/9)-y)===1){
     const q=b[j];if(color(q)===c)guards++;else if(color(q)===-c)pressure++;
    }
    for(const ray of rays[i]){
     let blockers=0;
     for(const j of ray){const q=b[j];if(q==='.')continue;
      if(color(q)===-c&&((q.toLowerCase()==='r'&&blockers===0)||(q.toLowerCase()==='c'&&blockers===1)))pressure+=3;
      if(++blockers===2)break;
     }
    }
    n+=Math.round(middle*(guards*13-pressure*30-(rank>0?20:0)));break;
   }
  }
  total+=c*n;
 }
 return total*s.turn+8;
}
