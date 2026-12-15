import {initialBoard,legalMoves,playMove,nextTurn,counts,chooseMove} from './engine.js';

export const game={
  id:'reversi',title:'黑白棋',size:8,surface:'cell',canPass:false,
  help:'黑棋先行。每手须在横、竖或斜线上夹翻至少一枚对方棋子。无处落子时自动跳过。双方都不能下时，棋子多的一方获胜。',
  initial:()=>({board:initialBoard(),turn:1,last:null,over:false,winner:null}),
  legal:state=>state.over?[]:legalMoves(state.board,state.turn),
  apply(state,move){
    if(state.over)return null;
    const played=playMove(state.board,move,state.turn);
    if(!played)return null;
    const next=nextTurn(played.board,state.turn);
    const {black,white}=counts(played.board);
    return {board:played.board,turn:next.player,last:move,over:next.over,
      winner:next.over?Math.sign(black-white):null,
      captures:played.captured.length,
      detail:next.over?`终局比分 ${black} : ${white}`:next.passed?`${state.turn===1?'白棋':'黑棋'}无处落子，自动跳过`:`翻转了 ${played.captured.length} 枚棋子`};
  },
  choose:(state,level)=>state.over?null:chooseMove(state.board,state.turn,[1,3,4][level-1]??3)
};
