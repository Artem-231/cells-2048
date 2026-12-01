import { SIZE, COLORS } from './data.js';

const layer = document.querySelector('#tiles');

export function createGrid() {
  const grid = document.querySelector('#grid');
  for (let i = 0; i < SIZE * SIZE; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    grid.append(cell);
  }
}

function position(tile, y, x) {
  tile.style.left = `calc(${x} * (100% + var(--gap)) / 4)`;
  tile.style.top = `calc(${y} * (100% + var(--gap)) / 4)`;
}

export function draw(board, merged = []) {
  layer.replaceChildren();
  board.forEach((row, y) => row.forEach((value, x) => {
    if (!value) return;
    const tile = document.createElement('div');
    tile.className = 'tile';
    tile.textContent = value;
    tile.dataset.cell = y * SIZE + x;
    tile.dataset.long = String(value >= 1024);
    tile.setAttribute('aria-label', `Строка ${y + 1}, столбец ${x + 1}: ${value}`);
    const power = Math.log2(value) - 1;
    tile.style.background = COLORS[power] || `hsl(${(power * 37) % 360} 40% 30%)`;
    tile.style.color = power < 5 ? '#1e3049' : '#fff';
    position(tile, y, x);
    if (merged.includes(y * SIZE + x)) tile.classList.add('merged');
    layer.append(tile);
  }));
}

export async function animate(paths) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  layer.classList.add('moving');
  layer.getBoundingClientRect();
  paths.forEach(path => {
    const tile = layer.querySelector(`[data-cell="${path.fromY * SIZE + path.fromX}"]`);
    if (tile) position(tile, path.y, path.x);
  });
  await new Promise(resolve => setTimeout(resolve, 180));
  layer.classList.remove('moving');
}
