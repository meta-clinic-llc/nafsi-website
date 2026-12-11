'use client';

import { useEffect, useRef, useState } from 'react';

export default function Share({ locale }) {
  const [status, setStatus] = useState('');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    clearTimeout(timer.current);
    try { await navigator.clipboard.writeText(window.location.href); setStatus('copied'); }
    catch { setStatus('failed'); }
    timer.current = setTimeout(() => setStatus(''), 2000);
  }
  const ar = locale === 'ar';
  return <button className="nf-share" type="button" onClick={copy}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" /></svg><span role="status">{status === 'copied' ? (ar ? 'تم النسخ!' : 'Copied!') : status === 'failed' ? (ar ? 'تعذّر النسخ' : 'Unable to copy') : ar ? 'مشاركة' : 'share'}</span></button>;
}
