import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyJarvisIntent, createJarvisPlan } from '../lib/jarvis-agent/planner.js';
import { getJarvisCapability, listJarvisCapabilities } from '../lib/jarvis-agent/tool-registry.js';
import { selectJarvisModelRoute } from '../lib/jarvis-agent/model-router.js';

test('planner classifies Bangla and English requests without executing them', () => {
  assert.equal(classifyJarvisIntent('QuickToolBox-এর visitor analytics check করো'), 'monitor');
  assert.equal(classifyJarvisIntent('Add a new PDF tool'), 'build');
  const plan = createJarvisPlan('Fix the broken converter');
  assert.equal(plan.execution, 'planning_only');
  assert.equal(plan.approvalRequired, true);
  assert.match(plan.steps[2], /approval/i);
});

test('empty requests produce no executable plan', () => {
  assert.deepEqual(createJarvisPlan(''), {
    intent: 'unknown', goal: '', steps: [], approvalRequired: false,
  });
});

test('catalog is metadata only and marks writes as approval gated', () => {
  const code = getJarvisCapability('quicktoolbox.code_change');
  assert.equal(code.access, 'write');
  assert.equal(code.approval, 'explicit_owner_approval');
  assert.equal(listJarvisCapabilities().some((item) => item.executor), false);
});

test('model router defaults to no provider and never silently selects paid gateway', () => {
  assert.deepEqual(selectJarvisModelRoute({}), {
    provider: null, available: false, reason: 'no_provider_opted_in',
  });
  assert.equal(selectJarvisModelRoute({ ENABLE_PAID_AI_FALLBACK: 'true' }).provider, null);
});

test('local provider requires an explicit valid endpoint', () => {
  assert.equal(selectJarvisModelRoute({ JARVIS_MODEL_PROVIDER: 'local' }).available, false);
  assert.equal(selectJarvisModelRoute({
    JARVIS_MODEL_PROVIDER: 'local',
    JARVIS_LOCAL_MODEL_URL: 'http://127.0.0.1:11434/api',
  }).provider, 'local');
  assert.equal(selectJarvisModelRoute({
    JARVIS_MODEL_PROVIDER: 'local',
    JARVIS_LOCAL_MODEL_URL: 'https://user:pass@example.com',
  }).reason, 'invalid_local_endpoint');
});

test('Gemini is selected only by explicit opt-in and configured key', () => {
  assert.equal(selectJarvisModelRoute({ GEMINI_API_KEY: 'x' }).provider, null);
  assert.equal(selectJarvisModelRoute({
    JARVIS_MODEL_PROVIDER: 'gemini', GEMINI_API_KEY: 'configured',
  }).provider, 'gemini');
});
