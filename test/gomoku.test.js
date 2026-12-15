import test from 'node:test';
import assert from 'node:assert/strict';
import { game } from '../games/gomoku/game.js';

test('15×15 opening and immutable legal placement', () => {
  const before = game.initial();
  assert.equal(game.legal(before).length, 225);
  assert.equal(game.choose(before), 112);
  const after = game.apply(before, 112);
  assert.equal(after.board[112], 1);
  assert.equal(before.board[112], 0);
  assert.equal(after.turn, -1);
  for (const move of [112, -1, 225, 0.1, 'pass']) assert.equal(game.apply(after, move), null);
});

test('all axes and longer lines win without wrapping rows', () => {
  for (const step of [1, 15, 16, 14]) {
    const state = game.initial();
    for (const offset of [-2, -1, 1, 2, 3]) state.board[112 + step * offset] = 1;
    const result = game.apply(state, 112);
    assert.equal(result.winner, 1);
    assert.equal(result.over, true);
    assert.deepEqual(game.legal(result), []);
    assert.equal(game.choose(result), null);
  }
  const edge = game.initial();
  for (const move of [12, 13, 14, 16]) edge.board[move] = 1;
  assert.equal(game.apply(edge, 15).over, false);
});

test('AI prioritizes its own win, then blocks an opponent win', () => {
  const state = game.initial();
  for (const move of [63, 64, 65, 66]) state.board[move] = -1;
  state.board[62] = 1;
  assert.equal(game.choose(state), 67);
  for (const move of [45, 60, 75, 90]) state.board[move] = 1;
  assert.ok([30, 105].includes(game.choose(state)));
});

test('a full board without five finishes as a draw', () => {
  const state = game.initial();
  state.board = state.board.map((_, i) => (Math.floor(i / 15) + 2 * (i % 15)) % 4 < 2 ? 1 : -1);
  state.turn = state.board[224];
  state.board[224] = 0;
  const result = game.apply(state, 224);
  assert.equal(result.winner, 0);
  assert.equal(result.over, true);
});
