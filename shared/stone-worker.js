import {loadGame} from './game-list.js';
self.onmessage=async ({data:{id,state,level}})=>{
  try{const game=await loadGame(id);self.postMessage({move:game.choose(state,level)});}
  catch{self.postMessage({error:true});}
};
