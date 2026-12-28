import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeJarvisAction, fingerprintJarvisAction, signJarvisApproval, verifyJarvisApproval, parseJarvisActionCommand } from '../lib/jarvis-permissions.js';
import { ensureJarvisLocalRecordIds, removeJarvisLocalRecord, JARVIS_LOCAL_STORAGE_KEYS } from '../lib/jarvis-local-records.js';
import { consumeJarvisApprovalTicket } from '../lib/jarvis-ticket-store.js';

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


test('lists saved items with stable UUIDs and removes only the requested saved record', () => {
  let sequence = 0;
  const rows = [{ title:'First' }, { title:'Second', id:uuid }];
  const identified = ensureJarvisLocalRecordIds('saved_item', rows, () => {
    sequence += 1;
    return '123e4567-e89b-42d3-a456-42661417400' + sequence;
  });
  assert.equal(identified.length, 2);
  assert.match(identified[0].id, /^[0-9a-f-]{36}$/i);
  assert.equal(identified[1].id, uuid);
  const removed = removeJarvisLocalRecord('saved_item', identified, uuid);
  assert.equal(removed.removed, true);
  assert.deepEqual(removed.records.map(item => item.title), ['First']);
  assert.equal(removeJarvisLocalRecord('saved_item', removed.records, uuid).removed, false);
});

test('lists history entries with stable IDs and deletes by exact ID', () => {
  const secondUuid = '123e4567-e89b-42d3-a456-426614174001';
  const rows = [{ slug:'student-tools', title:'Student Tools' }, { slug:'json-formatter', id:uuid }];
  const identified = ensureJarvisLocalRecordIds('history', rows, () => secondUuid);
  assert.deepEqual(identified.map(item => item.id), [secondUuid, uuid]);
  const removed = removeJarvisLocalRecord('history', identified, uuid);
  assert.equal(removed.removed, true);
  assert.equal(removed.records.length, 1);
  assert.equal(removed.records[0].slug, 'student-tools');
});

test('deletes an exact favorite slug and preserves unrelated favorites', () => {
  const rows = ['unit-converter', 'json-formatter', 'password-generator'];
  const removed = removeJarvisLocalRecord('favorite', rows, 'json-formatter');
  assert.deepEqual(removed, { removed:true, records:['unit-converter', 'password-generator'] });
  assert.equal(removeJarvisLocalRecord('favorite', removed.records, 'json-formatter').removed, false);
});

test('rejects unknown collections and malformed local record lists without deleting data', () => {
  const rows = [{ id:uuid }];
  assert.equal(removeJarvisLocalRecord('users', rows, uuid).removed, false);
  assert.deepEqual(ensureJarvisLocalRecordIds('history', null), []);
  assert.deepEqual(JARVIS_LOCAL_STORAGE_KEYS, {
    favorite:'qtb_favorites', saved_item:'qtb_saved', history:'qtb_history',
  });
});

test('approval ticket is bound to its subject and action fingerprint', () => {
  const now = Date.now();
  const payload = { id:uuid, sub:'user-a', fp:'action-a', iat:now, exp:now+60_000 };
  const token = signJarvisApproval(payload, secret);
  assert.equal(verifyJarvisApproval(token, secret, now+1).sub, 'user-a');
  assert.equal(verifyJarvisApproval(token, secret, now+1).fp, 'action-a');
  assert.equal(verifyJarvisApproval(token, secret, now+1).sub === 'user-b', false);
  assert.equal(verifyJarvisApproval(token, secret, now+1).fp === 'action-b', false);
});


test('approval ticket can be consumed only once, including concurrent replay attempts', async () => {
  let consumed = false;
  const now = new Date('2026-12-24T10:00:00.000Z');
  const fetchImpl = async (url, options) => {
    assert.equal(options.method, 'PATCH');
    const query = new URL(url).searchParams;
    assert.equal(query.get('id'), `eq.${uuid}`);
    assert.equal(query.get('user_id'), 'eq.user-a');
    assert.equal(query.get('consumed_at'), 'is.null');
    assert.equal(query.get('expires_at'), `gt.${now.toISOString()}`);
    if (consumed) return new Response('[]', { status:200 });
    consumed = true;
    return new Response(JSON.stringify([{ id:uuid }]), { status:200 });
  };
  const args = {
    id:uuid, userId:'user-a', headers:{ apikey:'test', Authorization:'Bearer test' },
    supabaseUrl:'https://example.supabase.co', fetchImpl, now,
  };
  const results = await Promise.all([
    consumeJarvisApprovalTicket(args),
    consumeJarvisApprovalTicket(args),
  ]);
  assert.equal(results.filter(Boolean).length, 1);
});

test('expired approval tickets are rejected by the database consume predicate', async () => {
  const now = new Date('2026-12-24T10:00:00.000Z');
  let requestedExpiry = '';
  const result = await consumeJarvisApprovalTicket({
    id:uuid, userId:'user-a', headers:{ apikey:'test' },
    supabaseUrl:'https://example.supabase.co', now,
    fetchImpl:async url => {
      requestedExpiry = new URL(url).searchParams.get('expires_at');
      return new Response('[]', { status:200 });
    },
  });
  assert.equal(result, false);
  assert.equal(requestedExpiry, `gt.${now.toISOString()}`);
});


test('repairs duplicate saved/history IDs and refuses ambiguous deletes', () => {
  const duplicateRows = [{ id:uuid, title:'A' }, { id:uuid, title:'B' }];
  let next = 0;
  const uniqueRows = ensureJarvisLocalRecordIds('saved_item', duplicateRows, () => {
    next += 1;
    return next === 1 ? '123e4567-e89b-42d3-a456-426614174001' : '123e4567-e89b-42d3-a456-426614174002';
  });
  assert.notEqual(uniqueRows[0].id, uniqueRows[1].id);
  assert.equal(removeJarvisLocalRecord('saved_item', duplicateRows, uuid).removed, false);
});

test('normalizes duplicate favorites and refuses ambiguous direct favorite deletion', () => {
  assert.deepEqual(ensureJarvisLocalRecordIds('favorite', ['unit-converter','unit-converter','json-formatter']), ['unit-converter','json-formatter']);
  assert.equal(removeJarvisLocalRecord('favorite', ['unit-converter','unit-converter'], 'unit-converter').removed, false);
});
