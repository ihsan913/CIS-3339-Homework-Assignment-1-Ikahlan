# CIS 3339 Homework 1

A student management app built with Vue 3, Vue Router, Pinia, Express, and MongoDB.

## Features

- Add, search for, and delete students.
- Add, list, and delete courses.
- Enroll students and view a course's student list.
- Check required fields and reject duplicate IDs or enrollments.
- Remove related enrollments when a student or course is deleted.

The pages use Vue's Composition API with `<script setup>`. Pinia holds the student and course lists shared between pages.

## Requirements

- Node.js 22.12 or newer and npm
- MongoDB Community Edition running locally on port 27017
- A browser

## Start MongoDB

Follow the [MongoDB Community installation instructions](https://www.mongodb.com/docs/manual/installation/).

On Windows, install MongoDB as a service, open the **Services** app, and start **MongoDB Server**. If it is already running, leave it running.

If you installed MongoDB from a ZIP, add its `bin` folder to PATH and run these commands in a separate PowerShell window:

```powershell
New-Item -ItemType Directory -Force "$env:LOCALAPPDATA\cis3339-mongo-data"
mongod --dbpath "$env:LOCALAPPDATA\cis3339-mongo-data" --bind_ip 127.0.0.1 --port 27017
```

Leave that window open. On macOS or Linux, start MongoDB using the instructions for your operating system.

## Environment settings

The real `.env` file is included and tracked in Git:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/cis3339_homework1
PORT=3000
```

This uses local MongoDB without a password. Atlas or another cloud database is not needed. The app creates its collections and indexes automatically, including when the database is empty. No seed, import, migration, or manual database creation is needed.

## Install and run

Open a terminal in the project folder and run:

```bash
npm install
npm run build
npm start
```

Open **http://localhost:3000**. Keep the server running and use Ctrl+C to stop it.

On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

The build creates the Vue files in `dist/`. Express serves those files and the API on the same port. Open the app through the server, rather than opening `index.html` directly. The `/students`, `/courses`, and `/enrollments` pages also support direct links and refreshing.

A new database starts with empty lists. Add students and courses through the forms.

## How the data is handled

Mongoose models store students, courses, and enrollments in MongoDB. Student IDs and course IDs have unique indexes. Enrollments have a unique index on the student/course pair.

The API checks that both records exist before creating an enrollment. Related writes run one at a time within the server so a student or course cannot be deleted halfway through creating an enrollment. Deleting a record removes its enrollments first.

Phone numbers and ZIP codes are stored as text to preserve punctuation and leading zeroes. Student searches match all or part of a name and ignore capitalization. Course IDs are saved in uppercase.

## Tests

Build the app first, then run:

```bash
npm test
npx playwright install chromium
npm run test:browser
npm run test:package
```

The API and browser tests use a separate temporary MongoDB process. The first test run may download the MongoDB binary. These tests do not change the normal assignment database.

The tests cover adding, searching, deleting, duplicates, enrollments, deletion cleanup, saved data after restarting, page refreshes, and mobile layouts. Results are saved in `test-results/`. See `VERIFICATION.md` for the recorded results.

The GitHub workflow also runs a clean install, build, and tests.

## Main files

| Location | Purpose |
| --- | --- |
| `src/views/` | Students, courses, and enrollments pages |
| `src/components/` | Shared form fields, messages, and student table |
| `src/stores/` | Pinia student and course state |
| `src/api.js` | HTTP requests to the backend |
| `backend/models.js` | MongoDB models and indexes |
| `backend/app.js` | Express API routes |
| `backend/server.js` | Environment settings and server startup |
| `tests/` | API and browser tests |

## Submission checks

Keep `.env`, `package.json`, and `package-lock.json` in the repository. Do not include `node_modules/`. It is excluded by `.gitignore`, along with build output and test screenshots.

Check the tracked files with:

```bash
git ls-files .env
git ls-files node_modules
npm run test:package -- --git
```

The first command should show `.env`. The second should show nothing.

Submit the GitHub repository URL in Canvas and make sure the instructor can access it.

## Troubleshooting

- **MongoDB connection error:** start MongoDB and check the local connection string in `.env`.
- **Build missing:** run `npm run build` before starting the server.
- **Port already in use:** stop another copy of the server or change `PORT`.
- **npm network error:** check internet access and rerun the install command.

## References and AI assistance

- [Vue Composition API](https://vuejs.org/guide/quick-start.html)
- [Vue Router](https://router.vuejs.org/guide/essentials/history-mode.html)
- [Pinia](https://pinia.vuejs.org/core-concepts/)
- [Mongoose](https://mongoosejs.com/docs/guide.html)
- [Express static files](https://expressjs.com/en/starter/static-files.html)
- [MongoDB installation](https://www.mongodb.com/docs/manual/installation/)

ChatGPT/Codex assisted with the Vue and MongoDB migration, validation, tests, and documentation. The assignment allows AI assistance and requires the student to understand, test, and explain the submitted code.

