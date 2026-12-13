/* =========================================================================
   AttendPro – Student Attendance System
   Frontend-only (no database): all data lives in JavaScript arrays/objects
   and is persisted to localStorage so it survives page reloads.

   Sections
   1. Constants & utilities        6. Authentication
   2. Data store & demo seed       7. Router
   3. Statistics helpers           8. Pages (dashboard … export center)
   4. UI helpers (toast, modal…)   9. Event wiring & start-up
   5. Charts & export helpers
   ========================================================================= */
'use strict';

/* ===================== 1. CONSTANTS & UTILITIES ===================== */
const STORAGE_KEY = 'attendpro_data_v1';
const SESSION_KEY = 'attendpro_session_v1';
const THEME_KEY = 'attendpro_theme';
const STATUSES = ['Present', 'Absent', 'Late', 'Leave', 'Holiday'];
const STATUS_ICON = { Present: '✅', Absent: '❌', Late: '⏰', Leave: '📝', Holiday: '🎯' };
const STATUS_COLOR = { Present: '#10B981', Absent: '#EF4444', Late: '#F59E0B', Leave: '#3B82F6', Holiday: '#8B5CF6' };
const SECTIONS = ['A', 'B', 'C'];
const LOW_ATTENDANCE = 75;     // % below which a student is flagged
const PAGE_SIZE = 10;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayStr = () => iso(new Date());
const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return iso(d); };
const fmtDate = s => parseDate(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const fmtShort = s => parseDate(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
const isSunday = s => parseDate(s).getDay() === 0;
const dayName = s => DAY_NAMES[parseDate(s).getDay()];
const monthLabel = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }); };
const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000) + 1;
const initials = name => String(name).trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const hashQuery = () => new URLSearchParams((location.hash.split('?')[1]) || '');

/* ===================== 2. DATA STORE & DEMO SEED ===================== */
let db = null;
let attIdx = null; // fast lookup "studentId|date" -> record

function loadDb() {
  try { db = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { db = null; }
  if (!db || !Array.isArray(db.students) || !db.seq) { createDemoData(); }
  attIdx = null;
}
function saveDb() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); }
  catch (e) { toast('Browser storage is unavailable – changes will be lost on reload.', 'warn'); }
}
function nextId(key) { db.seq[key] = (db.seq[key] || 0) + 1; return db.seq[key]; }

function getIdx() {
  if (!attIdx) { attIdx = new Map(); db.attendance.forEach(a => attIdx.set(a.student_id + '|' + a.date, a)); }
  return attIdx;
}
const getRec = (sid, date) => getIdx().get(sid + '|' + date);
function setRec(sid, cid, date, status, remarks) {
  const ex = getRec(sid, date);
  if (ex) { ex.status = status; ex.remarks = remarks || ''; ex.class_id = cid; return ex; }
  const rec = { id: nextId('attendance'), student_id: sid, class_id: cid, date, status, remarks: remarks || '' };
  db.attendance.push(rec); getIdx().set(sid + '|' + date, rec);
  return rec;
}

// Small deterministic random generator so the demo data is always the same
function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createDemoData() {
  const r = rng(2026);
  const teachers = ['Mrs. Lakshmi Iyer', 'Mr. Rohan Verma', 'Ms. Kavya Nair', 'Mr. Arjun Menon', 'Mrs. Sunita Rao', 'Mr. Imran Khan', 'Ms. Deepa Joseph', 'Mr. Vikram Singh', 'Mrs. Meera Pillai', 'Mr. Suresh Babu'];
  db = {
    users: [
      { id: 1, name: 'Admin User', email: 'admin@attendpro.com', password: 'admin123', role: 'Admin' },
      { id: 2, name: 'Teacher Demo', email: 'teacher@attendpro.com', password: 'teacher123', role: 'Teacher' }
    ],
    classes: [], students: [], attendance: [], leaves: [], notifications: [],
    seq: { users: 2, students: 0, attendance: 0, leaves: 0, notifications: 0 }
  };
  for (let c = 1; c <= 10; c++) for (const s of SECTIONS) db.classes.push({ id: `${c}-${s}`, class_name: String(c), section: s, class_teacher: teachers[c - 1] });

  const first = ['Aarav', 'Priya', 'Rohan', 'Ananya', 'Karthik', 'Divya', 'Vihaan', 'Sneha', 'Arjun', 'Meera', 'Ishaan', 'Kavya', 'Rahul', 'Nisha', 'Aditya', 'Pooja', 'Dev', 'Riya', 'Siddharth', 'Tanvi', 'Harsh', 'Lakshmi', 'Varun', 'Aisha'];
  const last = ['Sharma', 'Patel', 'Reddy', 'Iyer', 'Nair', 'Gupta', 'Singh', 'Menon', 'Kumar', 'Das', 'Joshi', 'Mehta'];
  const cities = ['Mumbai', 'Delhi', 'Chennai', 'Coimbatore', 'Bengaluru', 'Hyderabad', 'Pune', 'Kochi'];
  const seeded = ['3-A', '5-A', '5-B', '6-A', '7-A', '8-A', '9-A', '10-A'];
  seeded.forEach((cid, ci) => {
    const [cn, sec] = cid.split('-');
    for (let i = 0; i < 7; i++) {
      const ln = last[(ci * 3 + i) % last.length];
      db.students.push({
        id: nextId('students'), name: `${first[(ci * 7 + i) % first.length]} ${ln}`, class: cn, section: sec,
        roll_no: pad(i + 1), parent_name: `${i % 2 ? 'Mrs.' : 'Mr.'} ${ln}`,
        parent_phone: '+91 9' + String(Math.floor(r() * 1e9)).padStart(9, '0'),
        address: `${10 + Math.floor(r() * 400)}, ${cities[(ci + i) % cities.length]}`
      });
    }
  });

  // ~40 days of history (Sundays + one weekday are holidays) and part of today
  const today = todayStr();
  const remarks = ['Sick', 'Fever', 'Family function', 'Travelling', ''];
  for (let off = -40; off <= 0; off++) {
    const d = addDays(today, off);
    const sunday = isSunday(d);
    if (off === 0 && sunday) continue;
    db.students.forEach((st, idx) => {
      if (off === 0 && seeded.indexOf(`${st.class}-${st.section}`) >= 5) return; // leave 3 classes unmarked today
      let status, note = '';
      if (sunday || off === -17) { status = 'Holiday'; note = sunday ? 'Sunday' : 'School holiday'; }
      else {
        const pAbs = idx % 11 === 4 ? 0.28 : 0.05;   // a few students with poor attendance
        const x = r();
        if (x < pAbs) { status = 'Absent'; note = remarks[Math.floor(r() * 4)]; }
        else if (x < pAbs + 0.05) status = 'Late';
        else if (x < pAbs + 0.07) { status = 'Leave'; note = 'Informed by parent'; }
        else status = 'Present';
      }
      db.attendance.push({ id: nextId('attendance'), student_id: st.id, class_id: `${st.class}-${st.section}`, date: d, status, remarks: note });
    });
  }
  attIdx = null;

  // a few leave requests + notifications
  const mk = (si, from, to, type, reason, status, remark) => {
    const ap = addDays(from, -2);
    const lv = { id: nextId('leaves'), student_id: db.students[si].id, from_date: from, to_date: to, type, reason, status, remark: remark || '', applied_on: ap > today ? today : ap };
    db.leaves.push(lv); return lv;
  };
  const approved = mk(2, addDays(today, -6), addDays(today, -5), 'Sick', 'Viral fever, doctor advised rest', 'Approved', 'Get well soon');
  applyLeaveToAttendance(approved);
  mk(10, addDays(today, 1), addDays(today, 2), 'Family', 'Attending a family wedding out of town', 'Pending');
  mk(17, addDays(today, 2), addDays(today, 2), 'Medical', 'Dental appointment', 'Pending');
  mk(25, addDays(today, -12), addDays(today, -11), 'Personal', 'Personal work at home', 'Rejected', 'Please attach a note from parents');
  pushNotification('leave', db.students[2], `Leave approved for ${db.students[2].name} (${fmtDate(approved.from_date)} – ${fmtDate(approved.to_date)}).`, 'seed:leave:1');
  const chronic = db.students[4];
  pushNotification('low', chronic, `Attendance alert: ${chronic.name}'s attendance has dropped below ${LOW_ATTENDANCE}%. Please contact the class teacher.`, 'seed:low:4');
  saveDb();
}

/* ===================== 3. STATISTICS HELPERS ===================== */
const classId = s => `${s.class}-${s.section}`;
const classLabel = cid => { const [c, s] = cid.split('-'); return `Class ${c} - ${s}`; };
const byRoll = (a, b) => a.roll_no.localeCompare(b.roll_no, undefined, { numeric: true });
const getStudent = id => db.students.find(s => s.id === Number(id));
const studentsIn = cid => db.students.filter(s => classId(s) === cid).sort(byRoll);
const sortedClasses = () => [...db.classes].sort((a, b) => Number(a.class_name) - Number(b.class_name) || a.section.localeCompare(b.section));
const sortedStudents = list => [...list].sort((a, b) => Number(a.class) - Number(b.class) || a.section.localeCompare(b.section) || byRoll(a, b));
const makeClsOf = () => { const m = new Map(db.students.map(s => [s.id, classId(s)])); return a => m.get(a.student_id); };

const newTally = () => ({ Present: 0, Absent: 0, Late: 0, Leave: 0, Holiday: 0, total: 0, pct: null });
function finishTally(t) {
  t.total = t.Present + t.Absent + t.Late + t.Leave;                       // working days (holidays excluded)
  t.pct = t.total ? Math.round(((t.Present + t.Late) / t.total) * 1000) / 10 : null; // Late counts as attended
  return t;
}
function tally(list) { const t = newTally(); for (const a of list) if (a.status in t) t[a.status]++; return finishTally(t); }
function groupTally(from, to, keyFn, filterFn) {
  const m = new Map();
  for (const a of db.attendance) {
    if (a.date < from || a.date > to) continue;
    if (filterFn && !filterFn(a)) continue;
    const k = keyFn(a); let t = m.get(k);
    if (!t) { t = newTally(); m.set(k, t); }
    if (a.status in t) t[a.status]++;
  }
  m.forEach(finishTally);
  return m;
}
function overall(from, to, filterFn) { return groupTally(from, to, () => 'all', filterFn).get('all') || finishTally(newTally()); }
function studentTally(sid, from = '0000-01-01', to = '9999-12-31') { return tally(db.attendance.filter(a => a.student_id === Number(sid) && a.date >= from && a.date <= to)); }

// Latest date that has real (non-holiday) attendance – used by the dashboard
function referenceDate() {
  let d = todayStr();
  for (let i = 0; i < 150; i++) { if (db.attendance.some(a => a.date === d && a.status !== 'Holiday')) return d; d = addDays(d, -1); }
  return todayStr();
}
function lowList(from, to, cls) {
  const clsOf = makeClsOf();
  const map = groupTally(from, to, a => a.student_id, cls ? a => clsOf(a) === cls : null);
  return db.students.map(st => ({ st, t: map.get(st.id) })).filter(x => x.t && x.t.total >= 5 && x.t.pct < LOW_ATTENDANCE).sort((a, b) => a.t.pct - b.t.pct);
}
function approvedLeaveOn(sid, date) { return db.leaves.find(l => l.student_id === sid && l.status === 'Approved' && l.from_date <= date && l.to_date >= date); }
function applyLeaveToAttendance(lv) {
  const st = getStudent(lv.student_id); if (!st) return;
  const t = todayStr(); let d = lv.from_date;
  while (d <= lv.to_date && d <= t) {
    const ex = getRec(st.id, d);
    if (!isSunday(d) && !(ex && ex.status === 'Holiday')) setRec(st.id, classId(st), d, 'Leave', `Approved leave: ${lv.type}`);
    d = addDays(d, 1);
  }
}
function pushNotification(type, student, message, ref) {
  if (ref && db.notifications.some(n => n.ref === ref)) return false;
  db.notifications.unshift({
    id: nextId('notifications'), type, ref: ref || '', student_id: student ? student.id : null,
    to: student ? `${student.parent_name} (${student.parent_phone})` : 'All parents',
    channel: 'Email + SMS (simulated)', message, at: new Date().toISOString(), read: false
  });
  return true;
}
function nextRoll(cid) {
  const used = studentsIn(cid).map(s => parseInt(s.roll_no, 10)).filter(n => !isNaN(n));
  return pad((used.length ? Math.max(...used) : 0) + 1);
}

/* ===================== 4. UI HELPERS ===================== */
const ui = {
  students: { q: '', cls: '', sec: '', page: 1 },
  reports: { page: 1, init: false },
  history: { cls: '', sid: null, cal: null, page: 1 },
  leaves: { tab: 'list', preset: null },
  att: { date: '', cls: '', rows: {} }
};
let currentUser = null;
let currentPage = 'dashboard';

function toast(msg, type = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + type; el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), 3600);
}
function openModal(title, bodyHtml) {
  $('#modalTitle').textContent = title; $('#modalBody').innerHTML = bodyHtml;
  $('#modal').classList.add('open'); $('#modal').setAttribute('aria-hidden', 'false');
  const f = $('#modalBody input, #modalBody select, #modalBody textarea, #modalBody button'); if (f) f.focus();
}
function closeModal() { $('#modal').classList.remove('open'); $('#modal').setAttribute('aria-hidden', 'true'); $('#modalBody').innerHTML = ''; }
function confirmBox(message, onYes, okLabel = 'Delete') {
  openModal('Please confirm', `<p>${message}</p><div class="modal-actions"><button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-danger" type="button" id="confirmYes">${esc(okLabel)}</button></div>`);
  $('#confirmYes').addEventListener('click', () => { closeModal(); onYes(); });
}
function fillSelect(el, options, value) {
  el.innerHTML = options.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
  if (value !== undefined && value !== null && options.some(o => String(o[0]) === String(value))) el.value = value;
}
function classOptions(allLabel, onlyWithStudents) {
  const list = sortedClasses().filter(c => !onlyWithStudents || studentsIn(c.id).length);
  const opts = list.map(c => [c.id, `${classLabel(c.id)}${onlyWithStudents ? ` (${studentsIn(c.id).length})` : ''}`]);
  return allLabel ? [['', allLabel], ...opts] : opts;
}
function paginate(arr, page) { const pages = Math.max(1, Math.ceil(arr.length / PAGE_SIZE)); const p = Math.min(Math.max(1, page), pages); return { items: arr.slice((p - 1) * PAGE_SIZE, p * PAGE_SIZE), page: p, pages, total: arr.length }; }
function renderPager(el, key, pg) {
  if (!pg.total) { el.innerHTML = ''; return; }
  if (pg.pages <= 1) { el.innerHTML = `<span class="info">${pg.total} record${pg.total > 1 ? 's' : ''}</span>`; return; }
  const start = Math.max(1, Math.min(pg.page - 2, pg.pages - 4)), end = Math.min(pg.pages, start + 4);
  let h = `<button data-action="page" data-key="${key}" data-page="${pg.page - 1}" ${pg.page <= 1 ? 'disabled' : ''} aria-label="Previous">‹</button>`;
  for (let i = start; i <= end; i++) h += `<button class="${i === pg.page ? 'active' : ''}" data-action="page" data-key="${key}" data-page="${i}">${i}</button>`;
  h += `<button data-action="page" data-key="${key}" data-page="${pg.page + 1}" ${pg.page >= pg.pages ? 'disabled' : ''} aria-label="Next">›</button><span class="info">${pg.total} records</span>`;
  el.innerHTML = h;
}
const statusBadge = st => st ? `<span class="badge ${st.toLowerCase()}">${STATUS_ICON[st] || ''} ${esc(st)}</span>` : '<span class="badge none">Not marked</span>';
const pctClass = p => p === null ? '' : p < LOW_ATTENDANCE ? 'low' : p < 85 ? 'mid' : 'ok';
const pctText = p => p === null ? '–' : p.toFixed(1) + '%';
const pctCell = p => p === null ? '<span class="muted">–</span>' : `<span class="pct ${pctClass(p)}">${pctText(p)}</span>`;
const barHtml = p => `<div class="bar ${p !== null && p < LOW_ATTENDANCE ? 'low' : p !== null && p < 85 ? 'mid' : ''}"><span style="width:${p === null ? 0 : Math.max(2, p)}%"></span></div>`;
const isAdmin = () => currentUser && currentUser.role === 'Admin';
const statCard = (icon, num, label, cls = '') => `<div class="stat ${cls}"><div class="ico"><i class="fa-solid ${icon}"></i></div><div><div class="num">${num}</div><div class="lbl">${label}</div></div></div>`;
function updateBell() {
  const n = db.notifications.filter(x => !x.read).length;
  const b = $('#bellBadge'); b.textContent = n > 99 ? '99+' : n; b.classList.toggle('hidden', n === 0);
}

/* ===================== 5. CHARTS & EXPORT HELPERS ===================== */
const charts = {};
function chartTheme() { const dark = document.documentElement.dataset.theme === 'dark'; return { text: dark ? '#94b0a4' : '#64748b', grid: dark ? 'rgba(148,176,164,.16)' : 'rgba(100,116,139,.16)' }; }
function drawChart(id, cfg) {
  const el = document.getElementById(id); if (!el) return;
  const box = el.parentElement; let msg = box.querySelector('.chart-msg');
  if (!window.Chart) {
    el.style.display = 'none';
    if (!msg) { msg = document.createElement('p'); msg.className = 'chart-msg'; msg.textContent = 'Charts need the Chart.js library (internet connection required for the CDN).'; box.appendChild(msg); }
    return;
  }
  if (msg) msg.remove(); el.style.display = '';
  if (charts[id]) charts[id].destroy();
  const th = chartTheme();
  Chart.defaults.color = th.text; Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
  cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false }, cfg.options || {});
  charts[id] = new Chart(el, cfg);
}
function axes(pct) {
  const th = chartTheme();
  return {
    x: { grid: { display: false } },
    y: Object.assign({ grid: { color: th.grid }, beginAtZero: true }, pct ? { min: 0, max: 100, ticks: { callback: v => v + '%' } } : { ticks: { precision: 0 } })
  };
}

function csvCell(v) { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }
function triggerDownload(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 600);
}
function downloadCsv(file, headers, rows) {
  const text = '﻿' + [headers, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n');
  triggerDownload(new Blob([text], { type: 'text/csv;charset=utf-8;' }), file + '.csv');
  toast('CSV downloaded');
}
function downloadPdf(file, title, subtitle, headers, rows) {
  if (!(window.jspdf && window.jspdf.jsPDF)) { toast('PDF library not loaded (check internet). Opening the print dialog instead.', 'warn'); window.print(); return; }
  const doc = new window.jspdf.jsPDF({ orientation: headers.length > 7 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  doc.setFontSize(16); doc.setTextColor(5, 150, 105); doc.text('AttendPro - ' + title, 40, 42);
  doc.setFontSize(9); doc.setTextColor(100); doc.text(subtitle + '  |  Generated ' + new Date().toLocaleString('en-IN'), 40, 58);
  if (typeof doc.autoTable === 'function') {
    doc.autoTable({ head: [headers], body: rows.map(r => r.map(c => String(c ?? ''))), startY: 72, styles: { fontSize: 8, cellPadding: 4 }, headStyles: { fillColor: [16, 185, 129] }, alternateRowStyles: { fillColor: [236, 253, 245] } });
  } else {
    let y = 80; doc.setFontSize(8); doc.setTextColor(0);
    [headers, ...rows].forEach(r => { doc.text(r.join('  |  ').slice(0, 150), 40, y); y += 12; if (y > 800) { doc.addPage(); y = 40; } });
  }
  doc.save(file + '.pdf'); toast('PDF downloaded');
}

/* ===================== 6. AUTHENTICATION ===================== */
function showAuth() { $('#appShell').classList.add('hidden'); $('#authScreen').classList.remove('hidden'); document.body.removeAttribute('data-role'); }
function enterApp(user) {
  currentUser = user; localStorage.setItem(SESSION_KEY, String(user.id));
  document.body.dataset.role = user.role.toLowerCase();
  $('#userName').textContent = user.name; $('#userRole').textContent = user.role; $('#userAvatar').textContent = initials(user.name);
  $('#authScreen').classList.add('hidden'); $('#appShell').classList.remove('hidden');
  updateBell(); route();
}
function logout() { localStorage.removeItem(SESSION_KEY); currentUser = null; showAuth(); }
function setAuthTab(tab) {
  $$('[data-auth]').forEach(b => b.classList.toggle('active', b.dataset.auth === tab));
  $('#loginForm').classList.toggle('hidden', tab !== 'login'); $('#registerForm').classList.toggle('hidden', tab !== 'register');
}
function handleLogin(e) {
  e.preventDefault();
  const email = $('#loginEmail').value.trim().toLowerCase(), pw = $('#loginPassword').value;
  const err = $('#loginError'); err.textContent = '';
  if (!email || !pw) { err.textContent = 'Please enter your email and password.'; return; }
  const u = db.users.find(x => x.email.toLowerCase() === email && x.password === pw);
  if (!u) { err.textContent = 'Invalid email or password.'; return; }
  $('#loginForm').reset(); enterApp(u);
}
function handleRegister(e) {
  e.preventDefault();
  const name = $('#regName').value.trim(), email = $('#regEmail').value.trim().toLowerCase(), pw = $('#regPassword').value, role = $('#regRole').value;
  const err = $('#regError'); err.textContent = '';
  if (name.length < 2) { err.textContent = 'Please enter your full name.'; return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Please enter a valid email address.'; return; }
  if (pw.length < 6) { err.textContent = 'Password must be at least 6 characters.'; return; }
  if (db.users.some(u => u.email.toLowerCase() === email)) { err.textContent = 'An account with this email already exists.'; return; }
  const u = { id: nextId('users'), name, email, password: pw, role };
  db.users.push(u); saveDb(); $('#registerForm').reset(); toast('Account created. Welcome, ' + name + '!'); enterApp(u);
}

/* ===================== 7. ROUTER ===================== */
const PAGES = {
  dashboard: { title: 'Dashboard', render: () => renderDashboard() },
  students: { title: 'Student Management', render: () => renderStudents() },
  classes: { title: 'Class Management', render: () => renderClasses() },
  attendance: { title: 'Daily Attendance', render: () => renderAttendance() },
  reports: { title: 'Attendance Report', render: () => renderReports() },
  history: { title: 'Student History', render: () => renderHistory() },
  analytics: { title: 'Analytics & Insights', render: () => renderAnalytics() },
  leaves: { title: 'Leave Management', render: () => renderLeaves() },
  notifications: { title: 'Notifications', render: () => renderNotifications() },
  exports: { title: 'Export Center', render: () => renderExports() }
};
function route() {
  if (!currentUser) return;
  const key = (location.hash || '#dashboard').slice(1).split('?')[0];
  currentPage = PAGES[key] ? key : 'dashboard';
  $$('.page').forEach(p => p.classList.toggle('active', p.id === currentPage));
  $$('#navLinks a').forEach(a => a.classList.toggle('active', a.dataset.page === currentPage));
  $('#pageTitle').textContent = PAGES[currentPage].title;
  document.title = `${PAGES[currentPage].title} · AttendPro`;
  closeSidebar();
  PAGES[currentPage].render();
  window.scrollTo(0, 0);
}
const refresh = () => { if (currentUser) { PAGES[currentPage].render(); updateBell(); } };
function openSidebar() { $('#sidebar').classList.add('open'); $('#sidebarBackdrop').classList.add('show'); }
function closeSidebar() { $('#sidebar').classList.remove('open'); $('#sidebarBackdrop').classList.remove('show'); }

/* ===================== 8. PAGES ===================== */

/* ---------- Dashboard ---------- */
function renderDashboard() {
  const t = todayStr(), ref = referenceDate();
  $('#dashDate').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const day = overall(ref, ref);
  const pendingLeaves = db.leaves.filter(l => l.status === 'Pending');

  let banner = '';
  if (ref !== t) {
    banner = `<div class="notice warn">${isSunday(t) ? 'Today is Sunday (holiday).' : 'No attendance has been marked yet today.'} Showing the latest marked day: <strong>${fmtDate(ref)}</strong>. <a href="#attendance">Mark attendance →</a></div>`;
  } else {
    const marked = new Set(db.attendance.filter(a => a.date === t).map(a => a.class_id));
    const pend = sortedClasses().filter(c => studentsIn(c.id).length && !marked.has(c.id));
    banner = pend.length
      ? `<div class="notice warn">${pend.length} class${pend.length > 1 ? 'es are' : ' is'} still pending today: ${pend.slice(0, 6).map(c => c.id).join(', ')}${pend.length > 6 ? '…' : ''}. <a href="#attendance">Mark now →</a></div>`
      : '<div class="notice">✅ Attendance is marked for every class today.</div>';
  }
  $('#dashBanner').innerHTML = banner;

  $('#dashStats').innerHTML =
    statCard('fa-user-graduate', db.students.length, 'Total students') +
    statCard('fa-circle-check', day.Present, 'Present') +
    statCard('fa-circle-xmark', day.Absent, 'Absent', 'red') +
    statCard('fa-clock', day.Late, 'Late', 'amber') +
    statCard('fa-calendar-minus', day.Leave, 'On leave', 'blue') +
    statCard('fa-percent', pctText(day.pct), 'Attendance rate') +
    statCard('fa-hourglass-half', pendingLeaves.length, 'Pending leaves', 'purple');

  // class-wise chart for the reference date
  $('#dashClassDate').textContent = fmtDate(ref);
  const byClass = groupTally(ref, ref, a => a.class_id);
  const cls = sortedClasses().filter(c => byClass.get(c.id) && byClass.get(c.id).total > 0);
  drawChart('chartDashClass', {
    type: 'bar',
    data: { labels: cls.map(c => c.id), datasets: [{ label: 'Attendance %', data: cls.map(c => byClass.get(c.id).pct), backgroundColor: cls.map(c => byClass.get(c.id).pct < LOW_ATTENDANCE ? '#EF4444' : '#10B981'), borderRadius: 6 }] },
    options: { plugins: { legend: { display: false } }, scales: axes(true) }
  });

  // 7-day trend
  const days = []; for (let i = 6; i >= 0; i--) days.push(addDays(ref, -i));
  const byDate = groupTally(days[0], ref, a => a.date);
  drawChart('chartDashTrend', {
    type: 'line',
    data: { labels: days.map(fmtShort), datasets: [{ label: 'Attendance %', data: days.map(d => byDate.get(d) ? byDate.get(d).pct : null), borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,.15)', fill: true, tension: .35, spanGaps: true, pointRadius: 4, pointBackgroundColor: '#10B981' }] },
    options: { plugins: { legend: { display: false } }, scales: axes(true) }
  });

  // alerts + pending leaves
  const low = lowList(addDays(ref, -29), ref).slice(0, 6);
  $('#dashAlerts').innerHTML = low.length ? low.map(({ st, t: tl }) => `
    <div class="list-item"><span class="avatar">${esc(initials(st.name))}</span>
      <div class="grow"><div class="title"><a href="#history?student=${st.id}">${esc(st.name)}</a> <span class="muted small">· ${esc(classId(st))}</span></div>${barHtml(tl.pct)}</div>
      <span class="pct low">${pctText(tl.pct)}</span>
      <button class="btn btn-outline btn-sm" type="button" data-action="notifyStudent" data-id="${st.id}" title="Send parent alert (simulated)"><i class="fa-solid fa-bell"></i></button>
    </div>`).join('') : '<p class="empty">🎉 No students below 75% in the last 30 days.</p>';

  $('#dashLeaves').innerHTML = pendingLeaves.length ? pendingLeaves.slice(0, 5).map(l => {
    const st = getStudent(l.student_id); if (!st) return '';
    return `<div class="list-item"><div class="grow"><div class="title">${esc(st.name)} <span class="muted small">· ${esc(classId(st))}</span></div>
      <div class="muted small">${fmtDate(l.from_date)}${l.to_date !== l.from_date ? ' – ' + fmtDate(l.to_date) : ''} · ${esc(l.type)}</div></div>
      <button class="btn btn-primary btn-sm" type="button" data-action="reviewLeave" data-id="${l.id}" data-st="Approved">Approve</button>
      <button class="btn btn-outline btn-sm" type="button" data-action="reviewLeave" data-id="${l.id}" data-st="Rejected">Reject</button></div>`;
  }).join('') : '<p class="empty">No pending leave requests.</p>';
}

/* ---------- Students ---------- */
function renderStudents() {
  const q = hashQuery();
  if (q.get('class')) { const [c, s] = q.get('class').split('-'); ui.students.cls = c; ui.students.sec = s || ''; ui.students.page = 1; history.replaceState(null, '', '#students'); }
  const nums = [...new Set(db.classes.map(c => c.class_name))].sort((a, b) => a - b);
  const secs = [...new Set(db.classes.map(c => c.section))].sort();
  fillSelect($('#studentClass'), [['', 'All classes'], ...nums.map(n => [n, 'Class ' + n])], ui.students.cls);
  fillSelect($('#studentSection'), [['', 'All sections'], ...secs.map(s => [s, 'Section ' + s])], ui.students.sec);
  $('#studentSearch').value = ui.students.q;

  const term = ui.students.q.trim().toLowerCase();
  const list = sortedStudents(db.students).filter(s =>
    (!ui.students.cls || s.class === ui.students.cls) && (!ui.students.sec || s.section === ui.students.sec) &&
    (!term || [s.name, s.roll_no, s.parent_name, s.parent_phone].some(v => String(v).toLowerCase().includes(term))));
  $('#studentCount').textContent = `${list.length} of ${db.students.length} students`;
  const pg = paginate(list, ui.students.page); ui.students.page = pg.page;
  const ref = referenceDate(), from = addDays(ref, -29);
  const map = groupTally(from, ref, a => a.student_id);
  $('#studentRows').innerHTML = pg.items.length ? pg.items.map(s => {
    const tl = map.get(s.id), p = tl ? tl.pct : null;
    return `<tr><td>${esc(s.roll_no)}</td>
      <td><a class="name" href="#history?student=${s.id}">${esc(s.name)}</a><div class="muted small">${esc(s.address)}</div></td>
      <td>${esc(classId(s))}</td><td>${esc(s.parent_name)}</td><td>${esc(s.parent_phone)}</td>
      <td>${pctCell(p)}</td>
      <td><div class="row-actions">
        <a class="btn btn-outline btn-sm" href="#history?student=${s.id}" title="View history"><i class="fa-solid fa-eye"></i></a>
        <button class="btn btn-outline btn-sm" type="button" data-action="editStudent" data-id="${s.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>
        ${isAdmin() ? `<button class="btn btn-outline btn-sm" type="button" data-action="deleteStudent" data-id="${s.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>` : ''}
      </div></td></tr>`;
  }).join('') : '<tr><td colspan="7" class="empty">No students match your filters.</td></tr>';
  renderPager($('#studentPager'), 'students', pg);
}
function studentForm(s) {
  const nums = [...new Set(db.classes.map(c => c.class_name))].sort((a, b) => a - b);
  const secs = [...new Set(db.classes.map(c => c.section))].sort();
  const v = k => esc(s ? s[k] : '');
  openModal(s ? 'Edit Student' : 'Add Student', `
    <form id="studentForm" class="form-grid" novalidate>
      <div class="field full"><label for="sfName">Full name *</label><input id="sfName" value="${v('name')}" maxlength="60" required></div>
      <div class="field"><label for="sfClass">Class *</label><select id="sfClass">${nums.map(n => `<option ${s && s.class === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="field"><label for="sfSection">Section *</label><select id="sfSection">${secs.map(n => `<option ${s && s.section === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="field"><label for="sfRoll">Roll no (auto if blank)</label><input id="sfRoll" value="${v('roll_no')}" maxlength="6"></div>
      <div class="field"><label for="sfParent">Parent name *</label><input id="sfParent" value="${v('parent_name')}" maxlength="60"></div>
      <div class="field full"><label for="sfPhone">Parent phone *</label><input id="sfPhone" value="${v('parent_phone')}" placeholder="+91 9876543210" maxlength="18"></div>
      <div class="field full"><label for="sfAddress">Address</label><input id="sfAddress" value="${v('address')}" maxlength="120"></div>
      <p id="sfError" class="form-error full" role="alert"></p>
      <div class="full modal-actions"><button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-primary" type="submit">${s ? 'Save changes' : 'Add student'}</button></div>
    </form>`);
  $('#studentForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const d = { name: $('#sfName').value.trim(), class: $('#sfClass').value, section: $('#sfSection').value, roll_no: $('#sfRoll').value.trim(), parent_name: $('#sfParent').value.trim(), parent_phone: $('#sfPhone').value.trim(), address: $('#sfAddress').value.trim() };
    const cid = `${d.class}-${d.section}`; let err = '';
    if (d.name.length < 2) err = 'Please enter the student name.';
    else if (!d.parent_name) err = 'Please enter the parent name.';
    else if (!/^\+?[0-9\s-]{10,15}$/.test(d.parent_phone)) err = 'Enter a valid phone number (10–15 digits).';
    else if (d.roll_no && db.students.some(x => (!s || x.id !== s.id) && classId(x) === cid && x.roll_no === d.roll_no)) err = `Roll no ${d.roll_no} already exists in class ${cid}.`;
    if (err) { $('#sfError').textContent = err; return; }
    if (!db.classes.some(c => c.id === cid)) db.classes.push({ id: cid, class_name: d.class, section: d.section, class_teacher: 'Not assigned' });
    if (!d.roll_no) d.roll_no = nextRoll(cid);
    if (s) { Object.assign(s, d); toast('Student updated'); }
    else { db.students.push(Object.assign({ id: nextId('students') }, d)); toast('Student added'); }
    saveDb(); closeModal(); refresh();
  });
}

/* ---------- Classes ---------- */
function renderClasses() {
  fillSelect($('#classFilter'), [['', 'All classes'], ['with', 'Only classes with students'], ...[...new Set(db.classes.map(c => c.class_name))].sort((a, b) => a - b).map(n => ['c' + n, 'Class ' + n])], $('#classFilter').value);
  const f = $('#classFilter').value, t = todayStr();
  const todayMap = groupTally(t, t, a => a.class_id);
  const list = sortedClasses().filter(c => !f || (f === 'with' ? studentsIn(c.id).length : 'c' + c.class_name === f));
  $('#classRows').innerHTML = list.length ? list.map(c => {
    const n = studentsIn(c.id).length, tl = todayMap.get(c.id);
    const status = isSunday(t) && !tl ? '<span class="badge holiday">🎯 Sunday</span>' : tl ? `<span class="badge present">Marked · ${pctText(tl.pct)}</span>` : n ? '<span class="badge pending">Not marked</span>' : '<span class="badge none">No students</span>';
    return `<tr><td class="name">Class ${esc(c.class_name)}</td><td>${esc(c.section)}</td><td>${esc(c.class_teacher)}</td><td>${n}</td><td>${status}</td>
      <td><div class="row-actions">
        <a class="btn btn-outline btn-sm" href="#students?class=${esc(c.id)}" title="View students"><i class="fa-solid fa-users"></i></a>
        <button class="btn btn-outline btn-sm admin-only" type="button" data-action="editClass" data-id="${esc(c.id)}" title="Edit teacher"><i class="fa-solid fa-pen"></i></button>
        <button class="btn btn-outline btn-sm admin-only" type="button" data-action="assignStudents" data-id="${esc(c.id)}" title="Assign students"><i class="fa-solid fa-user-plus"></i></button>
        <button class="btn btn-outline btn-sm admin-only" type="button" data-action="deleteClass" data-id="${esc(c.id)}" title="Delete class"><i class="fa-solid fa-trash"></i></button>
      </div></td></tr>`;
  }).join('') : '<tr><td colspan="6" class="empty">No classes found.</td></tr>';
}
function classForm(c) {
  openModal(c ? `Edit ${classLabel(c.id)}` : 'Create Class', `
    <form id="classForm" class="form-grid" novalidate>
      <div class="field"><label for="cfNum">Class (1–12) *</label><input id="cfNum" type="number" min="1" max="12" value="${c ? esc(c.class_name) : ''}" ${c ? 'disabled' : ''}></div>
      <div class="field"><label for="cfSec">Section (A–Z) *</label><input id="cfSec" maxlength="1" value="${c ? esc(c.section) : ''}" ${c ? 'disabled' : ''} style="text-transform:uppercase"></div>
      <div class="field full"><label for="cfTeacher">Class teacher *</label><input id="cfTeacher" value="${c ? esc(c.class_teacher) : ''}" maxlength="60"></div>
      <p id="cfError" class="form-error full" role="alert"></p>
      <div class="full modal-actions"><button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-primary" type="submit">${c ? 'Save' : 'Create'}</button></div>
    </form>`);
  $('#classForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const teacher = $('#cfTeacher').value.trim();
    if (teacher.length < 2) { $('#cfError').textContent = 'Please enter the class teacher name.'; return; }
    if (c) { c.class_teacher = teacher; toast('Class updated'); }
    else {
      const num = parseInt($('#cfNum').value, 10), sec = $('#cfSec').value.trim().toUpperCase();
      if (!(num >= 1 && num <= 12)) { $('#cfError').textContent = 'Class must be between 1 and 12.'; return; }
      if (!/^[A-Z]$/.test(sec)) { $('#cfError').textContent = 'Section must be a single letter.'; return; }
      if (db.classes.some(x => x.id === `${num}-${sec}`)) { $('#cfError').textContent = 'This class and section already exist.'; return; }
      db.classes.push({ id: `${num}-${sec}`, class_name: String(num), section: sec, class_teacher: teacher }); toast('Class created');
    }
    saveDb(); closeModal(); refresh();
  });
}
function assignForm(c) {
  const others = sortedStudents(db.students.filter(s => classId(s) !== c.id));
  openModal(`Assign students to ${classLabel(c.id)}`, `
    <input id="asSearch" type="search" placeholder="Search students…">
    <div class="pick-list" id="asList">${others.map(s => `<label data-name="${esc(s.name.toLowerCase())}"><input type="checkbox" value="${s.id}"> <span>${esc(s.name)} <span class="muted small">· currently ${esc(classId(s))}</span></span></label>`).join('') || '<p class="empty">No other students available.</p>'}</div>
    <div class="modal-actions"><button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-primary" type="button" id="asSave">Assign selected</button></div>`);
  $('#asSearch').addEventListener('input', e => { const q = e.target.value.toLowerCase(); $$('#asList label').forEach(l => l.classList.toggle('hidden', !l.dataset.name.includes(q))); });
  $('#asSave').addEventListener('click', () => {
    const ids = $$('#asList input:checked').map(i => Number(i.value));
    if (!ids.length) { toast('Select at least one student', 'warn'); return; }
    const [cn, sec] = c.id.split('-');
    ids.forEach(id => { const s = getStudent(id); if (s) { s.class = cn; s.section = sec; s.roll_no = nextRoll(c.id); } });
    saveDb(); closeModal(); toast(`${ids.length} student${ids.length > 1 ? 's' : ''} assigned to ${c.id}`); refresh();
  });
}

/* ---------- Daily attendance ---------- */
function renderAttendance() {
  const a = ui.att;
  if (!a.date) a.date = todayStr();
  $('#attDate').max = todayStr(); $('#attDate').value = a.date;
  const opts = classOptions(null, false).map(([v, l]) => [v, `${l} (${studentsIn(v).length})`]);
  if (!a.cls || !db.classes.some(c => c.id === a.cls)) a.cls = (sortedClasses().find(c => studentsIn(c.id).length) || sortedClasses()[0] || {}).id || '';
  fillSelect($('#attClass'), opts, a.cls);
  fillSelect($('#attBulkStatus'), STATUSES.map(s => [s, `${STATUS_ICON[s]} ${s}`]), 'Present');
  loadAttRows();
}
function loadAttRows() {
  const a = ui.att, list = studentsIn(a.cls); a.rows = {};
  let marked = 0;
  list.forEach(s => {
    const rec = getRec(s.id, a.date);
    if (rec) { a.rows[s.id] = { status: rec.status, remarks: rec.remarks || '' }; marked++; }
    else {
      const lv = approvedLeaveOn(s.id, a.date);
      a.rows[s.id] = { status: isSunday(a.date) ? 'Holiday' : lv ? 'Leave' : 'Present', remarks: lv ? `Approved leave: ${lv.type}` : '' };
    }
  });
  const info = $('#attInfo');
  if (!list.length) info.classList.add('hidden');
  else {
    info.classList.remove('hidden'); info.classList.toggle('warn', marked !== list.length);
    info.textContent = marked === list.length ? `Attendance for ${fmtDate(a.date)} is already saved – you can edit it and save again.`
      : isSunday(a.date) ? `${dayName(a.date)}, ${fmtDate(a.date)} is a Sunday – defaulted to Holiday. Change if the school is open.`
      : `Not marked yet for ${fmtDate(a.date)}. Everyone defaults to Present (approved leaves are pre-filled) – adjust and save.`;
  }
  renderAttRows();
}
function renderAttRows() {
  const a = ui.att, list = studentsIn(a.cls);
  $('#attEmpty').classList.toggle('hidden', list.length > 0);
  $('#attBulk').classList.toggle('hidden', !list.length);
  $('#attSave').disabled = !list.length;
  $('#attSelectAll').checked = false;
  $('#attRows').innerHTML = list.map(s => {
    const row = a.rows[s.id];
    return `<tr><td><input type="checkbox" class="att-sel" data-sid="${s.id}" aria-label="Select ${esc(s.name)}"></td>
      <td>${esc(s.roll_no)}</td><td><a class="name" href="#history?student=${s.id}">${esc(s.name)}</a></td>
      <td><div class="seg" role="radiogroup" aria-label="Status for ${esc(s.name)}">${STATUSES.map(st => `<label class="seg-opt ${st.toLowerCase()}"><input type="radio" name="st-${s.id}" data-sid="${s.id}" value="${st}" ${row.status === st ? 'checked' : ''}><span>${STATUS_ICON[st]} ${st}</span></label>`).join('')}</div></td>
      <td><input type="text" class="att-remark" data-sid="${s.id}" value="${esc(row.remarks)}" placeholder="Optional" maxlength="80" aria-label="Remarks for ${esc(s.name)}"></td></tr>`;
  }).join('');
  updateAttSummary();
}
function updateAttSummary() {
  const c = newTally(); Object.values(ui.att.rows).forEach(r => c[r.status]++);
  const n = Object.keys(ui.att.rows).length;
  $('#attSummary').innerHTML = n ? STATUSES.map(s => `<span class="pill">${STATUS_ICON[s]} ${s}: ${c[s]}</span>`).join('') + `<span class="pill">👥 Total: ${n}</span>` : '';
}
function setAllAtt(status, onlyIds) {
  Object.keys(ui.att.rows).forEach(id => { if (!onlyIds || onlyIds.includes(Number(id))) ui.att.rows[id].status = status; });
  renderAttRows();
}
function saveAttendance() {
  const a = ui.att, list = studentsIn(a.cls);
  if (!list.length) return;
  if (!a.date || a.date > todayStr()) { toast('Attendance cannot be marked for a future date.', 'error'); return; }
  let absent = 0, alerts = 0;
  const notify = $('#attNotify').checked;
  list.forEach(s => {
    const row = a.rows[s.id];
    setRec(s.id, a.cls, a.date, row.status, row.remarks.trim());
    if (row.status === 'Absent') {
      absent++;
      if (notify && pushNotification('absent', s, `Dear ${s.parent_name}, ${s.name} (Class ${a.cls}) was absent on ${fmtDate(a.date)}.${row.remarks ? ' Remark: ' + row.remarks.trim() + '.' : ''}`, `absent:${s.id}:${a.date}`)) alerts++;
    }
  });
  saveDb(); updateBell();
  toast(`Attendance saved for ${classLabel(a.cls)} · ${fmtDate(a.date)}${alerts ? ` · ${alerts} parent alert${alerts > 1 ? 's' : ''} sent (simulated)` : ''}`);
  loadAttRows();
}

/* ---------- Attendance report ---------- */
function repRange() {
  const p = $('#repPeriod').value;
  if (p === 'daily') { const d = $('#repDate').value || todayStr(); return [d, d]; }
  if (p === 'weekly') { const d = $('#repDate').value || todayStr(); const mon = addDays(d, -((parseDate(d).getDay() + 6) % 7)); return [mon, addDays(mon, 6)]; }
  if (p === 'monthly') { const m = $('#repMonth').value || todayStr().slice(0, 7); const [y, mo] = m.split('-').map(Number); return [`${m}-01`, `${m}-${pad(new Date(y, mo, 0).getDate())}`]; }
  let f = $('#repFrom').value || addDays(todayStr(), -29), t = $('#repTo').value || todayStr();
  if (f > t) [f, t] = [t, f];
  return [f, t];
}
function renderReports() {
  const r = ui.reports;
  if (!r.init) {
    const ref = referenceDate();
    $('#repDate').value = ref; $('#repMonth').value = ref.slice(0, 7); $('#repFrom').value = addDays(ref, -29); $('#repTo').value = ref;
    fillSelect($('#repStatus'), [['', 'All statuses'], ...STATUSES.map(s => [s, `${STATUS_ICON[s]} ${s}`])]);
    r.init = true;
  }
  const clsPrev = $('#repClass').value, stPrev = $('#repStudent').value;
  fillSelect($('#repClass'), classOptions('All classes', true), clsPrev);
  const cls = $('#repClass').value;
  const pool = sortedStudents(cls ? studentsIn(cls) : db.students);
  fillSelect($('#repStudent'), [['', 'All students'], ...pool.map(s => [s.id, `${s.name} (${classId(s)})`])], stPrev);
  const period = $('#repPeriod').value;
  $$('.filters .field[data-for]', $('#reports')).forEach(f => f.classList.toggle('hidden', !f.dataset.for.split(' ').includes(period)));
  buildReport();
}
function reportData() {
  const [from, to] = repRange();
  const cls = $('#repClass').value, sid = $('#repStudent').value ? Number($('#repStudent').value) : null, status = $('#repStatus').value, view = $('#repView').value;
  const clsOf = makeClsOf(), stMap = new Map(db.students.map(s => [s.id, s]));
  const pool = sortedStudents(db.students).filter(s => (!cls || classId(s) === cls) && (!sid || s.id === sid));
  const ids = new Set(pool.map(s => s.id));
  const recs = db.attendance.filter(a => a.date >= from && a.date <= to && ids.has(a.student_id));
  const total = tally(recs);
  let head, rows;
  if (view === 'summary') {
    const map = groupTally(from, to, a => a.student_id, a => ids.has(a.student_id));
    head = ['Roll', 'Student', 'Class', 'Present', 'Absent', 'Late', 'Leave', 'Holiday', 'Working days', 'Attendance %'];
    rows = pool.filter(s => !status || (map.get(s.id) && map.get(s.id)[status] > 0)).map(s => {
      const t = map.get(s.id) || finishTally(newTally());
      return { st: s, cells: [s.roll_no, s.name, classId(s), t.Present, t.Absent, t.Late, t.Leave, t.Holiday, t.total, t.pct === null ? '–' : t.pct.toFixed(1) + '%'], pct: t.pct };
    });
  } else {
    head = ['Date', 'Day', 'Class', 'Roll', 'Student', 'Status', 'Remarks'];
    rows = recs.filter(a => !status || a.status === status).sort((x, y) => y.date.localeCompare(x.date) || clsOf(x).localeCompare(clsOf(y), undefined, { numeric: true }) || byRoll(stMap.get(x.student_id), stMap.get(y.student_id)))
      .map(a => { const s = stMap.get(a.student_id); return { st: s, status: a.status, cells: [fmtDate(a.date), dayName(a.date), clsOf(a), s.roll_no, s.name, a.status, a.remarks || ''] }; });
  }
  return { from, to, view, head, rows, total, label: `${fmtDate(from)}${to !== from ? ' – ' + fmtDate(to) : ''}${cls ? ' · Class ' + cls : ''}` };
}
function buildReport() {
  const d = reportData();
  $('#repRange').textContent = `Period: ${d.label}`;
  $('#repSummary').innerHTML = STATUSES.map(s => `<span class="pill">${STATUS_ICON[s]} ${s}: ${d.total[s]}</span>`).join('') + `<span class="pill">📊 Attendance: ${pctText(d.total.pct)}</span>`;
  $('#repHead').innerHTML = `<tr>${d.head.map(h => `<th>${h}</th>`).join('')}</tr>`;
  const pg = paginate(d.rows, ui.reports.page); ui.reports.page = pg.page;
  $('#repRows').innerHTML = pg.items.length ? pg.items.map(r => {
    if (d.view === 'summary') {
      const c = r.cells;
      return `<tr><td>${esc(c[0])}</td><td><a class="name" href="#history?student=${r.st.id}">${esc(c[1])}</a></td><td>${esc(c[2])}</td><td>${c[3]}</td><td>${c[4]}</td><td>${c[5]}</td><td>${c[6]}</td><td>${c[7]}</td><td>${c[8]}</td><td>${pctCell(r.pct)}</td></tr>`;
    }
    const c = r.cells;
    return `<tr><td>${esc(c[0])}</td><td>${esc(c[1])}</td><td>${esc(c[2])}</td><td>${esc(c[3])}</td><td><a class="name" href="#history?student=${r.st.id}">${esc(c[4])}</a></td><td>${statusBadge(r.status)}</td><td>${esc(c[6])}</td></tr>`;
  }).join('') : `<tr><td colspan="${d.head.length}" class="empty">No records found for these filters.</td></tr>`;
  renderPager($('#repPager'), 'reports', pg);
}

/* ---------- Student history ---------- */
function renderHistory() {
  const h = ui.history, q = hashQuery();
  if (q.get('student')) {
    const st = getStudent(q.get('student'));
    if (st) { h.sid = st.id; h.cls = classId(st); h.cal = null; h.page = 1; }
    history.replaceState(null, '', '#history');
  }
  fillSelect($('#hisClass'), classOptions('All classes', true), h.cls);
  h.cls = $('#hisClass').value;
  const pool = sortedStudents(h.cls ? studentsIn(h.cls) : db.students);
  if (!pool.some(s => s.id === h.sid)) { h.sid = pool.length ? pool[0].id : null; h.page = 1; }
  fillSelect($('#hisStudent'), pool.map(s => [s.id, `${s.roll_no} · ${s.name}${h.cls ? '' : ' (' + classId(s) + ')'}`]), h.sid);
  const st = getStudent(h.sid);
  $('#hisEmpty').classList.toggle('hidden', !!st); $('#hisBody').classList.toggle('hidden', !st);
  if (!st) return;

  const ref = referenceDate(), all = studentTally(st.id), recent = studentTally(st.id, addDays(ref, -29), ref);
  $('#hisProfile').innerHTML = `
    <span class="avatar lg">${esc(initials(st.name))}</span>
    <div class="info"><h3>${esc(st.name)}</h3>
      <div class="profile-meta"><span><i class="fa-solid fa-school"></i> Class ${esc(classId(st))}</span><span><i class="fa-solid fa-hashtag"></i> Roll ${esc(st.roll_no)}</span>
      <span><i class="fa-solid fa-user"></i> ${esc(st.parent_name)}</span><span><i class="fa-solid fa-phone"></i> ${esc(st.parent_phone)}</span><span><i class="fa-solid fa-location-dot"></i> ${esc(st.address)}</span></div></div>
    <div class="btn-row">
      <a class="btn btn-outline" href="#leaves?apply=${st.id}"><i class="fa-solid fa-calendar-plus"></i> Apply leave</a>
      <button class="btn btn-outline" type="button" data-action="notifyStudent" data-id="${st.id}"><i class="fa-solid fa-bell"></i> Alert parent</button>
      <button class="btn btn-primary" type="button" data-action="editStudent" data-id="${st.id}"><i class="fa-solid fa-pen"></i> Edit</button></div>`;
  $('#hisStats').innerHTML =
    statCard('fa-percent', pctText(all.pct), 'Overall attendance', all.pct !== null && all.pct < LOW_ATTENDANCE ? 'red' : '') +
    statCard('fa-calendar-day', all.total, 'Working days') +
    statCard('fa-circle-check', all.Present, 'Present') +
    statCard('fa-circle-xmark', all.Absent, 'Absent', 'red') +
    statCard('fa-clock', all.Late, 'Late', 'amber') +
    statCard('fa-calendar-minus', all.Leave, 'Leave', 'blue') +
    statCard('fa-chart-line', pctText(recent.pct), 'Last 30 days', recent.pct !== null && recent.pct < LOW_ATTENDANCE ? 'red' : 'purple');

  drawChart('chartHisDonut', {
    type: 'doughnut',
    data: { labels: STATUSES, datasets: [{ data: STATUSES.map(s => all[s]), backgroundColor: STATUSES.map(s => STATUS_COLOR[s]), borderWidth: 0 }] },
    options: { cutout: '62%', plugins: { legend: { position: 'bottom' } } }
  });
  const months = groupTally('0000-01-01', '9999-12-31', a => a.date.slice(0, 7), a => a.student_id === st.id);
  const keys = [...months.keys()].sort().slice(-12);
  drawChart('chartHisMonthly', {
    type: 'bar',
    data: { labels: keys.map(monthLabel), datasets: [{ label: 'Attendance %', data: keys.map(k => months.get(k).pct), backgroundColor: keys.map(k => (months.get(k).pct ?? 100) < LOW_ATTENDANCE ? '#EF4444' : '#10B981'), borderRadius: 6 }] },
    options: { plugins: { legend: { display: false } }, scales: axes(true) }
  });

  renderCalendar(st);
  $('#hisLegend').innerHTML = STATUSES.map(s => `<span><i style="background:${STATUS_COLOR[s]}"></i>${s}</span>`).join('');
  const leaves = db.leaves.filter(l => l.student_id === st.id).sort((a, b) => b.from_date.localeCompare(a.from_date));
  $('#hisLeaves').innerHTML = leaves.length ? leaves.map(l => `<div class="list-item"><div class="grow"><div class="title">${fmtDate(l.from_date)}${l.to_date !== l.from_date ? ' – ' + fmtDate(l.to_date) : ''}</div><div class="muted small">${esc(l.type)} · ${esc(l.reason)}</div></div>${statusBadge2(l.status)}</div>`).join('') : '<p class="empty">No leave requests for this student.</p>';

  const recs = db.attendance.filter(a => a.student_id === st.id).sort((a, b) => b.date.localeCompare(a.date));
  const pg = paginate(recs, h.page); h.page = pg.page;
  $('#hisRows').innerHTML = pg.items.length ? pg.items.map(a => `<tr><td>${fmtDate(a.date)}</td><td>${dayName(a.date)}</td><td>${statusBadge(a.status)}</td><td>${esc(a.remarks)}</td></tr>`).join('') : '<tr><td colspan="4" class="empty">No attendance records yet.</td></tr>';
  renderPager($('#hisPager'), 'history', pg);
}
const statusBadge2 = s => `<span class="badge ${s.toLowerCase()}">${esc(s)}</span>`;
function renderCalendar(st) {
  const h = ui.history; if (!h.cal) h.cal = referenceDate().slice(0, 7);
  const [y, m] = h.cal.split('-').map(Number), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), t = todayStr();
  $('#hisCalTitle').textContent = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  let html = DAY_NAMES.map(d => `<div class="cal-h">${d}</div>`).join('') + '<div class="cal-d blank"></div>'.repeat(first.getDay());
  for (let d = 1; d <= n; d++) {
    const ds = `${h.cal}-${pad(d)}`, rec = getRec(st.id, ds);
    html += `<div class="cal-d ${rec ? rec.status.toLowerCase() : ''} ${ds === t ? 'today' : ''}" title="${fmtDate(ds)}: ${rec ? rec.status + (rec.remarks ? ' – ' + esc(rec.remarks) : '') : 'No record'}">${d}</div>`;
  }
  $('#hisCal').innerHTML = html;
}

/* ---------- Analytics ---------- */
function renderAnalytics() {
  fillSelect($('#anClass'), classOptions('All classes', true), $('#anClass').value);
  const n = Number($('#anPeriod').value), cls = $('#anClass').value;
  const to = referenceDate(), from = n === 365 ? addDays(to, -364) : addDays(to, -(n - 1));
  const clsOf = makeClsOf(), flt = cls ? a => clsOf(a) === cls : null;
  const tot = overall(from, to, flt);
  const prev = n < 365 ? overall(addDays(from, -n), addDays(from, -1), flt) : null;
  const low = lowList(from, to, cls);
  const days = new Set(db.attendance.filter(a => a.date >= from && a.date <= to && a.status !== 'Holiday' && (!flt || flt(a))).map(a => a.date)).size;

  $('#anKpis').innerHTML = statCard('fa-percent', pctText(tot.pct), 'Overall attendance') + statCard('fa-calendar-check', days, 'School days with data', 'blue') +
    statCard('fa-circle-xmark', tot.Absent, 'Total absences', 'red') + statCard('fa-clock', tot.Late, 'Late arrivals', 'amber') + statCard('fa-triangle-exclamation', low.length, 'Students below 75%', 'purple');

  // trend: daily for 7/30 days, monthly for the yearly view
  let labels, data;
  if (n === 365) {
    const m = groupTally(from, to, a => a.date.slice(0, 7), flt), keys = [...m.keys()].sort();
    labels = keys.map(monthLabel); data = keys.map(k => m.get(k).pct);
  } else {
    const m = groupTally(from, to, a => a.date, flt), ds = []; for (let i = 0; i < n; i++) ds.push(addDays(from, i));
    const shown = ds.filter(d => m.get(d) && m.get(d).total > 0);
    labels = shown.map(fmtShort); data = shown.map(d => m.get(d).pct);
  }
  drawChart('chartAnTrend', { type: 'line', data: { labels, datasets: [{ label: 'Attendance %', data, borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,.15)', fill: true, tension: .35, pointRadius: 3 }] }, options: { plugins: { legend: { display: false } }, scales: axes(true) } });
  const shownStatuses = STATUSES.filter(s => s !== 'Holiday');
  drawChart('chartAnStatus', { type: 'doughnut', data: { labels: shownStatuses, datasets: [{ data: shownStatuses.map(s => tot[s]), backgroundColor: shownStatuses.map(s => STATUS_COLOR[s]), borderWidth: 0 }] }, options: { cutout: '60%', plugins: { legend: { position: 'bottom' } } } });

  const byClass = groupTally(from, to, clsOf);
  const cl = sortedClasses().filter(c => byClass.get(c.id) && byClass.get(c.id).total > 0);
  drawChart('chartAnClass', { type: 'bar', data: { labels: cl.map(c => c.id), datasets: [{ label: 'Attendance %', data: cl.map(c => byClass.get(c.id).pct), backgroundColor: cl.map(c => byClass.get(c.id).pct < LOW_ATTENDANCE ? '#EF4444' : '#10B981'), borderRadius: 6 }] }, options: { plugins: { legend: { display: false } }, scales: axes(true) } });

  const wk = groupTally(from, to, a => parseDate(a.date).getDay(), flt);
  const wdays = [1, 2, 3, 4, 5, 6];
  const rate = d => { const t = wk.get(d); return t && t.total ? Math.round((t.Absent / t.total) * 1000) / 10 : 0; };
  drawChart('chartAnWeekday', { type: 'bar', data: { labels: wdays.map(d => DAY_NAMES[d]), datasets: [{ label: 'Absence rate %', data: wdays.map(rate), backgroundColor: '#F59E0B', borderRadius: 6 }] }, options: { plugins: { legend: { display: false } }, scales: { x: axes().x, y: { grid: { color: chartTheme().grid }, beginAtZero: true, ticks: { callback: v => v + '%' } } } } });

  // insights
  const ins = [];
  if (tot.pct === null) ins.push(['📭', 'No attendance data in this period yet. Mark attendance to see insights.']);
  else {
    ins.push(['📊', `Overall attendance is <strong>${pctText(tot.pct)}</strong> across ${tot.total} marked records.`]);
    if (prev && prev.pct !== null) { const diff = Math.round((tot.pct - prev.pct) * 10) / 10; ins.push([diff >= 0 ? '📈' : '📉', `Attendance is <strong>${diff >= 0 ? 'up' : 'down'} ${Math.abs(diff)} points</strong> compared with the previous ${n} days (${pctText(prev.pct)}).`]); }
    if (cl.length > 1) {
      const sorted = [...cl].sort((a, b) => byClass.get(b.id).pct - byClass.get(a.id).pct);
      ins.push(['🏆', `Best class: <strong>${sorted[0].id}</strong> (${pctText(byClass.get(sorted[0].id).pct)}). Lowest: <strong>${sorted[sorted.length - 1].id}</strong> (${pctText(byClass.get(sorted[sorted.length - 1].id).pct)}).`]);
    }
    const worst = wdays.map(d => [d, rate(d)]).sort((a, b) => b[1] - a[1])[0];
    if (worst && worst[1] > 0) ins.push(['🗓️', `<strong>${DAY_NAMES[worst[0]]}</strong> has the highest absence rate (${worst[1]}%).`]);
    ins.push([low.length ? '⚠️' : '✅', low.length ? `<strong>${low.length} student${low.length > 1 ? 's are' : ' is'}</strong> below the ${LOW_ATTENDANCE}% threshold and may need parent contact.` : `Every student is above the ${LOW_ATTENDANCE}% threshold.`]);
  }
  $('#anInsights').innerHTML = ins.map(([i, t]) => `<li><span>${i}</span><span>${t}</span></li>`).join('');
  $('#anAbsentees').innerHTML = low.length ? low.slice(0, 8).map(({ st, t }) => `<div class="list-item"><span class="avatar">${esc(initials(st.name))}</span><div class="grow"><div class="title"><a href="#history?student=${st.id}">${esc(st.name)}</a> <span class="muted small">· ${esc(classId(st))}</span></div><div class="muted small">${t.Absent} absent · ${t.Late} late · ${t.Leave} leave</div></div><span class="pct low">${pctText(t.pct)}</span></div>`).join('') : '<p class="empty">🎉 No students at risk in this period.</p>';
}

/* ---------- Leave management ---------- */
function setLeaveTab(tab) {
  ui.leaves.tab = tab;
  $$('[data-ltab]').forEach(b => b.classList.toggle('active', b.dataset.ltab === tab));
  $('#leaveList').classList.toggle('hidden', tab !== 'list'); $('#leaveApply').classList.toggle('hidden', tab !== 'apply');
}
function renderLeaves() {
  const q = hashQuery();
  if (q.get('apply')) { ui.leaves.preset = Number(q.get('apply')); ui.leaves.tab = 'apply'; history.replaceState(null, '', '#leaves'); }
  setLeaveTab(ui.leaves.tab);
  // apply form selects
  const preset = getStudent(ui.leaves.preset);
  fillSelect($('#lvClass'), classOptions(null, true), preset ? classId(preset) : $('#lvClass').value);
  fillLeaveStudents(preset ? preset.id : null);
  if (!$('#lvFrom').value) { $('#lvFrom').value = todayStr(); $('#lvTo').value = todayStr(); }
  ui.leaves.preset = null;
  // list
  const f = $('#lvFilter').value, term = $('#lvSearch').value.trim().toLowerCase();
  const list = [...db.leaves].sort((a, b) => b.id - a.id).filter(l => { const s = getStudent(l.student_id); return s && (!f || l.status === f) && (!term || (s.name + ' ' + l.reason + ' ' + l.type).toLowerCase().includes(term)); });
  $('#leaveRows').innerHTML = list.length ? list.map(l => {
    const s = getStudent(l.student_id);
    return `<tr><td><a class="name" href="#history?student=${s.id}">${esc(s.name)}</a></td><td>${esc(classId(s))}</td><td>${fmtDate(l.from_date)}</td><td>${fmtDate(l.to_date)}</td><td>${daysBetween(l.from_date, l.to_date)}</td>
      <td><strong>${esc(l.type)}</strong><div class="muted small">${esc(l.reason)}${l.remark ? ' · <em>' + esc(l.remark) + '</em>' : ''}</div></td><td>${statusBadge2(l.status)}</td>
      <td><div class="row-actions">${l.status === 'Pending' ? `<button class="btn btn-primary btn-sm" type="button" data-action="reviewLeave" data-id="${l.id}" data-st="Approved">Approve</button><button class="btn btn-outline btn-sm" type="button" data-action="reviewLeave" data-id="${l.id}" data-st="Rejected">Reject</button>` : ''}
      ${l.status !== 'Approved' ? `<button class="btn btn-outline btn-sm" type="button" data-action="deleteLeave" data-id="${l.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>` : ''}</div></td></tr>`;
  }).join('') : '<tr><td colspan="8" class="empty">No leave requests found.</td></tr>';
}
function fillLeaveStudents(selected) {
  const cid = $('#lvClass').value;
  fillSelect($('#lvStudent'), studentsIn(cid).map(s => [s.id, `${s.roll_no} · ${s.name}`]), selected);
}
function submitLeave(e) {
  e.preventDefault();
  const sid = Number($('#lvStudent').value), from = $('#lvFrom').value, to = $('#lvTo').value, reason = $('#lvReason').value.trim(), type = $('#lvType').value;
  const err = $('#lvError'); err.textContent = '';
  if (!sid) { err.textContent = 'Please select a student.'; return; }
  if (!from || !to) { err.textContent = 'Please choose the leave dates.'; return; }
  if (to < from) { err.textContent = '"To" date cannot be before the "From" date.'; return; }
  if (daysBetween(from, to) > 60) { err.textContent = 'A leave request cannot be longer than 60 days.'; return; }
  if (reason.length < 5) { err.textContent = 'Please give a reason (at least 5 characters).'; return; }
  if (db.leaves.some(l => l.student_id === sid && l.status !== 'Rejected' && l.from_date <= to && l.to_date >= from)) { err.textContent = 'This student already has a pending or approved leave overlapping these dates.'; return; }
  db.leaves.push({ id: nextId('leaves'), student_id: sid, from_date: from, to_date: to, type, reason, status: 'Pending', remark: '', applied_on: todayStr() });
  const st = getStudent(sid);
  pushNotification('leave', st, `Leave request submitted for ${st.name} (${fmtDate(from)} – ${fmtDate(to)}). Status: Pending.`);
  saveDb(); updateBell(); $('#leaveForm').reset(); $('#lvFrom').value = todayStr(); $('#lvTo').value = todayStr();
  toast('Leave application submitted'); setLeaveTab('list'); refresh();
}
function reviewLeave(id, status, remark) {
  const lv = db.leaves.find(l => l.id === Number(id)); if (!lv) return;
  lv.status = status; lv.remark = remark || ''; lv.reviewed_by = currentUser.name;
  const st = getStudent(lv.student_id);
  if (status === 'Approved') applyLeaveToAttendance(lv);
  if (st) pushNotification('leave', st, `Leave ${status.toLowerCase()} for ${st.name} (${fmtDate(lv.from_date)} – ${fmtDate(lv.to_date)}).${remark ? ' Note: ' + remark : ''}`);
  saveDb(); toast(`Leave ${status.toLowerCase()}`); refresh();
}

/* ---------- Notifications ---------- */
const NOTIF_ICON = { absent: '❌', low: '⚠️', leave: '📝', custom: '💬' };
const NOTIF_TITLE = { absent: 'Absence alert', low: 'Low attendance alert', leave: 'Leave update', custom: 'Message' };
function renderNotifications() {
  const f = $('#notifFilter').value;
  const list = db.notifications.filter(n => !f || (f === 'unread' ? !n.read : n.type === f));
  $('#notifRows').innerHTML = list.length ? list.map(n => `
    <div class="notif ${n.read ? '' : 'unread'}"><div class="ico">${NOTIF_ICON[n.type] || '🔔'}</div>
      <div class="body"><strong>${NOTIF_TITLE[n.type] || 'Notification'}</strong> <span class="muted small">· ${new Date(n.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
      <p>${esc(n.message)}</p><div class="muted small">To: ${esc(n.to)} · ${esc(n.channel)}</div></div>
      <div class="row-actions">${n.read ? '' : `<button class="btn btn-outline btn-sm" type="button" data-action="markRead" data-id="${n.id}" title="Mark read"><i class="fa-solid fa-check"></i></button>`}
      <button class="btn btn-outline btn-sm" type="button" data-action="delNotif" data-id="${n.id}" title="Delete"><i class="fa-solid fa-xmark"></i></button></div>
    </div>`).join('') : '<p class="empty">No notifications.</p>';
  fillNotifTargets();
  updateBell();
}
function fillNotifTargets() {
  const aud = $('#ntAudience').value;
  fillSelect($('#ntTarget'), aud === 'class' ? classOptions(null, true) : sortedStudents(db.students).map(s => [s.id, `${s.name} (${classId(s)})`]), $('#ntTarget').value);
}
function sendCustomNotification(e) {
  e.preventDefault();
  const msg = $('#ntMessage').value.trim(), err = $('#ntError'); err.textContent = '';
  if (msg.length < 5) { err.textContent = 'Please write a message (at least 5 characters).'; return; }
  const target = $('#ntTarget').value; if (!target) { err.textContent = 'Please choose a recipient.'; return; }
  const list = $('#ntAudience').value === 'class' ? studentsIn(target) : [getStudent(target)].filter(Boolean);
  if (!list.length) { err.textContent = 'No students found for this recipient.'; return; }
  list.forEach(s => pushNotification('custom', s, msg));
  saveDb(); $('#ntMessage').value = ''; toast(`Message sent to ${list.length} parent${list.length > 1 ? 's' : ''} (simulated)`); refresh();
}

/* ---------- Export center ---------- */
const EXPORTS = [
  { id: 'attendance', icon: 'fa-table-list', title: 'Attendance Records', desc: 'Every attendance entry in the selected date range.' },
  { id: 'summary', icon: 'fa-chart-pie', title: 'Attendance Summary', desc: 'Per-student totals and attendance percentage.' },
  { id: 'defaulters', icon: 'fa-triangle-exclamation', title: 'Low Attendance List', desc: `Students below ${LOW_ATTENDANCE}% in the date range.` },
  { id: 'classes', icon: 'fa-school', title: 'Class-wise Report', desc: 'Strength and attendance percentage per class.' },
  { id: 'students', icon: 'fa-user-graduate', title: 'Student Directory', desc: 'All students with parent contact details.' },
  { id: 'leaves', icon: 'fa-calendar-minus', title: 'Leave Register', desc: 'Every leave request and its status.' }
];
function renderExports() {
  if (!$('#exFrom').value) { const ref = referenceDate(); $('#exFrom').value = addDays(ref, -29); $('#exTo').value = ref; }
  fillSelect($('#exClass'), classOptions('All classes', true), $('#exClass').value);
  $('#exportGrid').innerHTML = EXPORTS.map(x => `<div class="export-card"><div class="ico"><i class="fa-solid ${x.icon}"></i></div><h3>${x.title}</h3><p class="muted small">${x.desc}</p>
    <div class="btn-row"><button class="btn btn-outline btn-sm" type="button" data-action="export" data-ex="${x.id}" data-fmt="csv"><i class="fa-solid fa-file-csv"></i> CSV</button>
    <button class="btn btn-primary btn-sm" type="button" data-action="export" data-ex="${x.id}" data-fmt="pdf"><i class="fa-solid fa-file-pdf"></i> PDF</button></div></div>`).join('');
}
function buildExport(id) {
  let from = $('#exFrom').value || addDays(todayStr(), -29), to = $('#exTo').value || todayStr();
  if (from > to) [from, to] = [to, from];
  const cls = $('#exClass').value, clsOf = makeClsOf(), stMap = new Map(db.students.map(s => [s.id, s]));
  const pool = sortedStudents(db.students).filter(s => !cls || classId(s) === cls), ids = new Set(pool.map(s => s.id));
  const sub = `${fmtDate(from)} to ${fmtDate(to)}${cls ? ' | Class ' + cls : ''}`;
  if (id === 'attendance') {
    const rows = db.attendance.filter(a => a.date >= from && a.date <= to && ids.has(a.student_id)).sort((x, y) => x.date.localeCompare(y.date) || clsOf(x).localeCompare(clsOf(y), undefined, { numeric: true }) || byRoll(stMap.get(x.student_id), stMap.get(y.student_id)))
      .map(a => { const s = stMap.get(a.student_id); return [a.date, dayName(a.date), clsOf(a), s.roll_no, s.name, a.status, a.remarks || '']; });
    return { title: 'Attendance Records', sub, headers: ['Date', 'Day', 'Class', 'Roll', 'Student', 'Status', 'Remarks'], rows };
  }
  if (id === 'summary' || id === 'defaulters') {
    const map = groupTally(from, to, a => a.student_id, a => ids.has(a.student_id));
    let list = pool.map(s => ({ s, t: map.get(s.id) || finishTally(newTally()) }));
    if (id === 'defaulters') list = list.filter(x => x.t.total >= 1 && x.t.pct < LOW_ATTENDANCE).sort((a, b) => a.t.pct - b.t.pct);
    return { title: id === 'summary' ? 'Attendance Summary' : 'Low Attendance List', sub, headers: ['Roll', 'Student', 'Class', 'Present', 'Absent', 'Late', 'Leave', 'Working days', 'Attendance %', 'Parent', 'Phone'],
      rows: list.map(({ s, t }) => [s.roll_no, s.name, classId(s), t.Present, t.Absent, t.Late, t.Leave, t.total, t.pct === null ? '-' : t.pct.toFixed(1) + '%', s.parent_name, s.parent_phone]) };
  }
  if (id === 'classes') {
    const map = groupTally(from, to, clsOf);
    return { title: 'Class-wise Report', sub, headers: ['Class', 'Section', 'Class teacher', 'Strength', 'Present', 'Absent', 'Late', 'Leave', 'Attendance %'],
      rows: sortedClasses().filter(c => !cls || c.id === cls).map(c => { const t = map.get(c.id) || finishTally(newTally()); return [c.class_name, c.section, c.class_teacher, studentsIn(c.id).length, t.Present, t.Absent, t.Late, t.Leave, t.pct === null ? '-' : t.pct.toFixed(1) + '%']; }) };
  }
  if (id === 'students') {
    return { title: 'Student Directory', sub: cls ? 'Class ' + cls : 'All classes', headers: ['Roll', 'Name', 'Class', 'Parent', 'Phone', 'Address'], rows: pool.map(s => [s.roll_no, s.name, classId(s), s.parent_name, s.parent_phone, s.address]) };
  }
  const rows = db.leaves.filter(l => ids.has(l.student_id)).sort((a, b) => b.from_date.localeCompare(a.from_date)).map(l => { const s = stMap.get(l.student_id); return [s.name, classId(s), l.from_date, l.to_date, daysBetween(l.from_date, l.to_date), l.type, l.reason, l.status, l.remark || '']; });
  return { title: 'Leave Register', sub: cls ? 'Class ' + cls : 'All classes', headers: ['Student', 'Class', 'From', 'To', 'Days', 'Type', 'Reason', 'Status', 'Remark'], rows };
}
function runExport(id, fmt) {
  const x = buildExport(id), file = `attendpro-${id}-${todayStr()}`;
  if (!x.rows.length) { toast('Nothing to export for these filters.', 'warn'); return; }
  fmt === 'csv' ? downloadCsv(file, x.headers, x.rows) : downloadPdf(file, x.title, x.sub, x.headers, x.rows);
}
function exportReport(fmt) {
  const d = reportData();
  if (!d.rows.length) { toast('Nothing to export for these filters.', 'warn'); return; }
  const headers = d.head, rows = d.rows.map(r => r.cells), file = `attendpro-report-${d.from}_to_${d.to}`;
  fmt === 'csv' ? downloadCsv(file, headers, rows) : downloadPdf(file, d.view === 'summary' ? 'Attendance Summary Report' : 'Attendance Detail Report', d.label, headers, rows);
}

/* ===================== 9. EVENTS & START-UP ===================== */
const RENDER = { students: () => renderStudents(), reports: () => buildReport(), history: () => renderHistory() };

const actions = {
  page(d) { ui[d.key].page = Number(d.page); RENDER[d.key](); },
  editStudent(d) { studentForm(getStudent(d.id)); },
  deleteStudent(d) {
    const s = getStudent(d.id); if (!s) return;
    confirmBox(`Delete <strong>${esc(s.name)}</strong>? Their attendance and leave records will also be removed.`, () => {
      db.students = db.students.filter(x => x.id !== s.id); db.attendance = db.attendance.filter(a => a.student_id !== s.id); db.leaves = db.leaves.filter(l => l.student_id !== s.id);
      attIdx = null; saveDb(); toast('Student deleted'); refresh();
    });
  },
  editClass(d) { classForm(db.classes.find(c => c.id === d.id)); },
  assignStudents(d) { assignForm(db.classes.find(c => c.id === d.id)); },
  deleteClass(d) {
    const c = db.classes.find(x => x.id === d.id); if (!c) return;
    if (studentsIn(c.id).length) { toast('Move or remove the students of this class first.', 'warn'); return; }
    confirmBox(`Delete <strong>${classLabel(c.id)}</strong>?`, () => { db.classes = db.classes.filter(x => x.id !== c.id); saveDb(); toast('Class deleted'); refresh(); });
  },
  reviewLeave(d) {
    if (d.st === 'Approved') return reviewLeave(d.id, 'Approved');
    openModal('Reject leave request', `<form id="rejectForm"><label for="rjRemark">Reason / note for the parent (optional)</label><textarea id="rjRemark" rows="3" maxlength="150"></textarea>
      <div class="modal-actions"><button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-danger" type="submit">Reject</button></div></form>`);
    $('#rejectForm').addEventListener('submit', ev => { ev.preventDefault(); const r = $('#rjRemark').value.trim(); closeModal(); reviewLeave(d.id, 'Rejected', r); });
  },
  deleteLeave(d) { confirmBox('Delete this leave request?', () => { db.leaves = db.leaves.filter(l => l.id !== Number(d.id)); saveDb(); toast('Leave request deleted'); refresh(); }); },
  notifyStudent(d) {
    const s = getStudent(d.id); if (!s) return;
    const ref = referenceDate(), t = studentTally(s.id, addDays(ref, -29), ref);
    const ok = pushNotification('low', s, `Attendance alert: ${s.name}'s attendance is ${pctText(t.pct)} over the last 30 days${t.pct !== null && t.pct < LOW_ATTENDANCE ? ', below the required ' + LOW_ATTENDANCE + '%' : ''}. Please contact the class teacher.`, `low:${s.id}:${todayStr()}`);
    saveDb(); updateBell(); toast(ok ? `Alert sent to ${s.parent_name} (simulated)` : 'An alert was already sent today for this student.', ok ? '' : 'warn');
  },
  markRead(d) { const n = db.notifications.find(x => x.id === Number(d.id)); if (n) n.read = true; saveDb(); refresh(); },
  delNotif(d) { db.notifications = db.notifications.filter(x => x.id !== Number(d.id)); saveDb(); refresh(); },
  export(d) { runExport(d.ex, d.fmt); },
  calNav(d) {
    const h = ui.history; if (!h.cal) return;
    let [y, m] = h.cal.split('-').map(Number); m += Number(d.dir);
    if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
    h.cal = `${y}-${pad(m)}`; renderCalendar(getStudent(h.sid));
  }
};

function applyTheme(t) {
  document.documentElement.dataset.theme = t; localStorage.setItem(THEME_KEY, t);
  $('#themeBtn').innerHTML = t === 'dark' ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
}

function bindEvents() {
  // global click delegation (data-action buttons, modal close, auth tabs…)
  document.addEventListener('click', e => {
    const act = e.target.closest('[data-action]');
    if (act && actions[act.dataset.action]) { actions[act.dataset.action](act.dataset, act, e); return; }
    if (e.target.closest('[data-close]')) closeModal();
    if (e.target === $('#modal')) closeModal();
    if (!e.target.closest('.search-wrap')) $('#searchResults').classList.add('hidden');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeSidebar(); } });
  $('#modalClose').addEventListener('click', closeModal);

  // auth
  $$('[data-auth]').forEach(b => b.addEventListener('click', () => setAuthTab(b.dataset.auth)));
  $('#loginForm').addEventListener('submit', handleLogin);
  $('#registerForm').addEventListener('submit', handleRegister);
  $$('[data-demo]').forEach(b => b.addEventListener('click', () => {
    const u = db.users.find(x => x.role.toLowerCase() === b.dataset.demo);
    if (u) { $('#loginEmail').value = u.email; $('#loginPassword').value = u.password; }
  }));
  $('#logoutBtn').addEventListener('click', logout);

  // shell
  window.addEventListener('hashchange', route);
  $('#menuBtn').addEventListener('click', openSidebar);
  $('#sidebarBackdrop').addEventListener('click', closeSidebar);
  $('#themeBtn').addEventListener('click', () => { applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); refresh(); });
  $('#resetBtn').addEventListener('click', () => confirmBox('Reset all data back to the demo data? Your changes will be lost.', () => {
    const email = currentUser.email; localStorage.removeItem(STORAGE_KEY); createDemoData(); attIdx = null;
    Object.keys(ui.att).forEach(k => ui.att[k] = k === 'rows' ? {} : '');
    ui.reports.init = false; ui.history.sid = null; ui.history.cal = null;
    const u = db.users.find(x => x.email === email);
    if (!u) { toast('Demo data restored. Please log in again.'); logout(); return; }
    currentUser = u; toast('Demo data restored'); refresh();
  }, 'Reset'));

  // global student search
  const sr = $('#searchResults');
  $('#globalSearch').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    if (!q) { sr.classList.add('hidden'); return; }
    const hits = sortedStudents(db.students).filter(s => s.name.toLowerCase().includes(q) || s.roll_no === q).slice(0, 6);
    sr.innerHTML = hits.length ? hits.map(s => `<a href="#history?student=${s.id}" data-pick>${esc(s.name)} <span class="muted small">· ${esc(classId(s))} · Roll ${esc(s.roll_no)}</span></a>`).join('') : '<div class="none">No student found</div>';
    sr.classList.remove('hidden');
  });
  sr.addEventListener('click', e => { if (e.target.closest('[data-pick]')) { sr.classList.add('hidden'); $('#globalSearch').value = ''; } });

  // students
  $('#addStudentBtn').addEventListener('click', () => studentForm(null));
  $('#studentSearch').addEventListener('input', e => { ui.students.q = e.target.value; ui.students.page = 1; renderStudents(); const el = $('#studentSearch'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); });
  $('#studentClass').addEventListener('change', e => { ui.students.cls = e.target.value; ui.students.page = 1; renderStudents(); });
  $('#studentSection').addEventListener('change', e => { ui.students.sec = e.target.value; ui.students.page = 1; renderStudents(); });
  $('#studentCsv').addEventListener('click', () => {
    const rows = sortedStudents(db.students).filter(s => (!ui.students.cls || s.class === ui.students.cls) && (!ui.students.sec || s.section === ui.students.sec)).map(s => [s.roll_no, s.name, classId(s), s.parent_name, s.parent_phone, s.address]);
    rows.length ? downloadCsv('attendpro-students-' + todayStr(), ['Roll', 'Name', 'Class', 'Parent', 'Phone', 'Address'], rows) : toast('No students to export', 'warn');
  });

  // classes
  $('#addClassBtn').addEventListener('click', () => classForm(null));
  $('#classFilter').addEventListener('change', renderClasses);

  // daily attendance
  $('#attDate').addEventListener('change', e => { if (!e.target.value) return; ui.att.date = e.target.value > todayStr() ? todayStr() : e.target.value; $('#attDate').value = ui.att.date; loadAttRows(); });
  $('#attClass').addEventListener('change', e => { ui.att.cls = e.target.value; loadAttRows(); });
  $$('[data-markall]').forEach(b => b.addEventListener('click', () => setAllAtt(b.dataset.markall)));
  $('#attRows').addEventListener('change', e => { const sid = e.target.dataset.sid; if (e.target.type === 'radio' && sid) { ui.att.rows[sid].status = e.target.value; updateAttSummary(); } });
  $('#attRows').addEventListener('input', e => { if (e.target.classList.contains('att-remark')) ui.att.rows[e.target.dataset.sid].remarks = e.target.value; });
  $('#attSelectAll').addEventListener('change', e => $$('.att-sel').forEach(c => c.checked = e.target.checked));
  $('#attApplySel').addEventListener('click', () => {
    const ids = $$('.att-sel:checked').map(c => Number(c.dataset.sid));
    if (!ids.length) { toast('Select at least one student first.', 'warn'); return; }
    setAllAtt($('#attBulkStatus').value, ids);
  });
  $('#attSave').addEventListener('click', saveAttendance);

  // reports
  ['repPeriod', 'repDate', 'repMonth', 'repFrom', 'repTo', 'repStatus', 'repView'].forEach(id => $('#' + id).addEventListener('change', () => { ui.reports.page = 1; renderReports(); }));
  $('#repClass').addEventListener('change', () => { $('#repStudent').value = ''; ui.reports.page = 1; renderReports(); });
  $('#repStudent').addEventListener('change', () => { ui.reports.page = 1; buildReport(); });
  $('#repCsv').addEventListener('click', () => exportReport('csv'));
  $('#repPdf').addEventListener('click', () => exportReport('pdf'));
  $('#repPrint').addEventListener('click', () => window.print());

  // history
  $('#hisClass').addEventListener('change', e => { ui.history.cls = e.target.value; ui.history.page = 1; renderHistory(); });
  $('#hisStudent').addEventListener('change', e => { ui.history.sid = Number(e.target.value); ui.history.page = 1; ui.history.cal = null; renderHistory(); });

  // analytics
  $('#anPeriod').addEventListener('change', renderAnalytics);
  $('#anClass').addEventListener('change', renderAnalytics);

  // leaves
  $$('[data-ltab]').forEach(b => b.addEventListener('click', () => setLeaveTab(b.dataset.ltab)));
  $('#lvClass').addEventListener('change', () => fillLeaveStudents(null));
  $('#leaveForm').addEventListener('submit', submitLeave);
  $('#lvFilter').addEventListener('change', renderLeaves);
  $('#lvSearch').addEventListener('input', renderLeaves);

  // notifications
  $('#notifFilter').addEventListener('change', renderNotifications);
  $('#ntAudience').addEventListener('change', fillNotifTargets);
  $('#notifForm').addEventListener('submit', sendCustomNotification);
  $('#notifReadAll').addEventListener('click', () => { db.notifications.forEach(n => n.read = true); saveDb(); refresh(); });
  $('#notifClear').addEventListener('click', () => confirmBox('Delete all notifications?', () => { db.notifications = []; saveDb(); refresh(); }));
  $('#notifLow').addEventListener('click', () => {
    const ref = referenceDate(), list = lowList(addDays(ref, -29), ref); let sent = 0;
    list.forEach(({ st, t }) => { if (pushNotification('low', st, `Attendance alert: ${st.name}'s attendance is ${pctText(t.pct)} over the last 30 days, below the required ${LOW_ATTENDANCE}%. Please contact the class teacher.`, `low:${st.id}:${todayStr()}`)) sent++; });
    saveDb(); toast(sent ? `${sent} alert${sent > 1 ? 's' : ''} sent (simulated)` : list.length ? 'Alerts were already sent today.' : 'No students are below the threshold.', sent ? '' : 'warn'); refresh();
  });

  // export center
  ['exFrom', 'exTo', 'exClass'].forEach(id => $('#' + id).addEventListener('change', () => { /* values are read when exporting */ }));
}

function init() {
  loadDb();
  applyTheme(localStorage.getItem(THEME_KEY) || 'light');
  bindEvents();
  const sid = Number(localStorage.getItem(SESSION_KEY));
  const user = db.users.find(u => u.id === sid);
  if (user) enterApp(user); else showAuth();
}
document.addEventListener('DOMContentLoaded', init);
