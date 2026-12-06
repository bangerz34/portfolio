'use client';

import { useActionState } from 'react';
import { submitInquiry } from './actions';

export default function InquiryForm({ categories }: { categories: readonly string[] }) {
  const [result, action, pending] = useActionState(submitInquiry, { sent: false, message: '' });
  if (result.sent) return <div className="grid gap-3 rounded-lg bg-primary-fixed p-4 text-on-primary-fixed">
    <p role="status">{result.message}</p>
    <p>Open WhatsApp, review the message, and tap Send to reach Saurab directly.</p>
    <a className="btn justify-self-start" href={result.whatsapp} target="_blank" rel="noreferrer">Send via WhatsApp</a>
  </div>;
  return <form action={action} className="grid gap-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="admin-label">Full name<input className="field" name="name" autoComplete="name" required minLength={2} maxLength={120} /></label>
      <label className="admin-label">Email<input className="field" type="email" name="email" autoComplete="email" required maxLength={254} /></label>
    </div>
    <label className="admin-label">Inquiry type<select name="category" className="field">{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
    <label className="admin-label">Message<textarea className="field" name="message" required minLength={10} maxLength={4000} rows={5} /></label>
    <div hidden><label>Homepage<input tabIndex={-1} name="homepage" autoComplete="off" /></label></div>
    {result.message && <p role="alert" className="text-error">{result.message}</p>}
    <button type="submit" className="btn justify-self-start" disabled={pending}>{pending ? 'Sending…' : 'Send inquiry'}</button>
  </form>;
}
