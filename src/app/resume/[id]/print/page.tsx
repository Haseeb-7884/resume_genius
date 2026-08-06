'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, Printer, ArrowLeft } from 'lucide-react';
import { ResumeData } from '@/lib/resumeTypes';
import TemplateRenderer from '@/components/templates/TemplateRenderer';
import { TemplateStyleConfig } from '@/lib/templateStyle';

// Full-size, chrome-free render of a single resume. "Print" here uses the
// browser's own print-to-PDF — pixel-accurate to what's on screen, with no
// server-side PDF library needed (which would need a headless browser,
// awkward to run on serverless hosting).
export default function ResumePrintPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [resume, setResume] = useState<ResumeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [templateConfigs, setTemplateConfigs] = useState<Record<string, TemplateStyleConfig> | null>(null);

  useEffect(() => {
    fetch('/api/templates/config')
      .then((res) => res.json())
      .then((data) => { if (data?.configs) setTemplateConfigs(data.configs); });

    fetch(`/api/resumes/${id}`)
      .then((res) => {
        if (res.status === 401) { router.push('/login'); return null; }
        if (!res.ok) { router.push('/dashboard'); return null; }
        return res.json();
      })
      .then((data) => {
        if (data?.resume) setResume(data.resume);
        setLoading(false);
      });
  }, [id, router]);

  if (loading || !resume) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>;
  }

  return (
    <div className="bg-cloud min-h-screen">
      <div className="print:hidden sticky top-0 bg-white border-b border-line px-6 h-16 flex items-center justify-between">
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm text-muted hover:text-graphite transition">
          <ArrowLeft className="w-4 h-4" /> Back to editor
        </button>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 bg-graphite text-white rounded-lg font-medium hover:bg-accent transition"
        >
          <Printer className="w-4 h-4" /> Print / Save as PDF
        </button>
      </div>

      <div className="flex justify-center py-10 print:py-0">
        <TemplateRenderer data={resume} style={templateConfigs?.[resume.templateId]} />
      </div>
    </div>
  );
}