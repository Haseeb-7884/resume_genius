import { ResumeData } from '@/lib/resumeTypes';
import { TemplateStyleConfig, DEFAULT_TEMPLATE_CONFIGS, FONT_FAMILY_CSS, isValidSectionOrder } from '@/lib/templateStyle';

interface Props {
  data: ResumeData;
  style?: TemplateStyleConfig;
}

// A more traditional, ATS-classic format — centered header, serif-adjacent
// professional tone, all-caps section titles with a rule beneath. This is
// the closest of the three to a classic academic/professional LaTeX-style
// resume, deliberately more conservative than Minimal or Modern.
export default function ExecutiveTemplate({ data, style = DEFAULT_TEMPLATE_CONFIGS.executive }: Props) {
  const accent = style.accentColor;
  const fontFamily = FONT_FAMILY_CSS[style.fontFamily];
  const order = isValidSectionOrder(data.sectionOrder) ? data.sectionOrder : style.sectionOrder;

  const sections: Record<string, React.ReactNode> = {
    summary: data.personalInfo.summary ? (
      <section key="summary" className="mb-6">
        <h2 className="text-[12px] font-bold uppercase tracking-[0.2em] text-center border-b border-gray-300 pb-1.5 mb-3">Summary</h2>
        <div className="text-gray-700 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5" dangerouslySetInnerHTML={{ __html: data.personalInfo.summary }} />
      </section>
    ) : null,
    experience: data.experience.length > 0 ? (
      <section key="experience" className="mb-6">
        <h2 className="text-[12px] font-bold uppercase tracking-[0.2em] text-center border-b border-gray-300 pb-1.5 mb-4">Experience</h2>
        <div className="space-y-5">
          {data.experience.map((exp, i) => (
            <div key={i} className="pl-3 border-l-2 border-gray-200">
              <div className="flex justify-between items-baseline">
                <p className="font-bold">{exp.position || 'Position'}</p>
                <p className="text-[11px] text-gray-500 flex-shrink-0 italic">{exp.startDate} – {exp.current ? 'Present' : exp.endDate}</p>
              </div>
              <p className="italic text-gray-600 mb-1.5">{exp.company || 'Company'}</p>
              {exp.bullets.filter(Boolean).length > 0 && (
                <ul className="list-disc pl-5 text-gray-700 space-y-1">
                  {exp.bullets.filter(Boolean).map((b, j) => <li key={j}>{b}</li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>
    ) : null,
    education: data.education.length > 0 ? (
      <section key="education" className="mb-6">
        <h2 className="text-[12px] font-bold uppercase tracking-[0.2em] text-center border-b border-gray-300 pb-1.5 mb-3">Education</h2>
        <div className="space-y-2.5">
          {data.education.map((edu, i) => (
            <div key={i} className="flex justify-between items-baseline">
              <div>
                <p className="font-bold">{edu.school}</p>
                <p className="text-gray-600">{edu.degree}{edu.field ? `, ${edu.field}` : ''}</p>
              </div>
              <p className="text-[11px] text-gray-500 flex-shrink-0 italic">{edu.startDate} – {edu.endDate}</p>
            </div>
          ))}
        </div>
      </section>
    ) : null,
    skills: data.skills.filter(Boolean).length > 0 ? (
      <section key="skills">
        <h2 className="text-[12px] font-bold uppercase tracking-[0.2em] text-center border-b border-gray-300 pb-1.5 mb-3">Skills</h2>
        <p className="text-gray-700 text-center">{data.skills.filter(Boolean).join('   ·   ')}</p>
      </section>
    ) : null,
  };

  return (
    <div className="bg-white text-[#1a1a1a] p-10 text-[13px] leading-snug" style={{ minHeight: '11in', width: '8.5in', fontFamily }}>
      <div className="text-center mb-6">
        <h1 className="text-[26px] font-bold uppercase tracking-[0.06em] mb-1.5">{data.personalInfo.fullName || 'Your Name'}</h1>
        <p className="text-[12px] text-gray-600 tracking-wide">
          {[data.personalInfo.email, data.personalInfo.phone, data.personalInfo.location].filter(Boolean).join('   |   ')}
        </p>
      </div>
      <div className="flex flex-col items-center gap-1 mb-7">
        <div className="h-px w-full" style={{ backgroundColor: accent }} />
        <div className="h-px w-full bg-gray-300" />
      </div>

      {order.map((key) => sections[key])}
    </div>
  );
}
