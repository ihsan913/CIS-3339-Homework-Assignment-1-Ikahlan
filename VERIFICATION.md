# Test results

Last checked: November 27, 2026.

The checks below used a separate copy of all 31 files in the final upload folder. The app's source and configuration files matched that folder byte for byte.

| Check | Result |
| --- | --- |
| Production build | Passed: `npm run build` |
| API tests | Passed: 10 tests, 0 failures, 0 skipped |
| Browser tests | Passed: student, course, and enrollment workflows |
| Data persistence | Passed after restarting the server |
| Duplicate records | Student IDs, course IDs, and enrollments were rejected |
| Deletion cleanup | Student and course deletions removed related enrollments |
| Page navigation | Router navigation and direct page refresh passed |
| Mobile layout | Passed at 375px, including readable student IDs, phone numbers, and ZIP codes |
| Browser errors | No unexpected console or page errors during the test |
| Visual check | Desktop and all three mobile screenshots reviewed |
| Dependencies | Installed versions matched the package requirements |
| Submission files | Real `.env` and lockfile included; `node_modules` excluded |

The tests used a separate temporary real MongoDB database. The grader can use the local MongoDB Community Edition configuration included in `.env`.

The upload folder contains source files only. Install dependencies and build the frontend using the commands in the README. After uploading, check that GitHub includes the folders and the root `.env` file.

