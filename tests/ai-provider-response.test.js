import test from 'node:test';
import assert from 'node:assert/strict';
import { getGeminiFallbackModels, selectGeminiModels } from '../lib/ai/gemini-models.js';
import { extractModelText } from '../lib/ai.js';

test('Gemini fallback uses current Flash models and respects retry cap', () => {
  const models = getGeminiFallbackModels('gemini-2.5-flash', 2);
  assert.deepEqual(models, ['gemini-3.5-flash-lite', 'gemini-3.8-flash']);
  assert.equal(models.length, 2);
});

test('Gemini model discovery only selects generateContent Flash models', () => {
  const records = [
    { name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.1-pro-preview', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.8-flash-image', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['embedContent'] },
  ];
  assert.deepEqual(selectGeminiModels(records, 'gemini-3.8-flash', 2), [
    'gemini-3.8-flash',
    'gemini-3.5-flash-lite',
  ]);
});

test('provider response parser extracts Gemini generateContent text', () => {
  const text = extractModelText({
    candidates: [{ content: { parts: [{ text: '4' }, { text: ' is the answer.' }] } }],
  });
  assert.equal(text, '4 is the answer.');
});

test('provider response parser extracts OpenAI-compatible chat text', () => {
  assert.equal(extractModelText({ choices: [{ message: { content: 'Hello from AI.' } }] }), 'Hello from AI.');
});

test('provider response parser rejects empty provider payloads', () => {
  assert.equal(extractModelText({ candidates: [{ content: { parts: [] } }] }), '');
});
