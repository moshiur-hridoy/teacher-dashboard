// ClassroomOS — Grade Assessment page
// Teacher scores a student across rubric criteria, saves, and moves to next student.

document.addEventListener('DOMContentLoaded', () => {
  initGradePage();
});

/* ---------------- Data ---------------- */

const RUBRIC = [
  {
    key: 'fluency',
    title: 'Fluency',
    criteria: [
      { key: 'pace', label: 'Pace', max: 5 },
      { key: 'hesitation', label: 'Hesitation', max: 5 }
    ]
  },
  {
    key: 'vocabulary',
    title: 'Vocabulary',
    criteria: [
      { key: 'range', label: 'Range', max: 10 }
    ]
  },
  {
    key: 'pronunciation',
    title: 'Pronunciation',
    criteria: [
      { key: 'clarity', label: 'Clarity', max: 10 }
    ]
  },
  {
    key: 'confidence',
    title: 'Confidence',
    criteria: [
      { key: 'presence', label: 'Presence', max: 5 }
    ]
  }
];

const GRADE_STUDENTS = [
  {
    name: 'Afsana Rahman',
    sid: '11260288',
    ut: 'UT-01',
    attendance: '92%',
    batchPerf: '84%',
    presentClass: 'Class 5',
    graded: true,
    absent: false,
    scores: { pace: 5, hesitation: 5, range: 9, clarity: 8, presence: 5 },
    note: ''
  },
  { name: 'Arif Hossain', sid: '11260280', ut: 'UT-01', attendance: '88%', batchPerf: '78%', presentClass: 'Class 5', graded: false, absent: false, scores: {}, note: '' },
  { name: 'Nusrat Jahan', sid: '11260281', ut: 'UT-01', attendance: '90%', batchPerf: '82%', presentClass: 'Class 5', graded: false, absent: false, scores: {}, note: '' },
  { name: 'Samin Ahmed', sid: '11260282', ut: 'UT-01', attendance: '85%', batchPerf: '76%', presentClass: 'Class 5', graded: false, absent: false, scores: {}, note: '' },
  { name: 'Raisa Karim', sid: '11260283', ut: 'UT-01', attendance: '93%', batchPerf: '88%', presentClass: 'Class 5', graded: false, absent: false, scores: {}, note: '' },
  { name: 'Tanvir Hasan', sid: '11260284', ut: 'UT-01', attendance: '80%', batchPerf: '70%', presentClass: 'Class 5', graded: false, absent: false, scores: {}, note: '' },
  { name: 'Maliha Islam', sid: '11260285', ut: 'UT-01', attendance: '91%', batchPerf: '83%', presentClass: 'Class 5', graded: false, absent: false, scores: {}, note: '' },
  { name: 'Rafiul Alam', sid: '11260286', ut: 'UT-01', attendance: '87%', batchPerf: '79%', presentClass: 'Class 5', graded: false, absent: false, scores: {}, note: '' },
  { name: 'Jannatul Ferdous', sid: '11260287', ut: 'UT-01', attendance: '94%', batchPerf: '86%', presentClass: 'Class 5', graded: false, absent: false, scores: {}, note: '' },
  { name: 'Tahmid Chowdhury', sid: '11260289', ut: 'UT-01', attendance: '89%', batchPerf: '81%', presentClass: 'Class 5', graded: false, absent: false, scores: {}, note: '' }
];

const GRAND_TOTAL_MAX = RUBRIC.reduce((sum, section) => sum + section.criteria.reduce((s, c) => s + c.max, 0), 0);
const SECTION_COUNT = RUBRIC.length;

let currentIndex = 0;
let published = false;

/* ---------------- Page init ---------------- */

function initGradePage() {
  renderStudentList();
  renderScoringSections();
  selectStudent(0);
  lucide.createIcons();

  initBackButton();
  initLiveClock();
  initStudentSearch();
  initPublishButton();
  initMarkAbsent();
  initPhotoAttach();
  initAiNote();
  initPreviousRecords();
  initSaveActions();
  initWhatsAppButton();
}

/* ---------------- Student list ---------------- */

function getInitials(name) {
  return name.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase();
}

function renderStudentList() {
  const container = document.getElementById('grade-students');
  if (!container) return;
  container.innerHTML = '';

  GRADE_STUDENTS.forEach((student, index) => {
    const item = document.createElement('button');
    item.className = 'grade-student-item';
    item.dataset.index = index;
    item.dataset.name = student.name.toLowerCase();
    item.dataset.sid = student.sid.toLowerCase();
    item.type = 'button';
    item.innerHTML = `
      <div class="grade-student-item-info">
        <span class="grade-student-item-name">${student.name}</span>
        <span class="grade-student-item-sid">${student.sid}</span>
      </div>
      <span class="grade-student-status ${student.graded ? 'graded' : 'not-graded'}">${student.graded ? 'Graded' : 'Not-graded'}</span>
    `;
    item.addEventListener('click', () => selectStudent(index));
    container.appendChild(item);
  });
}

function initStudentSearch() {
  const input = document.getElementById('grade-student-search');
  if (!input) return;
  input.addEventListener('input', () => {
    const query = input.value.toLowerCase().trim();
    document.querySelectorAll('.grade-student-item').forEach(item => {
      const matches = item.dataset.name.includes(query) || item.dataset.sid.includes(query);
      item.style.display = matches ? '' : 'none';
    });
  });
}

function selectStudent(index) {
  if (index < 0) index = GRADE_STUDENTS.length - 1;
  if (index >= GRADE_STUDENTS.length) index = 0;
  currentIndex = index;

  document.querySelectorAll('.grade-student-item').forEach(item => {
    item.classList.toggle('active', Number(item.dataset.index) === currentIndex);
  });

  const student = GRADE_STUDENTS[currentIndex];

  document.getElementById('grade-student-name').textContent = student.name;
  const tagsContainer = document.querySelector('.grade-student-tags');
  if (tagsContainer) {
    tagsContainer.innerHTML = `
      <span class="grade-student-tag">${student.ut}</span>
      <span class="grade-student-tag success">${student.attendance} attendance</span>
      <span class="grade-student-tag info">${student.batchPerf} batch perf</span>
      <span class="grade-student-tag success"><i data-lucide="check"></i> Present in ${student.presentClass}</span>
    `;
  }

  // Fill scores
  RUBRIC.forEach(section => {
    section.criteria.forEach(criterion => {
      const input = document.getElementById(`score-${criterion.key}`);
      if (input) {
        const value = student.scores[criterion.key];
        input.value = value === undefined || value === null ? '' : value;
      }
      const comment = document.getElementById(`comment-${criterion.key}`);
      if (comment) comment.value = student.comments?.[criterion.key] || '';
    });
  });

  const noteInput = document.getElementById('teacher-note-input');
  if (noteInput) noteInput.value = student.note || '';

  const absentBtn = document.getElementById('mark-absent-btn');
  if (absentBtn) {
    absentBtn.textContent = student.absent ? 'Mark as present' : 'Mark as absent';
    absentBtn.classList.toggle('absent', student.absent);
  }

  updateTotals();
  setReadonly(published);
  lucide.createIcons();
}

/* ---------------- Scoring form ---------------- */

function renderScoringSections() {
  const container = document.getElementById('score-sections');
  if (!container) return;
  container.innerHTML = '';

  RUBRIC.forEach(section => {
    const sectionEl = document.createElement('div');
    sectionEl.className = 'score-section';
    sectionEl.dataset.section = section.key;

    const header = document.createElement('div');
    header.className = 'score-section-header';
    header.innerHTML = `
      <span class="score-section-title">${section.title}</span>
      <span class="score-section-total" id="section-total-${section.key}">0 / ${section.max}</span>
    `;
    sectionEl.appendChild(header);

    const criteriaList = document.createElement('div');
    criteriaList.className = 'score-criteria-list';
    section.criteria.forEach(criterion => {
      const row = document.createElement('div');
      row.className = 'score-criterion-row';
      row.innerHTML = `
        <span class="score-criterion-label">${criterion.label}</span>
        <div class="score-input-wrap">
          <input type="number" class="score-input" id="score-${criterion.key}" data-criterion="${criterion.key}" data-max="${criterion.max}" min="0" max="${criterion.max}" placeholder="0">
          <span class="score-divider">/</span>
          <span class="score-max">${criterion.max}</span>
        </div>
        <input type="text" class="score-comment" id="comment-${criterion.key}" data-criterion="${criterion.key}" placeholder="Comment (optional)">
      `;
      criteriaList.appendChild(row);
    });
    sectionEl.appendChild(criteriaList);
    container.appendChild(sectionEl);
  });

  container.addEventListener('input', (e) => {
    if (e.target.classList.contains('score-input')) {
      enforceScoreRange(e.target);
      syncScoresFromDom();
      updateTotals();
    }
    if (e.target.classList.contains('score-comment')) {
      syncCommentsFromDom();
    }
    if (e.target.id === 'teacher-note-input') {
      GRADE_STUDENTS[currentIndex].note = e.target.value;
    }
  });
}

function enforceScoreRange(input) {
  const max = Number(input.dataset.max);
  let value = Number(input.value);
  if (isNaN(value)) return;
  if (value < 0) input.value = 0;
  if (value > max) input.value = max;
}

function syncScoresFromDom() {
  const student = GRADE_STUDENTS[currentIndex];
  RUBRIC.forEach(section => {
    section.criteria.forEach(criterion => {
      const input = document.getElementById(`score-${criterion.key}`);
      if (!input) return;
      const val = input.value === '' ? undefined : Number(input.value);
      if (val === undefined) {
        delete student.scores[criterion.key];
      } else {
        student.scores[criterion.key] = val;
      }
    });
  });
}

function syncCommentsFromDom() {
  const student = GRADE_STUDENTS[currentIndex];
  if (!student.comments) student.comments = {};
  RUBRIC.forEach(section => {
    section.criteria.forEach(criterion => {
      const input = document.getElementById(`comment-${criterion.key}`);
      if (!input) return;
      student.comments[criterion.key] = input.value;
    });
  });
}

function updateTotals() {
  let grandTotal = 0;

  RUBRIC.forEach(section => {
    let sectionTotal = 0;
    section.criteria.forEach(criterion => {
      const input = document.getElementById(`score-${criterion.key}`);
      const val = input ? Number(input.value) : 0;
      if (!isNaN(val)) sectionTotal += val;
    });
    const sectionMax = section.criteria.reduce((sum, c) => sum + c.max, 0);
    const totalEl = document.getElementById(`section-total-${section.key}`);
    if (totalEl) totalEl.textContent = `${sectionTotal} / ${sectionMax}`;
    grandTotal += sectionTotal;
  });

  const scoreEl = document.getElementById('grand-total-score');
  const avgEl = document.getElementById('grand-total-avg');
  if (scoreEl) scoreEl.textContent = grandTotal;
  if (avgEl) avgEl.textContent = (grandTotal / SECTION_COUNT).toFixed(1);
}

/* ---------------- Actions ---------------- */

function initSaveActions() {
  const saveBtn = document.getElementById('grade-save-btn');
  const saveNextBtn = document.getElementById('grade-save-next-btn');

  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      saveCurrentStudent();
      showGradeToast('Saved');
    });
  }

  if (saveNextBtn) {
    saveNextBtn.addEventListener('click', () => {
      saveCurrentStudent();
      const nextIndex = findNextIndex();
      if (nextIndex !== currentIndex) {
        selectStudent(nextIndex);
        showGradeToast('Saved & moved to next student');
      } else {
        showGradeToast('Saved — all students reviewed');
      }
    });
  }
}

function saveCurrentStudent() {
  syncScoresFromDom();
  syncCommentsFromDom();
  const student = GRADE_STUDENTS[currentIndex];
  student.note = document.getElementById('teacher-note-input')?.value || '';

  const hasAnyScore = RUBRIC.some(section =>
    section.criteria.some(criterion => student.scores[criterion.key] !== undefined)
  );
  if (hasAnyScore && !student.absent) {
    student.graded = true;
  }

  const item = document.querySelector(`.grade-student-item[data-index="${currentIndex}"]`);
  if (item) {
    const status = item.querySelector('.grade-student-status');
    status.textContent = student.graded ? 'Graded' : 'Not-graded';
    status.className = `grade-student-status ${student.graded ? 'graded' : 'not-graded'}`;
  }
}

function findNextIndex() {
  for (let i = currentIndex + 1; i < GRADE_STUDENTS.length; i++) {
    if (!GRADE_STUDENTS[i].graded && !GRADE_STUDENTS[i].absent) return i;
  }
  for (let i = 0; i < currentIndex; i++) {
    if (!GRADE_STUDENTS[i].graded && !GRADE_STUDENTS[i].absent) return i;
  }
  return currentIndex;
}

function initMarkAbsent() {
  const btn = document.getElementById('mark-absent-btn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const student = GRADE_STUDENTS[currentIndex];
    student.absent = !student.absent;
    if (student.absent) {
      student.graded = false;
      RUBRIC.forEach(section => {
        section.criteria.forEach(criterion => {
          const input = document.getElementById(`score-${criterion.key}`);
          if (input) input.value = '';
        });
      });
      syncScoresFromDom();
      updateTotals();
    }
    selectStudent(currentIndex);
    showGradeToast(student.absent ? 'Marked as absent' : 'Marked as present');
  });
}

function initPublishButton() {
  const btn = document.getElementById('publish-results-btn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    published = !published;
    setReadonly(published);
    btn.textContent = published ? 'Publish results' : 'Reopen';
    showGradeToast(published ? 'Results published' : 'Results reopened for editing');
  });
}

function setReadonly(readonly) {
  const notice = document.getElementById('grade-readonly-notice');
  if (notice) notice.hidden = !readonly;

  const lockedChip = document.getElementById('grade-chip-locked');
  if (lockedChip) lockedChip.hidden = !readonly;

  const inputs = document.querySelectorAll('#score-sections input, #teacher-note-input');
  inputs.forEach(input => {
    input.readOnly = readonly;
    input.classList.toggle('readonly', readonly);
  });

  const saveActions = document.querySelector('.grade-footer-actions');
  if (saveActions) saveActions.classList.toggle('readonly', readonly);
}

function initPhotoAttach() {
  const btn = document.getElementById('photo-attach-btn');
  const input = document.getElementById('photo-input');
  if (!btn || !input) return;

  btn.addEventListener('click', () => {
    if (published) return;
    input.click();
  });

  input.addEventListener('change', () => {
    const file = input.files[0];
    if (file) showGradeToast(`Photo attached: ${file.name}`);
    input.value = '';
  });
}

function initAiNote() {
  const btn = document.getElementById('ai-generate-btn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (published) return;
    const noteInput = document.getElementById('teacher-note-input');
    if (noteInput) {
      noteInput.value = 'Student demonstrated strong fluency and confidence. Vocabulary range is good; pronunciation clarity can improve with more practice on consonant clusters.';
      GRADE_STUDENTS[currentIndex].note = noteInput.value;
    }
    showGradeToast('AI note generated');
  });
}

function initPreviousRecords() {
  const toggle = document.getElementById('previous-records-toggle');
  const panel = document.getElementById('previous-records-panel');
  if (!toggle || !panel) return;

  toggle.addEventListener('click', () => {
    const expanded = toggle.classList.toggle('expanded');
    panel.hidden = !expanded;
  });
}

function initBackButton() {
  const backBtn = document.getElementById('back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      window.location.href = './batch.html';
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

function initWhatsAppButton() {
  const btn = document.getElementById('batch-whatsapp-btn');
  if (btn) {
    btn.addEventListener('click', () => showGradeToast('Opening batch WhatsApp group…'));
  }
}

/* ---------------- Toast helper ---------------- */

function showGradeToast(message) {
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
