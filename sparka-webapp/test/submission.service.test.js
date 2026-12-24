import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

// CRM on, but every webform post goes to the fake adapter below, never to Zoho.
process.env.ZOHO_WEBFORM_XNQSJSDP = 'tokA';
process.env.ZOHO_WEBFORM_XMIWTLD = 'tokB';
const { default: axios } = await import('axios');
const { createSubmission } = await import('../src/server/modules/submissions/submission.service.js');
const { library } = await import('../src/server/modules/discovery/discovery.service.js');
const { HttpError } = await import('../src/server/core/http-error.js');
const { createChatTools } = await import('../src/server/modules/chat/chat.tools.js');

// Real Zoho answers: a created Lead redirects to returnURL; a rejected one gets an error action.
const OK_PAGE = '<html><body data-wf-action="redirect-self" data-wf-redirect-url="https://example.com/"><script src="/crm/javascript/CaptchaAlert.js"></script></body></html>';
const REJECTED_PAGE = '<html><body data-wf-action="captcha-hash-error"><script src="/crm/javascript/CaptchaAlert.js"></script></body></html>';

let posts;
let reply;
beforeEach(() => {
  posts = [];
  reply = { status: 200, data: OK_PAGE };
  axios.defaults.adapter = async (config) => {
    posts.push(new URLSearchParams(config.data));
    return { ...reply, headers: {}, config, statusText: '' };
  };
});

const CHAT = {
  route: 'chat',
  contact: { name: 'Pat Lee', email: 'pat@example.com', phone: '', company: 'Lee Fleet', consent: true },
  chat: { summary: 'Wants dash cams for 30 vans', skus: ['CAM-1'] },
};

test('createSubmission sends the lead to the webform and needs no data store', async () => {
  const s = await createSubmission(CHAT, library);
  assert.match(s.reference, /^SPK-[0-9A-F]{6}$/);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].get('Company'), 'Lee Fleet');
  assert.equal(posts[0].get('Last Name'), 'Lee');
  assert.equal(posts[0].get('Lead Source'), 'Website');
  assert.match(posts[0].get('Description'), new RegExp(s.reference));
  assert.equal(s.crm.status, 'synced');
  assert.ok(s.heard[0].includes('Chat Assistant'));
  assert.ok(s.heard.includes('Summary: Wants dash cams for 30 vans'));
  assert.ok(s.heard.includes('Products discussed: CAM-1'));
});

test('a rejected webform post fails the submission with a clear 424 (Slate replaces every 5xx body), not a false success', async () => {
  reply = { status: 200, data: REJECTED_PAGE };
  await assert.rejects(createSubmission(CHAT, library), (err) => {
    assert.ok(err instanceof HttpError);
    assert.equal(err.status, 424);
    assert.match(err.message, /couldn't send your request/i);
    return true;
  });
});

test('chat follow-up reports send_failed when the webform rejects the lead, without breaking the chat', async () => {
  reply = { status: 200, data: REJECTED_PAGE };
  const events = [];
  const tools = createChatTools({ crm: {}, emit: (e, d) => events.push([e, d]) });
  const out = JSON.parse(await tools.execute('request_follow_up', JSON.stringify({
    name: 'Pat Lee', email: 'pat@example.com', phone: null, company: 'Lee Fleet',
    summary: 'Wants dash cams', skus: [], consent: true,
  })));
  assert.deepEqual(out, { error: 'send_failed' });
  assert.equal(events.filter(([e]) => e === 'lead').length, 0);
});
