export const whatsappUrl = 'https://wa.me/9779816001396';

export function inquiryWhatsAppUrl({ name, email, category, message }: {
  name: string; email: string; category: string; message: string;
}) {
  const text = `Hello Saurab, I submitted a portfolio inquiry.\n\nName: ${name}\nEmail: ${email}\nType: ${category}\n\n${message}`;
  return `${whatsappUrl}?text=${encodeURIComponent(text)}`;
}
