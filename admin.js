// admin.js - Admin Dashboard View Logic

export class AdminDashboard {
  constructor(containerId, db, onStateChange) {
    this.container = document.getElementById(containerId);
    this.db = db;
    this.onStateChange = onStateChange; // Callback to refresh main screen when bookings are updated
    this.searchQuery = '';
    this.filterDate = '';
  }

  render() {
    const bookings = this.db.getAllBookings();
    const tables = this.db.getTables();
    
    // Sort bookings: closest date first, then by time slot
    const sortedBookings = [...bookings].sort((a, b) => {
      if (a.date !== b.date) {
        return a.date.localeCompare(b.date);
      }
      return a.timeSlot.localeCompare(b.timeSlot);
    });

    // Apply filters
    const filteredBookings = sortedBookings.filter(b => {
      const matchesSearch = 
        b.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        b.phone.includes(this.searchQuery) ||
        b.email.toLowerCase().includes(this.searchQuery.toLowerCase());
      
      const matchesDate = this.filterDate ? b.date === this.filterDate : true;

      return matchesSearch && matchesDate;
    });

    // Calculate metrics
    const totalBookings = bookings.length;
    
    // Today's occupancy calculations
    const todayStr = new Date().toISOString().split('T')[0];
    const todayBookingsCount = bookings.filter(b => b.date === todayStr).length;
    const totalPossibleSlots = tables.length * this.db.getTimeSlots().length;
    const todayOccupancyPercent = totalPossibleSlots > 0 
      ? Math.round((todayBookingsCount / totalPossibleSlots) * 100) 
      : 0;

    const vipBookings = bookings.filter(b => {
      const table = tables.find(t => t.id === b.tableId);
      return table && table.category === 'VIP';
    }).length;

    this.container.innerHTML = `
      <div class="admin-dashboard-wrapper">
        <header class="admin-header">
          <div>
            <h2>Панель управления Luna Bistro</h2>
            <p class="subtitle">Управление бронированием столиков в реальном времени</p>
          </div>
          <div class="admin-header-actions">
            <button id="close-admin-btn" class="btn btn-secondary">← Назад к схеме зала</button>
            <button id="admin-logout-btn" class="btn btn-danger" title="Выйти из административной панели">🚪 Выйти</button>
          </div>
        </header>

        <!-- Stats Grid -->
        <div class="admin-stats-grid">
          <div class="stat-card">
            <div class="stat-title">Всего броней</div>
            <div class="stat-value">${totalBookings}</div>
            <div class="stat-desc">Активных бронирований в базе</div>
          </div>
          <div class="stat-card">
            <div class="stat-title">Загрузка на сегодня</div>
            <div class="stat-value">${todayOccupancyPercent}%</div>
            <div class="stat-desc">Занято ${todayBookingsCount} из ${totalPossibleSlots} доступных слотов</div>
          </div>
          <div class="stat-card">
            <div class="stat-title">Брони в VIP-зоне</div>
            <div class="stat-value">${vipBookings}</div>
            <div class="stat-desc">Забронировано VIP-кабинок</div>
          </div>
        </div>

        <!-- Filter Controls -->
        <div class="admin-controls">
          <div class="control-group search-group">
            <label for="admin-search">Поиск гостя</label>
            <input 
              type="text" 
              id="admin-search" 
              placeholder="Имя, телефон или email..." 
              value="${this.searchQuery}"
            >
          </div>
          <div class="control-group date-group">
            <label for="admin-date-filter">Фильтр по дате</label>
            <input 
              type="date" 
              id="admin-date-filter" 
              value="${this.filterDate}"
            >
          </div>
          <div class="control-group actions-group">
            <label>&nbsp;</label>
            <button id="admin-reset-filters" class="btn btn-tertiary">Сбросить фильтры</button>
          </div>
        </div>

        <!-- Bookings List Table -->
        <div class="table-container">
          <table class="bookings-table">
            <thead>
              <tr>
                <th>Код брони</th>
                <th>Информация о госте</th>
                <th>Столик</th>
                <th>Дата и время</th>
                <th>Гости</th>
                <th>Пожелания</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              ${filteredBookings.length === 0 ? `
                <tr>
                  <td colspan="7" class="empty-table-message">
                    Бронирований по указанным фильтрам не найдено.
                  </td>
                </tr>
              ` : filteredBookings.map(booking => {
                const table = tables.find(t => t.id === booking.tableId);
                const categoryLabels = {
                  'Standard': 'Стандарт',
                  'VIP': 'VIP',
                  'Terrace': 'Терраса'
                };
                const categoryLabel = table ? (categoryLabels[table.category] || table.category) : '';
                const tableName = table ? `${table.name} (${categoryLabel})` : `Стол ${booking.tableId}`;
                const refCode = booking.id.toUpperCase();
                
                return `
                  <tr>
                    <td class="ref-code">#${refCode}</td>
                    <td>
                      <div class="guest-name">${booking.name}</div>
                      <div class="guest-contact">${booking.phone}</div>
                      <div class="guest-contact">${booking.email}</div>
                    </td>
                    <td>
                      <span class="badge badge-${table ? table.category.toLowerCase() : 'standard'}">
                        ${tableName}
                      </span>
                    </td>
                    <td>
                      <div class="booking-date">${this.formatDateString(booking.date)}</div>
                      <div class="booking-time">${booking.timeSlot}</div>
                    </td>
                    <td><span class="guest-count">${booking.guests} чел.</span></td>
                    <td class="special-request-text" title="${booking.specialRequests || 'Нет'}">
                      ${booking.specialRequests ? booking.specialRequests : '<span class="muted">Нет</span>'}
                    </td>
                    <td>
                      <button 
                        class="btn btn-danger btn-sm cancel-booking-btn" 
                        data-id="${booking.id}"
                      >Отменить</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    this.bindEvents();
  }

  bindEvents() {
    // Search input listener
    const searchInput = document.getElementById('admin-search');
    searchInput.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.render();
      // Keep focus on input
      document.getElementById('admin-search').focus();
    });

    // Date filter listener
    const dateFilter = document.getElementById('admin-date-filter');
    dateFilter.addEventListener('change', (e) => {
      this.filterDate = e.target.value;
      this.render();
    });

    // Reset filters button
    const resetBtn = document.getElementById('admin-reset-filters');
    resetBtn.addEventListener('click', () => {
      this.searchQuery = '';
      this.filterDate = '';
      this.render();
    });

    // Close admin view button
    const closeBtn = document.getElementById('close-admin-btn');
    closeBtn.addEventListener('click', () => {
      // Toggle back in the main application state
      document.getElementById('main-booking-view').classList.remove('hidden');
      document.getElementById('admin-dashboard-view').classList.add('hidden');
      document.body.classList.remove('admin-mode-active');
    });

    // Logout button - clears auth session and returns to main view
    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('luna_bistro_admin_auth');
        document.getElementById('main-booking-view').classList.remove('hidden');
        document.getElementById('admin-dashboard-view').classList.add('hidden');
        document.body.classList.remove('admin-mode-active');
      });
    }

    // Cancel Booking buttons
    const cancelBtns = this.container.querySelectorAll('.cancel-booking-btn');
    cancelBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const bookings = this.db.getAllBookings();
        const booking = bookings.find(b => b.id === id);

        if (booking) {
          const confirmCancel = confirm(`Вы уверены, что хотите отменить бронирование для ${booking.name} (Стол ${booking.tableId})?`);
          if (confirmCancel) {
            this.db.cancelBooking(id);
            this.render(); // Re-render admin screen
            this.onStateChange(); // Notify parent main screen (e.g. to redraw floor plan with newly freed table)
          }
        }
      });
    });
  }

  // Format YYYY-MM-DD into a more readable format e.g. "Jun 17, 2026"
  formatDateString(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('ru-RU', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }
}
