# Submission Guide – WD-SCH-003 (Student Attendance System)

Follow these steps in order. Everything below mirrors the official task page.

## 0. Before you submit – make it yours
The task rules say you should **understand and be able to explain the code** and the final submission should be your own work. Before recording the video:
- Read through `script.js` (it is commented by section) and try changing things: a colour, the 75 % threshold (`LOW_ATTENDANCE`), a new status, a new field on the student form.
- Be ready to explain: the data arrays, how `localStorage` saves them, how the router works, how attendance % is calculated, and how charts get their data.

## 1. Put the project on GitHub
```bash
cd attendpro
git init
git add .
git commit -m "Initial commit: project structure and HTML pages"
# make several meaningful commits as you work, e.g.:
#   "Add dashboard and charts", "Add leave management", "Improve mobile layout"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/student-attendance-system.git
git push -u origin main
```
The repository must be **public**, contain all source code, a `README.md` and proper commits. Edit the links at the top of `README.md` (live site, repo, YouTube). The README already contains the required task/blog link.

## 2. Deploy the live website
- **GitHub Pages:** repo → *Settings → Pages* → Source: *Deploy from a branch* → `main` / `(root)` → Save. Wait ~1 minute.
- **Netlify:** *Add new site → Deploy manually* → drag the `attendpro` folder.
- **Vercel:** *Add New → Project* → import the repo → Framework preset: *Other* → Deploy.

Open the live URL and log in with `admin@attendpro.com` / `admin123` to confirm it works.

## 3. Screenshots (8+)
Take desktop screenshots of each page and one mobile view (browser DevTools → device toolbar, ~390 px wide):

1. Dashboard
2. Student Management
3. Daily Attendance
4. Attendance Report
5. Student History
6. Analytics & Insights
7. Leave Management
8. Mobile view (with the sidebar open, if possible)

Extras worth adding: Class Management, Notifications, Export Center, Dark mode, Login page.

## 4. Project report (1–2 pages)
Use `PROJECT_REPORT.md` as your base: fill in your name and links, add a sentence or two in your own words under *Learning Outcomes* and *Challenges*, and export it to PDF/Word if you like.

## 5. Demo video (3–5 minutes) → upload to YouTube (Public or Unlisted)
Suggested script:

| Time | Show |
|---|---|
| 0:00–0:30 | Introduce yourself, the task (WD-SCH-003) and what AttendPro does |
| 0:30–1:15 | Login as Admin → Dashboard (stats, charts, alerts) |
| 1:15–2:00 | Students (add one, search, edit) and Classes |
| 2:00–2:50 | **Daily Attendance**: pick a class, mark statuses, bulk mark, save → Report page (filter, export CSV/PDF) |
| 2:50–3:30 | Student History, Analytics, Leave (apply → approve), Notifications, dark mode |
| 3:30–4:15 | Mobile view (DevTools) |
| 4:15–5:00 | Open the code in your editor: `index.html`, `style.css`, `script.js`, explain the data arrays and key functions |

The task requires the video to show **all pages, all source code files, the app running and the key features**.

**YouTube description** (paste and edit):
```
Student Attendance System (AttendPro) – Task WD-SCH-003 | Student Code: DAS-SCH-003
Free Web Development Internship – Data Alcott Systems
Built with HTML, CSS and JavaScript (no database).

GitHub: <your repo link>
Live site: <your live link>
Task / blog link: https://www.freeinternships.in/blog/
```

## 6. Submit on the blog
1. Register / log in: https://www.freeinternships.in/register.php
2. Open the blog: https://www.freeinternships.in/blog/
3. Create a new post and choose the **"Task Submit"** category.
4. Title: `Student Attendance System - DAS-SCH-003`
5. Include your **GitHub repository link** and **YouTube video link** (and the live website link).
6. Add a short description and upload your screenshots.
7. Submit the post.

**Sample post text**
```
Task: Student Attendance System (WD-SCH-003) – Student Code DAS-SCH-003

I built AttendPro, a complete attendance tracking and management platform using
HTML, CSS and JavaScript with no database (data stored in JS arrays + localStorage).
Features: role-based login, dashboard, student & class management, daily attendance
(Present/Absent/Late/Leave/Holiday) with bulk marking, reports with PDF/CSV export,
student history, analytics charts, leave management, simulated parent notifications,
dark mode, and a fully responsive layout.

GitHub: <link>
YouTube demo: <link>
Live website: <link>
```

## ✅ Final checklist
- [ ] Dashboard with attendance statistics
- [ ] Student Management (CRUD)
- [ ] Class Management
- [ ] Daily Attendance Marking
- [ ] Attendance Reports (Class/Date)
- [ ] Student Attendance History
- [ ] Attendance Analytics with Charts
- [ ] Leave Management
- [ ] Website responsive on all devices
- [ ] Navigation works correctly
- [ ] Code is clean and commented
- [ ] GitHub repository created (public, README, several commits)
- [ ] Live website deployed
- [ ] 8+ screenshots captured (desktop + mobile)
- [ ] Project report written
- [ ] Demo video recorded
- [ ] YouTube link is active (Public/Unlisted)
- [ ] All links shared in the blog submission
