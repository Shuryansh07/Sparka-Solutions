import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WEBFORM_FIELDS, isWebformSuccess, toWebformBody } from '../src/server/integrations/zoho-crm/webform.js';

const TOKENS = { xnQsjsdp: 'a', xmIwtLD: 'b', returnUrl: 'https://example.com/' };

test('the webform body carries the form tokens, the fixed inputs and the mapped fields', () => {
  const body = toWebformBody(
    { Last_Name: 'Lee', Lead_Source: 'Website', Vehicle_Types: ['Trailers', 'Heavy-duty trucks'], Research_Ready: true },
    TOKENS
  );
  assert.equal(body.get('xnQsjsdp'), 'a');
  assert.equal(body.get('xmIwtLD'), 'b');
  assert.equal(body.get('returnURL'), 'https://example.com/');
  assert.equal(body.get('actionType'), 'TGVhZHM=');
  assert.equal(body.get('Last Name'), 'Lee');
  assert.equal(body.get('Lead Source'), 'Website');
  assert.deepEqual(body.getAll(WEBFORM_FIELDS.Vehicle_Types), ['Trailers', 'Heavy-duty trucks']);
  assert.equal(body.get(WEBFORM_FIELDS.Research_Ready), 'on');
});

test('empty, false and unknown fields are left out', () => {
  const body = toWebformBody({ Email: '', Marketing_Opt_In: false, Not_A_Field: 'x' }, TOKENS);
  assert.equal(body.has('Email'), false);
  assert.equal(body.has(WEBFORM_FIELDS.Marketing_Opt_In), false);
  assert.equal([...body.values()].includes('x'), false);
});

test('only Zoho\'s redirect page counts as a created Lead', () => {
  assert.equal(isWebformSuccess(200, '<body data-wf-action="redirect-self">'), true);
  assert.equal(isWebformSuccess(200, '<script>window.location.assign("x")</script>'), true);
  assert.equal(isWebformSuccess(200, '<body data-wf-action="captcha-hash-error">'), false);
  assert.equal(isWebformSuccess(302, ''), false);
  assert.equal(isWebformSuccess(500, '<body data-wf-action="redirect-self">'), false);
});
