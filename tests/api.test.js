import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startHarness } from './harness.mjs';

test('production API, empty MongoDB startup, integrity, and persistence', { timeout: 240000 }, async (t) => {
  const harness = await startHarness();
  t.after(() => harness.stop());
  const connection = await mongoose.createConnection(harness.uri).asPromise();
  t.after(() => connection.close());
  const db = connection.db;
  async function request(path, method = 'GET', body, expected = 200) {
    const response = await fetch(`${harness.url}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const value = await response.json();
    assert.equal(response.status, expected, `${method} ${path}: ${JSON.stringify(value)}`);
    return value;
  }
  let john;
  let jane;
  let firstCourse;
  let secondCourse;
  await t.test('empty database initializes collections and unique indexes automatically', async () => {
    assert.deepEqual(await request('/students'), []);
    assert.deepEqual(await request('/courses'), []);
    const names = (await db.listCollections().toArray()).map((item) => item.name);
    for (const name of ['students', 'courses', 'enrollments']) assert(names.includes(name));
    assert((await db.collection('students').indexes()).some((index) => index.unique && index.key.id === 1));
    assert((await db.collection('courses').indexes()).some((index) => index.unique && index.key.id === 1));
    assert((await db.collection('enrollments').indexes()).some((index) => index.unique && index.key.student && index.key.course));
  });
  await t.test('all production routes and compiled assets are served', async () => {
    for (const path of ['/', '/students', '/courses', '/enrollments']) {
      const response = await fetch(`${harness.url}${path}`);
      assert.equal(response.status, 200);
      assert.match(response.headers.get('content-type'), /text\/html/);
      const html = await response.text();
      assert.match(html, /id="app"/);
      const asset = html.match(/src="([^\"]+\.js)"/)[1];
      assert.equal((await fetch(`${harness.url}${asset}`)).status, 200);
    }
    assert.equal((await fetch(`${harness.url}/missing.js`)).status, 404);
    await request('/does-not-exist', 'GET', undefined, 404);
  });
  await t.test('student required fields, types, trimming, duplicate IDs, and search', async () => {
    for (const body of [{}, { name: ' ', id: '1', phone: '2', zip: '3' }, { name: 'John', id: 1001, phone: '2', zip: '3' },
      { name: { $ne: '' }, id: '1', phone: '2', zip: '3' }]) await request('/students', 'POST', body, 400);
    john = await request('/students', 'POST', { name: ' John ', id: '1001', phone: '555-1234', zip: '77001' }, 201);
    jane = await request('/students', 'POST', { name: 'Jane', id: '1002', phone: '555-5678', zip: '77002' }, 201);
    assert.equal(john.name, 'John');
    await request('/students', 'POST', { name: 'Duplicate', id: '1001', phone: '555', zip: '00001' }, 409);
    assert.equal((await request('/students?name=jOh')).length, 1);
    assert.equal((await request('/students?name=Jane'))[0].id, '1002');
    assert.deepEqual(await request('/students?name=Unknown'), []);
    assert.deepEqual(await request('/students?name=%5B'), []);
    assert.deepEqual(await request('/students?name=.*'), []);
    await request('/students?name[$ne]=x', 'GET', undefined, 400);
    assert.equal(await db.collection('students').countDocuments(), 2);
    await request('/students/bad-id', 'DELETE', undefined, 400);
    await request('/students/000000000000000000000000', 'DELETE', undefined, 404);
  });
  await t.test('course add, list, validation, and case-normalized duplicate prevention', async () => {
    await request('/courses', 'POST', { id: 'CIS 3339', name: '' }, 400);
    firstCourse = await request('/courses', 'POST', { id: 'cis 3339', name: 'Enterprise Applications Development' }, 201);
    secondCourse = await request('/courses', 'POST', { id: 'CIS 3368', name: 'Advanced Object-Oriented Programming' }, 201);
    assert.equal(firstCourse.id, 'CIS 3339');
    assert.equal((await request('/courses')).length, 2);
    await request('/courses', 'POST', { id: ' CIS 3339 ', name: 'Duplicate' }, 409);
    assert.equal(await db.collection('courses').countDocuments(), 2);
  });
  await t.test('enrollments require valid existing parents and reject duplicates', async () => {
    await request('/enrollments', 'POST', {}, 400);
    await request('/enrollments', 'POST', { studentId: 'bad-id', courseId: firstCourse._id }, 400);
    await request('/enrollments', 'POST', { studentId: '000000000000000000000000', courseId: firstCourse._id }, 404);
    await request('/enrollments', 'POST', { studentId: john._id, courseId: '000000000000000000000000' }, 404);
    await request('/enrollments', 'POST', { studentId: john._id, courseId: firstCourse._id }, 201);
    await request('/enrollments', 'POST', { studentId: john._id, courseId: firstCourse._id }, 409);
    await request('/enrollments', 'POST', { studentId: jane._id, courseId: firstCourse._id }, 201);
    await request('/enrollments', 'POST', { studentId: jane._id, courseId: secondCourse._id }, 201);
    assert.deepEqual((await request(`/courses/${firstCourse._id}/students`)).map((item) => item.id).sort(), ['1001', '1002']);
    assert.equal(await db.collection('enrollments').countDocuments(), 3);
  });
  await t.test('records remain in MongoDB after the production server restarts', async () => {
    await harness.restart();
    assert.equal((await request('/students')).length, 2);
    assert.equal((await request('/courses')).length, 2);
    assert.equal((await request(`/courses/${firstCourse._id}/students`)).length, 2);
  });
  await t.test('student and course deletion cascade without deleting unrelated records', async () => {
    await request(`/students/${john._id}`, 'DELETE');
    assert.deepEqual(await request('/students?name=John'), []);
    assert.equal((await request(`/courses/${firstCourse._id}/students`)).length, 1);
    assert.equal(await db.collection('enrollments').countDocuments(), 2);
    await request(`/courses/${secondCourse._id}`, 'DELETE');
    assert.equal(await db.collection('enrollments').countDocuments(), 1);
    await request(`/courses/${secondCourse._id}/students`, 'GET', undefined, 404);
    assert.equal((await request('/students')).length, 1);
    await request(`/courses/${firstCourse._id}`, 'DELETE');
    assert.equal(await db.collection('enrollments').countDocuments(), 0);
  });
  await t.test('concurrent enrollment and student deletion cannot leave an orphan', async () => {
    const course = await request('/courses', 'POST', { id: 'CIS 2336', name: 'Web Application' }, 201);
    const responses = await Promise.all([
      fetch(`${harness.url}/api/enrollments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ studentId: jane._id, courseId: course._id }) }),
      fetch(`${harness.url}/api/students/${jane._id}`, { method: 'DELETE' }),
    ]);
    assert([201, 404].includes(responses[0].status));
    assert.equal(responses[1].status, 200);
    assert.equal(await db.collection('enrollments').countDocuments(), 0);
  });
  await t.test('malformed JSON has a controlled error response', async () => {
    const response = await fetch(`${harness.url}/api/students`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, 'Invalid JSON request.');
    assert.doesNotMatch(harness.getOutput(), /unexpected|Unhandled|TypeError|ReferenceError/i);
  });
});
