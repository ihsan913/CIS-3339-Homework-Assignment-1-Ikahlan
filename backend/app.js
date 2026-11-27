import express from 'express';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Student, Course, Enrollment } from './models.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const fail = (status, message) => Object.assign(new Error(message), { status });
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res)).catch(next);

function fields(body, specification) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail(400, 'A JSON object is required.');
  return Object.fromEntries(Object.entries(specification).map(([key, max]) => {
    if (typeof body[key] !== 'string' || !body[key].trim()) throw fail(400, `${key} is required and must be text.`);
    const value = body[key].trim();
    if (value.length > max) throw fail(400, `${key} must be ${max} characters or fewer.`);
    return [key, value];
  }));
}

async function existing(Model, id, label) {
  if (!mongoose.isObjectIdOrHexString(id)) throw fail(400, `Invalid ${label} reference.`);
  const record = await Model.findById(id);
  if (!record) throw fail(404, `${label} not found.`);
  return record;
}

// Serialize related writes within this single server process. This prevents an enrollment
// from being inserted between a parent's existence check and cascading deletion.
let writeQueue = Promise.resolve();
function write(handler) {
  return asyncRoute((req, res) => {
    const operation = writeQueue.then(() => handler(req, res));
    writeQueue = operation.catch(() => {});
    return operation;
  });
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));
  app.get('/api/health', (_req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable', database: ready ? 'connected' : 'disconnected' });
  });
  app.use('/api', (_req, _res, next) => {
    if (mongoose.connection.readyState !== 1) return next(fail(503, 'Database unavailable. Please try again shortly.'));
    next();
  });
  app.get('/api/students', asyncRoute(async (req, res) => {
    if (Object.keys(req.query).some((key) => key !== 'name')) throw fail(400, 'Only the name search parameter is supported.');
    if (req.query.name !== undefined && typeof req.query.name !== 'string') throw fail(400, 'Search name must be text.');
    const name = req.query.name?.trim();
    if (name && name.length > 120) throw fail(400, 'Search name must be 120 characters or fewer.');
    // Escape search input so characters such as + and [ are treated literally.
    const escaped = name?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = escaped ? { name: { $regex: escaped, $options: 'i' } } : {};
    res.json(await Student.find(filter).sort({ name: 1, id: 1 }));
  }));
  app.post('/api/students', write(async (req, res) => {
    const student = await Student.create(fields(req.body, { name: 120, id: 40, phone: 40, zip: 20 }));
    res.status(201).json(student);
  }));
  app.delete('/api/students/:id', write(async (req, res) => {
    const student = await existing(Student, req.params.id, 'Student');
    await Enrollment.deleteMany({ student: student._id });
    await student.deleteOne();
    res.json({ message: 'Student and related enrollments deleted.' });
  }));
  app.get('/api/courses', asyncRoute(async (_req, res) => {
    res.json(await Course.find().sort({ id: 1 }));
  }));
  app.post('/api/courses', write(async (req, res) => {
    const course = await Course.create(fields(req.body, { id: 40, name: 160 }));
    res.status(201).json(course);
  }));
  app.delete('/api/courses/:id', write(async (req, res) => {
    const course = await existing(Course, req.params.id, 'Course');
    await Enrollment.deleteMany({ course: course._id });
    await course.deleteOne();
    res.json({ message: 'Course and related enrollments deleted.' });
  }));
  app.post('/api/enrollments', write(async (req, res) => {
    const values = fields(req.body, { studentId: 24, courseId: 24 });
    const student = await existing(Student, values.studentId, 'Student');
    const course = await existing(Course, values.courseId, 'Course');
    res.status(201).json(await Enrollment.create({ student: student._id, course: course._id }));
  }));
  app.get('/api/courses/:id/students', asyncRoute(async (req, res) => {
    const course = await existing(Course, req.params.id, 'Course');
    const enrollments = await Enrollment.find({ course: course._id }).select('student');
    res.json(await Student.find({ _id: { $in: enrollments.map((item) => item.student) } }).sort({ name: 1, id: 1 }));
  }));
  app.use('/api', (_req, _res, next) => next(fail(404, 'API endpoint not found.')));
  app.use(express.static(path.join(root, 'dist')));
  // History fallback supports direct navigation and refresh of Vue Router pages.
  app.get(['/', '/students', '/courses', '/enrollments'], (_req, res, next) => {
    res.sendFile(path.join(root, 'dist', 'index.html'), (error) => {
      if (error) next(fail(503, 'Production build missing. Run npm run build, then npm start.'));
    });
  });
  app.use((_req, _res, next) => next(fail(404, 'Page not found.')));
  app.use((error, _req, res, _next) => {
    if (error.code === 11000) return res.status(409).json({ error: 'That student ID, course ID, or enrollment already exists.' });
    if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ error: 'Check all required fields and their lengths.' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON request.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
    const status = error.status || 500;
    if (status >= 500) console.error(error.message);
    res.status(status).json({ error: status === 500 ? 'An unexpected server error occurred.' : error.message });
  });
  return app;
}
