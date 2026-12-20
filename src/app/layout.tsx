import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { RegisterSW } from '@/components/pwa/RegisterSW';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-plus-jakarta',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'KasFlow | Personal & Business Cash Flow Tracker',
  description: 'Track personal and business cash flow with accurate COGS and profit calculation.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icons/icon.svg',
    apple: '/icons/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F8FAFC' },
    { media: '(prefers-color-scheme: dark)', color: '#121214' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const themeInitScript = `try{var r=document.documentElement,m=localStorage.getItem('kasflow-theme'),l=localStorage.getItem('kasflow-light-surface'),d=localStorage.getItem('kasflow-dark-surface');if(m==='warm'){m='light';l='warm';}else if(m==='oled'){m='dark';d='oled';}if(m==='light'){r.classList.add(l==='warm'?'warm':'light');}else if(m==='dark'){r.classList.add(d==='oled'?'oled':'dark');}else{var p=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;if(p&&d==='oled')r.classList.add('oled');else if(!p&&l==='warm')r.classList.add('warm');}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--color-bg)] text-[var(--color-text)]">
        <RegisterSW />
        {children}
      </body>
    </html>
  );
}
