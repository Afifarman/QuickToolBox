import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeJarvisAction, fingerprintJarvisAction, signJarvisApproval, verifyJarvisApproval, parseJarvisActionCommand } from '../lib/jarvis-permissions.js';

const uuid = '123e4567-e89b-42d3-a456-426614174000';
const secret = 'test-secret-that-is-at-least-32-characters-long';

test('allows only an allow-listed internal tool route', () => {
  assert.equal(normalizeJarvisAction({type:'tool',target:'/student-tools',summary:'Open Student Tools'}).allowed, true);
  for (const target of ['https://evil.example','//evil.example','/admin','/../settings','javascript:alert(1)']) {
    assert.equal(normalizeJarvisAction({type:'tool',target,summary:'Open'}).allowed, false);
  }
});

test('allows narrowly scoped profile and saved-item updates only', () => {
  assert.equal(normalizeJarvisAction({type:'update',resource:'profile',recordId:'self',summary:'Update profile',changes:{displayName:'Arman'}}).allowed, true);
  assert.equal(normalizeJarvisAction({type:'update',resource:'profile',recordId:'self',summary:'Update profile',changes:{role:'admin'}}).allowed, false);
  assert.equal(normalizeJarvisAction({type:'update',resource:'history',recordId:uuid,summary:'Update history',changes:{title:'x'}}).allowed, false);
});

test('requires a valid record ID and disallows arbitrary delete resources', () => {
  assert.equal(normalizeJarvisAction({type:'delete',resource:'saved_item',recordId:uuid,summary:'Delete item'}).allowed, true);
  assert.equal(normalizeJarvisAction({type:'delete',resource:'users',recordId:uuid,summary:'Delete user'}).allowed, false);
  assert.equal(normalizeJarvisAction({type:'delete',resource:'favorite',recordId:'self',summary:'Delete'}).allowed, false);
});

test('rejects incomplete, unknown, and delete-with-changes actions', () => {
  assert.equal(normalizeJarvisAction({type:'run_shell',target:'rm -rf /',summary:'Run'}).allowed, false);
  assert.equal(normalizeJarvisAction({type:'update',resource:'profile',recordId:'self',summary:'Update'}).allowed, false);
  assert.equal(normalizeJarvisAction({type:'delete',resource:'favorite',recordId:uuid,summary:'Delete',changes:{x:1}}).allowed, false);
});

test('approval fingerprint binds every operation parameter', () => {
  const action={type:'update',resource:'profile',recordId:'self',summary:'Update profile',changes:{displayName:'A'}};
  assert.notEqual(fingerprintJarvisAction(action),fingerprintJarvisAction({...action,changes:{displayName:'B'}}));
});

test('signed approval ticket verifies, expires, and rejects tampering', () => {
  const now=Date.now(), payload={id:uuid,sub:uuid,fp:'abc',iat:now,exp:now+60_000};
  const token=signJarvisApproval(payload,secret);
  assert.equal(verifyJarvisApproval(token,secret,now+1).id,uuid);
  assert.equal(verifyJarvisApproval(token,secret,now+60_001),null);
  assert.equal(verifyJarvisApproval(token+'.tampered',secret,now+1),null);
  assert.equal(verifyJarvisApproval(token,'wrong-secret-that-is-at-least-32-characters',now+1),null);
});

test('parses explicit profile update and requires a record ID for delete', () => {
  assert.deepEqual(parseJarvisActionCommand('update profile {"displayName":"New"}').changes,{displayName:'New'});
  assert.match(parseJarvisActionCommand('delete saved item').error,/record ID/);
  assert.equal(parseJarvisActionCommand('delete saved item '+uuid).type,'delete');
});


test('does not offer deleted AI routes as approved JARVIS tools', () => {
  for (const target of ['/ai','/ai/local']) {
    assert.equal(normalizeJarvisAction({type:'tool',target,summary:'Open removed page'}).allowed, false);
  }
});

test('resolves the Vercel-prefixed server key without accepting public keys', async () => {
  const { getJarvisServiceRoleKey } = await import('../lib/jarvis-permissions.js');
  const valid = 'server-role-key-with-at-least-twenty-chars';
  assert.equal(getJarvisServiceRoleKey({SUPABASE_TEAL_PRISM_SUPABASE_SERVICE_ROLE_KEY:valid}), valid);
  assert.equal(getJarvisServiceRoleKey({SUPABASE_SERVICE_ROLE_KEY:valid,SUPABASE_TEAL_PRISM_SUPABASE_SERVICE_ROLE_KEY:'other-server-key-with-enough-length'}), valid);
  assert.equal(getJarvisServiceRoleKey({NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY:valid}), null);
  assert.equal(getJarvisServiceRoleKey({SUPABASE_TEAL_PRISM_SUPABASE_SERVICE_ROLE_KEY:'short'}), null);
});


test('permits only the implemented profile update executor', () => {
  assert.equal(normalizeJarvisAction({type:'update',resource:'profile',recordId:'self',summary:'Update profile',changes:{displayName:'New'}}).allowed,true);
  assert.equal(normalizeJarvisAction({type:'update',resource:'favorite',recordId:'tool_slug',summary:'Update favorite',changes:{label:'New'}}).allowed,false);
  assert.equal(normalizeJarvisAction({type:'update',resource:'saved_item',recordId:uuid,summary:'Update saved item',changes:{title:'New'}}).allowed,false);
});

test('supports exact slug IDs for browser-local favorite and history deletion', () => {
  assert.equal(normalizeJarvisAction({type:'delete',resource:'favorite',recordId:'unit-converter',summary:'Delete favorite'}).allowed,true);
  assert.equal(normalizeJarvisAction({type:'delete',resource:'history',recordId:'student-tools',summary:'Delete history'}).allowed,true);
  assert.equal(normalizeJarvisAction({type:'delete',resource:'favorite',recordId:'../../settings',summary:'Delete'}).allowed,false);
  assert.equal(parseJarvisActionCommand('delete favorite unit-converter').recordId,'unit-converter');
});
