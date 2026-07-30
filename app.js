// ClassroomOS Dashboard JavaScript Interactivity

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

  // Specific events dots for July 2026 to match the Figma design
  const julyEvents = {
    2: ['blue'],
    3: ['orange'],
    4: ['purple'],
    5: ['blue'],
    6: ['purple'],
    7: ['blue'],
    9: ['blue'],
    10: ['orange'],
    11: ['purple'],
    12: ['blue'],
    13: ['purple'],
    14: ['blue'],
    16: ['blue', 'orange'],
    17: ['orange'],
    18: ['purple', 'blue'],
    19: ['blue'],
    20: ['purple'],
    21: ['blue'],
    23: ['blue'],
    25: ['purple'],
    26: ['blue'],
    27: ['purple'],
    28: ['blue'],
    30: ['blue']
  };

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

      // Add event dots if it's July 2026 and has events
      if (month === 6 && year === 2026 && julyEvents[day]) {
        const dotsContainer = cell.querySelector('.dots-container');

        julyEvents[day].forEach(color => {
          const dot = document.createElement('span');
          dot.className = `dot ${color}`;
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

  function bindDayClicks() {
    const days = calendarGrid.querySelectorAll('.day-number:not(.prev-month):not(.next-month)');
    days.forEach(dayCell => {
      dayCell.addEventListener('click', () => {
        days.forEach(d => d.classList.remove('active'));
        dayCell.classList.add('active');
        
        const day = dayCell.getAttribute('data-day');
        showToast(`Selected date: ${day} ${monthNames[currentMonth]} ${currentYear}`);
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

  function openModal() {
    // Reset to the locked (warning) state every time
    attendance.clear();
    updateCounters();
    studentsList.querySelectorAll('.student-row').forEach(row => {
      row.querySelector('.present-btn').classList.remove('active-present');
      row.querySelector('.absent-btn').classList.remove('active-absent');
      row.querySelector('.student-note').hidden = true;
      row.querySelector('.note-btn').classList.remove('note-open');
    });

    modalMain.classList.add('locked');
    confirmOverlay.hidden = false;
    checkCard.classList.remove('checked');
    checkCard.setAttribute('aria-pressed', 'false');
    startBtn.disabled = true;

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
    showToast('Class confirmed — attendance unlocked');
  });

  // Warning step: cancel / X → back to dashboard
  cancelBtn.addEventListener('click', closeModal);
  confirmCloseBtn.addEventListener('click', closeModal);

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
