'use server';

import { createHmac } from 'node:crypto';
import { headers } from 'next/headers';
import { z } from 'zod';
import { inquiryCategories } from '@/lib/content';
import { inquiryDb } from '@/lib/supabase';
import { inquiryWhatsAppUrl } from '@/lib/whatsapp';

export type InquiryResult = { sent: boolean; message: string; whatsapp?: string };

const fields = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  category: z.enum(inquiryCategories),
  message: z.string().trim().min(10).max(4000),
});

export async function submitInquiry(_previous: InquiryResult, form: FormData): Promise<InquiryResult> {
  const values = fields.safeParse(Object.fromEntries(form));
  if (!values.success) return { sent: false, message: 'Enter a valid name and email, and a message of 10 to 4,000 characters.' };
  if (form.get('homepage')) return { sent: false, message: 'The inquiry could not be accepted.' };
  try {
    const requestHeaders = await headers();
    const address = requestHeaders.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const secret = process.env.CONTACT_RATE_LIMIT_SECRET;
    if (!secret || secret.length < 32) throw new Error('Contact rate limit secret is missing.');
    const fingerprint = createHmac('sha256', secret).update(address).digest('hex');
    const { name, email, category, message } = values.data;
    const { data, error } = await inquiryDb().rpc('submit_portfolio_inquiry', {
      p_fingerprint: fingerprint, p_name: name, p_email: email, p_category: category, p_message: message,
    });
    if (error) throw error;
    return data
      ? { sent: true, message: 'Your inquiry was saved.', whatsapp: inquiryWhatsAppUrl(values.data) }
      : { sent: false, message: 'Too many inquiries. Try again in 15 minutes.' };
  } catch {
    return { sent: false, message: 'The inquiry could not be sent. Please try again or use the email link.' };
  }
}
