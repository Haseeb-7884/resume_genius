import { Schema, models, model } from 'mongoose';

export type SparkField = 'profile_summary' | 'profile_experience_bullets' | 'resume_summary' | 'resume_experience_bullets';

export interface ISparkLog {
  _id: string;
  userId: string;
  field: SparkField;
  originalText: string;
  suggestedText: string;
  accepted: boolean;
  createdAt: Date;
}

// Every accept/reject decision on a Spark suggestion gets logged here —
// per the project's AI notes, this becomes real fine-tuning data later
// (Phase 4), once there's enough of it and dedicated hosting to do
// something with it. Not used for anything beyond logging yet.
const SparkLogSchema = new Schema<ISparkLog>({
  userId: { type: String, required: true, index: true },
  field: { type: String, enum: ['profile_summary', 'profile_experience_bullets', 'resume_summary', 'resume_experience_bullets'], required: true },
  originalText: { type: String, required: true },
  suggestedText: { type: String, required: true },
  accepted: { type: Boolean, required: true },
  createdAt: { type: Date, default: Date.now },
});

export default models.SparkLog || model<ISparkLog>('SparkLog', SparkLogSchema);
