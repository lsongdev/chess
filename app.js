import {initial,color,legal,apply,status,replay,sameMove} from './engine.js?v=20261210.3';
import {createSound,moveSound} from './sound.js?v=20261210.3';
const $=id=>document.getElementById(id);
const names={R:'車',H:'馬',E:'相',A:'仕',K:'帥',C:'炮',P:'兵',r:'車',h:'馬',e:'象',a:'士',k:'將',c:'砲',p:'卒'};
const side=c=>c===1?'红方':'黑方';
const key='xiangqi.v1';
let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
let history=replay(Array.isArray(saved.moves)?saved.moves:[]),selected=-1,flipped=!!saved.flipped,hint=null,worker=null,phase=null,timer=null,motion=null,epoch=0;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let mode=saved.mode==='local'?'local':'ai';
const modeOptions=[...document.querySelectorAll('input[name="mode"]')];
for(const option of modeOptions)option.checked=option.value===mode;
$('level').value=['1','2','3','4'].includes(saved.level)?saved.level:'2';
$('show').checked=saved.show!==false;
$('sound').checked=saved.sound!==false;
const audio=createSound();
audio.setEnabled($('sound').checked);
// iOS requires audio activation from a trusted gesture, not a worker or timer.
for(const type of ['pointerup','touchend','click','keydown']){
 document.addEventListener(type,event=>{if(event.isTrusted)audio.unlock();},{capture:true,passive:true});
}
$('facing').checked=saved.facing!==false;
const facing=()=>!ai()&&$('facing').checked;
const current=()=>history[history.length-1];
const ai=()=>mode==='ai';
function store(){try{localStorage.setItem(key,JSON.stringify({moves:history.slice(1).map(s=>s.last),mode,level:$('level').value,show:$('show').checked,sound:$('sound').checked,facing:$('facing').checked,flipped}));}catch{}}
function svg(){
 let lines='';for(let y=0;y<10;y++)lines+='<path d="M40 '+(40+y*50)+'H440"/>';
 for(let x=0;x<9;x++){const a=40+x*50;lines+='<path d="M'+a+' 40V'+(x===0||x===8?490:240)+(x===0||x===8?'':'M'+a+' 290V490')+'"/>';}
 return '<svg viewBox="0 0 480 530" aria-hidden="true"><g fill="none" stroke="#795333" stroke-width="1.4">'+lines+'<path d="M190 40L290 140M290 40L190 140M190 390L290 490M290 390L190 490"/></g></svg>';
}
$('board').innerHTML=svg()+'<div class="river" aria-hidden="true"><span id="river-left"></span><span id="river-right"></span></div>';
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
// Keep the receipt synchronized with committed positions, not UI re-renders.
let printed=[],recordReady=false;
const record=$('record'),printer=$('printer');
function setRecordExpanded(expanded){
 printer.classList.toggle('expanded',expanded);
 for(const id of ['printer-toggle','open-record'])$(id).setAttribute('aria-expanded',String(expanded));
 record.tabIndex=expanded?0:-1;
 if(!expanded)record.scrollTop=0;
}
function renderRecord(){
 if(phase==='move')return;
 const moves=history.slice(1);
 let common=0;
 while(common<printed.length&&common<moves.length&&printed[common]===moves[common])common++;
 if(common===printed.length&&common===moves.length){
   $('record-empty').hidden=moves.length>0;$('record-count').textContent=moves.length+' 步';recordReady=true;return;
 }
 const reading=printer.classList.contains('expanded')&&record.scrollTop>4;
 const oldTop=record.scrollTop,oldHeight=record.scrollHeight;
 const animate=recordReady&&common===printed.length&&moves.length===printed.length+1&&!reading&&!reducedMotion.matches;
 while(printed.length>common){record.firstElementChild?.remove();printed.pop();}
 for(let i=common;i<moves.length;i++){
   const li=document.createElement('li'),num=document.createElement('span'),move=document.createElement('span');
   num.className='record-no';num.textContent=String(i+1).padStart(2,'0');
   move.className='record-move'+(history[i].turn===1?' red':'');
   move.textContent=notation(history[i],moves[i].last);
   li.append(num,move);record.prepend(li);printed.push(moves[i]);
   if(animate){li.classList.add('printing');li.addEventListener('animationend',e=>{if(e.target===move)li.classList.remove('printing');});}
 }
 $('record-empty').hidden=moves.length>0;$('record-count').textContent=moves.length+' 步';
 record.scrollTop=reading?Math.max(0,oldTop+record.scrollHeight-oldHeight):0;
 recordReady=true;
}
function render(){
 const s=current(),st=status(s),targets=selected<0?[]:legal(s,selected).map(m=>m[1]);
 const top=flipped?1:-1;
 const finished=st.over&&phase!=='move';
 const left=$('river-left'),right=$('river-right');
 left.textContent=flipped?'漢 界':'楚 河';
 right.textContent=flipped?'楚 河':'漢 界';
 right.classList.toggle('opposite',facing());
 $('result').hidden=!finished;
 $('result').classList.toggle('black-win',finished&&st.winner===-1);
 $('result-title').textContent=finished?side(st.winner)+'获胜！':'';
 $('result-detail').textContent=finished?(st.check?'将死':'困毙')+' · '+(history.length-1)+' 步':'';
 $('message').hidden=finished;
 $('board').classList.toggle('finished',finished);
 const message=finished?side(st.winner)+'获胜 · '+(st.check?'将死':'困毙'):phase==='ai'?'思考中…':phase==='hint'?'分析走法…':phase==='move'?'落子中…':(st.check?'被将军':'行棋');
 for(const [id,c] of [['top-player',top],['bottom-player',-top]]){
   const el=$(id),active=s.turn===c&&!st.over&&phase!=='move';
   el.classList.toggle('opposite',id==='top-player'&&facing());
   el.classList.toggle('active',active);
   el.classList.toggle('winner',finished&&st.winner===c);
   el.classList.toggle('loser',finished&&st.winner!==c);
   el.classList.toggle('black',c===-1);
   el.querySelector('.player-name').textContent=side(c)+(ai()&&c===-1?' · 电脑':'');
   el.querySelector('.player-status').textContent=finished?(st.winner===c?'胜利':'落败'):phase==='move'?'落子中…':active?message:'等待';
 }
 $('status').textContent=finished?message:side(s.turn)+(phase==='ai'?'思考中…':phase==='hint'?'分析走法…':phase==='move'?'落子中…':'行棋'+(st.check?' · 将军':''));
 $('count').textContent='第 '+(Math.floor((history.length-1)/2)+1)+' 回合';
 $('level-wrap').hidden=!ai();$('facing-wrap').hidden=ai();
 $('undo').disabled=history.length<2;$('hint').disabled=!!phase||st.over;
 $('flip').disabled=phase==='move';
 for(const option of modeOptions)option.disabled=phase==='move';
 $('level').disabled=phase==='move';
 for(const id of ['show','facing'])$(id).disabled=phase==='move';
 $('board').setAttribute('aria-busy',String(!!phase));
 buttons.forEach((b,j)=>{const i=flipped?89-j:j,p=s.board[i];b.className='point';b.replaceChildren();
 if(p!=='.'){const span=document.createElement('span');span.className='piece'+(color(p)===1?' red':'');const label=document.createElement('span');label.className='piece-label';label.textContent=names[p];if(facing()&&color(p)===(flipped?1:-1))label.classList.add('opposite');span.append(label);b.append(span);}
 b.setAttribute('aria-label',(p==='.'?'空位':side(color(p))+names[p])+' '+String.fromCharCode(97+i%9)+(9-Math.floor(i/9)));
 b.setAttribute('aria-pressed',String(i===selected));
 if(i===selected)b.classList.add('selected');
 if(s.last?.includes(i))b.classList.add('last');
 if($('show').checked&&targets.includes(i))b.classList.add('target');
 if(st.check&&p===(s.turn===1?'K':'k'))b.classList.add('checked');
 if(hint?.includes(i))b.classList.add('suggest');
 });
 renderRecord();
 const repeats=history.filter(p=>p.turn===s.turn&&p.board.join('')===s.board.join('')).length;
 if(repeats>=3&&!st.over)$('message').textContent='局面重复三次，请双方协商处理（暂不自动裁定长将、长捉）。';
 $('feedback').classList.toggle('has-notice',finished||!!$('message').textContent);
 store();
}
// Every async action belongs to one generation. Undo, restart and mode changes
// invalidate pending worker results, pacing timers and animations together.
function cancel(){
 epoch++;worker?.terminate();worker=null;clearTimeout(timer);timer=null;
 motion?.cancel();motion=null;phase=null;
}
const point=i=>buttons[flipped?89-i:i];
function play(m){
 cancel();
 const from=point(m[0]).getBoundingClientRect();
 const to=point(m[1]).getBoundingClientRect();
 const captured=current().board[m[1]]!=='.';
 history.push(apply(current(),m));selected=-1;hint=null;$('message').textContent='';
 phase='move';render();
 const id=epoch;
 const done=()=>{if(id!==epoch)return;motion=null;phase=null;audio.play(moveSound(captured,status(current()),ai()));render();schedule();};
 const piece=point(m[1]).querySelector('.piece');
 if(reducedMotion.matches||!piece?.animate){done();return;}
 // Animate the actual moving piece from its previous board intersection.
 // The position is already committed, so capture and save state stay atomic.
 point(m[1]).classList.add('moving');
 motion=piece.animate([
   {transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px)'},
   {transform:'translate(0,0)'}
 ],{duration:Math.min(300,150+Math.hypot(from.left-to.left,from.top-to.top)*.32),easing:'cubic-bezier(.2,.75,.3,1)'});
 motion.finished.then(done,()=>{if(id===epoch)done();});
}
function select(i){const s=current();if(phase||status(s).over||(ai()&&s.turn===-1))return;hint=null;
 if(color(s.board[i])===s.turn){selected=selected===i?-1:i;if(selected!==-1)audio.play('select');render();return;}
 if(selected<0)return;
 const m=legal(s,selected).find(m=>m[1]===i);
 if(m)play(m);else{audio.play('invalid');$('message').textContent='这一步不符合规则，请选择合法落点。';render();}
}
function compute(kind){
 cancel();const s=current(),id=epoch,started=performance.now();
 phase=kind==='ai'?'ai':'hint';render();
 const fail=()=>{if(id!==epoch)return;cancel();$('message').textContent='棋力引擎出错，可切换双人模式。';render();};
 try{worker=new Worker(new URL('./worker.js?v=20261210.3',import.meta.url),{type:'module'});}catch(e){fail();return;}
 const w=worker;
 w.onmessage=e=>{
   if(id!==epoch||worker!==w)return;
   w.terminate();worker=null;
   const m=legal(s).find(x=>sameMove(x,e.data.move));
   if(!m){fail();return;}
   // Search starts immediately; only the presentation has a minimum think time.
   const delay=kind==='ai'?Math.max(0,750-(performance.now()-started)):0;
   timer=setTimeout(()=>{
     if(id!==epoch||current()!==s)return;
     timer=null;
     if(kind==='ai')play(m);
     else{cancel();hint=m;selected=m[0];$('message').textContent='建议：'+notation(s,m);render();}
   },delay);
 };
 w.onerror=fail;
 w.postMessage({s,level:kind==='hint'?3:Number($('level').value),history:history.slice(0,-1)});
}
function schedule(){if(!phase&&ai()&&current().turn===-1&&!status(current()).over)compute('ai');}
function reset(){cancel();history=[initial()];selected=-1;hint=null;$('message').textContent='';render();}
$('new').onclick=()=>{if(history.length===1||confirm('开始新对局？当前棋局将被清除。')){audio.unlock();audio.play('new');reset();}};
$('undo').onclick=()=>{audio.play('undo');cancel();const n=ai()&&current().turn===1?2:1;history=history.slice(0,Math.max(1,history.length-n));selected=-1;hint=null;$('message').textContent='';render();schedule();};
$('flip').onclick=()=>{flipped=!flipped;render();};
$('hint').onclick=()=>compute('hint');
for(const option of modeOptions)option.onchange=()=>{
 if(!option.checked||mode===option.value)return;
 cancel();mode=option.value;selected=-1;hint=null;$('message').textContent='';render();schedule();
};$('level').onchange=()=>{cancel();render();schedule();};$('show').onchange=render;$('facing').onchange=render;
$('sound').onchange=()=>{audio.setEnabled($('sound').checked);if($('sound').checked){audio.unlock();audio.play('select');}store();};
$('settings').onclick=()=>$('settings-dialog').showModal();
$('close-settings').onclick=()=>$('settings-dialog').close();
const toggleRecord=()=>setRecordExpanded(!printer.classList.contains('expanded'));
$('open-record').onclick=toggleRecord;
$('printer-toggle').onclick=toggleRecord;
$('record').parentElement.onclick=()=>{if(!printer.classList.contains('expanded'))setRecordExpanded(true);};
printer.addEventListener('keydown',e=>{if(e.key==='Escape'&&printer.classList.contains('expanded')){e.preventDefault();setRecordExpanded(false);$('open-record').focus();}});
setRecordExpanded(false);
render();schedule();

// Keep the service worker URL stable; its own cache version changes with assets.
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(error=>console.warn('Offline support unavailable:',error));
}
