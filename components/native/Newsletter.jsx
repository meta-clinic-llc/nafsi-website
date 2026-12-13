'use client';

import { useState } from 'react';

export default function Newsletter({ locale }) {
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);
  const ar = locale === 'ar';
  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    setPending(true);
    setStatus('');
    try {
      const nonceRequest = new FormData();
      nonceRequest.set('action', 'forminator_get_nonce');
      nonceRequest.set('form_id', ar ? '2425' : '1584');
      const nonceResponse = await fetch('/api/newsletter', { method: 'POST', body: nonceRequest });
      const nonce = await nonceResponse.json();
      if (!nonceResponse.ok || !nonce.success || typeof nonce.data !== 'string') throw new Error('Nonce unavailable');
      const data = new FormData(form);
      data.set('action', 'forminator_submit_form_custom-forms');
      data.set('form_id', ar ? '2425' : '1584');
      data.set('forminator_nonce', nonce.data);
      const response = await fetch('/api/newsletter', { method: 'POST', body: data });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error('Submission unavailable');
      setStatus(ar ? 'تم حفظ الطلب في النسخة التجريبية. ربط القائمة البريدية لم يكتمل بعد.' : 'Saved in this preview. Mailing-list delivery is not connected yet.');
      form.reset();
    } catch { setStatus(ar ? 'تعذّر إرسال الطلب. يرجى المحاولة لاحقاً.' : 'Unable to submit. Please try again later.'); }
    finally { setPending(false); }
  }
  return <><form className="nf-newsletter" method="post" action="/api/newsletter" onSubmit={submit}>
    <label className="nf-sr-only" htmlFor="nf-email">{ar ? 'البريد الإلكتروني' : 'Email address'}</label>
    <input id="nf-email" type="email" name="email-1" placeholder={ar ? 'بريدك الإلكتروني' : 'your@Email.com |'} required maxLength={254} autoComplete="email" />
    <button type="submit" disabled={pending}>{pending ? (ar ? 'جارٍ الإرسال…' : 'Submitting…') : ar ? 'اشترك الآن' : 'Sign up'}</button>
  </form><p className="nf-form-status" role="status">{status}</p></>;
}
