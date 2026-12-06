'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { submitInquiry } from './actions';

const messageLimit = 4000;

export default function InquiryForm({ categories }: { categories: readonly string[] }) {
  const [result, action, pending] = useActionState(submitInquiry, { sent: false, message: '' });
  const [fields, setFields] = useState({ name: '', email: '', category: categories[0] ?? '', message: '' });
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result.message) feedback.current?.focus();
  }, [result]);

  const edit = (key: keyof typeof fields, value: string) => setFields((current) => ({ ...current, [key]: value }));

  if (result.sent) return <div ref={feedback} tabIndex={-1} className="inquiry-feedback grid gap-3 rounded-lg bg-primary-fixed p-4 text-on-primary-fixed">
    <div className="flex items-center gap-2">
      <span className="material-symbols-outlined text-[22px]" aria-hidden="true">check_circle</span>
      <p role="status" className="font-semibold">{result.message}</p>
    </div>
    <p>Open WhatsApp, review the message, and tap Send to reach Saurab directly.</p>
    <a className="btn justify-self-start gap-2" href={result.whatsapp} target="_blank" rel="noreferrer">
      Send via WhatsApp<span className="material-symbols-outlined text-[18px]" aria-hidden="true">north_east</span>
    </a>
  </div>;

  return <form action={action} aria-busy={pending} className="grid gap-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="admin-label contact-field">Full name
        <input className="field" name="name" autoComplete="name" required minLength={2} maxLength={120}
          value={fields.name} onChange={(event) => edit('name', event.target.value)} />
      </label>
      <label className="admin-label contact-field">Email
        <input className="field" type="email" name="email" autoComplete="email" required maxLength={254}
          value={fields.email} onChange={(event) => edit('email', event.target.value)} />
      </label>
    </div>
    <label className="admin-label contact-field">Inquiry type
      <select name="category" className="field" value={fields.category} onChange={(event) => edit('category', event.target.value)}>
        {categories.map((category) => <option key={category}>{category}</option>)}
      </select>
    </label>
    <label className="admin-label contact-field">Message
      <textarea className="field" name="message" required minLength={10} maxLength={messageLimit} rows={5}
        value={fields.message} onChange={(event) => edit('message', event.target.value)} />
      <span className="justify-self-end text-xs tabular-nums text-on-surface-variant" aria-hidden="true">
        {fields.message.length.toLocaleString()} / {messageLimit.toLocaleString()}
      </span>
    </label>
    <div hidden><label>Homepage<input tabIndex={-1} name="homepage" autoComplete="off" /></label></div>
    {result.message && <div ref={feedback} tabIndex={-1} role="alert" className="inquiry-feedback rounded-lg bg-error-container p-3 text-on-error-container">{result.message}</div>}
    <button type="submit" className="btn justify-self-start gap-2" disabled={pending}>
      {pending && <span className="inquiry-spinner size-4 rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />}
      {pending ? 'Sending…' : 'Send inquiry'}
    </button>
  </form>;
}
