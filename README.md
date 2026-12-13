# 📋 AttendPro – Student Attendance System

A complete, frontend-only **student attendance tracking and management platform** built with **HTML5, CSS3 and vanilla JavaScript** (Chart.js for charts, jsPDF for PDF export). No database or backend is needed – all data lives in JavaScript arrays and is persisted in the browser with `localStorage`.

- **Task ID:** WD-SCH-003 · **Student Code:** DAS-SCH-003
- **Internship:** Free Web Development Internship Online – Data Alcott Systems
- **Task page:** https://www.freeinternships.in/web-development-internship/web-development-internship-free-online-complete-attendance-tracking-management-platform-wd-sch-003.php
- **Blog / submission link:** https://www.freeinternships.in/blog/

| | |
|---|---|
| 🔗 Live website | `https://YOUR-USERNAME.github.io/student-attendance-system/` *(replace after deploying)* |
| 💻 GitHub repo | `https://github.com/YOUR-USERNAME/student-attendance-system` |
| 🎥 YouTube demo | *(paste your link here)* |

---

## ✨ Features

### Modules (all required pages)
| Module | What it does |
|---|---|
| **Login / Register** | Role-based authentication (Admin, Teacher) with validation; session kept in `localStorage` |
| **Dashboard** | Today's stats, class-wise attendance chart, 7-day trend, absenteeism alerts, pending leaves, "classes still to mark" banner |
| **Student Management** | Add / edit / delete / view students, search, class & section filters, pagination, CSV export, attendance % per student |
| **Class Management** | Classes 1–10 × sections A, B, C (30 classes), create classes, edit class teacher, assign students, delete empty classes |
| **Daily Attendance** | Mark **Present / Absent / Late / Leave / Holiday**, remarks, *bulk marking* (all / selected), approved leaves pre-filled, Sunday auto-holiday |
| **Attendance Report** | Daily, weekly, monthly or custom range; filter by class, student, status; summary or detailed view; CSV / PDF / Print |
| **Student History** | Profile, stats, status doughnut, monthly % chart, month calendar heat-map, leave history, full record table |
| **Analytics & Insights** | Weekly / monthly / yearly trends, status split, class comparison, weekday absence pattern, auto-generated insights, at-risk students |
| **Leave Management** | Apply, approve / reject (with note), overlap & date validation, approved leave auto-marks attendance |
| **Notifications** | Simulated parent alerts (absence, low attendance, leave updates), custom messages, unread badge |
| **Export Center** | PDF / CSV for records, summary, low-attendance list, class report, student directory, leave register |

### Bonus features included
✅ Export reports (PDF/CSV) · ✅ Simulated email/SMS notifications · ✅ Trend charts · ✅ Absenteeism alerts (below 75%) · ✅ Student profile with attendance · ✅ **Dark mode** · ✅ Bulk attendance marking · ✅ Global student search · ✅ Print-friendly reports

### Design
- Colors: Green `#10B981`, White `#FFFFFF`, Light Green `#D1FAE5`; Inter font
- Sidebar with icons + top navigation bar; hamburger menu on mobile
- Fully responsive (desktop, tablet, mobile)

---

## 🚀 Run it locally

No build step. Either:

```bash
# Option 1 – just open the file
open index.html            # macOS  (or double-click index.html)

# Option 2 – tiny local server (recommended)
python3 -m http.server 8000
# then visit http://localhost:8000
```

> An internet connection is needed for the CDN libraries (Font Awesome, Google Fonts, Chart.js, jsPDF). Without it the app still works; charts/PDF show a friendly fallback message.

### Demo accounts
| Role | Email | Password |
|---|---|---|
| Admin | `admin@attendpro.com` | `admin123` |
| Teacher | `teacher@attendpro.com` | `teacher123` |

You can also create your own account on the **Register** tab.

**Roles:** Admins can do everything. Teachers can mark attendance, manage students, review leaves and send notifications, but cannot delete students, or create/edit/delete classes.

Use **Reset demo data** (bottom of the sidebar) to restore the sample data at any time.

---

## 🗂️ Project structure

```
attendpro/
├── index.html            # Page structure: auth screen, sidebar, all 10 pages, modal
├── style.css             # Theme, layout, responsive rules, dark mode, print styles
├── script.js             # All application logic (see sections below)
├── README.md
├── PROJECT_REPORT.md     # 1–2 page report (Objective, Tech, Features, Learning, Challenges)
└── SUBMISSION_GUIDE.md   # Deploy steps, screenshot list, video script, blog post text
```

`script.js` is organised in numbered sections: constants & utilities → data store & demo seed → statistics helpers → UI helpers → charts & export → authentication → router → pages → events & start-up.

## 🧱 Data model (JavaScript arrays – no database)

```js
students   = [{ id, name, class, section, roll_no, parent_name, parent_phone, address }]
classes    = [{ id: "5-A", class_name, section, class_teacher }]
attendance = [{ id, student_id, class_id, date: "YYYY-MM-DD", status, remarks }]
leaves     = [{ id, student_id, from_date, to_date, type, reason, status, remark, applied_on }]
users      = [{ id, name, email, password, role }]        // simulated login
notifications = [{ id, type, student_id, to, channel, message, at, read }]
```
Status values: `Present · Absent · Late · Leave · Holiday`.

**How attendance % is calculated:** `(Present + Late) ÷ working days`, where working days = Present + Absent + Late + Leave. Holidays (Sundays, school holidays) are excluded. Students below **75 %** are flagged.

---

## 🌐 Deploy (free)

**GitHub Pages:** push the repo → *Settings → Pages → Deploy from branch → `main` / root* → site appears at `https://YOUR-USERNAME.github.io/REPO-NAME/`.
**Netlify / Vercel:** drag-and-drop the folder (or import the repo); no build command, publish directory is the root.

See `SUBMISSION_GUIDE.md` for the full checklist.

## 🔒 Notes
- This is a learning/demo project: passwords are stored in plain text in `localStorage` and notifications are simulated. A real system needs a backend, hashed passwords and a real messaging service.
- Data is stored per browser; clearing site data resets the app to the demo data.

---

*Task link (as required by the submission guidelines):* https://www.freeinternships.in/blog/
