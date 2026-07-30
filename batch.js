// ClassroomOS — Batch Page (Attendance & Routine)
// Full routine grid: P/A history per class, proxy columns, today highlight,
// horizontal scroll locked to the latest classes, note tooltips, filters.

document.addEventListener('DOMContentLoaded', () => {
  initBatchPage();
});

/* ---------------- Data ---------------- */

const BATCH_STUDENTS = [
  { name: 'Shahid Mahmud Jabir Takukdat', sid: '11260280' },
  { name: 'Samiya Jahan Ara Begum', sid: '11260281' },
  { name: 'Afia Jannatul Ferdous Anjum', sid: '11260282' },
  { name: 'Zara Fatima Noor', sid: '11260283' },
  { name: 'Nashit Rahman', sid: '11260284' },
  { name: 'Ayaan Zaman Khan', sid: '11260285' },
  { name: 'Rifat Ahmed Chowdhury', sid: '11260286' },
  { name: 'Riya Sultana Begum', sid: '11260287' },
  { name: 'Nadia Shabnam Rahman', sid: '11260288' },
  { name: 'Sadia Anwar Khan', sid: '11260289' },
  { name: 'Tanvir Hasan', sid: '11260290' },
  { name: 'Maliha Islam', sid: '11260291' }
];

// 24 classes; Class 17 is today, Class 6 was conducted by a proxy teacher.
// Classes 18-24 are empty/future placeholders so users can scroll right.
const LESSON_ROTATION = [
  'Basic Greetings', 'Everyday Vocabulary', 'Pronunciation Drills',
  'Role Play Practice', 'Listening Skills', 'Story Telling', 'Group Discussion'
];

const CLASSES = Array.from({ length: 24 }, (_, i) => {
  const n = i + 1;
  const empty = n > 17;
  let date;
  if (n === 17) date = 'Today';
  else if (n >= 11) date = '16 Jun';
  else if (n === 6) date = '15 Jun';
  else date = `${n + 1} Jun`;

  return {
    n,
    title: `Class ${n} • ${date}`,
    lesson: n >= 11 && n !== 6 ? 'Introducing Yourself' : LESSON_ROTATION[(n - 1) % LESSON_ROTATION.length],
    teacher: n === 6 ? 'Sadia Afrin' : '(You)',
    proxy: n === 6,
    today: n === 17,
    empty
  };
});

// Exact P/A patterns from the Figma design (students 0-9)
const DESIGN_MATRIX = {
  11: ['P', 'A', 'P', 'A', 'P', 'A', 'P', 'P', 'P', 'A'],
  12: ['P', 'A', 'P', 'P', 'P', 'P', 'P', 'A', 'P', 'P'],
  13: ['P', 'A', 'P', 'P', 'P', 'P', 'P', 'A', 'P', 'P'],
  14: ['P', 'A', 'P', 'P', 'P', 'A', 'A', 'P', 'P', 'P'],
  6:  ['P', 'P', 'P', 'A', 'P', 'A', 'P', 'P', 'P', 'P'],
  16: ['P', 'A', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
  17: ['P', 'A', 'P', 'A', 'A', 'P', 'P', 'A', 'P', 'A']
};

// Cell notes from the Figma design ("class-studentIndex")
const CELL_NOTES = {
  '11-3': 'Excellent storytelling, strong vocabulary today',
  '12-8': 'Great participation in group discussion',
  '13-8': 'Great participation in group discussion',
  '14-2': 'Excellent storytelling, strong vocabulary today',
  '14-5': 'Excellent storytelling, strong vocabulary today',
  '17-3': 'Asked to revise last week\'s vocabulary'
};

// Deterministic pseudo-random attendance for classes/students beyond the design
function generatedState(cls, stu) {
  const x = (cls * 31 + stu * 17 + 13) % 100;
  return x < 78 ? 'P' : 'A';
}

function getAttendance(cls, stu) {
  const design = DESIGN_MATRIX[cls];
  if (design && stu < design.length) return design[stu];
  return generatedState(cls, stu);
}

function attendanceRate(stu) {
  let present = 0;
  let counted = 0;
  CLASSES.forEach(c => {
    if (c.empty) return;
    counted++;
    if (getAttendance(c.n, stu) === 'P') present++;
  });
  return counted > 0 ? present / counted : 0;
}

/* ---------------- Page init ---------------- */

function initBatchPage() {
  const table = document.getElementById('routine-table');
  const scroll = document.getElementById('routine-scroll');
  if (!table || !scroll) return;

  renderGrid(table);
  renderAssessment();
  renderReports();
  lucide.createIcons();

  // Lock the first view so "today" sits near the right edge, with empty upcoming
  // columns peeking out for horizontal scrolling.
  requestAnimationFrame(() => {
    const todayHeader = table.querySelector('.rt-header-row .rt-cell.class-cell.today-cell');
    if (todayHeader) {
      scroll.scrollLeft = todayHeader.offsetLeft + todayHeader.offsetWidth - scroll.clientWidth + 80;
    } else {
      scroll.scrollLeft = scroll.scrollWidth;
    }
  });

  initBackButton();
  initLiveClock();
  initStudentSearch();
  initLowAttendanceFilter();
  initAssessmentSearch();
  initReportsSearch();
  initQuickView();
  initNoteTooltip();
  initColumnActions();
  initTabs();
  initReportCardModal();
}

/* ---------------- Grid rendering ---------------- */

function renderGrid(table) {
  // Header row
  const headerRow = document.createElement('div');
  headerRow.className = 'rt-row rt-header-row';
  headerRow.innerHTML = `
    <div class="rt-cell name-cell sticky-cell">
      <span>Name</span>
      <span>SID</span>
    </div>
     <div class="rt-cell check-cell sticky-cell">
       <button class="quick-view-btn" id="header-quick-view-btn" title="Quick view" disabled style="opacity:0.3;cursor:default;"><i data-lucide="panel-left-open"></i></button>
     </div>
   `;

  CLASSES.forEach(cls => {
    const cell = document.createElement('div');
    cell.className = 'rt-cell class-cell';
    if (cls.proxy) cell.classList.add('proxy-cell');
    if (cls.today) cell.classList.add('today-cell');
    cell.dataset.class = cls.n;
    cell.innerHTML = `
      <div class="class-header-content">
        <span class="class-header-title">${cls.title}</span>
        <span class="class-header-lesson">${cls.lesson}</span>
        <span class="class-header-teacher ${cls.proxy ? 'proxy-teacher' : ''}">
          ${cls.proxy ? '<i data-lucide="arrow-left-right"></i>' : ''}${cls.teacher}
        </span>
      </div>
      <button class="class-expand-btn" title="Expand class" data-class="${cls.n}"><i data-lucide="expand"></i></button>
    `;
    headerRow.appendChild(cell);
  });
  table.appendChild(headerRow);

  // Student rows
  BATCH_STUDENTS.forEach((student, stu) => {
    const row = document.createElement('div');
    row.className = 'rt-row';
    row.dataset.student = stu;
    row.dataset.name = student.name.toLowerCase();
    row.dataset.lowAttendance = attendanceRate(stu) < 0.6 ? '1' : '0';

    let cellsHtml = `
      <div class="rt-cell name-cell sticky-cell">
        <span class="rt-student-name">${student.name}</span>
        <span class="rt-student-sid">${student.sid}</span>
      </div>
      <div class="rt-cell check-cell sticky-cell">
        <button class="quick-view-btn" data-student="${stu}" title="Quick view"><i data-lucide="panel-left-open"></i></button>
      </div>
    `;

    CLASSES.forEach(cls => {
      let state = '-';
      let note = '';
      const classes = ['rt-cell', 'class-cell'];

      if (cls.empty) {
        classes.push('empty-cell');
      } else {
        state = getAttendance(cls.n, stu);
        note = CELL_NOTES[`${cls.n}-${stu}`];
        classes.push(state === 'P' ? 'att-present' : 'att-absent');
      }

      if (cls.proxy) classes.push('proxy-cell');
      if (cls.today) classes.push('today-cell');

      cellsHtml += `
        <div class="${classes.join(' ')}">
          ${state}
          ${note ? `<i data-lucide="message-circle" class="cell-note-icon" data-note="${note.replace(/"/g, '&quot;')}"></i>` : ''}
        </div>
      `;
    });

    row.innerHTML = cellsHtml;
    table.appendChild(row);
  });
}

/* ---------------- Interactions ---------------- */

function initBackButton() {
  const backBtn = document.getElementById('back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      window.location.href = './index.html';
    });
  }
}

function initLiveClock() {
  const clock = document.getElementById('live-clock');
  if (!clock) return;
  const tick = () => {
    clock.textContent = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  };
  tick();
  setInterval(tick, 1000);
}

function initStudentSearch() {
  const input = document.getElementById('student-search');
  if (!input) return;
  input.addEventListener('input', () => {
    const query = input.value.toLowerCase().trim();
    document.querySelectorAll('#routine-table .rt-row:not(.rt-header-row)').forEach(row => {
      const matches = row.dataset.name.includes(query);
      row.style.display = matches ? '' : 'none';
    });
  });
}

function initLowAttendanceFilter() {
  const toggle = document.getElementById('low-attendance-toggle');
  if (!toggle) return;
  toggle.addEventListener('click', () => {
    const active = toggle.classList.toggle('active');
    toggle.setAttribute('aria-pressed', String(active));
    document.querySelectorAll('#routine-table .rt-row:not(.rt-header-row)').forEach(row => {
      if (active && row.dataset.lowAttendance !== '1') {
        row.style.display = 'none';
      } else {
        row.style.display = '';
      }
    });
    if (active) showBatchToast('Showing students with low attendance');
  });
}

function initCheckboxes() {
  const selectAll = document.getElementById('select-all-checkbox');

  document.querySelectorAll('.student-checkbox').forEach(box => {
    box.addEventListener('click', () => {
      box.classList.toggle('checked');
      syncSelectAll();
    });
  });

  if (selectAll) {
    selectAll.addEventListener('click', () => {
      const targetState = !selectAll.classList.contains('checked');
      document.querySelectorAll('.student-checkbox').forEach(box => {
        box.classList.toggle('checked', targetState);
      });
      selectAll.classList.toggle('checked', targetState);
    });
  }

  function syncSelectAll() {
    if (!selectAll) return;
    const boxes = document.querySelectorAll('.student-checkbox');
    const checked = document.querySelectorAll('.student-checkbox.checked');
    selectAll.classList.toggle('checked', boxes.length > 0 && boxes.length === checked.length);
  }
}

function initNoteTooltip() {
  const tooltip = document.getElementById('note-tooltip');
  if (!tooltip) return;

  document.querySelectorAll('.cell-note-icon').forEach(icon => {
    icon.addEventListener('mouseenter', () => {
      tooltip.textContent = icon.dataset.note;
      const rect = icon.getBoundingClientRect();
      tooltip.hidden = false;
      // Position below-left of the icon
      const top = rect.bottom + 6;
      let left = rect.left - 180;
      if (left < 8) left = rect.right + 6;
      tooltip.style.top = `${top}px`;
      tooltip.style.left = `${left}px`;
    });
    icon.addEventListener('mouseleave', () => {
      tooltip.hidden = true;
    });
  });
}

function initColumnActions() {
  // Expand icon on column header hover (click → open full class view)
  document.querySelectorAll('.class-expand-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const clsNumber = Number(btn.dataset.class);
      const cls = CLASSES.find(c => c.n === clsNumber);
      if (!cls) return;

      if (typeof window.openClassModal === 'function') {
        window.openClassModal({
          classData: cls,
          totalClasses: CLASSES.length,
          requireConfirm: cls.today,
          editable: cls.today,
          isFuture: cls.empty,
          getState: cls.empty ? undefined : (index) => getAttendance(cls.n, index)
        });
      }
    });
  });

  // "Manage Today's Class" opens the shared attendance modal
  const manageBtn = document.getElementById('manage-today-btn');
  if (manageBtn) {
    manageBtn.addEventListener('click', () => {
      if (typeof window.openClassModal === 'function') {
        window.openClassModal();
      }
    });
  }

  const whatsappBtn = document.getElementById('batch-whatsapp-btn');
  if (whatsappBtn) {
    whatsappBtn.addEventListener('click', () => showBatchToast('Opening batch WhatsApp group…'));
  }
}

/* ---------------- Reports tab ---------------- */

const REPORTS = [
  { studentIndex: 0, generated: false, attendance: 92, attendanceAvg: 90 },
  { studentIndex: 1, generated: false, attendance: 78, attendanceAvg: 80 },
  { studentIndex: 2, generated: true, attendance: 85, attendanceAvg: 87 },
  { studentIndex: 3, generated: true, attendance: 71, attendanceAvg: 73 },
  { studentIndex: 4, generated: true, attendance: 96, attendanceAvg: 94 },
  { studentIndex: 5, generated: false, attendance: 83, attendanceAvg: 81 },
  { studentIndex: 6, generated: true, attendance: 67, attendanceAvg: 70 },
  { studentIndex: 7, generated: false, attendance: 89, attendanceAvg: 88 },
  { studentIndex: 8, generated: false, attendance: 74, attendanceAvg: 76 },
  { studentIndex: 9, generated: false, attendance: 91, attendanceAvg: 93 },
  { studentIndex: 10, generated: false, attendance: 82, attendanceAvg: 84 },
  { studentIndex: 11, generated: true, attendance: 88, attendanceAvg: 86 }
];

function renderReports() {
  const table = document.getElementById('reports-table');
  if (!table) return;
  if (table.dataset.rendered === 'true') return;

  const header = document.createElement('div');
  header.className = 'reports-row reports-header-row';
  header.innerHTML = `
    <div class="reports-cell col-name"><span>Name</span><span>SID</span></div>
    <div class="reports-cell col-quick">
      <button class="quick-view-btn" title="Quick view" disabled style="opacity:0.3;cursor:default;"><i data-lucide="panel-left-open"></i></button>
    </div>
    <div class="reports-cell col-status">Status</div>
    <div class="reports-cell col-attendance">Attendance</div>
    <div class="reports-cell col-avg">Attendance Avg.</div>
    <div class="reports-cell col-action">Action</div>
  `;
  table.appendChild(header);

  REPORTS.forEach((item, index) => {
    const student = BATCH_STUDENTS[item.studentIndex];
    if (!student) return;

    const row = document.createElement('div');
    row.className = 'reports-row';
    row.dataset.index = index;
    row.dataset.name = student.name.toLowerCase();
    row.dataset.sid = student.sid.toLowerCase();

    const actionButtons = item.generated
      ? `<button class="reports-action-btn secondary print-report-btn"><i data-lucide="printer"></i>Print</button><button class="reports-action-btn primary view-report-btn">View</button>`
      : `<button class="reports-action-btn primary view-report-btn">View</button>`;

    row.innerHTML = `
      <div class="reports-cell col-name">
        <span class="reports-student-name">${student.name}</span>
        <span class="reports-student-sid">${student.sid}</span>
      </div>
      <div class="reports-cell col-quick">
        <button class="quick-view-btn" data-student="${item.studentIndex}" title="Quick view"><i data-lucide="panel-left-open"></i></button>
      </div>
      <div class="reports-cell col-status">
        <span class="chip ${item.generated ? 'status-generated' : 'status-notgenerated'}">${item.generated ? 'Generated' : 'Not generated'}</span>
      </div>
      <div class="reports-cell col-attendance">${item.attendance}%</div>
      <div class="reports-cell col-avg">${item.attendanceAvg}%</div>
      <div class="reports-cell col-action">${actionButtons}</div>
    `;
    table.appendChild(row);
  });

  lucide.createIcons();
  initReportsActions();
  table.dataset.rendered = 'true';
}

function initReportsActions() {
  document.querySelectorAll('.view-report-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const row = btn.closest('.reports-row');
      const idx = row ? row.dataset.index : null;
      const studentIndex = idx ? REPORTS[idx].studentIndex : null;
      if (studentIndex != null) openReportCardModal(studentIndex);
    });
  });

  document.querySelectorAll('.print-report-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const row = btn.closest('.reports-row');
      const idx = row ? row.dataset.index : null;
      const name = idx ? BATCH_STUDENTS[REPORTS[idx].studentIndex]?.name : '';
      showBatchToast(`Printing report for ${name}`);
    });
  });

  const generateAllBtn = document.getElementById('generate-all-btn');
  if (generateAllBtn) {
    generateAllBtn.addEventListener('click', () => {
      REPORTS.forEach(item => item.generated = true);
      const table = document.getElementById('reports-table');
      if (table) {
        table.innerHTML = '';
        table.dataset.rendered = 'false';
        renderReports();
      }
      showBatchToast('All reports generated');
    });
  }

  const startDate = document.getElementById('reports-start-date');
  const endDate = document.getElementById('reports-end-date');
  if (startDate) {
    startDate.addEventListener('change', () => showBatchToast(`Report period updated`));
  }
  if (endDate) {
    endDate.addEventListener('change', () => showBatchToast(`Report period updated`));
  }

  document.querySelectorAll('.reports-filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.reports-filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      showBatchToast(`Filter: ${chip.textContent.trim()}`);
    });
  });
}

function initReportsSearch() {
  const input = document.getElementById('reports-search');
  if (!input) return;
  input.addEventListener('input', () => {
    const query = input.value.toLowerCase().trim();
    document.querySelectorAll('#reports-table .reports-row:not(.reports-header-row)').forEach(row => {
      const matches = (row.dataset.name || '').includes(query) || (row.dataset.sid || '').includes(query);
      row.style.display = matches ? '' : 'none';
    });
  });
}

/* ---------------- Assessment tab ---------------- */

const SUB_TYPE_STYLES = {
  homework: { label: 'Homework', chipClass: 'chip-homework' },
  capstone: { label: 'Capstone Project', chipClass: 'chip-capstone' },
  speaking: { label: 'Speaking Test', chipClass: 'chip-speaking' },
  written: { label: 'Written Test', chipClass: 'chip-written' }
};

const STATUS_STYLES = {
  grading:   { label: 'Grading \u2022 25/34 graded', chipClass: 'status-grading' },
  completed: { label: 'Completed \u2013 Avg 30', chipClass: 'status-completed' },
  notStarted:{ label: 'Not Started', chipClass: 'status-notstarted' }
};

const ACTION_STYLES = {
  continue: { label: 'Continue', btnClass: 'btn-continue' },
  viewScore:{ label: 'View Score', btnClass: 'btn-score' },
  start:    { label: 'Start grading', btnClass: 'btn-start' }
};

const ASSESSMENTS = [
  { studentIndex: 0,  subType: 'homework',  linkedClass: 'Class 1', date: '14 Aug 25', status: 'grading',   action: 'continue' },
  { studentIndex: 1,  subType: 'homework',  linkedClass: 'Class 2', date: '16 Aug 25', status: 'completed', action: 'viewScore' },
  { studentIndex: 2,  subType: 'homework',  linkedClass: 'Class 3', date: '19 Aug 25', status: 'completed', action: 'viewScore' },
  { studentIndex: 3,  subType: 'capstone',  linkedClass: 'Class 4', date: '21 Aug 26', status: 'notStarted', action: 'start' },
  { studentIndex: 4,  subType: 'speaking',  linkedClass: 'Class 5', date: '23 Aug 25', status: 'grading',   action: 'continue' },
  { studentIndex: 5,  subType: 'written',   linkedClass: 'Class 6', date: '26 Aug 25', status: 'grading',   action: 'continue' },
  { studentIndex: 6,  subType: 'written',   linkedClass: 'Class 7', date: '28 Aug 25', status: 'grading',   action: 'continue' },
  { studentIndex: 7,  subType: 'written',   linkedClass: 'Class 8', date: '02 Sep 25', status: 'grading',   action: 'continue' },
  { studentIndex: 8,  subType: 'written',   linkedClass: 'Class 9', date: '04 Sep 25', status: 'grading',   action: 'continue' },
  { studentIndex: 9,  subType: 'written',   linkedClass: 'Class 10', date: '09 Sep 25', status: 'grading',  action: 'continue' },
  { studentIndex: 10, subType: 'written',   linkedClass: 'Class 11', date: '11 Sep 25', status: 'grading',  action: 'continue' },
  { studentIndex: 11, subType: 'written',   linkedClass: 'Class 12', date: '14 Sep 25', status: 'grading',  action: 'continue' }
];

function renderAssessment() {
  const table = document.getElementById('assessment-table');
  if (!table) return;
  if (table.dataset.rendered === 'true') return;

  // Header
  const header = document.createElement('div');
  header.className = 'at-row at-header-row';
  header.innerHTML = `
    <div class="at-cell col-name"><span>Name</span><span>SID</span></div>
    <div class="at-cell col-quick"></div>
    <div class="at-cell col-subtype">Sub type</div>
    <div class="at-cell col-linked">Linked Class</div>
    <div class="at-cell col-date">Date</div>
    <div class="at-cell col-type">Type</div>
    <div class="at-cell col-action">Action</div>
  `;
  table.appendChild(header);

  // Rows
  ASSESSMENTS.forEach((item, index) => {
    const student = BATCH_STUDENTS[item.studentIndex];
    if (!student) return;

    const sub = SUB_TYPE_STYLES[item.subType];
    const status = STATUS_STYLES[item.status];
    const action = ACTION_STYLES[item.action];

    const row = document.createElement('div');
    row.className = 'at-row';
    row.dataset.index = index;
    row.dataset.name = student.name.toLowerCase();
    row.dataset.sid = student.sid.toLowerCase();
    row.innerHTML = `
      <div class="at-cell col-name">
        <span class="at-student-name">${student.name}</span>
        <span class="at-student-sid">${student.sid}</span>
      </div>
      <div class="at-cell col-quick">
        <button class="quick-view-btn" data-student="${item.studentIndex}" title="Quick view"><i data-lucide="panel-left-open"></i></button>
      </div>
      <div class="at-cell col-subtype"><span class="chip ${sub.chipClass}">${sub.label}</span></div>
      <div class="at-cell col-linked">${item.linkedClass}</div>
      <div class="at-cell col-date">${item.date}</div>
      <div class="at-cell col-type"><span class="chip ${status.chipClass}">${status.label}</span></div>
      <div class="at-cell col-action"><button class="assessment-action-btn ${action.btnClass}">${action.label}</button></div>
    `;
    table.appendChild(row);
  });

  lucide.createIcons();
  initAssessmentActions();
  table.dataset.rendered = 'true';
}

function initAssessmentActions() {
  document.querySelectorAll('.assessment-action-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      window.location.href = './grade.html';
    });
  });

  const nextLink = document.getElementById('assessment-next-class');
  if (nextLink) {
    nextLink.addEventListener('click', () => showBatchToast('Showing next assessment class…'));
  }
}

function initAssessmentSearch() {
  const input = document.getElementById('assessment-search');
  if (!input) return;
  input.addEventListener('input', () => {
    const query = input.value.toLowerCase().trim();
    document.querySelectorAll('#assessment-table .at-row:not(.at-header-row)').forEach(row => {
      const matches = (row.dataset.name || '').includes(query) || (row.dataset.sid || '').includes(query);
      row.style.display = matches ? '' : 'none';
    });
  });
}

/* ---------------- Student Overview quick view ---------------- */

function initQuickView() {
  document.body.addEventListener('click', (e) => {
    const btn = e.target.closest('.quick-view-btn');
    if (!btn) return;
    e.stopPropagation();
    if (btn.disabled) return;
    const student = Number(btn.dataset.student);
    if (!isNaN(student)) openStudentOverview(student);
  });

  const closeBtn = document.getElementById('sv-close-btn');
  if (closeBtn) closeBtn.addEventListener('click', closeStudentOverview);

  const generateBtn = document.getElementById('sv-generate-btn');
  if (generateBtn) {
    generateBtn.addEventListener('click', () => {
      if (currentOverviewStudentIndex != null) {
        openReportCardModal(currentOverviewStudentIndex);
      } else {
        showBatchToast('Please select a student first');
      }
    });
  }
}

let currentOverviewStudentIndex = null;

const OVERVIEW_ASSESSMENTS = [
  { date: '23 Jun', title: 'Speaking Test', score: 30, max: 35 },
  { date: '02 Jul', title: 'Written Test', score: 35, max: 40 },
  { date: '14 Jul', title: 'Speaking Test', score: 35, max: 40 },
  { date: '14 Jul', title: 'Speaking Test', score: 30, max: 35, notGraded: true }
];

function openStudentOverview(studentIndex) {
  const student = BATCH_STUDENTS[studentIndex];
  if (!student) return;

  currentOverviewStudentIndex = studentIndex;

  document.getElementById('sv-name').textContent = student.name;
  document.getElementById('sv-sid').textContent = student.sid;

  const gridEl = document.getElementById('sv-attendance-grid');
  if (gridEl) renderAttendanceGrid(gridEl, studentIndex);

  const assessmentEl = document.getElementById('sv-assessment-list');
  if (assessmentEl) renderAssessmentList(assessmentEl, studentIndex);

  const attendancePct = getAttendanceRate(studentIndex);
  const absentCount = getAbsentCount(studentIndex);
  document.getElementById('sv-attendance').textContent = `${attendancePct}%`;
  document.getElementById('sv-absent').textContent = absentCount;

  const panel = document.getElementById('student-overview-panel');
  if (panel) {
    panel.hidden = false;
    panel.classList.add('open');
  }
}

function closeStudentOverview() {
  const panel = document.getElementById('student-overview-panel');
  if (panel) {
    panel.classList.remove('open');
    panel.hidden = true;
  }
  currentOverviewStudentIndex = null;
}

function getAttendanceRate(studentIndex) {
  let present = 0;
  let counted = 0;
  CLASSES.forEach(cls => {
    if (cls.empty) return;
    counted++;
    if (getAttendance(cls.n, studentIndex) === 'P') present++;
  });
  return counted > 0 ? Math.round((present / counted) * 100) : 0;
}

function getAbsentCount(studentIndex) {
  let absent = 0;
  CLASSES.forEach(cls => {
    if (cls.empty) return;
    if (getAttendance(cls.n, studentIndex) === 'A') absent++;
  });
  return absent;
}

function renderAttendanceGrid(container, studentIndex) {
  container.innerHTML = '';
  CLASSES.forEach(cls => {
    if (cls.empty) return;
    const state = getAttendance(cls.n, studentIndex);
    const square = document.createElement('div');
    square.className = `sv-attendance-square ${state === 'P' ? 'present' : 'absent'}`;
    square.title = `${cls.title}: ${state === 'P' ? 'Present' : 'Absent'}`;
    container.appendChild(square);
  });
}

function renderAssessmentList(container, studentIndex) {
  container.innerHTML = '';
  // Slightly vary scores by student index for realism
  const offset = (studentIndex * 3) % 10;
  OVERVIEW_ASSESSMENTS.forEach(item => {
    let displayScore = item.score;
    let displayMax = item.max;
    let notGraded = item.notGraded;

    // Vary second item score a bit per student
    if (item.title === 'Written Test') {
      displayScore = Math.min(displayMax, Math.max(0, displayScore - offset + 2));
    }

    const pct = notGraded ? 0 : Math.round((displayScore / displayMax) * 100);

    const row = document.createElement('div');
    row.className = 'sv-assessment-item';
    row.innerHTML = `
      <div class="sv-assessment-info">
        <span class="sv-assessment-date">${item.date}</span>
        <span class="sv-assessment-title">${item.title}</span>
      </div>
      <div class="sv-assessment-score-wrap">
        ${notGraded
          ? `<span class="sv-assessment-score not-graded">${displayScore} / <span>Not-graded</span></span>`
          : `<span class="sv-assessment-score ${pct >= 75 ? 'good' : 'warning'}">${displayScore} / ${displayMax}</span>`}
      </div>
    `;
    if (!notGraded) {
      row.innerHTML += `<div class="sv-assessment-bar"><div class="sv-assessment-bar-fill ${pct >= 75 ? 'good' : 'warning'}" style="width:${pct}%"></div></div>`;
    }
    container.appendChild(row);
  });
}

function initTabs() {
  const tabs = document.querySelectorAll('.tab-item');
  const panels = document.querySelectorAll('.tab-panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      if (tab.classList.contains('active')) return;

      const target = tab.getAttribute('data-tab');
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const panel = document.getElementById(`${target}-panel`);
      if (panel) panel.classList.add('active');

      if (target === 'assessment') {
        renderAssessment();
      } else if (target === 'reports') {
        renderReports();
      }
    });
  });
}

/* ---------------- Student Report Card Modal ---------------- */

const FEEDBACK_SAMPLES = [
  { date: '25 Jun', cls: 'Class 6', text: 'Well-prepared and confident in the presentation' },
  { date: '25 Jun', cls: 'Class 6', text: 'Active participation and good teamwork today' },
  { date: '25 Jun', cls: 'Class 6', text: 'Needs more practice with pronunciation drills' }
];

const AI_REMARK_TEMPLATES = {
  excellent: [
    'Ava is an outstanding student. She participates actively in class, completes homework on time, and demonstrates strong communication skills. Keep up the excellent work!',
    'Ava shows remarkable progress. Her confidence in speaking has improved significantly, and she helps peers during group activities.'
  ],
  good: [
    'Ava is doing well overall. She attends class regularly and shows steady improvement. Focusing more on vocabulary building will help her reach the next level.',
    'Ava is a consistent learner. With a bit more practice in pronunciation, she can achieve even better results.'
  ],
  needsWork: [
    'Ava has potential but needs to work on attendance and homework completion. Regular practice at home will greatly improve her confidence and fluency.',
    'Ava needs additional support in speaking activities. Encouraging more participation in class discussions will help her progress.'
  ]
};

let currentReportStudentIndex = null;

function initReportCardModal() {
  const modal = document.getElementById('report-card-modal');
  const closeBtn = document.getElementById('report-card-close');
  const cancelBtn = document.getElementById('rc-cancel-btn');
  const generateBtn = document.getElementById('rc-generate-btn');
  const aiBtn = document.getElementById('rc-ai-btn');
  const remarkArea = document.getElementById('rc-remark');

  if (!modal) return;

  closeBtn?.addEventListener('click', closeReportCardModal);
  cancelBtn?.addEventListener('click', closeReportCardModal);

  generateBtn?.addEventListener('click', () => {
    if (currentReportStudentIndex == null) return;
    const student = BATCH_STUDENTS[currentReportStudentIndex];
    // Mark report as generated
    const report = REPORTS.find(r => r.studentIndex === currentReportStudentIndex);
    if (report) report.generated = true;
    showBatchToast(`Report card generated for ${student.name}`);
    closeReportCardModal();
    // Refresh reports table to show "Generated" status and Print button
    const table = document.getElementById('reports-table');
    if (table) {
      table.innerHTML = '';
      table.dataset.rendered = 'false';
      renderReports();
    }
  });

  aiBtn?.addEventListener('click', () => {
    if (currentReportStudentIndex == null) return;
    const remark = generateAIRemark(currentReportStudentIndex);
    remarkArea.value = remark;
    showBatchToast('AI remark generated');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeReportCardModal();
  });
}

function openReportCardModal(studentIndex) {
  const modal = document.getElementById('report-card-modal');
  if (!modal) return;

  currentReportStudentIndex = studentIndex;
  populateReportCard(studentIndex);
  modal.hidden = false;
  lucide.createIcons();
}

function closeReportCardModal() {
  const modal = document.getElementById('report-card-modal');
  if (modal) modal.hidden = true;
  currentReportStudentIndex = null;
}

function populateReportCard(studentIndex) {
  const student = BATCH_STUDENTS[studentIndex];
  if (!student) return;

  // Student info
  document.getElementById('rc-student-name').textContent = student.name;
  document.getElementById('rc-student-detail').innerHTML =
    `ID: ${student.sid} <span class="report-card-dot"></span> Class: 6A <span class="report-card-dot"></span> Spoken English — Junior <span class="report-card-dot"></span> Batch: U-42`;

  // Attendance summary from real routine data
  const attendancePct = getAttendanceRate(studentIndex);
  const absentCount = getAbsentCount(studentIndex);
  const totalClasses = CLASSES.filter(c => !c.empty).length;
  const presentCount = totalClasses - absentCount;

  document.getElementById('rc-attendance').textContent = `${attendancePct}%`;
  document.getElementById('rc-present').textContent = presentCount;
  document.getElementById('rc-absent').textContent = absentCount;
  document.getElementById('rc-classes').textContent = totalClasses;
  document.getElementById('rc-homework').textContent = '0%';

  // Assessment rows
  const rowsContainer = document.getElementById('rc-assessment-rows');
  if (rowsContainer) {
    rowsContainer.innerHTML = generateAssessmentRows(studentIndex);
  }

  // Feedback timeline
  renderReportTimeline(studentIndex);

  // Remark
  document.getElementById('rc-remark').value = '';
}

function generateAssessmentRows(studentIndex) {
  const student = BATCH_STUDENTS[studentIndex];
  // Deterministic per-student scores derived from their SID to keep data consistent
  const seed = Number(student?.sid) || studentIndex;
  const offset = (seed * 7) % 6;

  const rows = [
    { name: 'Speaking Test 1', terms: [8, 9, 10, 4] },
    { name: 'Written Test 1', terms: [11, 10, 10, 35] },
    { name: 'Speaking Test 1', terms: [8, 10, 9, 4] }
  ];

  // Vary scores slightly per student while keeping totals coherent
  const adjusted = rows.map(r => {
    const terms = r.terms.map(t => Math.max(0, t - (offset % 3)));
    const total = terms.reduce((a, b) => a + b, 0);
    const max = r.name.includes('Test 1') && r.name.includes('Written') ? 85 : 35;
    const maxTerms = r.name.includes('Written') ? [15, 15, 15, 40] : [10, 10, 10, 5];
    return { name: r.name, terms, maxTerms, total, max };
  });

  return adjusted.map(r => `
    <div class="report-card-tr">
      <div class="report-card-td rc-col-assessment">${r.name}</div>
      ${r.terms.map((t, i) => `<div class="report-card-td">${t}/${r.maxTerms[i]}</div>`).join('')}
      <div class="report-card-td">${r.total}/${r.max}</div>
    </div>
  `).join('');
}

function renderReportTimeline(studentIndex) {
  const container = document.getElementById('rc-timeline');
  if (!container) return;

  // Use cell notes as real feedback when available, otherwise fall back to samples
  const notes = [];
  CLASSES.forEach(cls => {
    if (cls.empty) return;
    const noteText = CELL_NOTES[`${cls.n}-${studentIndex}`];
    if (noteText) {
      notes.push({ date: cls.title.split(' • ')[1] || '25 Jun', cls: `Class ${cls.n}`, text: noteText });
    }
  });

  const items = notes.length > 0 ? notes.slice(0, 3) : FEEDBACK_SAMPLES;

  container.innerHTML = items.map((item, i) => `
    ${i > 0 ? '<div class="report-card-timeline-divider"></div>' : ''}
    <div class="report-card-timeline-item">
      <div class="report-card-timeline-dot"></div>
      <div class="report-card-timeline-content">
        <p class="report-card-timeline-date">${item.date} <span class="report-card-dot"></span> ${item.cls}</p>
        <p class="report-card-timeline-text">${item.text}</p>
      </div>
    </div>
  `).join('');
}

function generateAIRemark(studentIndex) {
  const attendancePct = getAttendanceRate(studentIndex);
  const absentCount = getAbsentCount(studentIndex);
  const type = attendancePct >= 90 ? 'excellent' : attendancePct >= 75 ? 'good' : 'needsWork';
  const templates = AI_REMARK_TEMPLATES[type];
  const template = templates[studentIndex % templates.length];
  const name = BATCH_STUDENTS[studentIndex]?.name || 'Student';
  return template.replace(/Ava/g, name.split(' ')[0]);
}

// Local toast helper (uses the shared container if available)
function showBatchToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  const icon = document.createElement('i');
  icon.setAttribute('data-lucide', 'info');
  icon.style.width = '14px';
  icon.style.height = '14px';
  const text = document.createElement('span');
  text.textContent = message;
  toast.appendChild(icon);
  toast.appendChild(text);
  container.appendChild(toast);
  lucide.createIcons();
  setTimeout(() => toast.remove(), 3000);
}

