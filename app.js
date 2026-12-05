import {initial,color,legal,apply,status,replay,sameMove} from './engine.js';
const $=id=>document.getElementById(id);
const names={R:'車',H:'馬',E:'相',A:'仕',K:'帥',C:'炮',P:'兵',r:'車',h:'馬',e:'象',a:'士',k:'將',c:'砲',p:'卒'};
const side=c=>c===1?'红方':'黑方';
const key='xiangqi.v1';
let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
let history=replay(Array.isArray(saved.moves)?saved.moves:[]),selected=-1,flipped=!!saved.flipped,hint=null,worker=null,busy=false;
$('mode').value=saved.mode==='ai'?'ai':'local';
$('level').value=['1','2','3'].includes(saved.level)?saved.level:'2';
$('show').checked=saved.show!==false;
const current=()=>history[history.length-1];
const ai=()=> $('mode').value==='ai';
function store(){try{localStorage.setItem(key,JSON.stringify({moves:history.slice(1).map(s=>s.last),mode:$('mode').value,level:$('level').value,show:$('show').checked,flipped}));}catch{}}
function svg(){
 let lines='';for(let y=0;y<10;y++)lines+='<path d="M40 '+(40+y*50)+'H440"/>';
 for(let x=0;x<9;x++){const a=40+x*50;lines+='<path d="M'+a+' 40V'+(x===0||x===8?490:240)+(x===0||x===8?'':'M'+a+' 290V490')+'"/>';}
 return '<svg viewBox="0 0 480 530" aria-hidden="true"><g fill="none" stroke="#795333" stroke-width="1.4">'+lines+'<path d="M190 40L290 140M290 40L190 140M190 390L290 490M290 390L190 490"/></g><g fill="#795333" font-size="26" font-family="KaiTi,STKaiti,serif" text-anchor="middle" dominant-baseline="middle"><text x="140" y="265">楚 河</text><text x="340" y="265">漢 界</text></g></svg>';
}
$('board').innerHTML=svg();
const buttons=Array.from({length:90},(_,i)=>{const b=document.createElement('button');b.type='button';b.className='point';b.style.left=(40+i%9*50)/480*100+'%';b.style.top=(40+Math.floor(i/9)*50)/530*100+'%';b.addEventListener('click',()=>select(flipped?89-i:i));$('board').append(b);return b;});
function notation(s,m){
 const [f,t]=m,p=s.board[f],c=color(p),x=f%9,y=Math.floor(f/9),u=t%9,v=Math.floor(t/9);
 const num=n=>c===1?'一二三四五六七八九'[n-1]:String(n);
 const file=x=>num(c===1?9-x:x+1);
 const peers=s.board.map((q,i)=>q===p&&i%9===x?i:-1).filter(i=>i>=0).sort((a,b)=>c*(a-b));
 const prefix=peers.length===2?(peers[0]===f?'前':'后')+names[p]:peers.length===3?['前','中','后'][peers.indexOf(f)]+names[p]:names[p]+file(x);
 const action=y===v?'平':(v-y)*c<0?'进':'退';
 return prefix+action+(y===v||'hea'.includes(p.toLowerCase())?file(u):num(Math.abs(y-v)));
}
function render(){
 const s=current(),st=status(s),targets=selected<0?[]:legal(s,selected).map(m=>m[1]);
 $('turn-dot').classList.toggle('black',s.turn===-1);
 $('status').textContent=st.over?side(st.winner)+'获胜 · '+(st.check?'将死':'困毙'):busy?(ai()&&s.turn===-1?'黑方思考中…':'正在分析走法…'):side(s.turn)+'行棋'+(st.check?' · 将军':'');
 $('count').textContent='第 '+(Math.floor((history.length-1)/2)+1)+' 回合';
 $('level-wrap').hidden=!ai();$('level-wrap').style.display=ai()?'':'none';
 $('undo').disabled=history.length<2;$('hint').disabled=busy||st.over;
 buttons.forEach((b,j)=>{const i=flipped?89-j:j,p=s.board[i];b.className='point';b.replaceChildren();
 if(p!=='.'){const span=document.createElement('span');span.className='piece'+(color(p)===1?' red':'');span.textContent=names[p];b.append(span);}
 b.setAttribute('aria-label',(p==='.'?'空位':side(color(p))+names[p])+' '+String.fromCharCode(97+i%9)+(9-Math.floor(i/9)));
 b.setAttribute('aria-pressed',String(i===selected));
 if(i===selected)b.classList.add('selected');
 if(s.last?.includes(i))b.classList.add('last');
 if($('show').checked&&targets.includes(i))b.classList.add('target');
 if(st.check&&p===(s.turn===1?'K':'k'))b.classList.add('checked');
 if(hint?.includes(i))b.classList.add('suggest');
 });
 $('record').replaceChildren();history.slice(1).forEach((p,i)=>{const li=document.createElement('li');li.textContent=side(history[i].turn)+' '+notation(history[i],p.last);$('record').append(li);});
 $('record').scrollTop=$('record').scrollHeight;$('record-count').textContent=(history.length-1)+' 步';
 const repeats=history.filter(p=>p.turn===s.turn&&p.board.join('')===s.board.join('')).length;
 if(repeats>=3&&!st.over)$('message').textContent='局面重复三次，请双方协商处理（暂不自动裁定长将、长捉）。';
 store();
}
function cancel(){worker?.terminate();worker=null;busy=false;}
function play(m){history.push(apply(current(),m));selected=-1;hint=null;$('message').textContent='';render();schedule();}
function select(i){const s=current();if(busy||status(s).over||(ai()&&s.turn===-1))return;hint=null;
 if(color(s.board[i])===s.turn){selected=selected===i?-1:i;render();return;}
 if(selected<0)return;
 const m=legal(s,selected).find(m=>m[1]===i);
 if(m)play(m);else{$('message').textContent='这一步不符合规则，请选择合法落点。';render();}
}
function compute(kind){cancel();const s=current();busy=true;render();
 try{worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});}catch(e){busy=false;$('message').textContent='无法启动棋力引擎。可切换双人模式。';render();return;}
 const w=worker;
 w.onmessage=e=>{if(worker!==w)return;cancel();if(current()!==s)return;const m=legal(s).find(x=>sameMove(x,e.data));if(!m){$('message').textContent='未找到可用走法。';render();return;}if(kind==='ai')play(m);else{hint=m;selected=m[0];$('message').textContent='建议：'+notation(s,m);render();}};
 w.onerror=()=>{if(worker!==w)return;cancel();$('message').textContent='棋力引擎出错，可切换双人模式。';render();};
 w.postMessage({s,depth:kind==='hint'?2:Number($('level').value)});
}
function schedule(){if(ai()&&current().turn===-1&&!status(current()).over)compute('ai');}
function reset(){cancel();history=[initial()];selected=-1;hint=null;$('message').textContent='';render();}
$('new').onclick=()=>{if(history.length===1||confirm('开始新对局？当前棋局将被清除。'))reset();};
$('undo').onclick=()=>{cancel();const n=ai()&&current().turn===1?2:1;history=history.slice(0,Math.max(1,history.length-n));selected=-1;hint=null;$('message').textContent='';render();schedule();};
$('flip').onclick=()=>{flipped=!flipped;render();};
$('hint').onclick=()=>compute('hint');
$('mode').onchange=()=>{cancel();selected=-1;hint=null;$('message').textContent='';render();schedule();};$('level').onchange=()=>{cancel();render();schedule();};$('show').onchange=render;
render();schedule();
