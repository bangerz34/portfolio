import { bookingUrl, inquiryCategories, publicContent } from '@/lib/content';
import { Fragment } from '@/lib/fragment';
import { pageMetadata, PublicPage } from '@/lib/public-page';
import InquiryForm from './inquiry-form';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return pageMetadata((await publicContent())?.pages.contact, '/contact');
}

export default function Contact() {
  return <PublicPage section="contact">{({ pages, settings }) => {
    const link = bookingUrl(settings.booking_url);
    return <Fragment html={pages.contact.body} slots={{
      booking: link && <a href={link} className="btn self-start">See availability on Cal.com</a>,
      inquiry: <InquiryForm categories={inquiryCategories} />,
    }} />;
  }}</PublicPage>;
}
