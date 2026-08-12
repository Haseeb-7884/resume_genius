import { ResumeData } from '@/lib/resumeTypes';
import { TemplateStyleConfig, DEFAULT_TEMPLATE_CONFIGS, FONT_FAMILY_CSS, isValidSectionOrder } from '@/lib/templateStyle';

interface Props {
  data: ResumeData;
  style?: TemplateStyleConfig;
}

export default function MinimalTemplate({ data, style = DEFAULT_TEMPLATE_CONFIGS.minimal }: Props) {
  const accent = style.accentColor;
  const fontFamily = FONT_FAMILY_CSS[style.fontFamily];
  // The user's own drag-to-reorder choice (see the editor) wins over the
  // admin's template-wide default, when they've actually set one.
  const order = isValidSectionOrder(data.sectionOrder) ? data.sectionOrder : style.sectionOrder;

  const sections: Record<string, React.ReactNode> = {
    summary: data.personalInfo.summary ? (
      <div key="summary" className="text-gray-700 mb-6 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5" dangerouslySetInnerHTML={{ __html: data.personalInfo.summary }} />
    ) : null,
    experience: data.experience.length > 0 ? (
      <section key="experience" className="mb-7">
        <h2 className="text-[11px] font-bold tracking-[0.18em] text-gray-400 mb-4">EXPERIENCE</h2>
        <div className="space-y-5">
          {data.experience.map((exp, i) => (
            <div key={i} className={i > 0 ? 'pt-5 border-t border-gray-100' : ''}>
              <div className="flex justify-between items-baseline mb-0.5">
                <p className="font-semibold text-[14px]">{exp.position || 'Position'}</p>
                <p className="text-[11px] font-medium flex-shrink-0 tracking-wide" style={{ color: accent }}>
                  {exp.startDate} – {exp.current ? 'Present' : exp.endDate}
                </p>
              </div>
              <p className="text-gray-500 mb-1.5">{exp.company || 'Company'}</p>
              {exp.bullets.filter(Boolean).length > 0 && (
                <ul className="list-disc pl-4 text-gray-700 space-y-1">
                  {exp.bullets.filter(Boolean).map((b, j) => <li key={j}>{b}</li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>
    ) : null,
    education: data.education.length > 0 ? (
      <section key="education" className="mb-7">
        <h2 className="text-[11px] font-bold tracking-[0.18em] text-gray-400 mb-4">EDUCATION</h2>
        <div className="space-y-2.5">
          {data.education.map((edu, i) => (
            <div key={i} className="flex justify-between items-baseline">
              <p><span className="font-semibold">{edu.degree}{edu.field ? `, ${edu.field}` : ''}</span> <span className="text-gray-500">— {edu.school}</span></p>
              <p className="text-[11px] text-gray-400 flex-shrink-0">{edu.startDate} – {edu.endDate}</p>
            </div>
          ))}
        </div>
      </section>
    ) : null,
    skills: data.skills.filter(Boolean).length > 0 ? (
      <section key="skills">
        <h2 className="text-[11px] font-bold tracking-[0.18em] text-gray-400 mb-3">SKILLS</h2>
        <div className="flex flex-wrap gap-1.5">
          {data.skills.filter(Boolean).map((s, i) => (
            <span key={i} className="text-[11.5px] px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-full text-gray-700">{s}</span>
          ))}
        </div>
      </section>
    ) : null,
  };

  return (
    <div className="bg-white text-[#1a1a1a] p-10 text-[13px] leading-snug" style={{ minHeight: '11in', width: '8.5in', fontFamily }}>
      <div className="mb-6">
        <h1 className="text-[32px] font-bold tracking-tight mb-1.5 leading-none">{data.personalInfo.fullName || 'Your Name'}</h1>
        <p className="text-[12px] text-gray-500">
          {[data.personalInfo.email, data.personalInfo.phone, data.personalInfo.location].filter(Boolean).join('   ·   ')}
        </p>
        <div className="h-[2px] w-10 mt-3" style={{ backgroundColor: accent }} />
      </div>

      {order.map((key) => sections[key])}
    </div>
  );
}
