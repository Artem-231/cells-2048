import { SIZE } from './data.js';

export function emptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

export function addTile(board, random = Math.random) {
  const result = board.map(row => [...row]);
  const free = [];
  result.forEach((row, y) => row.forEach((value, x) => {
    if (value === 0) free.push([y, x]);
  }));
  if (free.length) {
    const [y, x] = free[Math.floor(random() * free.length)];
    result[y][x] = random() < 0.9 ? 2 : 4;
  }
  return result;
}

export function startGame() {
  return { board: addTile(addTile(emptyBoard())), score: 0, id: crypto.randomUUID(), saved: false };
}

function coordinates(direction, line, offset) {
  if (direction === 'left') return [line, offset];
  if (direction === 'right') return [line, SIZE - 1 - offset];
  if (direction === 'up') return [offset, line];
  return [SIZE - 1 - offset, line];
}

export function move(board, direction) {
  const next = emptyBoard();
  const paths = [];
  const merged = [];
  let points = 0;
  for (let line = 0; line < SIZE; line++) {
    let cells = [];
    for (let offset = 0; offset < SIZE; offset++) {
      const [y, x] = coordinates(direction, line, offset);
      if (board[y][x]) cells.push({ value: board[y][x], sources: [[y, x]] });
    }
    // По ТЗ новая плитка может объединиться ещё раз в рамках одного хода.
    let joined;
    do {
      joined = false;
      const compact = [];
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        if (cell.value === cells[i + 1]?.value) {
          const value = cell.value * 2;
          compact.push({ value, sources: [...cell.sources, ...cells[i + 1].sources] });
          points += value;
          joined = true;
          i++;
        } else {
          compact.push(cell);
        }
      }
      cells = compact;
    } while (joined);
    cells.forEach((cell, offset) => {
      const [y, x] = coordinates(direction, line, offset);
      next[y][x] = cell.value;
      if (cell.sources.length > 1) merged.push(y * SIZE + x);
      cell.sources.forEach(([fromY, fromX]) => paths.push({ fromY, fromX, y, x }));
    });
  }
  const changed = board.some((row, y) => row.some((value, x) => value !== next[y][x]));
  return { board: next, points, changed, paths, merged };
}

export function isOver(board) {
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (board[y][x] === 0) return false;
      if (x + 1 < SIZE && board[y][x] === board[y][x + 1]) return false;
      if (y + 1 < SIZE && board[y][x] === board[y + 1][x]) return false;
    }
  }
  return true;
}
