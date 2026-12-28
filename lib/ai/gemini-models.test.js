import test from 'node:test';
import assert from 'node:assert/strict';
import { getGeminiFallbackModels, selectGeminiModels } from './gemini-models.js';

const model = (name, methods = ['generateContent']) => ({
  name: `models/${name}`,
  supportedGenerationMethods: methods,
});

test('prefers current free-first Flash-Lite model and ignores retired Gemini 2.x IDs', () => {
  const result = selectGeminiModels([
    model('gemini-2.5-flash'),
    model('gemini-2.0-flash'),
    model('gemini-3.8-flash'),
    model('gemini-3.5-flash-lite'),
  ], 'models/gemini-2.5-flash');
  assert.deepEqual(result, ['gemini-3.5-flash-lite', 'gemini-3.8-flash']);
});

test('prefers a configured current model only when it is advertised', () => {
  const result = selectGeminiModels([
    model('gemini-3.5-flash-lite'),
    model('gemini-3.8-flash'),
  ], 'models/gemini-3.8-flash');
  assert.deepEqual(result, ['gemini-3.8-flash', 'gemini-3.5-flash-lite']);
});

test('excludes non-generation, non-Flash, retired and unrelated model variants', () => {
  const result = selectGeminiModels([
    model('gemini-3.8-pro'),
    model('gemini-3.5-flash-lite', ['embedContent']),
    model('gemini-3.8-flash-image'),
    model('gemini-2.5-flash'),
    model('gemini-3.8-flash'),
  ]);
  assert.deepEqual(result, ['gemini-3.8-flash']);
});

test('returns no models when provider advertises no eligible current Flash model', () => {
  assert.deepEqual(selectGeminiModels([model('gemini-2.5-pro')]), []);
});

test('uses only current model IDs when model discovery is unavailable', () => {
  assert.deepEqual(getGeminiFallbackModels('gemini-2.5-flash'), [
    'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
  ]);
  assert.deepEqual(getGeminiFallbackModels('gemini-3.8-flash'), [
    'gemini-3.8-flash',
    'gemini-3.5-flash-lite',
  ]);
});

test('caps model attempts at five', () => {
  const models = Array.from({ length: 8 }, (_, index) => model(`gemini-${index + 3}.0-flash`));
  assert.equal(selectGeminiModels(models).length, 5);
});
