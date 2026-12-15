import test from 'node:test';
import assert from 'node:assert/strict';
import {game,score} from '../games/go/game.js';
test('capture, suicide and immutable placements',()=>{
  const s=game.initial();
  assert.equal(game.legal(s).length,81);
  s.board[0]=-1;s.board[1]=1;
  const next=game.apply(s,9);
  assert.equal(next.board[0],0);
  assert.equal(s.board[0],-1);
  assert.equal(game.apply(next,0),null);
});
test('positional superko rejects recapture while passes stay legal',()=>{
  const s=game.initial();
  s.board[11]=s.board[19]=s.board[21]=1;
  s.board[20]=s.board[28]=s.board[30]=s.board[38]=-1;
  s.seen=[s.board.map(v=>v+1).join('')];
  const ko=game.apply(s,29);
  assert.equal(ko.board[20],0);
  assert.equal(game.apply(ko,20),null);
  assert.equal(game.apply(ko,'pass').passes,1);
});
test('two passes finish with area scoring and komi',()=>{
  const s=game.initial(), end=game.apply(game.apply(s,'pass'),'pass');
  assert.equal(end.over,true);
  assert.equal(end.winner,-1);
  assert.equal(game.apply(end,0),null);
  const board=Array(81).fill(1);
  board[0]=0;board[80]=-1;
  assert.deepEqual(score(board),{black:80,white:8.5,winner:1});
});
test('beginner AI is deterministic and returns legal actions',()=>{
  let s=game.initial();
  for(let ply=0;ply<30&&!s.over;ply++) {
    const m=game.choose(s,2);
    assert.equal(game.choose(s,2),m);
    assert.ok(m==='pass'||game.legal(s).includes(m));
    s=game.apply(s,m);
  }
});
