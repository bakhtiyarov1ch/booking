// db.js - Database & State Management using LocalStorage

// Static list of restaurant tables with positioning information for the SVG floor plan
const TABLES = [
  // ГЛАВНЫЙ ЗАЛ (Стандартные столы)
  { id: 1, name: 'Стол 1', capacity: 2, category: 'Standard', cx: 150, cy: 120, r: 25, shape: 'circle' },
  { id: 2, name: 'Стол 2', capacity: 4, category: 'Standard', x: 230, y: 95, w: 60, h: 50, shape: 'rect' },
  { id: 3, name: 'Стол 3', capacity: 4, category: 'Standard', x: 330, y: 95, w: 60, h: 50, shape: 'rect' },
  { id: 4, name: 'Стол 4', capacity: 2, category: 'Standard', cx: 150, cy: 220, r: 25, shape: 'circle' },
  { id: 5, name: 'Стол 5', capacity: 4, category: 'Standard', x: 230, y: 195, w: 60, h: 50, shape: 'rect' },
  { id: 6, name: 'Стол 6', capacity: 4, category: 'Standard', x: 330, y: 195, w: 60, h: 50, shape: 'rect' },

  // VIP-ЗОНА
  { id: 7, name: 'VIP-кабинка 1', capacity: 6, category: 'VIP', x: 50, y: 350, w: 80, h: 70, shape: 'rect', rx: 10 },
  { id: 8, name: 'VIP-кабинка 2', capacity: 6, category: 'VIP', x: 170, y: 350, w: 80, h: 70, shape: 'rect', rx: 10 },
  { id: 9, name: 'VIP-кабинка 3', capacity: 6, category: 'VIP', x: 290, y: 350, w: 80, h: 70, shape: 'rect', rx: 10 },

  // ВИДОВАЯ ТЕРРАСА (Балкон)
  { id: 10, name: 'Терраса 1', capacity: 2, category: 'Terrace', cx: 520, cy: 110, r: 22, shape: 'circle' },
  { id: 11, name: 'Терраса 2', capacity: 2, category: 'Terrace', cx: 520, cy: 190, r: 22, shape: 'circle' },
  { id: 12, name: 'Терраса 3', capacity: 4, category: 'Terrace', x: 490, y: 250, w: 60, h: 50, shape: 'rect' },
  { id: 13, name: 'Терраса 4', capacity: 2, category: 'Terrace', cx: 520, cy: 360, r: 22, shape: 'circle' }
];

const TIME_SLOTS = [
  '12:00',
  '14:00',
  '16:00',
  '18:00',
  '20:00',
  '22:00'
];

// Seed initial mock bookings if local storage is empty
function getTodayDateString(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

const MOCK_BOOKINGS = [
  // Today's bookings
  {
    id: 'b-mock-1',
    name: 'Александр Пушкин',
    phone: '+7 (999) 111-22-33',
    email: 'pushkin@poetry.ru',
    date: getTodayDateString(0),
    timeSlot: '18:00',
    tableId: 2,
    guests: 4,
    specialRequests: 'У окна, если возможно.',
    createdAt: new Date().toISOString()
  },
  {
    id: 'b-mock-2',
    name: 'Екатерина II',
    phone: '+7 (999) 222-33-44',
    email: 'empress@royals.ru',
    date: getTodayDateString(0),
    timeSlot: '20:00',
    tableId: 8,
    guests: 6,
    specialRequests: 'Только VIP-обслуживание.',
    createdAt: new Date().toISOString()
  },
  {
    id: 'b-mock-3',
    name: 'Лев Толстой',
    phone: '+7 (999) 333-44-55',
    email: 'tolstoy@warandpeace.ru',
    date: getTodayDateString(0),
    timeSlot: '18:00',
    tableId: 10,
    guests: 2,
    specialRequests: 'Нужно тихое место для работы.',
    createdAt: new Date().toISOString()
  },
  // Tomorrow's bookings
  {
    id: 'b-mock-4',
    name: 'Михаил Лермонтов',
    phone: '+7 (999) 444-55-66',
    email: 'lermontov@hero.ru',
    date: getTodayDateString(1),
    timeSlot: '20:00',
    tableId: 5,
    guests: 3,
    specialRequests: 'Нет пожеланий.',
    createdAt: new Date().toISOString()
  },
  {
    id: 'b-mock-5',
    name: 'Анна Ахматова',
    phone: '+7 (999) 555-66-77',
    email: 'akhmatova@verses.ru',
    date: getTodayDateString(1),
    timeSlot: '16:00',
    tableId: 1,
    guests: 2,
    specialRequests: 'Празднование годовщины.',
    createdAt: new Date().toISOString()
  },
  {
    id: 'b-mock-6',
    name: 'Дмитрий Менделеев',
    phone: '+7 (999) 777-88-99',
    email: 'mendeleev@elements.ru',
    date: getTodayDateString(0),
    timeSlot: '20:00',
    tableId: 12,
    guests: 4,
    specialRequests: 'Нужен большой стол для изучения периодической таблицы.',
    createdAt: new Date().toISOString()
  }
];

// Database Manager class
export class BookingDB {
  constructor() {
    this.storageKey = 'luna_bistro_bookings';
    this.init();
  }

  init() {
    if (!localStorage.getItem(this.storageKey)) {
      localStorage.setItem(this.storageKey, JSON.stringify(MOCK_BOOKINGS));
    }
  }

  getTables() {
    return TABLES;
  }

  getTimeSlots() {
    return TIME_SLOTS;
  }

  getAllBookings() {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Failed to read bookings from LocalStorage', e);
      return [];
    }
  }

  getBookingsByDateAndTime(date, timeSlot) {
    const bookings = this.getAllBookings();
    return bookings.filter(b => b.date === date && b.timeSlot === timeSlot);
  }

  saveBooking(bookingData) {
    const bookings = this.getAllBookings();
    
    // Generate unique ID
    const newBooking = {
      id: 'b-' + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      ...bookingData
    };

    // Double check conflict
    const hasConflict = bookings.some(b => 
      b.date === newBooking.date && 
      b.timeSlot === newBooking.timeSlot && 
      b.tableId === newBooking.tableId
    );

    if (hasConflict) {
      throw new Error('Этот столик уже забронирован на выбранное время.');
    }

    bookings.push(newBooking);
    localStorage.setItem(this.storageKey, JSON.stringify(bookings));
    return newBooking;
  }

  cancelBooking(bookingId) {
    let bookings = this.getAllBookings();
    bookings = bookings.filter(b => b.id !== bookingId);
    localStorage.setItem(this.storageKey, JSON.stringify(bookings));
  }

  isTableBooked(tableId, date, timeSlot) {
    const bookings = this.getAllBookings();
    return bookings.some(b => b.tableId === tableId && b.date === date && b.timeSlot === timeSlot);
  }

  getTableBookingDetails(tableId, date, timeSlot) {
    const bookings = this.getAllBookings();
    return bookings.find(b => b.tableId === tableId && b.date === date && b.timeSlot === timeSlot);
  }
}
