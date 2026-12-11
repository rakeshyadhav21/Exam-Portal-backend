import mongoose from 'mongoose';
const answerSchema = new mongoose.Schema({ question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true }, response: mongoose.Schema.Types.Mixed, version: { type: Number, default: 0 }, savedAt: Date, marksAwarded: Number, feedback: String, isCorrect: Boolean, gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, gradedAt: Date }, { _id: false });
const attemptSchema = new mongoose.Schema({
  exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: ['created', 'in_progress', 'submitted', 'evaluating', 'evaluated', 'expired'], default: 'created', index: true },
  startedAt: Date, submittedAt: Date, expiresAt: Date, durationSeconds: Number,
  answers: [answerSchema], score: Number, maxScore: Number, percentage: Number, passed: Boolean,
  submitKey: String, ipAddress: String, userAgent: String, lastActivityAt: Date, flags: [String],
}, { timestamps: true });
attemptSchema.index({ exam: 1, candidate: 1, createdAt: -1 });
attemptSchema.index({ candidate: 1, status: 1 });
attemptSchema.index({ status: 1, expiresAt: 1 });
export default mongoose.model('Attempt', attemptSchema);
