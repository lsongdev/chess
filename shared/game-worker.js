import {loadGame} from './game-list.js?v=20261216.2';
self.onmessage=async ({data:{id,state,level,history}})=>{
  try{const game=await loadGame(id);self.postMessage({move:game.choose(state,level,history)});}
  catch{self.postMessage({error:true});}
};
