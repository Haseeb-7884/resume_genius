import { ResumeData } from '@/lib/resumeTypes';
import { TemplateStyleConfig, DEFAULT_TEMPLATE_CONFIGS, FONT_FAMILY_CSS, isValidSectionOrder } from '@/lib/templateStyle';

interface Props {
  data: ResumeData;
  style?: TemplateStyleConfig;
}

// Two-column layout with a dark sidebar — the premium template. Genuinely
// different structure from the other two, not just a recolor: contact info
// and skills live in the sidebar, main narrative content in the wider
// column. Because of that split, `sectionOrder` only controls the relative
// order of Summary/Experience in the main column here — Skills/Education
// stay pinned to the sidebar in that order regardless.
export default function ModernTemplate({ data, style = DEFAULT_TEMPLATE_CONFIGS.modern }: Props) {
  const accent = style.accentColor;
  const fontFamily = FONT_FAMILY_CSS[style.fontFamily];
  const sidebarOnRight = style.sidebarPosition === 'right';

  const initials = (data.personalInfo.fullName || 'Y N')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const mainSections: Record<string, React.ReactNode> = {
    summary: data.personalInfo.summary ? (
      <section key="summary" className="mb-7">
        <h2 className="text-[11px] font-bold uppercase tracking-widest text-[#14171F] mb-2">Profile</h2>
        <div className="text-gray-700 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5" dangerouslySetInnerHTML={{ __html: data.personalInfo.summary }} />
      </section>
    ) : null,
    experience: data.experience.length > 0 ? (
      <section key="experience">
        <h2 className="text-[11px] font-bold uppercase tracking-widest text-[#14171F] mb-4">Experience</h2>
        <div className="space-y-5">
          {data.experience.map((exp, i) => (
            <div key={i} className={i > 0 ? 'pt-5 border-t border-gray-100' : ''}>
              <div className="flex justify-between items-baseline mb-0.5">
                <p className="font-semibold text-[14px]">{exp.position || 'Position'}</p>
                <p className="text-[11px] text-gray-400 flex-shrink-0">{exp.startDate} – {exp.current ? 'Present' : exp.endDate}</p>
              </div>
              <p className="font-medium mb-1.5" style={{ color: accent }}>{exp.company || 'Company'}</p>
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
  };

  // Only 'summary' and 'experience' live in the main column — filter the
  // full 4-key order (the user's own drag-reordered choice, if they've set
  // one, else the admin default) down to just those two, in their relative
  // order.
  const order = isValidSectionOrder(data.sectionOrder) ? data.sectionOrder : style.sectionOrder;
  const mainOrder = order.filter((k) => k === 'summary' || k === 'experience');

  return (
    <div className={`bg-white flex ${sidebarOnRight ? 'flex-row-reverse' : ''} text-[13px] leading-snug`} style={{ minHeight: '11in', width: '8.5in', fontFamily }}>
      <aside className="w-[34%] bg-[#14171F] text-white p-7 space-y-7">
        <div className="flex flex-col items-start gap-3">
          <div className="w-14 h-14 rounded-full border flex items-center justify-center font-bold text-lg" style={{ backgroundColor: `${accent}33`, borderColor: `${accent}66`, color: accent }}>
            {initials}
          </div>
          <h1 className="text-xl font-bold leading-tight">{data.personalInfo.fullName || 'Your Name'}</h1>
        </div>

        <div>
          <h2 className="text-[10px] font-bold uppercase tracking-widest mb-2 pb-1 border-b border-white/10" style={{ color: accent }}>Contact</h2>
          <div className="space-y-1.5 text-white/80 text-[12px] mt-2">
            {data.personalInfo.email && <p className="break-all">{data.personalInfo.email}</p>}
            {data.personalInfo.phone && <p>{data.personalInfo.phone}</p>}
            {data.personalInfo.location && <p>{data.personalInfo.location}</p>}
          </div>
        </div>

        {data.skills.filter(Boolean).length > 0 && (
          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-widest mb-2 pb-1 border-b border-white/10" style={{ color: accent }}>Skills</h2>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {data.skills.filter(Boolean).map((s, i) => (
                <span key={i} className="text-[11px] px-2.5 py-1 bg-white/5 border border-white/15 rounded-full">{s}</span>
              ))}
            </div>
          </div>
        )}

        {data.education.length > 0 && (
          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-widest mb-2 pb-1 border-b border-white/10" style={{ color: accent }}>Education</h2>
            <div className="space-y-3 mt-2">
              {data.education.map((edu, i) => (
                <div key={i}>
                  <p className="font-semibold text-[12px]">{edu.school}</p>
                  <p className="text-white/70 text-[11px]">{edu.degree}{edu.field ? `, ${edu.field}` : ''}</p>
                  <p className="text-white/40 text-[10px] mt-0.5">{edu.startDate} – {edu.endDate}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>

      <main className="w-[66%] p-8">
        <div className="h-1 w-12 rounded-full mb-6" style={{ backgroundColor: accent }} />
        {mainOrder.map((key) => mainSections[key])}
      </main>
    </div>
  );
}
