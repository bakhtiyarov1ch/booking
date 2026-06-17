// app.js - Core Application Controller

import { BookingDB } from './db.js';
import { FloorPlan } from './floorplan.js';
import { AdminDashboard } from './admin.js';

document.addEventListener('DOMContentLoaded', () => {
  const db = new BookingDB();
  
  // App State
  let currentDate = getTodayDateString();
  let currentTimeSlot = '18:00';
  let currentPartySize = 2;
  let selectedTableId = null;

  // Initialize UI components
  const timeSlotsContainer = document.getElementById('time-slots-container');
  const datePicker = document.getElementById('booking-date');
  const partySizeSelect = document.getElementById('party-size');
  
  // Seed Date picker with today's date
  datePicker.value = currentDate;
  // Prevent selecting past dates
  datePicker.min = getTodayDateString();

  // Populate time slots dynamically
  const timeSlots = db.getTimeSlots();
  timeSlotsContainer.innerHTML = timeSlots.map(slot => `
    <button 
      type="button" 
      class="time-slot-btn ${slot === currentTimeSlot ? 'active' : ''}" 
      data-time="${slot}"
    >${slot}</button>
  `).join('');

  // Instantiate Floor Plan
  const floorPlan = new FloorPlan('floorplan-container', db, (tableId) => {
    selectedTableId = tableId;
    updateBookingSidebar();
  });

  // Instantiate Admin Dashboard
  const adminDashboard = new AdminDashboard('admin-dashboard-view', db, () => {
    // When a booking is modified/cancelled in admin dashboard, refresh the floor plan
    floorPlan.render(currentDate, currentTimeSlot, currentPartySize);
  });

  // Render initial floor plan
  floorPlan.render(currentDate, currentTimeSlot, currentPartySize);

  // --- Event Binds ---

  // Date Change
  datePicker.addEventListener('change', (e) => {
    currentDate = e.target.value;
    selectedTableId = null;
    floorPlan.clearSelection();
    floorPlan.render(currentDate, currentTimeSlot, currentPartySize);
    updateBookingSidebar();
  });

  // Time Slot Change
  timeSlotsContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('.time-slot-btn');
    if (!btn) return;
    
    // Toggle active state
    timeSlotsContainer.querySelectorAll('.time-slot-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    currentTimeSlot = btn.getAttribute('data-time');
    selectedTableId = null;
    floorPlan.clearSelection();
    floorPlan.render(currentDate, currentTimeSlot, currentPartySize);
    updateBookingSidebar();
  });

  // Party Size Change
  partySizeSelect.addEventListener('change', (e) => {
    currentPartySize = parseInt(e.target.value);
    selectedTableId = null;
    floorPlan.clearSelection();
    floorPlan.render(currentDate, currentTimeSlot, currentPartySize);
    updateBookingSidebar();
  });

  // --- Admin Authentication ---
  const ADMIN_PASSWORD = 'admin2024';
  const AUTH_SESSION_KEY = 'luna_bistro_admin_auth';

  function isAdminAuthorized() {
    return sessionStorage.getItem(AUTH_SESSION_KEY) === 'true';
  }

  function openAdminDashboard() {
    document.getElementById('main-booking-view').classList.add('hidden');
    document.getElementById('admin-dashboard-view').classList.remove('hidden');
    document.body.classList.add('admin-mode-active');
    adminDashboard.render();
  }

  function showAdminAuthModal() {
    const modal = document.getElementById('admin-auth-modal');
    const input = document.getElementById('admin-password-input');
    const errorMsg = document.getElementById('auth-error-msg');
    errorMsg.classList.add('hidden');
    input.value = '';
    modal.classList.add('show');
    setTimeout(() => input.focus(), 300);
  }

  function closeAdminAuthModal() {
    document.getElementById('admin-auth-modal').classList.remove('show');
    document.getElementById('admin-password-input').value = '';
    document.getElementById('auth-error-msg').classList.add('hidden');
  }

  // Open Admin Dashboard View — protected by password
  document.getElementById('open-admin-btn').addEventListener('click', () => {
    if (isAdminAuthorized()) {
      openAdminDashboard();
    } else {
      showAdminAuthModal();
    }
  });

  // Auth form submit
  document.getElementById('admin-auth-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('admin-password-input');
    const errorMsg = document.getElementById('auth-error-msg');

    if (input.value === ADMIN_PASSWORD) {
      sessionStorage.setItem(AUTH_SESSION_KEY, 'true');
      closeAdminAuthModal();
      openAdminDashboard();
    } else {
      errorMsg.classList.remove('hidden');
      input.value = '';
      input.focus();
      // Shake animation
      input.closest('.auth-input-group').classList.add('shake');
      setTimeout(() => input.closest('.auth-input-group').classList.remove('shake'), 500);
    }
  });

  // Cancel auth modal
  document.getElementById('auth-cancel-btn').addEventListener('click', closeAdminAuthModal);

  // Close modal on overlay click
  document.getElementById('admin-auth-modal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('admin-auth-modal')) closeAdminAuthModal();
  });

  // Toggle password visibility
  document.getElementById('auth-toggle-btn').addEventListener('click', () => {
    const input = document.getElementById('admin-password-input');
    const btn = document.getElementById('auth-toggle-btn');
    if (input.type === 'password') {
      input.type = 'text';
      btn.textContent = '🙈';
    } else {
      input.type = 'password';
      btn.textContent = '👁';
    }
  });

  // Sidebar Booking Form submission
  const bookingForm = document.getElementById('booking-details-form');
  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!selectedTableId) {
      alert('Пожалуйста, сначала выберите столик на схеме зала.');
      return;
    }

    const name = document.getElementById('guest-name').value.trim();
    const phone = document.getElementById('guest-phone').value.trim();
    const email = document.getElementById('guest-email').value.trim();
    const requests = document.getElementById('special-requests').value.trim();

    if (!name || !phone || !email) {
      alert('Пожалуйста, заполните все обязательные поля.');
      return;
    }

    const bookingData = {
      name,
      phone,
      email,
      date: currentDate,
      timeSlot: currentTimeSlot,
      tableId: selectedTableId,
      guests: currentPartySize,
      specialRequests: requests
    };

    try {
      // Save to database
      const booking = db.saveBooking(bookingData);
      
      // Update Floor plan rendering
      floorPlan.clearSelection();
      selectedTableId = null;
      floorPlan.render(currentDate, currentTimeSlot, currentPartySize);
      
      // Reset sidebar and show Booking Success Pass
      bookingForm.reset();
      showBookingSuccessPass(booking, db.getTables().find(t => t.id === booking.tableId));
      updateBookingSidebar();
    } catch (err) {
      alert(err.message || 'Не удалось выполнить бронирование.');
    }
  });

  // --- Helper UI Functions ---

  function updateBookingSidebar() {
    const sidebarPlaceholder = document.getElementById('sidebar-placeholder');
    const sidebarFormContent = document.getElementById('sidebar-form-content');
    const selectedTableDisplay = document.getElementById('selected-table-display');

    if (selectedTableId === null) {
      sidebarPlaceholder.style.display = 'flex';
      sidebarFormContent.style.display = 'none';
    } else {
      sidebarPlaceholder.style.display = 'none';
      sidebarFormContent.style.display = 'block';
      
      // Fetch table details
      const table = db.getTables().find(t => t.id === selectedTableId);
      const categoryLabels = {
        'Standard': 'Стандартный',
        'VIP': 'VIP',
        'Terrace': 'На террасе'
      };
      const categoryLabel = categoryLabels[table.category] || table.category;
      selectedTableDisplay.innerHTML = `
        <div class="selected-table-info-card">
          <div class="card-left">
            <span class="table-badge">${categoryLabel} столик</span>
            <h3>${table.name}</h3>
            <p>Максимальная вместимость: ${table.capacity} ${getGuestsWord(table.capacity)}</p>
          </div>
          <div class="card-right">
            <span class="table-ref">T${table.id}</span>
          </div>
        </div>
      `;
    }
  }

  function showBookingSuccessPass(booking, table) {
    const modal = document.getElementById('success-modal');
    const passRef = document.getElementById('pass-ref');
    const passName = document.getElementById('pass-name');
    const passDate = document.getElementById('pass-date');
    const passTime = document.getElementById('pass-time');
    const passTable = document.getElementById('pass-table');
    const passGuests = document.getElementById('pass-guests');

    const categoryLabels = {
      'Standard': 'Стандарт',
      'VIP': 'VIP',
      'Terrace': 'Терраса'
    };
    const categoryLabel = categoryLabels[table.category] || table.category;

    passRef.textContent = `#${booking.id.toUpperCase()}`;
    passName.textContent = booking.name;
    passDate.textContent = formatDateString(booking.date);
    passTime.textContent = booking.timeSlot;
    passTable.textContent = `${table.name} (${categoryLabel})`;
    passGuests.textContent = `${booking.guests} ${getGuestsWord(booking.guests)}`;

    modal.classList.add('show');

    // Close modal event
    const closeModal = () => {
      modal.classList.remove('show');
    };

    document.getElementById('close-modal-btn').onclick = closeModal;
    document.getElementById('modal-done-btn').onclick = closeModal;
    
    // Close on clicking outside modal content
    modal.onclick = (e) => {
      if (e.target === modal) closeModal();
    };
  }

  function getTodayDateString() {
    return new Date().toISOString().split('T')[0];
  }

  function formatDateString(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ru-RU', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function getGuestsWord(count) {
    const lastDigit = count % 10;
    const lastTwoDigits = count % 100;
    if (lastTwoDigits >= 11 && lastTwoDigits <= 19) {
      return 'гостей';
    }
    if (lastDigit === 1) {
      return 'гость';
    }
    if (lastDigit >= 2 && lastDigit <= 4) {
      return 'гостя';
    }
    return 'гостей';
  }

  // Initial call to sync sidebar placeholder
  updateBookingSidebar();
});
