import { Schema, models, model } from 'mongoose';
import { IExperience, IEducation } from './Resume';

// A reusable profile, separate from any single resume — filled out once,
// then used to auto-populate new resumes via the "Build with Profile" flow.
export interface IUserProfile {
  _id: string;
  userId: string;
  photoUrl: string;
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
  isComplete: boolean;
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

const UserProfileSchema = new Schema<IUserProfile>({
  userId: { type: String, required: true, unique: true, index: true },
  photoUrl: { type: String, default: '' },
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
  isComplete: { type: Boolean, default: false },
}, { timestamps: true });

export default models.UserProfile || model<IUserProfile>('UserProfile', UserProfileSchema);