import { Schema, models, model } from 'mongoose';

export interface IExperience {
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface IEducation {
  school: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
}

export interface IResume {
  _id: string;
  userId: string;
  title: string;
  templateId: string;
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    summary: string;
  };
  experience: IExperience[];
  education: IEducation[];
  skills: string[];
  // User-controlled per-resume section order (drag-to-reorder in the
  // editor) — a permutation of 'summary'/'experience'/'education'/'skills'.
  // Defaults to the same order every template already rendered in before
  // this existed, so nothing changes for resumes nobody has reordered yet.
  sectionOrder: string[];
  createdAt: Date;
  updatedAt: Date;
}

const ExperienceSchema = new Schema<IExperience>({
  company: { type: String, default: '' },
  position: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
  current: { type: Boolean, default: false },
  bullets: { type: [String], default: [] },
}, { _id: false });

const EducationSchema = new Schema<IEducation>({
  school: { type: String, default: '' },
  degree: { type: String, default: '' },
  field: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
}, { _id: false });

const ResumeSchema = new Schema<IResume>({
  userId: { type: String, required: true, index: true },
  title: { type: String, default: 'Untitled Resume' },
  templateId: { type: String, default: 'minimal' },
  personalInfo: {
    fullName: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    location: { type: String, default: '' },
    summary: { type: String, default: '' },
  },
  experience: { type: [ExperienceSchema], default: [] },
  education: { type: [EducationSchema], default: [] },
  skills: { type: [String], default: [] },
  sectionOrder: { type: [String], default: ['summary', 'experience', 'education', 'skills'] },
}, { timestamps: true });

export default models.Resume || model<IResume>('Resume', ResumeSchema);