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

// 17 classes; Class 17 is today, Class 6 was conducted by a proxy teacher
const LESSON_ROTATION = [
  'Basic Greetings', 'Everyday Vocabulary', 'Pronunciation Drills',
  'Role Play Practice', 'Listening Skills', 'Story Telling', 'Group Discussion'
];

const CLASSES = Array.from({ length: 17 }, (_, i) => {
  const n = i + 1;
  let date;
  if (n === 17) date = 'Today';
  else if (n >= 11) date = '16 Jun';
  else if (n === 6) date = '15 Jun';
  else date = `${n + 1} Jun`;

  return {
    n,
    title: n === 17 ? `Class ${n} • ${date}` : `Class ${n} • ${date}`,
    lesson: n >= 11 && n !== 6 ? 'Introducing Yourself' : LESSON_ROTATION[(n - 1) % LESSON_ROTATION.length],
    teacher: n === 6 ? 'Sadia Afrin' : '(You)',
    proxy: n === 6,
    today: n === 17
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
  CLASSES.forEach(c => {
    if (getAttendance(c.n, stu) === 'P') present++;
  });
  return present / CLASSES.length;
}

/* ---------------- Page init ---------------- */

function initBatchPage() {
  const table = document.getElementById('routine-table');
  const scroll = document.getElementById('routine-scroll');
  if (!table || !scroll) return;

  renderGrid(table);
  lucide.createIcons();

  // Lock the first view to the latest classes — "today" is the last column
  requestAnimationFrame(() => {
    scroll.scrollLeft = scroll.scrollWidth;
  });

  initBackButton();
  initLiveClock();
  initStudentSearch();
  initLowAttendanceFilter();
  initCheckboxes();
  initNoteTooltip();
  initColumnActions();
  initTabs();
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
      <button class="row-checkbox" id="select-all-checkbox" title="Select all"><i data-lucide="check"></i></button>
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
        <button class="row-checkbox student-checkbox" title="Select student"><i data-lucide="check"></i></button>
      </div>
    `;

    CLASSES.forEach(cls => {
      const state = getAttendance(cls.n, stu);
      const note = CELL_NOTES[`${cls.n}-${stu}`];
      const classes = ['rt-cell', 'class-cell', state === 'P' ? 'att-present' : 'att-absent'];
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
      showBatchToast(`Opening full view: Class ${btn.dataset.class}…`);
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

function initTabs() {
  document.querySelectorAll('.tab-item').forEach(tab => {
    tab.addEventListener('click', () => {
      if (tab.classList.contains('active')) return;
      const name = tab.textContent.trim();
      showBatchToast(`${name} — coming soon`);
    });
  });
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

