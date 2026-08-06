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
}