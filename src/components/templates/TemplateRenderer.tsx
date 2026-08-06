import { ResumeData } from '@/lib/resumeTypes';
import MinimalTemplate from './MinimalTemplate';
import ExecutiveTemplate from './ExecutiveTemplate';
import ModernTemplate from './ModernTemplate';
import { TemplateStyleConfig } from '@/lib/templateStyle';

interface Props {
  data: ResumeData;
  // Admin-configured font/color/section-order styling for whichever slot
  // is active. Optional — each template component falls back to that
  // slot's untouched default if this isn't passed, so existing callers
  // that haven't fetched /api/templates/config yet don't break.
  style?: TemplateStyleConfig;
}

// Single dispatch point — adding a 4th template later means adding one
// case here, nowhere else needs to know the full list of templates exists.
export default function TemplateRenderer({ data, style }: Props) {
  switch (data.templateId) {
    case 'executive':
      return <ExecutiveTemplate data={data} style={style} />;
    case 'modern':
      return <ModernTemplate data={data} style={style} />;
    case 'minimal':
    default:
      return <MinimalTemplate data={data} style={style} />;
  }
}