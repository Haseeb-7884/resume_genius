import mammoth from 'mammoth';

// Shared .docx-to-plain-text extraction — used by both the admin
// template-upload pipeline (src/lib/templateUploadAnalysis.ts) and the
// public ATS score tool (src/app/api/ats-score/analyze/route.ts). One
// implementation so both stay consistent with each other.
export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value || '';
}
