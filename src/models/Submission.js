import mongoose from 'mongoose';
const caseResultSchema = new mongoose.Schema({ testCaseId: mongoose.Schema.Types.ObjectId, status: String, time: Number, memory: Number, stdout: String, stderr: String, points: Number }, { _id: false });
const submissionSchema = new mongoose.Schema({
  attempt: { type: mongoose.Schema.Types.ObjectId, ref: 'Attempt', index: true },
  exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', index: true },
  question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  language: { type: String, required: true },
  sourceCode: { type: String, required: true, select: false },
  status: { type: String, default: 'queued', index: true },
  results: [caseResultSchema],
  score: { type: Number, default: 0 },
  maxScore: { type: Number, default: 0 },
  compileOutput: String,
  time: Number, memory: Number,
  idempotencyKey: String,
}, { timestamps: true });
submissionSchema.index({ candidate: 1, idempotencyKey: 1 }, { unique: true, sparse: true });
export default mongoose.model('Submission', submissionSchema);
