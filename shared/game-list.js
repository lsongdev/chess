export const gameNames={xiangqi:'中国象棋',reversi:'黑白棋',gomoku:'五子棋',go:'围棋'};
const loaders={
  xiangqi:()=>import('./xiangqi-adapter.js'),
  reversi:()=>import('../games/reversi/game.js'),
  gomoku:()=>import('../games/gomoku/game.js'),
  go:()=>import('../games/go/game.js')
};
export async function loadGame(id){
  if(!Object.hasOwn(loaders,id))throw new Error('Unknown game');
  return (await loaders[id]()).game;
}
