import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { startHarness } from './harness.mjs';

const harness = await startHarness();
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('dialog', (dialog) => dialog.accept());
  page.setDefaultTimeout(10000);
  async function visible(text) { await page.getByText(text, { exact: true }).waitFor(); }
  await page.goto(`${harness.url}/students`);
  await page.getByRole('button', { name: 'Add Student', exact: true }).waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('#student-name').disabled);
  async function addStudent(name, id) {
    await page.getByLabel('Name', { exact: true }).fill(name);
    await page.getByLabel('ID', { exact: true }).fill(id);
    await page.getByLabel('Phone', { exact: true }).fill('555-1234');
    await page.getByLabel('Zip', { exact: true }).fill('77001');
    await page.getByRole('button', { name: 'Add Student', exact: true }).click();
    await visible('Student added successfully.');
    await page.getByRole('cell', { name, exact: true }).waitFor();
  }
  await addStudent('John', '1001');
  await addStudent('Jane', '1002');
  await page.getByLabel('Student Name', { exact: true }).fill('John');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await visible('Results for “John”');
  assert.equal(await page.getByRole('cell', { name: 'Jane', exact: true }).count(), 0);
  await page.getByRole('button', { name: 'Show all students', exact: true }).click();
  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  async function addCourse(id, name) {
    await page.getByLabel('Class ID', { exact: true }).fill(id);
    await page.getByLabel('Class Name', { exact: true }).fill(name);
    await page.getByRole('button', { name: 'Add Course', exact: true }).click();
    await visible('Course added successfully.');
    await page.getByRole('cell', { name: id, exact: true }).waitFor();
  }
  await addCourse('CIS 3339', 'Enterprise Applications Development');
  await addCourse('CIS 3368', 'Advanced Object-Oriented Programming');
  await page.getByRole('button', { name: 'List Courses', exact: true }).click();
  await page.getByRole('link', { name: 'Enrollments', exact: true }).click();
  await page.getByLabel('Select Student', { exact: true }).selectOption({ label: 'John (1001)' });
  await page.locator('#enroll-course').selectOption({ label: 'Enterprise Applications Development (CIS 3339)' });
  await page.getByRole('button', { name: 'Enroll Student', exact: true }).click();
  await visible('Student enrolled successfully.');
  await page.getByLabel('Select Student', { exact: true }).selectOption({ label: 'Jane (1002)' });
  await page.getByRole('button', { name: 'Enroll Student', exact: true }).click();
  await visible('Student enrolled successfully.');
  await page.locator('#roster-course').selectOption({ label: 'Enterprise Applications Development (CIS 3339)' });
  await page.getByRole('button', { name: 'List Students', exact: true }).click();
  await page.getByRole('cell', { name: 'John', exact: true }).waitFor();
  await page.getByRole('cell', { name: 'Jane', exact: true }).waitFor();
  await page.reload();
  await page.locator('#roster-course').selectOption({ label: 'Enterprise Applications Development (CIS 3339)' });
  await page.getByRole('button', { name: 'List Students', exact: true }).click();
  await page.getByRole('cell', { name: 'Jane', exact: true }).waitFor();
  await mkdir('test-results', { recursive: true });
  await page.screenshot({ path: 'test-results/enrollments-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Delete student John (1001)', exact: true }).click();
  await visible('Student and related enrollments deleted.');
  assert.equal(await page.getByRole('cell', { name: 'John', exact: true }).count(), 0);
  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  await page.getByRole('button', { name: 'Delete course CIS 3339', exact: true }).click();
  await visible('Course and related enrollments deleted.');
  await page.getByRole('link', { name: 'Enrollments', exact: true }).click();
  assert.equal(await page.locator('#enroll-student option').count(), 2);
  assert.equal(await page.locator('#enroll-course option').count(), 2);
  await page.setViewportSize({ width: 375, height: 812 });
  for (const view of ['Students', 'Courses', 'Enrollments']) {
    await page.getByRole('link', { name: view, exact: true }).click();
    await page.getByRole('heading', { name: view, exact: true, level: 1 }).waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${view} must fit a mobile viewport`);
    if (view === 'Students') {
      assert(await page.evaluate(() => {
        const cells = [document.querySelector('.student-table th'), ...document.querySelectorAll('.student-table tbody tr:first-child td:nth-child(n+2):nth-child(-n+4)')];
        return cells.every((cell) => {
          const range = document.createRange();
          range.selectNodeContents(cell);
          return range.getClientRects().length === 1;
        });
      }), 'Mobile student headings, IDs, phone numbers, and ZIP codes must stay readable on one line');
    }
    await page.screenshot({ path: `test-results/${view.toLowerCase()}-mobile.png`, fullPage: true });
    await page.reload();
    await page.getByRole('heading', { name: view, exact: true, level: 1 }).waitFor();
  }
  assert.deepEqual(errors, [], 'No unexpected browser console or page errors');
  console.log('PASS: production UI workflows, navigation, direct refresh, cascading deletion, and mobile widths.');
} finally {
  await browser?.close();
  await harness.stop();
}
