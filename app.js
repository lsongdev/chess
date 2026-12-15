import {openSearch,undoHistory} from './shared/match.js';
import {loadGame, gameNames} from './shared/game-list.js?v=20261216.2';
import {createBoardView} from './shared/board-view.js';
import {createSound} from './sound.js?v=20261210.7';

const $=id=>document.getElementById(id);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const root=new URL('./',import.meta.url);
const recordSection=$('record-section'), boardElement=$('board');
const view=createBoardView(boardElement,select);
const modeOptions=[...document.querySelectorAll('input[name="mode"]')];
const audio=createSound();
for(const type of ['pointerup','touchend','click','keydown']){
 document.addEventListener(type,e=>{if(e.isTrusted)audio.unlock();},{capture:true,passive:true});
}
const storageKey=id=>id==='xiangqi'?'xiangqi.v1':'chess.match.'+id+'.v1';
const load=id=>{try{return JSON.parse(localStorage.getItem(storageKey(id)))||{};}catch{return {};}};
let game,history=[],mode='ai',human=1,flipped=false,selected=-1,hint=null,message='';
let worker,timer,motion,phase,epoch=0,routeEpoch=0,recorded=null;
const current=()=>history.at(-1);
const isXiangqi=()=>game?.id==='xiangqi';
const ai=()=>mode==='ai';
const facing=()=>!ai()&&$('facing').checked;
const side=c=>game.side?.(c)||(c===1?'黑棋':'白棋');
const status=s=>game.status?.(s)||{over:s.over,winner:s.winner,check:false};
const sameMove=(a,b)=>Array.isArray(a)&&Array.isArray(b)?a.length===b.length&&a.every((v,i)=>v===b[i]):a===b;
const coord=i=>i==='pass'?'停一手':'ABCDEFGHJKLMNOPQRSTUVWXYZ'[i%game.size]+(Math.floor(i/game.size)+1);
const notation=(s,m)=>game.notation?.(s,m)??coord(m);
function store(){
 if(!game)return;
 try{localStorage.setItem(storageKey(game.id),JSON.stringify({
  moves:history.slice(1).map(s=>s.last),mode,human,level:isXiangqi()?$('level').value:Number($('level').value),
  show:$('show').checked,hints:$('show').checked,sound:$('sound').checked,facing:$('facing').checked,flipped
 }));}catch{}
}
function syncRecordBounds(){
 const bounds=boardElement.getBoundingClientRect();
 recordSection.style.setProperty('--record-width',bounds.width+'px');
 recordSection.style.setProperty('--record-left',(bounds.left+window.scrollX)+'px');
}
new ResizeObserver(syncRecordBounds).observe(boardElement);
window.addEventListener('resize',syncRecordBounds);
function setRecordVisible(visible,{focus=true}={}){
 recordSection.hidden=!visible;
 document.documentElement.classList.toggle('record-open',visible);
 $('open-record').setAttribute('aria-expanded',String(visible));
 syncRecordBounds();
 if(visible)recordSection.scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'});
 else{window.scrollTo(0,0);if(focus)$('open-record').focus({preventScroll:true});}
}
function renderRecord(){
 if(recorded===current())return;
 recorded=current();const moves=history.slice(1),fragment=document.createDocumentFragment();
 for(let i=0;i<moves.length;i+=2){
  const li=document.createElement('li'),num=document.createElement('span');
  num.className='record-no';num.textContent=String(i/2+1);li.append(num);
  for(let j=i;j<i+2;j++){
   const col=document.createElement('span');col.className='record-move'+(history[j]?.turn===1&&isXiangqi()?' red':'');
   if(j<moves.length)col.textContent=notation(history[j],moves[j].last);
   li.append(col);
  }
  fragment.append(li);
 }
 $('record').replaceChildren(fragment);
 $('record-empty').hidden=moves.length>0;
 $('record-count').textContent=moves.length+' 步';
}
function piece(s,i){
 if(isXiangqi())return game.piece(s,i);
 return s.board[i]?{name:'',color:s.board[i]}:null;
}
function render(){
 const s=current();if(!s)return;
 const xq=isXiangqi(), st=status(s),finished=st.over&&phase!=='move';
 const lock=!!phase||finished||(ai()&&s.turn!==human);
 const moves=!lock&&$('show').checked?(xq?selected<0?[]:game.legal(s,selected).map(m=>m[1]):game.legal(s)):[];
 const targets=new Set(moves);
 // In AI games the seat belongs to the player, not to the board orientation.
 const boardFlipped=flipped!==(xq&&ai()&&human===-1);
 const top=ai()?-human:xq?(flipped?1:-1):(flipped?-1:1);
 const last=Array.isArray(s.last)?s.last:Number.isInteger(s.last)?[s.last]:[];
 const suggested=Array.isArray(hint)?hint:Number.isInteger(hint)?[hint]:[];
 const counts=[0,0];
 if(!xq)for(const owner of s.board){if(owner)counts[owner===1?0:1]++;}
 const points=s.board.map((_,i)=>{
  const p=piece(s,i);
  const location=xq?String.fromCharCode(97+i%9)+(9-Math.floor(i/9)):coord(i);
  return {label:(p?side(p.color)+p.name:targets.has(i)?'可落子':'空位')+' '+location,name:p?.name,color:p?.color??0,
   target:targets.has(i),last:last.includes(i),selected:i===selected,checked:xq&&st.check&&s.board[i]===(s.turn===1?'K':'k'),
   suggest:suggested.includes(i),blocked:lock||(!xq&&!!p),opposite:facing()&&p?.color===top};
 });
 view.render({kind:xq?'xiangqi':game.surface,size:game.size,flipped:boardFlipped,facing:facing(),points,title:game.title+'棋盘'});
 const winner=finished?(st.winner?side(st.winner)+'获胜':'平局'):'';
 const activeLabel=phase==='ai'?'思考中…':phase==='hint'?'分析走法…':phase==='move'?'落子中…':st.check?'被将军':'行棋';
 for(const [id,c] of [['top-player',top],['bottom-player',-top]]){
  const el=$(id),active=s.turn===c&&!st.over&&phase!=='move';
  el.classList.toggle('opposite',id==='top-player'&&facing());
  el.classList.toggle('active',active);
  el.classList.toggle('winner',finished&&st.winner===c);
  el.classList.toggle('loser',finished&&!!st.winner&&st.winner!==c);
  el.classList.toggle('black',xq&&c===-1||!xq&&c===1);
  el.classList.toggle('white-stone',!xq&&c===-1);
  el.querySelector('.player-name').textContent=side(c)+(ai()?c===human?' · 你':' · 电脑':'')+(xq?'':'　'+counts[c===1?0:1]);
  el.querySelector('.player-status').textContent=finished?(st.winner?st.winner===c?'胜利':'落败':'平局'):active?activeLabel:'等待';
 }
 $('result').hidden=!finished;$('message').hidden=finished;
 $('result').classList.toggle('black-win',finished&&(xq?st.winner===-1:st.winner!==-1));
 $('result').classList.toggle('white-win',finished&&!xq&&st.winner===-1);
 $('result-title').textContent=finished?winner:'';
 $('result-detail').textContent=finished?(s.detail||(xq?(st.check?'将死':'困毙')+' · ':'')+(history.length-1)+' 步'):'';
 $('status').textContent=finished?winner:side(s.turn)+activeLabel;
 $('count').textContent=xq?'第 '+(Math.floor((history.length-1)/2)+1)+' 回合':'第 '+history.length+' 手';
 $('level-wrap').hidden=!ai();$('color-wrap').hidden=!ai();$('facing-wrap').hidden=ai();
 $('undo').disabled=history.length<2;$('hint').disabled=!!phase||st.over;
 $('flip').disabled=phase==='move';$('pass').hidden=!game.canPass;
 $('pass').disabled=lock;
 boardElement.classList.toggle('finished',finished);
 boardElement.setAttribute('aria-busy',String(!!phase));
 const repeats=xq&&history.filter(p=>p.turn===s.turn&&p.board.join('')===s.board.join('')).length>=3;
 $('message').textContent=message||s.detail||(repeats&&!st.over?'局面重复三次，请双方协商处理。':'');
 renderRecord();store();
}
function cancel(){
 epoch++;worker?.terminate();worker=null;clearTimeout(timer);timer=null;
 motion?.cancel();motion=null;phase=null;
 for(const node of boardElement.querySelectorAll('.moving'))node.classList.remove('moving');
}
function play(m){
 const before=current(),after=game.apply(before,m);if(!after)return false;
 cancel();
 const moving=isXiangqi() && Array.isArray(m);
 const from=moving?view.point(m[0])?.getBoundingClientRect():null;
 const to=moving?view.point(m[1])?.getBoundingClientRect():null;
 const capture=moving?!!piece(before,m[1]):!!after.captures||before.board.some((v,i)=>v&&!after.board[i]);
 history.push(after);selected=-1;hint=null;message='';phase='move';render();
 const token=epoch;
 function done(){
  if(token!==epoch)return;motion=null;phase=null;point?.classList.remove('moving');
  const st=status(current());
  audio.play(st.over?(ai()&&st.winner&&st.winner!==human?'lose':'win'):st.check?'check':capture?'capture':'move');
  render();schedule();
 }
 const target=Number.isInteger(m)?m:moving?m[1]:-1;
 const point=view.point(target), pieceEl=point?.querySelector('.piece');
 if(reducedMotion.matches||!pieceEl?.animate){done();return true;}
 if(from&&to){
  point.classList.add('moving');
  motion=pieceEl.animate([
   {transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px)'},
   {transform:'translate(0,0)'}
  ],{duration:Math.min(300,150+Math.hypot(from.left-to.left,from.top-to.top)*.32),easing:'cubic-bezier(.2,.75,.3,1)'});
 }else motion=pieceEl.animate([{transform:'scale(.74)'},{transform:'scale(1)'}],{duration:125,easing:'ease-out'});
 motion.finished.then(done,()=>{if(token===epoch)done();});
 return true;
}
function select(i){
 const s=current();
 if(!s||phase||status(s).over||(ai()&&s.turn!==human))return;
 hint=null;
 if(isXiangqi()){
  if(piece(s,i)?.color===s.turn){selected=selected===i?-1:i;message='';if(selected!==-1)audio.play('select');render();return;}
  if(selected<0)return;
  const m=game.legal(s,selected).find(m=>m[1]===i);
  if(m&&play(m))return;
 }else if(play(i))return;
 audio.play('invalid');message='这一步不符合规则';render();
}
function compute(kind){
 if(!game||!current()||status(current()).over)return;
 cancel();const s=current(),token=epoch,started=performance.now();
 phase=kind==='ai'?'ai':'hint';render();
 const fail=()=>{if(token!==epoch)return;cancel();message='电脑暂不可用，可切换双人模式。';render();};
 try{
  const w=openSearch(new URL('./shared/game-worker.js?v=20261216.2',import.meta.url),{id:game.id,state:s,level:kind==='hint'?3:Number($('level').value),history:isXiangqi()?history.slice(0,-1):[]},data=>{
   if(token!==epoch||worker!==w)return;
   worker=null;
   const m=data.move;
   if(data.error||m===null||m===undefined||!(m==='pass'&&game.canPass)&&!game.legal(s).some(v=>sameMove(v,m))){fail();return;}
   const delay=kind==='ai'?Math.max(0,650-(performance.now()-started)):0;
   timer=setTimeout(()=>{
    if(token!==epoch||current()!==s)return;timer=null;
    if(kind==='ai'){if(!play(m))fail();}
    else{cancel();hint=m;selected=isXiangqi()?m[0]:-1;message='建议：'+notation(s,m);render();}
   },delay);
  },fail);worker=w;
 }catch{fail();}
}
function schedule(){if(game&&current()&&!phase&&ai()&&current().turn!==human&&!status(current()).over)compute('ai');}
function reset(){if(!game)return;cancel();history=[game.initial()];selected=-1;hint=null;message='';render();schedule();}
function routingURL(id){
 const url=new URL(root.href);if(id!=='xiangqi')url.searchParams.set('game',id);return url;
}
function readRoute(){const id=new URL(location.href).searchParams.get('game');return Object.hasOwn(gameNames,id)?id:'xiangqi';}
async function changeGame(id,{navigate=false}={}){
 if(id===game?.id){++routeEpoch;if(phase==='loading'){phase=null;render();schedule();}if(navigate)historyURL(id);return;}
 const token=++routeEpoch;
 cancel();store();phase='loading';
 try{
  const next=await loadGame(id);if(token!==routeEpoch)return;
  if(navigate)historyURL(id);
  game=next;phase=null;selected=-1;hint=null;message='';recorded=null;
  const saved=load(id);
  history=[game.initial()];
  for(const m of Array.isArray(saved.moves)?saved.moves.slice(0,1000):[]){
   const state=game.apply(current(),m);if(!state)break;history.push(state);
  }
  mode=saved.mode==='local'?'local':'ai';human=saved.human===-1?-1:1;flipped=!!saved.flipped;
  for(const option of modeOptions)option.checked=mode===option.value;
  const xq=isXiangqi();
  $('game-title').textContent=game.title;
  document.title=game.title+' · 棋类合集';
  $('color-first').textContent=side(1)+' · 先行';$('color-second').textContent=side(-1)+' · 后行';
  $('color').value=String(human);
  $('level').options[3].hidden=!xq;
  const valid=xq?[1,2,3,4]:[1,2,3], level=Number(saved.level);
  $('level').value=String(valid.includes(level)?level:2);
  $('show').checked=(saved.show??saved.hints??(xq||id==='reversi'))!==false;
  $('sound').checked=saved.sound!==false;audio.setEnabled($('sound').checked);
  $('facing').checked=saved.facing!==false;
  $('rules-text').textContent=game.help+' 棋局自动保存在本机。';
  for(const link of document.querySelectorAll('[data-game-link]')){
   const active=link.dataset.gameLink===id;
   link.classList.toggle('active',active);
   if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
  setRecordVisible(false,{focus:false});render();schedule();
 }catch(error){
  if(token!==routeEpoch)return;phase=null;$('message').textContent='棋盘加载失败，请刷新再试。';console.error(error);
 }
}
function historyURL(id){const url=routingURL(id);if(location.href!==url.href)window.history.pushState({game:id},'',url);}
for(const link of document.querySelectorAll('[data-game-link]')){
 link.href=routingURL(link.dataset.gameLink).href;
 link.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return;
  e.preventDefault();changeGame(link.dataset.gameLink,{navigate:true});
 });
}
window.addEventListener('popstate',()=>changeGame(readRoute()));
$('new').onclick=()=>{if(history.length===1||confirm('开始新对局？当前棋局将被清除。')){audio.play('new');reset();}};
$('undo').onclick=()=>{if(!game||history.length<2)return;audio.play('undo');cancel();history=undoHistory(history,ai()?human:null);selected=-1;hint=null;message='';render();schedule();};
$('flip').onclick=()=>{flipped=!flipped;render();};
$('hint').onclick=()=>compute('hint');
$('pass').onclick=()=>{if(game?.canPass&&!phase&&!status(current()).over&&(!ai()||current().turn===human))play('pass');};
for(const option of modeOptions)option.onchange=()=>{if(option.checked&&mode!==option.value){cancel();mode=option.value;selected=-1;message='';hint=null;render();schedule();}};
$('color').onchange=()=>{cancel();human=Number($('color').value);selected=-1;hint=null;render();schedule();};
$('level').onchange=()=>{cancel();render();schedule();};$('show').onchange=render;$('facing').onchange=render;
$('sound').onchange=()=>{audio.setEnabled($('sound').checked);if($('sound').checked){audio.unlock();audio.play('select');}store();};
$('settings').onclick=()=>$('settings-dialog').showModal();
$('close-settings').onclick=()=>$('settings-dialog').close();
$('open-record').onclick=()=>setRecordVisible(recordSection.hidden);
changeGame(readRoute());
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
