import { KEYS, SAVE_KEY } from './data.js';
import { createGrid, draw } from './view.js';
import { startGame, move, addTile, isOver } from './game.js';

createGrid();

const score = document.querySelector('#score');
const status = document.querySelector('#status');
const restart = document.querySelector('#restart');
const undo = document.querySelector('#undo');
const finish = document.querySelector('#finish');
const recordsDialog = document.querySelector('#records');
const controls = document.querySelector('#mobile-controls');
const storageError = document.querySelector('#storage-error');
let game = startGame();
let previous = null;
let records = [];
let busy = false;


function refresh(merged = []) {
  draw(game.board, merged);
  score.textContent = game.score;
  restart.disabled = busy;
  const over = isOver(game.board);
  status.textContent = over ? 'Игра окончена.' : 'Используй стрелки клавиатуры.';
  undo.disabled = true;
  if (over) {
    document.querySelector('#final-score').textContent = game.score;
    if (!finish.open && !recordsDialog.open) finish.showModal();
  }
}

async function play(direction) {
  if (busy || finish.open || recordsDialog.open || isOver(game.board)) return;
  const result = move(game.board, direction);
  if (!result.changed) return;
  previous = structuredClone(game);
  game.board = addTile(result.board);
  game.score += result.points;
  busy = true;
  restart.disabled = true;
  undo.disabled = true;
  document.querySelector('#show-records').disabled = true;
  busy = false;
  refresh(result.merged);
}

function reset() {
  if (busy) return;
  game = startGame();
  previous = null;
  finish.close();
  document.querySelector('#record-form').reset();
  document.querySelector('#record-error').textContent = '';
  refresh();
  restart.focus();
}

restart.addEventListener('click', reset);
document.querySelector('#play-again').addEventListener('click', reset);
finish.addEventListener('cancel', event => event.preventDefault());
document.addEventListener('keydown', event => {
  if (!KEYS[event.key] || event.altKey || event.ctrlKey || event.metaKey ||
    event.target.closest('input, textarea, select, [contenteditable="true"]') || finish.open || recordsDialog.open) return;
  event.preventDefault();
  play(KEYS[event.key]);
});




refresh();
