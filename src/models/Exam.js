import mongoose from 'mongoose';
const sectionSchema = new mongoose.Schema({ title: { type: String, required: true, trim: true }, duration: Number, marks: Number, questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }] }, { _id: true });
const examSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, default: '', maxlength: 10000 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  institution: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution', default: null },
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
  status: { type: String, enum: ['draft', 'scheduled', 'published', 'in_progress', 'completed', 'archived', 'cancelled'], default: 'draft', index: true },
  duration: { type: Number, required: true, min: 1, max: 1440 },
  totalMarks: { type: Number, required: true, min: 1 },
  passMarks: { type: Number, default: 0, min: 0 },
  attemptLimit: { type: Number, default: 1, min: 1, max: 10 },
  mode: { type: String, enum: ['standard', 'practice', 'contest'], default: 'standard' },
  resultRelease: { type: String, enum: ['manual', 'immediate', 'scheduled'], default: 'manual' },
  resultsPublished: { type: Boolean, default: false },
  startAt: Date, endAt: Date,
  autoSubmit: { type: Boolean, default: true }, negativeMarking: { type: Boolean, default: false }, shuffleQuestions: { type: Boolean, default: false }, allowLateEntry: { type: Boolean, default: false },
  sections: [sectionSchema],
  questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  assignedCandidates: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  publishedAt: Date,
  settings: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });
examSchema.index({ createdBy: 1, status: 1, createdAt: -1 });
export default mongoose.model('Exam', examSchema);
