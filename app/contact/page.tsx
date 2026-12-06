import { bookingUrl, inquiryCategories, publicContent } from '@/lib/content';
import { Fragment } from '@/lib/fragment';
import { pageMetadata, PublicPage } from '@/lib/public-page';
import InquiryForm from './inquiry-form';
import { whatsappUrl } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return pageMetadata((await publicContent())?.pages.contact, '/contact');
}

export default function Contact() {
  return <PublicPage section="contact">{({ pages, settings }) => {
    const link = bookingUrl(settings.booking_url);
    return <Fragment html={pages.contact.body} slots={{
      booking: <div className="flex flex-wrap gap-3">
        {link && <a href={link} className="btn">See availability on Cal.com</a>}
        <a href={whatsappUrl} className="btn" rel="noreferrer" target="_blank">Chat on WhatsApp</a>
      </div>,
      inquiry: <InquiryForm categories={inquiryCategories} />,
    }} />;
  }}</PublicPage>;
}
