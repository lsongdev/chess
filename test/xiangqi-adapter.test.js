import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../shared/xiangqi-adapter.js';
test('xiangqi adapter exposes the real board and validates moves',()=>{
  const start=game.initial();
  assert.equal(start.board.length,90);
  assert.deepEqual(game.piece(start,85),{name:'帥',color:1});
  assert.deepEqual(game.piece(start,4),{name:'將',color:-1});
  assert.equal(game.piece(start,40),null);
  assert.equal(game.side(1),'红方');
  assert.equal(game.apply(start,[4,13]),null);
  assert.equal(game.apply(start,['54',45]),null);
  assert.equal(game.notation(start,[54,45]),'兵九进一');
  assert.equal(game.apply(start,[54,45]).turn,-1);
  assert.equal(game.status(start).over,false);
});
test('xiangqi adapter AI returns a legal move',()=>{
  const start=game.initial();
  const move=game.choose(start,'1',[]);
  assert.ok(game.legal(start).some(m=>game.sameMove(m,move)));
});
