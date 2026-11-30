import test from 'node:test';
import assert from 'node:assert/strict';
import { move, emptyBoard, addTile, isOver } from '../js/game.js';

test('повторное слияние из задания: четыре четвёрки', () => {
  const board = emptyBoard();
  board[0] = [4, 4, 4, 4];
  const result = move(board, 'left');
  assert.deepEqual(result.board[0], [16, 0, 0, 0]);
  assert.equal(result.points, 32);
  assert.deepEqual(board[0], [4, 4, 4, 4]);
});

test('две разные пары и сумма очков', () => {
  const board = emptyBoard();
  board[1] = [16, 16, 2, 2];
  assert.deepEqual(move(board, 'left').board[1], [32, 4, 0, 0]);
  assert.equal(move(board, 'right').points, 36);
});

test('слияние вверх и вниз', () => {
  const board = Array.from({ length: 4 }, () => [2, 0, 0, 0]);
  assert.deepEqual(move(board, 'up').board.map(row => row[0]), [8, 0, 0, 0]);
  assert.deepEqual(move(board, 'down').board.map(row => row[0]), [0, 0, 0, 8]);
  assert.equal(move(board, 'down').points, 16);
});

test('неизменившееся поле не считается ходом', () => {
  const board = emptyBoard();
  board[0][0] = 2;
  assert.equal(move(board, 'left').changed, false);
});

test('новое число не заменяет существующее', () => {
  const board = emptyBoard();
  board[0][0] = 128;
  const next = addTile(board, () => 0);
  assert.equal(next[0][0], 128);
  assert.equal(next[0][1], 2);
  assert.equal(board[0][1], 0);
});

test('поле проиграно только без свободных клеток и равных соседей', () => {
  const board = [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]];
  assert.equal(isOver(board), true);
  board[0][1] = 2;
  assert.equal(isOver(board), false);
  board[0][1] = 0;
  assert.equal(isOver(board), false);
});
