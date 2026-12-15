import {gameNames,loadGame} from './game-list.js';
import {createGrid} from './grid.js';
import {undoHistory,openSearch} from './match.js';
import {BoardSound} from './stone-sound.js';

const id=document.documentElement.dataset.game;
const $=id=>document.getElementById(id);
const container=$('app');
const side=color=>color===1?'黑棋':'白棋';
const read=key=>{try{return JSON.parse(localStorage.getItem(key))??{};}catch{return {};}};
const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
const files='ABCDEFGHJKLMNOPQRSTUVWXYZ';

function mount(game){
  const key='chess.match.'+id+'.v1', saved=read(key);
  let mode=saved.mode==='local'?'local':'ai', human=saved.human===-1?-1:1;
  let level=[1,2,3].includes(saved.level)?saved.level:2, hints=saved.hints??id==='reversi';
  const audio=new BoardSound(saved.sound!==false);
  const grid=createGrid(game.size);
  let history=[game.initial()], job=null, timer=null, epoch=0, busy=false, message='';
  for(const move of Array.isArray(saved.moves)?saved.moves.slice(0,1000):[]){
    const next=game.apply(history.at(-1),move);
    if(!next)break;
    history.push(next);
  }
  const current=()=>history.at(-1);
  const aiTurn=()=>mode==='ai'&&!current().over&&current().turn!==human;
  const coord=move=>move==='pass'?'停一手':files[move%game.size]+(Math.floor(move/game.size)+1);
  const gameLinks=Object.entries(gameNames).map(([slug,name])=>`<a href="../${slug}/"${slug===id?' aria-current="page"':''}>${name}</a>`).join('');
  container.innerHTML=`
  <header class="game-header"><h1>${game.title}</h1><div class="tools">
   <details class="game-switch"><summary>棋类</summary><nav aria-label="切换棋类"><a href="../../">中国象棋</a>${gameLinks}</nav></details>
   <button id="settings-button" aria-haspopup="dialog">设置</button>
  </div></header>
  <section class="match" aria-label="${game.title}对局">
   <div class="players"><span id="black"></span><span id="white"></span></div>
   <div class="board-panel">
    <div class="turn-row"><strong id="turn" role="status"></strong><span id="ply"></span></div>
    <div id="board" class="board ${game.surface}" aria-label="${game.size} 行 ${game.size} 列棋盘" role="group"></div>
   </div>
   <div class="below">
    <div class="status" id="detail" aria-live="polite"></div>
    <div class="actions" aria-label="对局操作">
     ${game.canPass?'<button id="pass">停一手</button>':''}<button id="undo">悔棋</button><button id="record-button" aria-haspopup="dialog">棋谱</button><button id="new" class="primary">新局</button>
    </div>
   </div>
  </section>
  <dialog id="settings" aria-labelledby="settings-title">
   <form method="dialog" class="dialog-head"><h2 id="settings-title">对局设置</h2><button aria-label="关闭设置">完成</button></form>
   <label>模式<select id="mode"><option value="ai">人机对弈</option><option value="local">双人同屏</option></select></label>
   <label class="ai-setting">执棋<select id="color"><option value="1">黑棋 · 先行</option><option value="-1">白棋 · 后行</option></select></label>
   <label class="ai-setting">难度<select id="level"><option value="1">入门</option><option value="2">普通</option><option value="3">挑战</option></select></label>
   <label>合法落点提示<input id="hints" type="checkbox"></label>
   <label>棋子音效<input id="sounds" type="checkbox"></label>
   <p id="rules"></p>
  </dialog>
  <dialog id="record" aria-labelledby="record-title"><form method="dialog" class="dialog-head"><h2 id="record-title">棋谱</h2><button aria-label="关闭棋谱">完成</button></form><p id="record-empty">还没有走棋记录</p><ol id="record-list"></ol></dialog>`;
  $('rules').textContent=game.help;
  $('mode').value=mode;$('color').value=String(human);$('level').value=String(level);$('hints').checked=hints;$('sounds').checked=audio.enabled;
  const board=$('board');
  board.style.setProperty('--size',game.size);
  const starPoints = game.size===9?[2,4,6]:[3,7,11];
  const cells=Array.from({length:grid.length},(_,i)=>{
    const cell=document.createElement('button');
    const row=Math.floor(i/game.size),col=i%game.size;
    cell.type='button';cell.className='point';cell.tabIndex=i===0?0:-1;
    cell.classList.toggle('top',row===0);cell.classList.toggle('bottom',row===game.size-1);
    cell.classList.toggle('left',col===0);cell.classList.toggle('right',col===game.size-1);
    cell.classList.toggle('star',game.surface==='intersection'&&starPoints.includes(row)&&starPoints.includes(col));
    const piece=document.createElement('span');piece.className='piece';piece.setAttribute('aria-hidden','true');cell.append(piece);
    cell.addEventListener('click',()=>{if(!aiTurn()&&!busy){audio.unlock();move(i);}});
    cell.addEventListener('keydown',e=>{
      const offset={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];
      if(!offset)return;e.preventDefault();
      const j=grid.step(i,...offset);
      if(j!==-1){cell.tabIndex=-1;cells[j].tabIndex=0;cells[j].focus();}
    });
    board.append(cell);return cell;
  });
  function persist(){
    save(key,{mode,human,level,hints,sound:audio.enabled,moves:history.slice(1).map(s=>s.last)});
  }
  function render(){
    const state=current(), legal=hints&&!state.over&&!aiTurn()?new Set(game.legal(state)):new Set();
    let black=0,white=0;
    cells.forEach((cell,i)=>{
      const v=state.board[i];if(v===1)black++;else if(v===-1)white++;
      cell.dataset.piece=String(v);
      cell.classList.toggle('last',i===state.last);
      cell.classList.toggle('legal',legal.has(i));
      cell.setAttribute('aria-disabled',String(!!v||state.over||aiTurn()||busy));
      cell.setAttribute('aria-label',coord(i)+(v?`，${side(v)}`:legal.has(i)?'，可落子':'，空位'));
    });
    for(const [el,n,color] of [[$('black'),black,1],[$('white'),white,-1]]){
      const owner=mode==='ai'?(human===color?' · 你':' · 电脑'):'';
      el.textContent=`${side(color)}${owner}　${n}`;
      el.classList.toggle('active',!state.over&&state.turn===color);
    }
    $('turn').textContent=state.over?(state.winner?`${side(state.winner)}获胜`:'平局'):`${side(state.turn)}回合${busy?' · 思考中':''}`;
    $('ply').textContent=state.over?`共 ${history.length-1} 手`:`第 ${history.length} 手`;
    $('detail').textContent=message||state.detail||(state.last===null?'黑棋先行':`上一手：${coord(state.last)}`);
    $('undo').disabled=history.length<=1;
    if(game.canPass)$('pass').disabled=state.over||aiTurn()||busy;
    for(const el of document.querySelectorAll('.ai-setting'))el.hidden=mode!=='ai';
    persist();
  }
  function cancel(){
    epoch++;job?.terminate();job=null;clearTimeout(timer);timer=null;busy=false;
  }
  function schedule(){
    if(!aiTurn())return;
    const token=epoch, state=current(), started=performance.now();
    busy=true;render();
    const fail=()=>{
      if(epoch!==token)return;
      cancel();mode='local';$('mode').value=mode;message='电脑暂不可用，已切换到双人对弈。';render();
    };
    try{
      job=openSearch(new URL('./stone-worker.js',import.meta.url),{id,state,level},result=>{
        if(token!==epoch||state!==current())return;
        job=null;
        if(result.error||result.move===null){fail();return;}
        timer=setTimeout(()=>{
          if(token!==epoch||state!==current())return;
          if(!move(result.move))fail();
        },Math.max(0,520-(performance.now()-started)));
      },fail);
    }catch{fail();}
  }
  function move(position){
    const old=current(),next=game.apply(old,position);
    if(!next){message='此处不能落子';render();return false;}
    cancel();history.push(next);message='';
    const removed=old.board.reduce((n,v,i)=>n+(v!==0&&next.board[i]===0?1:0),0);
    audio.move(next.captures??removed,next.over);
    render();schedule();return true;
  }
  function reset(){
    audio.unlock();cancel();history=[game.initial()];message='';render();schedule();
  }
  $('settings-button').onclick=()=>{$('settings').showModal();};
  $('record-button').onclick=()=>{
    const list=$('record-list');list.replaceChildren();$('record-empty').hidden=history.length>1;
    history.slice(1).forEach((state,i)=>{
      const row=document.createElement('li');row.textContent=`${side(history[i].turn)} · ${coord(state.last)}`;
      list.append(row);
    });
    $('record').showModal();
  };
  $('new').onclick=()=>{if(history.length===1||confirm('开始新局？当前棋局将被清除。'))reset();};
  $('undo').onclick=()=>{cancel();history=undoHistory(history,mode==='ai'?human:null);message='';render();schedule();};
  if(game.canPass)$('pass').onclick=()=>{if(!aiTurn()&&!busy){audio.unlock();move('pass');}};
  $('mode').onchange=()=>{mode=$('mode').value;reset();};
  $('color').onchange=()=>{human=Number($('color').value);reset();};
  $('level').onchange=()=>{level=Number($('level').value);cancel();render();schedule();};
  $('hints').onchange=()=>{hints=$('hints').checked;render();};
  $('sounds').onchange=()=>{audio.setEnabled($('sounds').checked);persist();};
  render();schedule();
}

try{mount(await loadGame(id));}
catch(e){console.error(e);container.textContent='无法加载棋盘，请刷新后重试。';}
if('serviceWorker' in navigator)navigator.serviceWorker.register('../../sw.js',{updateViaCache:'none'}).catch(()=>{});
