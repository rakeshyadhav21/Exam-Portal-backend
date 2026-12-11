import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ['student', 'examiner', 'admin'], default: 'student', index: true },
  isActive: { type: Boolean, default: true, index: true },
  emailVerified: { type: Boolean, default: false },
  institution: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution', default: null },
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
  candidateId: { type: String, trim: true, default: '' },
  avatar: { type: String, default: '' },
  phone: { type: String, default: '' },
  lastLoginAt: Date,
  tokenVersion: { type: Number, default: 0, select: false },
  refreshTokens: [{ tokenHash: String, tokenId: String, expiresAt: Date, createdAt: { type: Date, default: Date.now } }],
  passwordResetHash: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },
  preferences: { theme: { type: String, default: 'light' }, timezone: { type: String, default: 'Asia/Kolkata' } },
}, { timestamps: true, minimize: false });

userSchema.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, env.BCRYPT_ROUNDS);
});
userSchema.methods.comparePassword = function (candidate) { return bcrypt.compare(candidate, this.password); };
userSchema.methods.toSafeJSON = function () {
  return { id: this._id, _id: this._id, name: this.name, email: this.email, role: this.role, isActive: this.isActive, emailVerified: this.emailVerified, institution: this.institution, group: this.group, candidateId: this.candidateId, avatar: this.avatar, phone: this.phone, preferences: this.preferences };
};
export default mongoose.model('User', userSchema);
