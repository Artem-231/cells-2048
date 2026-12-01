import { KEYS, SAVE_KEY } from './data.js';
import { createGrid, draw } from './view.js';
import { startGame, move, addTile, isOver } from './game.js';
import { animate } from './view.js';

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

function validGame(value) {
  return value && typeof value.id === 'string' && value.id.length > 0 &&
    Number.isSafeInteger(value.score) && value.score >= 0 && typeof value.saved === 'boolean' &&
    Array.isArray(value.board) && value.board.length === 4 &&
    value.board.every(row => Array.isArray(row) && row.length === 4 && row.every(number =>
      number === 0 || Number.isSafeInteger(number) && number >= 2 && Number.isInteger(Math.log2(number))
    )) && value.board.flat().some(Boolean);
}

function validRecords(value) {
  return Array.isArray(value) && value.length <= 10 && value.every(record =>
    record && typeof record.id === 'string' && typeof record.name === 'string' &&
    record.name.trim().length > 0 && record.name.length <= 24 &&
    Number.isSafeInteger(record.score) && record.score >= 0 &&
    typeof record.date === 'string' && Number.isFinite(Date.parse(record.date))
  ) && new Set(value.map(record => record.id)).size === value.length;
}

function save(nextGame = game, nextRecords = records) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, game: nextGame, previous, records: nextRecords }));
    storageError.textContent = '';
    return true;
  } catch (error) {
    console.warn('Не удалось сохранить игру', error);
    storageError.textContent = 'Браузер не сохранил изменения. Можно играть, но после закрытия страницы они могут потеряться.';
    return false;
  }
}

try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw !== null) {
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !validGame(data.game) ||
      !(data.previous === null || validGame(data.previous) && data.previous.id === data.game.id) ||
      !validRecords(data.records)) throw new Error('Неверный формат сохранения');
    game = data.game;
    previous = data.previous;
    records = data.records.sort((a, b) => b.score - a.score || a.date.localeCompare(b.date));
  } else {
    save();
  }
} catch (error) {
  console.warn('Не удалось прочитать игру', error);
  storageError.textContent = 'Не удалось открыть сохранение. Начата новая игра; следующий ход попробует сохранить её.';
}

function refresh(merged = []) {
  draw(game.board, merged);
  score.textContent = game.score;
  restart.disabled = busy;
  const over = isOver(game.board);
  status.textContent = over ? 'Игра окончена.' : 'Используй стрелки клавиатуры.';
  undo.disabled = true;
  undo.disabled = !previous || over || busy;
  controls.hidden = over || recordsDialog.open;
  controls.querySelectorAll('button').forEach(button => { button.disabled = busy; });
  status.textContent = over ? 'Игра окончена.' : 'Следующий ход — за тобой.';
  if (over) {
    document.querySelector('#final-score').textContent = game.score;
    document.querySelector('#record-form').hidden = game.saved;
    document.querySelector('#saved-message').textContent = game.saved ? 'Ваш рекорд сохранён.' : 'Можно записать результат в таблицу.';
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
  save();
  busy = true;
  restart.disabled = true;
  undo.disabled = true;
  document.querySelector('#show-records').disabled = true;
  await animate(result.paths);
  busy = false;
  document.querySelector('#show-records').disabled = false;
  refresh(result.merged);
}

function reset() {
  if (busy) return;
  game = startGame();
  previous = null;
  finish.close();
  document.querySelector('#record-form').reset();
  document.querySelector('#record-error').textContent = '';
  save();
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

undo.addEventListener('click', () => {
  if (!previous || busy || isOver(game.board)) return;
  game = previous;
  previous = null;
  save();
  refresh();
  status.textContent = 'Последний ход отменён.';
});

const showRecords = document.querySelector('#show-records');
showRecords.disabled = false;
document.querySelector('#finish-records').disabled = false;

function openRecords() {
  if (busy) return;
  finish.close();
  const body = document.querySelector('#records-body');
  body.replaceChildren();
  records.forEach(record => {
    const row = document.createElement('tr');
    [record.name, record.score, new Date(record.date).toLocaleDateString('ru-RU')].forEach(value => {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    });
    body.append(row);
  });
  document.querySelector('#no-records').hidden = records.length > 0;
  document.querySelector('#records-table').hidden = records.length === 0;
  controls.hidden = true;
  recordsDialog.showModal();
}

showRecords.addEventListener('click', openRecords);
document.querySelector('#finish-records').addEventListener('click', openRecords);
document.querySelector('#close-records').addEventListener('click', () => recordsDialog.close());
recordsDialog.addEventListener('close', () => refresh());

document.querySelector('#record-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!isOver(game.board) || game.saved) return;
  const input = document.querySelector('#player');
  const name = input.value.trim();
  const error = document.querySelector('#record-error');
  if (!name || name.length > 24) {
    error.textContent = 'Введи имя от 1 до 24 символов, не только пробелы.';
    input.focus();
    return;
  }
  const record = { id: game.id, name, score: game.score, date: new Date().toISOString() };
  const nextRecords = [...records.filter(item => item.id !== game.id), record]
    .sort((a, b) => b.score - a.score || a.date.localeCompare(b.date)).slice(0, 10);
  const nextGame = { ...game, saved: true };
  if (!save(nextGame, nextRecords)) {
    error.textContent = 'Результат не сохранён. Разреши хранение данных в браузере и попробуй снова.';
    return;
  }
  records = nextRecords;
  game = nextGame;
  error.textContent = '';
  refresh();
  document.querySelector('#play-again').focus();
});

controls.querySelectorAll('button').forEach(button => {
  button.addEventListener('click', () => play(button.dataset.direction));
});

refresh();
