import test from 'node:test';
import assert from 'node:assert/strict';
import {undoHistory} from '../shared/match.js';
import {game} from '../games/reversi/game.js';
test('undo drops all consecutive computer replies after a forced pass',()=>{
  const history=[{turn:1},{turn:-1},{turn:-1},{turn:-1},{turn:1}];
  assert.deepEqual(undoHistory(history,1),[history[0]]);
  assert.deepEqual(undoHistory(history,null),history.slice(0,-1));
  assert.equal(history.length,5);
});
test('Reversi is playable through the common game adapter',()=>{
  const s=game.initial(),n=game.apply(s,19);
  assert.deepEqual(game.legal(s),[19,26,37,44]);
  assert.equal(n.board[27],1);
  assert.equal(s.board[27],-1);
  assert.equal(n.turn,-1);
  assert.equal(n.captures,1);
});
