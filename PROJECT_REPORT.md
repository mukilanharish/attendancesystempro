# Project Report – AttendPro: Student Attendance System

**Task ID:** WD-SCH-003 · **Student Code:** DAS-SCH-003 · **Internship:** Free Web Development Internship Online, Data Alcott Systems
**Name:** *(your name)* · **GitHub:** *(repo link)* · **Live site:** *(link)* · **Demo video:** *(YouTube link)*

---

## 1. Objective
To design and build **AttendPro**, a complete student attendance management system that lets teachers and administrators mark daily attendance, track absenteeism, manage leave requests, view analytics and export reports – entirely on the frontend, with no database. The project aims to practise structuring a multi-page application, managing application state in JavaScript, building responsive data-driven interfaces, and presenting data through charts.

## 2. Technologies Used
| Area | Technology |
|---|---|
| Structure | HTML5 (semantic tags, accessible forms, ARIA labels) |
| Styling | CSS3 (custom properties, Grid, Flexbox, media queries, dark theme, print styles) |
| Logic | Vanilla JavaScript (ES6+) – single-page navigation with hash routing |
| Charts | Chart.js (bar, line, doughnut) |
| PDF export | jsPDF + jsPDF-AutoTable |
| Icons / Fonts | Font Awesome, Google Fonts (Inter) |
| Storage | JavaScript arrays/objects persisted with `localStorage` (no database) |
| Tools | Git & GitHub, GitHub Pages / Netlify for hosting |

## 3. Features Implemented
**Core:** role-based login/register (Admin, Teacher); dashboard with daily statistics, class-wise chart, 7-day trend and alerts; student CRUD with search, filters and pagination; class and section management (classes 1–10, sections A–C, create/assign); daily attendance marking (Present, Absent, Late, Leave, Holiday) with remarks; attendance reports by class, date, student and month; individual student history with calendar and charts; analytics with weekly/monthly/yearly trends and generated insights; leave management with approve/reject workflow; fully responsive layout with sidebar and top bar.

**Bonus:** PDF and CSV export; simulated parent notifications (email/SMS); absenteeism alerts below 75 %; student profile with attendance; dark mode toggle; bulk attendance marking; global student search; print-friendly reports.

**Business rules:** attendance % = (Present + Late) ÷ working days (holidays excluded); approved leave automatically marks the attendance register as *Leave* and pre-fills future dates; Sundays default to *Holiday*; attendance cannot be marked for future dates; leave requests are validated for dates and overlaps; duplicate roll numbers per class are blocked.

## 4. Application Design
The app is a single `index.html` with one `<section>` per module. A small hash router shows the active section and calls its render function. All data lives in a `db` object (students, classes, attendance, leaves, users, notifications) that is saved to `localStorage` after every change. Reusable helpers cover tallying statistics, pagination, modals, toasts, charts and CSV/PDF export. Roles are enforced in the UI (Teachers cannot delete students or manage classes).

## 5. Learning Outcomes
- Planning a multi-module application and defining a clean data model without a database.
- Writing modular, commented JavaScript: state management, event delegation, rendering from data.
- Building responsive layouts with CSS Grid/Flexbox and media queries, including a mobile hamburger menu.
- Visualising data with Chart.js and generating CSV/PDF files in the browser.
- Form validation, edge-case handling (overlapping leaves, duplicate roll numbers, future dates) and accessibility basics.
- Version control with Git and deploying a static site.

## 6. Challenges and How They Were Solved
| Challenge | Solution |
|---|---|
| Keeping attendance statistics consistent across pages | One shared grouping/tally helper used by the dashboard, reports, analytics and exports |
| Defining attendance % with holidays and leave | Documented rule: holidays excluded; Late counts as attended |
| Large tables on small screens | Scrollable table wrappers, collapsing sidebar, wrapping status buttons |
| Dashboard looking empty on holidays/Sundays | Dashboard falls back to the latest day with data and explains why |
| Charts restyling in dark mode | Chart colours read from the current theme and charts are re-drawn on toggle |
| Persisting data without a database | `localStorage` with safe load/save and a one-click "Reset demo data" |

## 7. Conclusion
AttendPro meets every required module and bonus feature of the task while remaining a lightweight, dependency-free frontend project. Possible future work: a real backend and database, hashed authentication, real SMS/email gateways, QR/biometric check-in and parent login portals.
