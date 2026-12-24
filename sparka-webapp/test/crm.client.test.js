import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CrmError, createCrmClient } from '../src/server/integrations/zoho-crm/client.js';

// Scripted fetch: answers each call with the next reply and records the request.
function fakeFetch(replies) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, ...init, body: init.body && JSON.parse(init.body) });
    const { status = 200, json } = replies.shift();
    return { status, ok: status >= 200 && status < 300, json: async () => json };
  };
  return { calls, fetchImpl };
}

// Hands out a new token each time a fresh one is asked for.
function fakeAuth() {
  const asked = [];
  let n = 0;
  const getAuth = async (_headers, { fresh }) => {
    asked.push(fresh);
    if (fresh || n === 0) n++;
    return { Authorization: `Zoho-oauthtoken t${n}` };
  };
  return { asked, getAuth };
}

test('an expired token (401) is refreshed once and the call retried', async () => {
  const { calls, fetchImpl } = fakeFetch([{ status: 401, json: { code: 'INVALID_TOKEN' } }, { json: { data: [] } }]);
  const auth = fakeAuth();
  const crm = createCrmClient({}, { fetchImpl, getAuth: auth.getAuth });
  await crm.coql('SELECT id FROM Products WHERE id is not null');
  assert.deepEqual(auth.asked, [false, true]);
  assert.equal(calls[0].headers.Authorization, 'Zoho-oauthtoken t1');
  assert.equal(calls[1].headers.Authorization, 'Zoho-oauthtoken t2');
});

test('a CRM error throws a CrmError with the status', async () => {
  const { fetchImpl } = fakeFetch([{ status: 400, json: { code: 'SYNTAX_ERROR' } }]);
  const crm = createCrmClient({}, { fetchImpl, getAuth: fakeAuth().getAuth });
  await assert.rejects(crm.coql('bad'), (err) => err instanceof CrmError && err.status === 400);
});

test('coql returns rows, and [] when the CRM answers 204 (no matches)', async () => {
  const { calls, fetchImpl } = fakeFetch([{ json: { data: [{ id: '1' }] } }, { status: 204 }]);
  const crm = createCrmClient({}, { fetchImpl, getAuth: fakeAuth().getAuth });
  assert.deepEqual(await crm.coql('SELECT id FROM Products WHERE id is not null'), [{ id: '1' }]);
  assert.deepEqual(await crm.coql('SELECT id FROM Products WHERE id is not null'), []);
  assert.equal(calls[0].url, 'https://www.zohoapis.com/crm/v8/coql');
  assert.deepEqual(calls[0].body, { select_query: 'SELECT id FROM Products WHERE id is not null' });
});
