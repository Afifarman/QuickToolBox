import test from 'node:test';
import assert from 'node:assert/strict';
import { createJarvisReminder, getDueJarvisReminders, normalizeJarvisMemory } from '../lib/jarvis2-local.js';

test('JARVIS memory keeps only valid recent user and assistant messages', () => {
  const input = Array.from({ length: 15 }, (_, i) => ({ id: String(i), role: i % 2 ? 'assistant' : 'user', content: 'message ' + i }));
  input.push({ role: 'system', content: 'must not persist' });
  const result = normalizeJarvisMemory(input);
  assert.equal(result.length, 12);
  assert.equal(result[0].id, '3');
  assert.equal(result.at(-1).content, 'message 14');
});

test('JARVIS memory rejects malformed data and bounds message length', () => {
  assert.deepEqual(normalizeJarvisMemory('not-an-array'), []);
  assert.equal(normalizeJarvisMemory([{ role: 'user', content: 'x'.repeat(5000) }])[0].content.length, 4000);
});

test('JARVIS reminder validates title and future date', () => {
  assert.equal(createJarvisReminder('', '2030-01-01T12:00'), null);
  assert.equal(createJarvisReminder('Past task', '2000-01-01T12:00'), null);
  const reminder = createJarvisReminder('Check site', '2035-01-01T12:00');
  assert.equal(reminder.title, 'Check site');
  assert.equal(reminder.done, false);
});

test('JARVIS due reminders include only unfinished reminders at or before now', () => {
  const reminders = [
    { id: 'a', dueAt: 100, done: false },
    { id: 'b', dueAt: 200, done: false },
    { id: 'c', dueAt: 50, done: true },
  ];
  assert.deepEqual(getDueJarvisReminders(reminders, 150).map(item => item.id), ['a']);
});
