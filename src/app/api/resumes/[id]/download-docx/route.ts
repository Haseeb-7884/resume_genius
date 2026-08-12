import { NextRequest, NextResponse } from 'next/server';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import dbConnect from '@/lib/mongodb';
import Resume from '@/models/Resume';
import { getSessionFromRequest } from '@/lib/auth';
import { isValidSectionOrder, ALL_SECTION_KEYS, TemplateSectionKey } from '@/lib/templateStyle';

// Word export — available to every tier. Builds a real, structured .docx
// (not just a renamed HTML file), so it opens correctly in actual Word.
// docx TextRuns need plain text — this strips tags and converts <li> into
// simple bullet lines, since the rich text editor's HTML output can't be
// rendered as real Word formatting without a much larger docx rewrite.
function stripHtmlToText(html: string): string {
  if (!html) return '';
  return html
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const { id } = await params;
  await dbConnect();
  const resume = await Resume.findOne({ _id: id, userId: session.userId });
  if (!resume) return NextResponse.json({ error: 'Resume not found' }, { status: 404 });

  const children: Paragraph[] = [
    new Paragraph({ text: resume.personalInfo.fullName || 'Your Name', heading: HeadingLevel.TITLE }),
    new Paragraph({
      children: [new TextRun({
        text: [resume.personalInfo.email, resume.personalInfo.phone, resume.personalInfo.location].filter(Boolean).join('  |  '),
        color: '666666',
      })],
    }),
    new Paragraph({ text: '' }),
  ];

  // Each section's paragraphs, built independently of order — assembled
  // below in whatever order the resume/template say sections should
  // appear in (see the drag-to-reorder handles in the editor). Keeps this
  // export visually consistent with the live preview and the printed PDF,
  // which already both follow that same order via TemplateRenderer.
  const sectionParagraphs: Record<TemplateSectionKey, Paragraph[]> = {
    summary: [],
    experience: [],
    education: [],
    skills: [],
  };

  if (resume.personalInfo.summary) {
    const summaryText = stripHtmlToText(resume.personalInfo.summary);
    for (const line of summaryText.split('\n').filter(Boolean)) {
      sectionParagraphs.summary.push(new Paragraph({ text: line }));
    }
    sectionParagraphs.summary.push(new Paragraph({ text: '' }));
  }

  if (resume.experience.length > 0) {
    sectionParagraphs.experience.push(new Paragraph({ text: 'Experience', heading: HeadingLevel.HEADING_1 }));
    for (const exp of resume.experience) {
      sectionParagraphs.experience.push(new Paragraph({
        children: [
          new TextRun({ text: `${exp.position || 'Position'} — ${exp.company || 'Company'}`, bold: true }),
          new TextRun({ text: `   ${exp.startDate} – ${exp.current ? 'Present' : exp.endDate}`, color: '888888' }),
        ],
      }));
      for (const bullet of exp.bullets.filter(Boolean)) {
        sectionParagraphs.experience.push(new Paragraph({ text: bullet, bullet: { level: 0 } }));
      }
      sectionParagraphs.experience.push(new Paragraph({ text: '' }));
    }
  }

  if (resume.education.length > 0) {
    sectionParagraphs.education.push(new Paragraph({ text: 'Education', heading: HeadingLevel.HEADING_1 }));
    for (const edu of resume.education) {
      sectionParagraphs.education.push(new Paragraph({
        children: [
          new TextRun({ text: `${edu.degree}${edu.field ? `, ${edu.field}` : ''} — ${edu.school}`, bold: true }),
          new TextRun({ text: `   ${edu.startDate} – ${edu.endDate}`, color: '888888' }),
        ],
      }));
    }
    sectionParagraphs.education.push(new Paragraph({ text: '' }));
  }

  if (resume.skills.filter(Boolean).length > 0) {
    sectionParagraphs.skills.push(new Paragraph({ text: 'Skills', heading: HeadingLevel.HEADING_1 }));
    sectionParagraphs.skills.push(new Paragraph({ text: resume.skills.filter(Boolean).join(', ') }));
  }

  // Narrowed via a plain local first — narrowing a custom type guard
  // directly on a Mongoose document's property access doesn't reliably
  // stick through to the property's later use.
  const storedOrder: unknown = resume.sectionOrder;
  const order: TemplateSectionKey[] = isValidSectionOrder(storedOrder) ? storedOrder : ALL_SECTION_KEYS;
  for (const key of order) {
    children.push(...sectionParagraphs[key]);
  }

  const doc = new Document({ sections: [{ children }] });
  const buffer = await Packer.toBuffer(doc);

  // NextResponse's BodyInit type doesn't include Node's Buffer directly in
  // this TS/Node types combo (even though Buffer is a Uint8Array at
  // runtime) — wrapping it makes the type checker happy without changing
  // the actual bytes sent.
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${(resume.title || 'resume').replace(/[^a-z0-9]/gi, '_')}.docx"`,
    },
  });
}