const size = 15;
const length = size * size;
const axes = [[0, 1], [1, 0], [1, 1], [1, -1]];
const center = (length - 1) / 2;

function initial() {
  return {board: Array(length).fill(0), turn: 1, last: null, over: false, winner: null};
}

function legal(state) {
  const moves = [];
  if (!state.over) for (let i = 0; i < length; i++) if (state.board[i] === 0) moves.push(i);
  return moves;
}

// The center cell may still be empty: evaluate the line as if a stone were placed there.
function lines(board, move, player) {
  const row = Math.floor(move / size), col = move % size;
  return axes.map(([dr, dc]) => {
    let count = 1, open = 0;
    for (const sign of [-1, 1]) {
      let r = row + dr * sign, c = col + dc * sign;
      while (r >= 0 && r < size && c >= 0 && c < size) {
        const stone = board[r * size + c];
        if (stone !== player) {
          if (stone === 0) open++;
          break;
        }
        count++;
        r += dr * sign; c += dc * sign;
      }
    }
    return [count, open];
  });
}

function apply(state, move) {
  if (state.over || !Number.isInteger(move) || move < 0 || move >= length || state.board[move] !== 0) return null;
  const {turn} = state;
  const board = state.board.slice();
  board[move] = turn;
  const win = lines(board, move, turn).some(([count]) => count >= 5);
  const over = win || !board.includes(0);
  return {board, turn: -turn, last: move, over, winner: win ? turn : over ? 0 : null};
}

const weights = [
  [0, 0, 0], [0, 1, 4], [0, 14, 52], [0, 95, 460], [0, 4200, 24000],
];
const score = spans => spans.reduce((sum, [count, open]) => sum + (count >= 5 ? 1000000 : weights[count][open]), 0);
const wins = spans => spans.some(([count]) => count >= 5);
function choose(state, level = 2) {
  const moves = legal(state);
  if (!moves.length) return null;
  if (state.board[center] === 0 && moves.length === length) return center;
  const {board, turn} = state;
  const attack = Number(level) === 1 ? 1.28 : 1.02;
  const defense = Number(level) >= 3 ? 1.16 : .96;
  let best = -Infinity, choice = moves[0], block = null, blockValue = -Infinity;
  for (const move of moves) {
    const own = lines(board, move, turn);
    if (wins(own)) return move;
    const opponent = lines(board, move, -turn);
    const value = score(own) * attack + score(opponent) * defense -
      (Math.abs(Math.floor(move / size) - 7) + Math.abs(move % size - 7)) * .1;
    if (wins(opponent) && value > blockValue) { block = move; blockValue = value; }
    if (value > best) { best = value; choice = move; }
  }
  return block ?? choice;
}
export const game = {
  id: 'gomoku', title: '五子棋', size, surface: 'intersection', canPass: false,
  initial, legal, apply, choose,
  help: '15×15 自由五子棋，黑棋先行。双方在交点轮流落子，横、竖或斜向连成至少五子即获胜；棋盘下满且无人连五则平局。不设禁手。',
};
