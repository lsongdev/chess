const NS='http://www.w3.org/2000/svg';
const svgNode=(name, attrs={})=>{
 const node=document.createElementNS(NS,name);
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
 return node;
};
const features=['target','last','selected','checked','suggest','blocked'];
const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};

function paint(svg,kind,size){
 const xiangqi=kind==='xiangqi', cell=kind==='cell';
 const w=480,h=xiangqi?530:480, first=xiangqi?40:cell?14:28;
 const edge=w-first;
 const step=(edge-first)/(cell?size:size-1);
 svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
 const geometry=svgNode('g',{fill:'none',stroke:'#795333','stroke-width':xiangqi?1.4:1.35});
 let lines='';
 if(xiangqi){
   for(let j=0;j<10;j++)lines+=`M40 ${40+j*50}H440`;
   for(let j=0;j<9;j++){
     const x=40+j*50;
     lines+=j===0||j===8?`M${x} 40V490`:`M${x} 40V240M${x} 290V490`;
   }
   lines+='M190 40L290 140M290 40L190 140M190 390L290 490M290 390L190 490';
 } else {
   if(cell){
     const tint=svgNode('g',{stroke:'none',fill:'#795333','fill-opacity':'.10'});
     for(let y=0;y<size;y++)for(let x=0;x<size;x++)if((x+y)%2===1){
       tint.append(svgNode('rect',{x:first+x*step,y:first+y*step,width:step,height:step}));
     }
     geometry.append(tint);
   }
   for(let j=0;j<size+Number(cell);j++){
     const line=first+j*step;
     lines+=`M${first} ${line}H${edge}M${line} ${first}V${edge}`;
   }
   if(!cell&&size%2===1){
     const mid=(size-1)/2, inset=size>=13?3:2;
     const stars=[[mid,mid]];
     if(size>=9){
       const far=size-1-inset;
       stars.push([inset,inset],[far,inset],[inset,far],[far,far]);
     }
     if(size===19){
       const far=size-1-inset;
       stars.push([mid,inset],[mid,far],[inset,mid],[far,mid]);
     }
     for(const [x,y] of stars) geometry.append(svgNode('circle',{
       cx:first+x*step,cy:first+y*step,r:size>=15?3:3.8,fill:'#795333',stroke:'none',
     }));
   }
 }
 geometry.append(svgNode('path',{d:lines}));svg.replaceChildren(geometry);
 return {w,h,first,step,columns:size,rows:xiangqi?10:size,center:cell?step/2:0};
}

// Fixed DOM per screen coordinate; the logical index maps through orientation.
export function createBoardView(board,onPoint){
 const svg=svgNode('svg',{'aria-hidden':'true'});
 const river=document.createElement('div');river.className='river';river.setAttribute('aria-hidden','true');
 const left=document.createElement('span'),right=document.createElement('span');
 left.id='river-left';right.id='river-right';river.append(left,right);
 board.replaceChildren(svg,river);
 let layout=null, key='', flipped=false, cells=[];
 const invert=i=>flipped?cells.length-1-i:i;
 function configure(kind,size){
   layout=paint(svg,kind,size);
   const {w,h,first,step,columns,rows,center}=layout;
   board.classList.toggle('board-view-square',kind!=='xiangqi');
   board.classList.toggle('board-view-cell',kind==='cell');
   board.style.setProperty('--point-width',`${(kind==='xiangqi'?10.1:step/w*100*(kind==='cell'?.99:.94))}%`);
   river.hidden=kind!=='xiangqi';
   cells=Array.from({length:columns*rows},(_,i)=>{
     const b=document.createElement('button');b.type='button';b.className='point';
     b.style.left=`${(first+center+i%columns*step)/w*100}%`;
     b.style.top=`${(first+center+Math.floor(i/columns)*step)/h*100}%`;
     b.addEventListener('click',()=>{if(b.getAttribute('aria-disabled')!=='true')onPoint(invert(i));});
     b.addEventListener('keydown',e=>{
       if(!Object.hasOwn(arrows,e.key))return;
       e.preventDefault();
       const [dx,dy]=arrows[e.key],x=i%columns+dx,y=Math.floor(i/columns)+dy;
       if(x>=0&&x<columns&&y>=0&&y<rows)cells[y*columns+x].focus();
     });
     return b;
   });
   board.replaceChildren(svg,river,...cells);
 }
 return {
   point:logicalIndex=>cells[invert(logicalIndex)],
   render({kind,size,flipped:reverse=false,facing=false,points,title}){
     const nextKey=`${kind}:${size}`;
     if(nextKey!==key){configure(kind,size);key=nextKey;}
     flipped=reverse;
     if(title)board.setAttribute('aria-label',title);
     if(kind==='xiangqi'){
       left.textContent=flipped?'漢 界':'楚 河';
       right.textContent=flipped?'楚 河':'漢 界';
       right.classList.toggle('opposite',facing);
     }
     cells.forEach((b,i)=>{
       const p=points[invert(i)]||{color:0,label:'空位'};
       for(const feature of features)b.classList.toggle(feature,Boolean(p[feature]));
       b.setAttribute('aria-label',p.label);
       b.setAttribute('aria-pressed',String(Boolean(p.selected)));
       b.setAttribute('aria-disabled',String(Boolean(p.blocked)));
       const opposite=p.opposite??(facing&&p.color===(flipped?1:-1));
       const signature=`${p.color}|${p.name||''}|${opposite}`;
       if(b.pieceSignature===signature)return;
       b.pieceSignature=signature;
       if(!p.color){b.replaceChildren();return;}
       const piece=document.createElement('span');
       piece.className=kind==='xiangqi'?('piece'+(p.color===1?' red':'')):`piece stone ${p.color===1?'stone-black':'stone-white'}`;
       if(kind==='xiangqi'){
         const label=document.createElement('span');label.className='piece-label'+(opposite?' opposite':'');
         label.textContent=p.name||'';piece.append(label);
       }
       b.replaceChildren(piece);
     });
   }
 };
}
