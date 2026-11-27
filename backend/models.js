import mongoose from 'mongoose';

const text = (max) => ({ type: String, required: true, trim: true, maxlength: max });
const options = { versionKey: false, timestamps: true };
const studentSchema = new mongoose.Schema({
  name: text(120),
  id: { ...text(40), unique: true },
  phone: text(40),
  zip: text(20),
}, options);
const courseSchema = new mongoose.Schema({
  id: { ...text(40), uppercase: true, unique: true },
  name: text(160),
}, options);
const enrollmentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
}, options);
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

export const Student = mongoose.model('Student', studentSchema);
export const Course = mongoose.model('Course', courseSchema);
export const Enrollment = mongoose.model('Enrollment', enrollmentSchema);

export async function initializeDatabase(uri) {
  if (!uri) throw new Error('MONGODB_URI is missing from the submitted .env file.');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, autoIndex: true });
  // Wait for unique indexes before accepting any requests, including on a new database.
  await Promise.all([Student.init(), Course.init(), Enrollment.init()]);
}
