import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How ResumeGenius collects, uses, and protects your personal information.',
  alternates: { canonical: '/privacy' },
};

const h2 = 'text-xl font-bold text-graphite mt-8 mb-3';
const p = 'text-muted leading-relaxed mb-4';
const ul = 'list-disc pl-6 space-y-2 mb-4 text-muted';

export default function PrivacyPage() {
  return (
    <>
      <div className="bg-gradient-to-br from-cloud to-white py-14 px-4 border-b border-line">
        <div className="max-w-4xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-accent/10 text-accent rounded-full text-sm font-medium mb-4">
            <Shield className="w-3.5 h-3.5" /> Legal
          </span>
          <h1 className="text-3xl md:text-4xl font-bold text-graphite mb-2">Privacy Policy</h1>
          <p className="text-muted text-sm">Last updated: July 20, 2026</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12">
        <p className={p}>This Privacy Policy explains what information ResumeGenius collects and how it&apos;s used.</p>

        <h2 className={h2}>1. Information We Collect</h2>
        <p className={p}><strong>Account information</strong> — your name, email address, and a securely hashed password. We never store your password in plain text.</p>
        <p className={p}><strong>Resume content</strong> — the work history, education, and other details you enter to build your resume.</p>

        <h2 className={h2}>2. How We Use Your Information</h2>
        <ul className={ul}>
          <li>To create and manage your account</li>
          <li>To save and let you edit your resume content</li>
          <li>To maintain the security of the platform</li>
        </ul>
        <p className={p}>We do not sell your personal information to third parties.</p>

        <h2 className={h2}>3. Data Security</h2>
        <p className={p}>Passwords are encrypted before storage and are never stored or transmitted in plain text. Data is stored using industry-standard security practices.</p>

        <h2 className={h2}>4. Your Rights</h2>
        <p className={p}>You may request access to, correction of, or deletion of your personal data at any time via our <Link href="/" className="text-accent hover:underline font-medium">homepage</Link>.</p>

        <h2 className={h2}>5. Changes to This Policy</h2>
        <p className={p}>We may update this policy from time to time. The &quot;Last updated&quot; date above will reflect any changes.</p>
      </div>
    </>
  );
}
