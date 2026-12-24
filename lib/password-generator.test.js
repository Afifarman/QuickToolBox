import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePassword } from './password-generator.js';

test('generates the requested length and includes every selected character type', () => {
  const password = generatePassword(16, { lower: true, upper: true, numbers: true, symbols: true });
  assert.equal(password.length, 16);
  assert.match(password, /[a-z]/);
  assert.match(password, /[A-Z]/);
  assert.match(password, /[0-9]/);
  assert.match(password, /[!@#$%^&*()\-_=+\[\]{};:,.<>?]/);
});

test('rejects generation when no character type is selected', () => {
  assert.throws(() => generatePassword(16, { lower: false, upper: false, numbers: false, symbols: false }), /Select at least one character type/);
});

test('rejects a length too short to include all selected types', () => {
  assert.throws(() => generatePassword(3, { lower: true, upper: true, numbers: true, symbols: true }), /Password length is too short/);
});

test('clamps the requested length to the supported range', () => {
  assert.equal(generatePassword(100, { lower: true }).length, 64);
  assert.equal(generatePassword(1, { lower: true }).length, 4);
});
