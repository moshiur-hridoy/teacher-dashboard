// ClassroomOS Dashboard JavaScript Interactivity

const LESSON_ROTATION = [
  'Basic Greetings', 'Everyday Vocabulary', 'Pronunciation Drills',
  'Role Play Practice', 'Listening Skills', 'Story Telling', 'Group Discussion'
];

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  lucide.createIcons();

  // Initialize interactive features
  initSearch();
  initDropdowns();
  initSidebar();
  initCalendar();
  initClassModal();
  initBatchNavigation();
  initBatchCardTooltips();
});

/**
 * Clicking a batch card on the dashboard navigates to the batch details page
 */
function initBatchNavigation() {
  document.querySelectorAll('.batch-card').forEach(card => {
    card.style.cursor = 'pointer';
    card.addEventListener('click', () => {
      window.location.href = './batch.html';
    });
  });
}

/**
 * Hover tooltips for running-batch progress blocks.
 * Blue = taken by teacher, orange = proxy teacher.
 */
function initBatchCardTooltips() {
  document.querySelectorAll('.batch-card').forEach(card => {
    const blocks = card.querySelectorAll('.progress-block');
    blocks.forEach((block, index) => {
      const classNumber = index + 1;
      const isProxy = block.classList.contains('proxy');
      const isEmpty = !block.classList.contains('completed') &&
                        !block.classList.contains('proxy') &&
                        !block.classList.contains('current');
      if (isEmpty) return;

      const lesson = LESSON_ROTATION[index % LESSON_ROTATION.length];
      const teacher = isProxy ? 'Proxy teacher' : '(You)';
      // Multiline title acts as a native hover tooltip
      block.title = `Class ${classNumber}\n${lesson}\n${teacher}`;
    });
  });
}

/**
 * Real-time Search functionality
 * Filters both Class Cards and Batch Cards based on user input
 */
function initSearch() {
  const searchInput = document.getElementById('class-search');
  if (!searchInput) return;

  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    
    // Select all cards to search
    const cards = document.querySelectorAll('.class-card, .batch-card');
    
    cards.forEach(card => {
      const searchField = card.getAttribute('data-search-field') || '';
      if (searchField.includes(query)) {
        card.classList.remove('hide-card');
      } else {
        card.classList.add('hide-card');
      }
    });

    // Handle empty state if a section has no visible items
    const sections = document.querySelectorAll('.dashboard-section');
    sections.forEach(section => {
      const cardsInSection = section.querySelectorAll('.class-card, .batch-card');
      const visibleCards = section.querySelectorAll('.class-card:not(.hide-card), .batch-card:not(.hide-card)');
      
      let emptyMsg = section.querySelector('.empty-section-message');
      
      if (visibleCards.length === 0 && cardsInSection.length > 0) {
        if (!emptyMsg) {
          emptyMsg = document.createElement('div');
          emptyMsg.className = 'empty-section-message';
          emptyMsg.style.padding = '20px';
          emptyMsg.style.textAlign = 'center';
          emptyMsg.style.color = '#737373';
          emptyMsg.style.fontSize = '12px';
          emptyMsg.style.background = '#f9fafb';
          emptyMsg.style.borderRadius = '8px';
          emptyMsg.style.border = '1px dashed #e5e5e5';
          emptyMsg.textContent = 'No matching items found in this section.';
          section.appendChild(emptyMsg);
        }
      } else if (emptyMsg) {
        emptyMsg.remove();
      }
    });
  });
}

/**
 * Dropdowns (Branch, Status) interaction
 */
function initDropdowns() {
  const dropdownControls = document.querySelectorAll('.dropdown-control');
  
  dropdownControls.forEach(control => {
    // Toggle dropdown open/close
    control.addEventListener('click', (e) => {
      e.stopPropagation();
      
      // Close other dropdowns
      dropdownControls.forEach(other => {
        if (other !== control) other.classList.remove('open');
      });
      
      control.classList.toggle('open');
    });

    // Handle option selections
    const options = control.querySelectorAll('.dropdown-option');
    options.forEach(option => {
      option.addEventListener('click', (e) => {
        e.stopPropagation();
        
        // Remove active state from other options
        options.forEach(opt => opt.classList.remove('active'));
        option.classList.add('active');
        
        // Update label text
        const label = control.querySelector('.dropdown-label');
        
        if (control.id === 'status-select') {
          const status = option.getAttribute('data-status');
          const statusDot = control.querySelector('.status-value-group .status-dot');

          // Reset classes
          statusDot.className = 'status-dot';

          if (status === 'active') {
            label.textContent = 'Active';
          } else if (status === 'away') {
            statusDot.classList.add('away');
            label.textContent = 'Away';
          } else if (status === 'offline') {
            statusDot.classList.add('offline');
            label.textContent = 'Offline';
          }

          showToast(`Status updated to ${option.textContent.trim()}`);
        } else {
          // Branch selector
          label.textContent = option.textContent;
          showToast(`Branch switched to ${option.textContent}`);
          
          // Filter classes by branch
          filterByBranch(option.textContent.toLowerCase());
        }
        
        control.classList.remove('open');
      });
    });
  });

  // Close dropdowns on body click
  document.addEventListener('click', () => {
    dropdownControls.forEach(control => control.classList.remove('open'));
  });
}

/**
 * Helper to filter dashboard cards based on selected branch
 */
function filterByBranch(branchName) {
  const cards = document.querySelectorAll('.class-card, .batch-card');
  cards.forEach(card => {
    const searchField = card.getAttribute('data-search-field') || '';
    // If the query branch exists in the card's search field
    if (searchField.includes(`branch ${branchName}`) || searchField.includes(branchName)) {
      card.classList.remove('hide-card');
    } else {
      card.classList.add('hide-card');
    }
  });
}

/**
 * Left Sidebar Navigation tab changes
 */
function initSidebar() {
  const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
  
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      
      navItems.forEach(nav => nav.classList.remove('active'));
      item.classList.add('active');
      
      const tab = item.getAttribute('data-tab');
      showToast(`Navigated to ${tab.charAt(0).toUpperCase() + tab.slice(1)}`);
    });
  });
}

/**
 * Calendar Widget Rendering & Interactivity
 */
function initCalendar() {
  const prevBtn = document.getElementById('prev-month-btn');
  const nextBtn = document.getElementById('next-month-btn');
  const monthYearLabel = document.getElementById('current-month-year');
  const calendarGrid = document.querySelector('.calendar-grid');

  if (!monthYearLabel || !calendarGrid) return;

  // Set start month to July 2026 (based on Figma layout)
  let currentYear = 2026;
  let currentMonth = 6; // 0-indexed, so 6 is July

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Sample class schedule for July 2026. Each entry creates a dot on the calendar
  // and appears in the schedule list when its date is selected.
  const SCHEDULE_POOL = [
    { batch: 'Batch U-42', time: '4:00 PM', lesson: 'Class 14 • Speaking with Confidence', stripe: 'green', dot: 'blue' },
    { batch: 'Batch B2', time: '9:00 AM', lesson: 'Class 14 • Spoken English Junior (Advance)', stripe: 'orange', dot: 'orange' },
    { batch: 'Batch A2', time: '9:00 AM', lesson: 'Class 14 • IELTS Program', stripe: 'purple', dot: 'purple' },
    { batch: 'Batch B3', time: '9:00 AM', lesson: 'Class 15 • Story Telling', stripe: 'gray', dot: 'blue' },
    { batch: 'Batch B1', time: '9:00 AM', lesson: 'Class 16 • Group Discussion', stripe: 'green', dot: 'orange' }
  ];

  // Dot counts per day (matches the original Figma calendar)
  const EVENT_COUNTS = {
    2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1,
    9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1,
    16: 2, 17: 1, 18: 2, 19: 1, 20: 1,
    21: 1, 23: 1, 25: 1, 26: 1, 27: 1, 28: 1, 30: 1
  };

  const DASHBOARD_SCHEDULE = {};
  Object.entries(EVENT_COUNTS).forEach(([day, count]) => {
    const events = [];
    for (let i = 0; i < count; i++) {
      const template = SCHEDULE_POOL[(Number(day) + i) % SCHEDULE_POOL.length];
      events.push({ ...template });
    }
    DASHBOARD_SCHEDULE[Number(day)] = events;
  });

  function renderCalendar(month, year) {
    monthYearLabel.textContent = `${monthNames[month].slice(0, 3)} ${year}`;

    // Get the first day of the month
    const firstDayIndex = new Date(year, month, 1).getDay(); // Sunday is 0
    // Adjust Sunday index to be 6 (since M=0, T=1, W=2, T=3, F=4, S=5, S=6)
    const adjustedFirstDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1;

    // Get the number of days in the month
    const totalDays = new Date(year, month + 1, 0).getDate();
    // Get the number of days in the previous month
    const prevMonthTotalDays = new Date(year, month, 0).getDate();

    // Clear days in grid (keep weekday labels)
    const dayNumbers = calendarGrid.querySelectorAll('.day-number');
    dayNumbers.forEach(d => d.remove());

    // Render Prev Month Days (padding)
    for (let i = adjustedFirstDay - 1; i >= 0; i--) {
      const dayVal = prevMonthTotalDays - i;
      const cell = createDayCell(dayVal, 'prev-month');
      calendarGrid.appendChild(cell);
    }

    // Render Current Month Days
    for (let day = 1; day <= totalDays; day++) {
      let extraClass = '';
      if (day === 14 && month === 6 && year === 2026) {
        extraClass = 'active'; // Match Figma selected day
      }

      const cell = createDayCell(day, extraClass);

      // Add event dots if it's July 2026 and has scheduled classes
      if (month === 6 && year === 2026 && DASHBOARD_SCHEDULE[day]) {
        const dotsContainer = cell.querySelector('.dots-container');

        DASHBOARD_SCHEDULE[day].forEach(ev => {
          const dot = document.createElement('span');
          dot.className = `dot ${ev.dot}`;
          dotsContainer.appendChild(dot);
        });
      }

      calendarGrid.appendChild(cell);
    }

    // Render Next Month Days (padding to complete the grid of 42 cells)
    const currentCellsCount = adjustedFirstDay + totalDays;
    const remainingCells = 42 - currentCellsCount;
    for (let day = 1; day <= remainingCells; day++) {
      // Figma quirk: for July 2026, next-month days 1-2 keep current-month styling
      const isDarkNextMonth = month === 6 && year === 2026 && day <= 2;
      const cell = createDayCell(day, isDarkNextMonth ? 'next-month dark' : 'next-month');
      calendarGrid.appendChild(cell);
    }

    // Bind Day clicks
    bindDayClicks();
  }

  function createDayCell(day, className = '') {
    const div = document.createElement('div');
    div.className = `day-number ${className}`.trim();
    if (!className.includes('prev-month') && !className.includes('next-month')) {
      div.setAttribute('data-day', day);
    }

    const span = document.createElement('span');
    span.textContent = day;
    div.appendChild(span);

    // Always render the dots container to keep vertical rhythm
    const dotsContainer = document.createElement('div');
    dotsContainer.className = 'dots-container';
    div.appendChild(dotsContainer);

    return div;
  }

  function renderScheduleForDay(day) {
    const container = document.querySelector('.upcoming-list');
    if (!container) return;

    const monthShort = monthNames[currentMonth].slice(0, 3);
    let label;
    if (day === 14 && currentMonth === 6 && currentYear === 2026) label = 'Today';
    else if (day === 15 && currentMonth === 6 && currentYear === 2026) label = 'Tomorrow';
    else label = `${day} ${monthShort}`;

    const events = DASHBOARD_SCHEDULE[day] || [];
    container.innerHTML = '';

    const group = document.createElement('div');
    group.className = 'upcoming-group';
    group.innerHTML = `<h4 class="group-date-header">${label}</h4>`;

    if (events.length === 0) {
      group.innerHTML += `<p class="empty-schedule">No classes on this day.</p>`;
      container.appendChild(group);
      return;
    }

    events.forEach(ev => {
      const item = document.createElement('div');
      item.className = 'schedule-item';
      item.innerHTML = `
        <div class="schedule-stripe ${ev.stripe}"></div>
        <div class="schedule-content">
          <div class="schedule-header">
            <span class="schedule-batch">${ev.batch}</span>
            <span class="schedule-time">${ev.time}</span>
          </div>
          <p class="schedule-class-name">${ev.lesson}</p>
        </div>
      `;
      group.appendChild(item);
    });

    container.appendChild(group);
  }

  function bindDayClicks() {
    const days = calendarGrid.querySelectorAll('.day-number:not(.prev-month):not(.next-month)');
    days.forEach(dayCell => {
      dayCell.addEventListener('click', () => {
        days.forEach(d => d.classList.remove('active'));
        dayCell.classList.add('active');

        const day = Number(dayCell.getAttribute('data-day'));
        renderScheduleForDay(day);
      });
    });
  }

  prevBtn.addEventListener('click', () => {
    currentMonth--;
    if (currentMonth < 0) {
      currentMonth = 11;
      currentYear--;
    }
    renderCalendar(currentMonth, currentYear);
  });

  nextBtn.addEventListener('click', () => {
    currentMonth++;
    if (currentMonth > 11) {
      currentMonth = 0;
      currentYear++;
    }
    renderCalendar(currentMonth, currentYear);
  });

  // Initial render
  renderCalendar(currentMonth, currentYear);
  renderScheduleForDay(14);
}

/**
 * ============================================================
 * CLASS MANAGEMENT MODAL (Take Attendance)
 *
 * Flow:
 * 1. Teacher clicks "Manage Class" on the dashboard
 * 2. A warning (confirm) dialog is shown first — attendance is locked
 * 3. Teacher ticks the confirmation checkbox and clicks
 *    "Confirm & start class" to unlock the attendance sheet
 * 4. Teacher can "Mark all present", then mark a few students absent
 * 5. Every change auto-saves (with a save indicator)
 * 6. Closing the modal returns to the dashboard
 * ============================================================
 */

// Roster of 24 students (first names match the Figma design)
const STUDENTS = [
  { name: 'Rihana Rahman', sid: 101 },
  { name: 'Arif Hossain', sid: 102 },
  { name: 'Nusrat Jahan', sid: 103 },
  { name: 'Sabbir Ahmed', sid: 104 },
  { name: 'Raiyan Karim', sid: 105 },
  { name: 'Tanvir Hasan', sid: 106 },
  { name: 'Maliha Islam', sid: 107 },
  { name: 'Rafiqul Alam', sid: 108 },
  { name: 'Jannatul Ferdous', sid: 109 },
  { name: 'Naimul Haque', sid: 110 },
  { name: 'Farhana Akter', sid: 111 },
  { name: 'Imran Chowdhury', sid: 112 },
  { name: 'Sadia Rahman', sid: 113 },
  { name: 'Rubel Mia', sid: 114 },
  { name: 'Sharmin Sultana', sid: 115 },
  { name: 'Nabila Islam', sid: 116 },
  { name: 'Rakib Hossain', sid: 117 },
  { name: 'Sumaiya Akter', sid: 118 },
  { name: 'Fahim Rahman', sid: 119 },
  { name: 'Tasnim Jahan', sid: 120 },
  { name: 'Mahmudul Hasan', sid: 121 },
  { name: 'Priya Das', sid: 122 },
  { name: 'Saikat Barua', sid: 123 },
  { name: 'Ayesha Siddika', sid: 124 }
];

function initClassModal() {
  const modal = document.getElementById('class-modal');
  const modalMain = document.getElementById('modal-main');
  const confirmOverlay = document.getElementById('confirm-overlay');
  const checkCard = document.getElementById('confirm-check-card');
  const startBtn = document.getElementById('confirm-start-btn');
  const cancelBtn = document.getElementById('confirm-cancel-btn');
  const confirmCloseBtn = document.getElementById('confirm-close-btn');
  const futureInfoOverlay = document.getElementById('future-info-overlay');
  const futureInfoOkBtn = document.getElementById('future-info-ok-btn');
  const attendanceCloseBtn = document.getElementById('attendance-close-btn');
  const markAllBtn = document.getElementById('mark-all-btn');
  const studentsList = document.getElementById('students-list');
  const markedCounter = document.getElementById('marked-counter');
  const presentChip = document.getElementById('present-chip');
  const absentChip = document.getElementById('absent-chip');
  const saveStatus = document.getElementById('save-status');

  if (!modal) return;

  // attendance state: Map studentIndex -> 'present' | 'absent'
  const attendance = new Map();
  let saveTimer = null;
  let currentEditable = true;

  /* ---------- Rendering ---------- */

  function getInitials(name) {
    return name.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase();
  }

  function renderStudents() {
    studentsList.innerHTML = '';
    STUDENTS.forEach((student, index) => {
      const row = document.createElement('div');
      row.className = 'student-row';
      row.dataset.index = index;
      row.innerHTML = `
        <div class="student-info">
          <div class="student-main">
            <div class="student-avatar">${getInitials(student.name)}</div>
            <div class="student-name-group">
              <span class="student-name">${student.name}</span>
              <span class="student-sid">SID: ${student.sid}</span>
            </div>
          </div>
          <div class="student-note" hidden>
            <div class="note-input-wrap">
              <i data-lucide="message-circle"></i>
              <input type="text" class="note-input" placeholder="Message to guardian…">
              <span class="note-enter-hint">⏎</span>
            </div>
            <button class="note-send" title="Send note"><i data-lucide="check"></i></button>
          </div>
        </div>
        <div class="student-actions">
          <button class="att-btn present-btn">Present</button>
          <button class="att-btn absent-btn">Absent</button>
          <button class="att-btn note-btn" title="Message"><i data-lucide="message-circle"></i></button>
        </div>
      `;
      studentsList.appendChild(row);
    });
    lucide.createIcons();
  }

  /* ---------- Counters & auto-save ---------- */

  function updateCounters() {
    let present = 0;
    let absent = 0;
    attendance.forEach(state => {
      if (state === 'present') present++;
      else if (state === 'absent') absent++;
    });
    const marked = present + absent;
    markedCounter.textContent = `${marked} / ${STUDENTS.length} marked`;
    presentChip.textContent = `${present} Present`;
    absentChip.textContent = `${absent} Absent`;
  }

  function autoSave() {
    // Debounced auto-save indicator
    saveStatus.textContent = 'Saving…';
    saveStatus.classList.add('visible');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveStatus.textContent = 'Saved ✓';
      setTimeout(() => saveStatus.classList.remove('visible'), 1500);
    }, 500);
  }

  /* ---------- Attendance marking ---------- */

  function setAttendance(index, state) {
    if (attendance.get(index) === state) {
      attendance.delete(index); // clicking the same state unmarks
    } else {
      attendance.set(index, state);
    }

    const row = studentsList.querySelector(`.student-row[data-index="${index}"]`);
    row.querySelector('.present-btn').classList.toggle('active-present', attendance.get(index) === 'present');
    row.querySelector('.absent-btn').classList.toggle('active-absent', attendance.get(index) === 'absent');

    updateCounters();
    autoSave();
  }

  function applyAttendanceState(index, state) {
    if (!state) {
      attendance.delete(index);
    } else if (state === 'P' || state === 'present') {
      attendance.set(index, 'present');
    } else if (state === 'A' || state === 'absent') {
      attendance.set(index, 'absent');
    }

    const row = studentsList.querySelector(`.student-row[data-index="${index}"]`);
    if (row) {
      row.querySelector('.present-btn').classList.toggle('active-present', attendance.get(index) === 'present');
      row.querySelector('.absent-btn').classList.toggle('active-absent', attendance.get(index) === 'absent');
    }
  }

  function markAllPresent() {
    STUDENTS.forEach((_, index) => attendance.set(index, 'present'));
    studentsList.querySelectorAll('.student-row').forEach(row => {
      row.querySelector('.present-btn').classList.add('active-present');
      row.querySelector('.absent-btn').classList.remove('active-absent');
    });
    updateCounters();
    autoSave();
  }

  /* ---------- Modal open/close ---------- */

  function openModal(options = {}) {
    // Reset
    attendance.clear();
    updateCounters();
    studentsList.querySelectorAll('.student-row').forEach(row => {
      row.querySelector('.present-btn').classList.remove('active-present');
      row.querySelector('.absent-btn').classList.remove('active-absent');
      row.querySelector('.student-note').hidden = true;
      row.querySelector('.note-btn').classList.remove('note-open');
    });

    // Update class details when a specific class is passed
    const classData = options.classData || null;
    const detailNumber = document.getElementById('class-detail-number');
    const detailLesson = document.getElementById('class-detail-lesson');
    const detailDate = document.getElementById('class-detail-date');
    const detailTeacher = document.getElementById('class-detail-teacher');

    if (classData) {
      const totalClasses = options.totalClasses || 24;
      if (detailNumber) detailNumber.textContent = `Class ${classData.n} of ${totalClasses}`;
      if (detailLesson) detailLesson.textContent = classData.lesson || '—';
      if (detailDate) detailDate.textContent = classData.date === 'Today' ? 'Today' : (classData.date || '—');
      if (detailTeacher) detailTeacher.textContent = classData.teacher || 'Sabbir Hasan';
    } else {
      if (detailNumber) detailNumber.textContent = 'Class 18 of 24';
      if (detailLesson) detailLesson.textContent = 'Presentation Skills';
      if (detailDate) detailDate.textContent = 'Thu, 23 Jul 2026';
      if (detailTeacher) detailTeacher.textContent = 'Sabbir Hasan';
    }

    // Load saved attendance for previous/future classes
    if (options.getState) {
      STUDENTS.forEach((_, index) => {
        const state = options.getState(index);
        if (state === 'P' || state === 'present') applyAttendanceState(index, 'present');
        else if (state === 'A' || state === 'absent') applyAttendanceState(index, 'absent');
      });
      updateCounters();
    }

    // Future class → show info overlay; today → confirmation; past → unlocked
    currentEditable = options.editable !== false && !options.isFuture;
    markAllBtn.disabled = !currentEditable;

    if (options.isFuture && futureInfoOverlay) {
      modalMain.classList.add('locked');
      confirmOverlay.hidden = true;
      futureInfoOverlay.hidden = false;
    } else if (options.requireConfirm !== false) {
      modalMain.classList.add('locked');
      confirmOverlay.hidden = false;
      futureInfoOverlay.hidden = true;
      checkCard.classList.remove('checked');
      checkCard.setAttribute('aria-pressed', 'false');
      startBtn.disabled = true;
    } else {
      modalMain.classList.remove('locked');
      confirmOverlay.hidden = true;
      futureInfoOverlay.hidden = true;
    }

    modal.hidden = false;
  }

  function closeModal() {
    modal.hidden = true;
  }

  function closeModalWithSummary() {
    let present = 0;
    let absent = 0;
    attendance.forEach(state => {
      if (state === 'present') present++;
      else if (state === 'absent') absent++;
    });
    closeModal();
    if (present + absent > 0) {
      showToast(`Attendance saved — ${present} present, ${absent} absent`);
    }
  }

  /* ---------- Events ---------- */

  // Entry point: "Manage Class" buttons on the dashboard
  document.querySelectorAll('.btn-manage').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openModal();
    });
  });

  // Warning step: checkbox toggles the confirm button
  checkCard.addEventListener('click', () => {
    const checked = checkCard.classList.toggle('checked');
    checkCard.setAttribute('aria-pressed', String(checked));
    startBtn.disabled = !checked;
  });

  // Warning step: confirm → unlock attendance
  startBtn.addEventListener('click', () => {
    confirmOverlay.hidden = true;
    modalMain.classList.remove('locked');
    currentEditable = true;
    markAllBtn.disabled = false;
    showToast('Class confirmed — attendance unlocked');
  });

  // Warning step: cancel / X → back to dashboard
  cancelBtn.addEventListener('click', closeModal);
  confirmCloseBtn.addEventListener('click', closeModal);
  if (futureInfoOkBtn) futureInfoOkBtn.addEventListener('click', closeModal);

  // Attendance step: close → back to dashboard (attendance already auto-saved)
  attendanceCloseBtn.addEventListener('click', closeModalWithSummary);

  // Attendance step: mark all present
  markAllBtn.addEventListener('click', markAllPresent);

  // Per-student actions (event delegation)
  studentsList.addEventListener('click', (e) => {
    const row = e.target.closest('.student-row');
    if (!row) return;
    const index = Number(row.dataset.index);

    if (e.target.closest('.present-btn')) {
      setAttendance(index, 'present');
    } else if (e.target.closest('.absent-btn')) {
      setAttendance(index, 'absent');
    } else if (e.target.closest('.note-btn')) {
      const note = row.querySelector('.student-note');
      note.hidden = !note.hidden;
      row.querySelector('.note-btn').classList.toggle('note-open', !note.hidden);
      if (!note.hidden) note.querySelector('.note-input').focus();
    } else if (e.target.closest('.note-send')) {
      const input = row.querySelector('.note-input');
      if (input.value.trim()) {
        showToast(`Note sent to ${STUDENTS[index].name}'s guardian`);
        input.value = '';
        row.querySelector('.student-note').hidden = true;
        row.querySelector('.note-btn').classList.remove('note-open');
      }
    }
  });

  // Send note with Enter key
  studentsList.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.classList.contains('note-input')) {
      const row = e.target.closest('.student-row');
      row.querySelector('.note-send').click();
    }
  });

  // Escape closes the modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  // Sidebar actions
  const whatsappBtn = document.getElementById('whatsapp-btn');
  if (whatsappBtn) {
    whatsappBtn.addEventListener('click', () => showToast('Opening batch WhatsApp group…'));
  }

  document.querySelectorAll('.resource-action').forEach(btn => {
    btn.addEventListener('click', () => {
      const resource = btn.getAttribute('data-resource');
      const action = btn.title === 'Print' ? 'Printing' : 'Downloading';
      showToast(`${action} ${resource}…`);
    });
  });

  // Expose the opener so other pages (e.g. batch details) can launch the modal
  window.openClassModal = openModal;

  // Initial render
  renderStudents();
  updateCounters();

  // Deep-link hooks (used for testing/demos):
  // #manage     → open modal at the confirm (warning) step
  // #attendance → open modal unlocked on the attendance sheet
  // #marked     → open unlocked with all present + two absent
  if (location.hash === '#manage') {
    openModal();
  } else if (location.hash === '#attendance' || location.hash === '#marked') {
    openModal();
    confirmOverlay.hidden = true;
    modalMain.classList.remove('locked');
    if (location.hash === '#marked') {
      markAllPresent();
      setAttendance(2, 'absent');
      setAttendance(5, 'absent');
    }
  }
}

/**
 * Utility to display interactive Toast Notification
 */
function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  // Create toast element
  const toast = document.createElement('div');
  toast.className = 'toast';
  
  // Icon
  const icon = document.createElement('i');
  icon.setAttribute('data-lucide', 'info');
  icon.style.width = '14px';
  icon.style.height = '14px';
  
  // Text
  const text = document.createElement('span');
  text.textContent = message;

  toast.appendChild(icon);
  toast.appendChild(text);
  container.appendChild(toast);
  
  // Initialize lucide for new icon
  lucide.createIcons({
    attrs: {
      class: 'toast-icon'
    },
    nameAttr: 'data-lucide'
  });

  // Auto remove after 3s
  setTimeout(() => {
    toast.remove();
  }, 3000);
}
