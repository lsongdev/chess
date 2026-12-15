import { createGrid, DIRECTIONS } from '../../shared/grid.js';
export const BLACK = 1, WHITE = -1;
export const grid = createGrid(8);
const rays = Array.from({length:grid.length}, (_,i)=>DIRECTIONS.map(([dr,dc])=>grid.ray(i,dr,dc)));
export function initialBoard() {
  const board = Array(grid.length).fill(0);
  board[27] = board[36] = WHITE;
  board[28] = board[35] = BLACK;
  return board;
}
export function flips(board, index, player) {
  if (!grid.valid(index) || board[index]) return [];
  const captured = [];
  for (const ray of rays[index]) {
    let n = 0;
    while (n < ray.length && board[ray[n]] === -player) n++;
    if (n > 0 && n < ray.length && board[ray[n]] === player) {
      for (let j = 0; j < n; j++) captured.push(ray[j]);
    }
  }
  return captured;
}
function* movesWithCaptures(board, player) {
  for (let i = 0; i < grid.length; i++) if (!board[i]) {
    const captured = flips(board, i, player);
    if (captured.length) yield { index: i, captured };
  }
}
function hasMove(board, player) {
  for (const _ of movesWithCaptures(board, player)) return true;
  return false;
}
export function legalMoves(board, player) {
  return Array.from(movesWithCaptures(board, player), move => move.index);
}
function apply(board, index, player, captured) {
  const next = board.slice();
  next[index] = player;
  for (const i of captured) next[i] = player;
  return next;
}
export function playMove(board, index, player) {
  const captured = flips(board, index, player);
  return captured.length ? { board: apply(board, index, player, captured), captured } : null;
}
export function play(board, index, player) {
  return playMove(board, index, player)?.board ?? null;
}
export function counts(board) {
  let black = 0, white = 0, empty = 0;
  for (const piece of board) {
    if (piece === BLACK) black++;
    else if (piece === WHITE) white++;
    else if (piece === 0) empty++;
  }
  return { black, white, empty };
}
export function nextTurn(board, player) {
  if (hasMove(board, -player)) return { player: -player, passed: false, over: false };
  if (hasMove(board, player)) return { player, passed: true, over: false };
  return { player: -player, passed: false, over: true };
}
const weights = [120,-25,20,5,5,20,-25,120,-25,-45,-5,-5,-5,-5,-45,-25,20,-5,15,3,3,15,-5,20,5,-5,3,3,3,3,-5,5,5,-5,3,3,3,3,-5,5,20,-5,15,3,3,15,-5,20,-25,-45,-5,-5,-5,-5,-45,-25,120,-25,20,5,5,20,-25,120];
function search(board, player, depth, alpha, beta) {
  const moves = [...movesWithCaptures(board, player)];
  if (!moves.length) {
    if (!hasMove(board, -player)) {
      const difference = board.reduce((sum, p) => sum + p * player, 0);
      return difference === 0 ? 0 : Math.sign(difference) * 100000 + difference;
    }
    return -search(board, -player, depth, -beta, -alpha);
  }
  if (depth === 0) return board.reduce((sum, p, i) => sum + p * player * weights[i], 0) + 8 * (moves.length - legalMoves(board, -player).length);
  let best = -Infinity;
  moves.sort((a, b) => weights[b.index] - weights[a.index]);
  for (const move of moves) {
    best = Math.max(best, -search(apply(board, move.index, player, move.captured), -player, depth - 1, -beta, -alpha));
    alpha = Math.max(alpha, best);
    if (alpha >= beta) break;
  }
  return best;
}
export function chooseMove(board, player, depth = 3) {
  const moves = [...movesWithCaptures(board, player)];
  let best = -Infinity, choice = null;
  for (const move of moves) {
    const value = -search(apply(board, move.index, player, move.captured), -player, Math.max(0, depth - 1), -Infinity, Infinity);
    if (value > best) { best = value; choice = move.index; }
  }
  return choice;
}
