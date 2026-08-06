import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'The terms and conditions governing your use of ResumeGenius.',
  alternates: { canonical: '/terms' },
};

const h2 = 'text-xl font-bold text-graphite mt-8 mb-3';
const p = 'text-muted leading-relaxed mb-4';
const ul = 'list-disc pl-6 space-y-2 mb-4 text-muted';

export default function TermsPage() {
  return (
    <>
      <div className="bg-gradient-to-br from-cloud to-white py-14 px-4 border-b border-line">
        <div className="max-w-4xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-accent/10 text-accent rounded-full text-sm font-medium mb-4">
            <FileText className="w-3.5 h-3.5" /> Legal
          </span>
          <h1 className="text-3xl md:text-4xl font-bold text-graphite mb-2">Terms &amp; Conditions</h1>
          <p className="text-muted text-sm">Last updated: July 20, 2026</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12">
        <p className={p}>By using ResumeGenius, you agree to the following terms.</p>

        <h2 className={h2}>1. Description of Service</h2>
        <p className={p}>ResumeGenius provides tools to create, edit, and export resumes. Content you create belongs to you.</p>

        <h2 className={h2}>2. Accounts</h2>
        <p className={p}>You are responsible for keeping your login credentials secure and for all activity under your account.</p>

        <h2 className={h2}>3. Acceptable Use</h2>
        <ul className={ul}>
          <li>Do not use the platform for unlawful purposes</li>
          <li>Do not attempt to access other users&apos; accounts or data</li>
          <li>Do not interfere with the platform&apos;s normal operation</li>
        </ul>

        <h2 className={h2}>4. Your Content</h2>
        <p className={p}>You retain ownership of the resume content you create. We do not claim rights over your personal information or resume text.</p>

        <h2 className={h2}>5. Limitation of Liability</h2>
        <p className={p}>ResumeGenius is provided &quot;as is.&quot; We do not guarantee any specific job outcome from using a resume built on this platform.</p>

        <h2 className={h2}>6. Changes to These Terms</h2>
        <p className={p}>We may update these terms from time to time. Continued use after changes means you accept the revised terms.</p>

        <h2 className={h2}>7. Contact</h2>
        <p className={p}>Questions about these terms can be directed to us via our <Link href="/" className="text-accent hover:underline font-medium">homepage</Link>.</p>
      </div>
    </>
  );
}
