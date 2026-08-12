export interface Experience {
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface Education {
  school: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
}

export interface ResumeData {
  _id: string;
  title: string;
  templateId: string;
  personalInfo: { fullName: string; email: string; phone: string; location: string; summary: string };
  experience: Experience[];
  education: Education[];
  skills: string[];
  // Per-resume section order, set by the user dragging sections in the
  // editor (see the drag handles on Experience/Education/Skills in
  // src/app/resume/[id]/page.tsx). Optional/undefined on resumes created
  // before this existed — every renderer (templates, DOCX export) falls
  // back to the admin-configured template default order when it's absent,
  // same as DEFAULT_TEMPLATE_CONFIGS in @/lib/templateStyle.
  sectionOrder?: ('summary' | 'experience' | 'education' | 'skills')[];
}