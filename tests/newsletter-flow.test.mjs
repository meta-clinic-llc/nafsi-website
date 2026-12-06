// Exercise the real Next route against an isolated, temporary SQLite database.
// These calls construct Requests locally; they never send an HTTP request.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { POST } from '../app/wp-admin/admin-ajax.php/route.js';

const nonceAction = 'forminator_get_nonce';
const submitAction = 'forminator_submit_form_custom-forms';
const makeRequest = (fields, { cookie, origin = 'http://localhost:43177' } = {}) => {
  const headers = { origin };
  if (cookie) headers.cookie = cookie;
  return new Request('http://localhost:43177/wp-admin/admin-ajax.php', { method: 'POST', headers, body: new URLSearchParams(fields) });
};

test('newsletter validates form, nonce and email; stores once per form without contacting a service', async () => {
  const before = process.cwd();
  const temp = await mkdtemp(join(tmpdir(), 'nafsi-signup-test-'));
  process.chdir(temp);
  try {
    const crossOrigin = await POST(makeRequest({ action: nonceAction, form_id: '1584' }, { origin: 'https://other.example' }));
    assert.equal(crossOrigin.status, 403);
    assert.equal((await POST(makeRequest({ action: nonceAction, form_id: 'unknown' }))).status, 404);

    const nonceResponse = await POST(makeRequest({ action: nonceAction, form_id: '1584' }));
    assert.equal(nonceResponse.status, 200);
    const nonce = (await nonceResponse.json()).data;
    const cookie = nonceResponse.headers.get('set-cookie').split(';')[0];
    assert.match(nonce, /^[0-9a-f]{32}$/);
    assert.match(nonceResponse.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
    const fields = { action: submitAction, form_id: '1584', forminator_nonce: nonce };
    assert.equal((await POST(makeRequest({ ...fields, 'email-1': 'person@example.invalid' }))).status, 403, 'cookie required');
    assert.equal((await POST(makeRequest({ ...fields, forminator_nonce: '0'.repeat(32), 'email-1': 'person@example.invalid' }, { cookie }))).status, 403, 'mismatched nonce rejected');
    const invalid = await (await POST(makeRequest({ ...fields, 'email-1': 'not-an-email' }, { cookie }))).json();
    assert.equal(invalid.success, false);
    assert.equal(invalid.data.errors[0]['email-1'], 'Please enter a valid email address.');
    for (const malformed of ['person@.example.com', 'person@example..com', 'person@example.com.', 'person@-example.com', 'person@example-.com']) {
      const result = await (await POST(makeRequest({ ...fields, 'email-1': malformed }, { cookie }))).json();
      assert.equal(result.success, false, `${malformed} is not a valid email address`);
    }

    const first = await (await POST(makeRequest({ ...fields, 'email-1': ' Fictional@Example.invalid ' }, { cookie }))).json();
    assert.equal(first.success, true);
    assert.equal(first.data.behavior, 'behaviour-thankyou');
    const again = await (await POST(makeRequest({ ...fields, 'email-1': 'fictional@example.invalid' }, { cookie }))).json();
    assert.equal(again.success, true);
    const concurrent = await Promise.all(Array.from({ length: 5 }, () => POST(makeRequest({ ...fields, 'email-1': 'fictional@example.invalid' }, { cookie }))));
    for (const response of concurrent) assert.equal((await response.json()).success, true);
    const db = new DatabaseSync(join(temp, '.migration/newsletter.sqlite'), { readOnly: true });
    try {
      const rows = db.prepare('SELECT form_id, email FROM subscriptions').all();
      assert.equal(rows.length, 1, 'repeat addresses are not stored twice within one form');
      assert.equal(rows[0].form_id, '1584');
      assert.equal(rows[0].email, 'Fictional@Example.invalid');
    } finally { db.close(); }

    const arabicNonceResponse = await POST(makeRequest({ action: nonceAction, form_id: '2425' }));
    const arabicNonce = (await arabicNonceResponse.json()).data;
    const arabicCookie = arabicNonceResponse.headers.get('set-cookie').split(';')[0];
    const arabicFields = { action: submitAction, form_id: '2425', forminator_nonce: arabicNonce };
    const arabicInvalid = await (await POST(makeRequest({ ...arabicFields, 'email-1': 'person@example..com' }, { cookie: arabicCookie }))).json();
    assert.equal(arabicInvalid.success, false);
    assert.equal(arabicInvalid.data.errors[0]['email-1'], 'يرجى إدخال عنوان بريد إلكتروني صالح.');
    const arabicSuccess = await (await POST(makeRequest({ ...arabicFields, 'email-1': 'fictional@example.invalid' }, { cookie: arabicCookie }))).json();
    assert.equal(arabicSuccess.success, true);
    const saved = new DatabaseSync(join(temp, '.migration/newsletter.sqlite'), { readOnly: true });
    try { assert.equal(saved.prepare('SELECT COUNT(*) AS n FROM subscriptions').get().n, 2, 'forms retain independent subscriptions'); }
    finally { saved.close(); }
    const international = await (await POST(makeRequest({ ...arabicFields, 'email-1': 'fictional+test@مثال.إختبار' }, { cookie: arabicCookie }))).json();
    assert.equal(international.success, true, 'valid internationalized domains and plus addresses remain accepted');

    const overLimit = makeRequest({ ...fields, 'email-1': 'a'.repeat(8200) }, { cookie });
    assert.equal((await POST(overLimit)).status, 413);
  } finally {
    process.chdir(before);
    await rm(temp, { recursive: true, force: true });
  }
});
