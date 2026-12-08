import type { Metadata } from 'next';
import { siteUrl } from '@/lib/content';
import './theme.css';
import { ThemeChoice } from './theme-choice';
import './generated.css';
import './portfolio-hover.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Saurab Gautam | Marketing Leader & Growth Strategist',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html suppressHydrationWarning className="scroll-smooth" lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('portfolio-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch{}" }} />
        {/* The Stitch export uses Geist and Material Symbols. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=swap" />
      </head>
      <body className="bg-surface font-body-md text-body-md text-on-surface antialiased">{children}<ThemeChoice /></body>
    </html>
  );
}
