import type { Metadata } from 'next';
import { Space_Grotesk, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import SparkSupportWidget from '@/components/SparkSupportWidget';

const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk', weight: ['500', '600', '700'] });
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono', weight: ['500', '600'] });

export const metadata: Metadata = {
  title: {
    default: 'ResumeGenius — Beat the Bots, Get the Interview',
    template: '%s | ResumeGenius',
  },
  description: 'Build a resume engineered to pass ATS parsing — free, fast, and built to actually reach a human recruiter.',
  metadataBase: new URL('https://resumegenius.example.com'),
  alternates: { canonical: '/' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        {children}
        <SparkSupportWidget />
      </body>
    </html>
  );
}