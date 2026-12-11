import mongoose from 'mongoose';
const optionSchema = new mongoose.Schema({ text: { type: String, required: true }, label: String }, { _id: true });
const testcaseSchema = new mongoose.Schema({ input: { type: String, default: '' }, expectedOutput: { type: String, required: true }, isSample: { type: Boolean, default: false }, hidden: { type: Boolean, default: true }, weight: { type: Number, default: 1, min: 0 } }, { _id: true });
const questionSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 240 },
  statement: { type: String, required: true, maxlength: 50000 },
  type: { type: String, enum: ['single', 'multiple', 'coding', 'descriptive'], default: 'single', index: true },
  marks: { type: Number, default: 1, min: 0 },
  negativeMarks: { type: Number, default: 0, min: 0 },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  tags: [{ type: String, trim: true, lowercase: true }],
  topic: { type: String, default: '' },
  options: [optionSchema],
  correctOptions: [{ type: Number }],
  explanation: { type: String, default: '' },
  starterCode: { type: Map, of: String, default: {} },
  constraints: [String],
  inputFormat: String, outputFormat: String, samples: [{ input: String, output: String, explanation: String }],
  testCases: [testcaseSchema],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
}, { timestamps: true });
questionSchema.index({ title: 'text', statement: 'text', tags: 'text', topic: 'text' });
export default mongoose.model('Question', questionSchema);
