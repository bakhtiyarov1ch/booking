// floorplan.js - Interactive SVG Restaurant Floor Plan

export class FloorPlan {
  constructor(containerId, db, onTableSelect) {
    this.container = document.getElementById(containerId);
    this.db = db;
    this.onTableSelect = onTableSelect;
    this.selectedTableId = null;
    this.currentDate = null;
    this.currentTimeSlot = null;
    this.currentPartySize = 1;
    this.tooltip = this.createTooltipElement();
  }

  createTooltipElement() {
    let tooltip = document.getElementById('table-tooltip');
    if (!tooltip) {
      tooltip = document.createElement('div');
      tooltip.id = 'table-tooltip';
      tooltip.className = 'table-tooltip';
      document.body.appendChild(tooltip);
    }
    return tooltip;
  }

  render(date, timeSlot, partySize) {
    this.currentDate = date;
    this.currentTimeSlot = timeSlot;
    this.currentPartySize = partySize;

    const tables = this.db.getTables();
    
    // SVG Dimensions
    const width = 600;
    const height = 450;

    let svgHtml = `
      <svg viewBox="0 0 ${width} ${height}" class="restaurant-svg" xmlns="http://www.w3.org/2000/svg">
        <!-- Background grid pattern -->
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.02)" stroke-width="1"/>
          </pattern>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />

        <!-- Interior Walls / Section Dividers -->
        <!-- Main Hall & VIP divider -->
        <line x1="400" y1="0" x2="400" y2="450" stroke="rgba(255,255,255,0.08)" stroke-width="2" />
        <!-- Terrace Divider (Glass wall) -->
        <line x1="450" y1="0" x2="450" y2="450" stroke="rgba(100, 200, 255, 0.2)" stroke-width="4" stroke-dasharray="15, 5" />
        
        <!-- Entrance & Reception -->
        <g class="floor-decor">
          <rect x="10" y="10" width="80" height="15" fill="rgba(255, 255, 255, 0.05)" stroke="rgba(255, 255, 255, 0.1)" />
          <text x="50" y="21" class="decor-text" font-size="9">ВХОД</text>
          
          <path d="M 10 70 A 50 50 0 0 1 60 120" fill="none" stroke="rgba(212, 175, 55, 0.3)" stroke-width="2" stroke-dasharray="4,4" />
          <rect x="70" y="60" width="50" height="30" rx="3" fill="rgba(255,255,255,0.03)" stroke="rgba(255, 255, 255, 0.1)" />
          <text x="95" y="78" class="decor-text" font-size="9">АДМИНИСТРАТОР</text>
          
          <!-- Bar Counter -->
          <path d="M 400 350 L 400 440 L 370 440 L 370 350 Z" fill="rgba(255,255,255,0.02)" stroke="rgba(255, 255, 255, 0.1)" />
          <text x="385" y="395" class="decor-text" transform="rotate(-90 385 395)" font-size="10">БАРНАЯ СТОЙКА</text>
        </g>

        <!-- Section Label Texts -->
        <text x="250" y="35" class="section-title">ГЛАВНЫЙ ЗАЛ</text>
        <text x="210" y="435" class="section-title gold-text">VIP-ЗОНА</text>
        <text x="535" y="35" class="section-title terrace-text" transform="rotate(90 535 35)">ТЕРРАСА</text>

        <!-- Render Tables -->
        <g id="svg-tables-group">
    `;

    tables.forEach(table => {
      const isBooked = this.db.isTableBooked(table.id, date, timeSlot);
      const isSelected = this.selectedTableId === table.id;
      const isTooSmall = table.capacity < partySize;
      
      let statusClass = 'available';
      if (isBooked) statusClass = 'booked';
      else if (isSelected) statusClass = 'selected';
      else if (isTooSmall) statusClass = 'disabled';

      const bookingInfo = isBooked ? this.db.getTableBookingDetails(table.id, date, timeSlot) : null;
      const dataAttr = `
        data-id="${table.id}" 
        data-name="${table.name}" 
        data-capacity="${table.capacity}" 
        data-category="${table.category}"
        data-status="${statusClass}"
        data-booked-name="${bookingInfo ? bookingInfo.name : ''}"
      `;

      svgHtml += `
        <g class="table-group ${statusClass}" ${dataAttr} cursor="${statusClass === 'disabled' || statusClass === 'booked' ? 'not-allowed' : 'pointer'}">
          <!-- Render chairs around table -->
          ${this.drawChairs(table, statusClass)}

          <!-- Main Table Shape -->
          ${table.shape === 'circle' ? `
            <circle cx="${table.cx}" cy="${table.cy}" r="${table.r}" class="table-shape" />
          ` : `
            <rect x="${table.x}" y="${table.y}" width="${table.w}" height="${table.h}" rx="${table.rx || 3}" class="table-shape" />
          `}

          <!-- Table Label -->
          <text 
            x="${table.shape === 'circle' ? table.cx : table.x + table.w / 2}" 
            y="${table.shape === 'circle' ? table.cy : table.y + table.h / 2}" 
            class="table-label"
          >T${table.id}</text>
        </g>
      `;
    });

    svgHtml += `
        </g>
      </svg>
    `;

    this.container.innerHTML = svgHtml;
    this.bindEvents();
  }

  // Draw decorative chairs around table based on capacity
  drawChairs(table, statusClass) {
    let chairsHtml = '';
    const cap = table.capacity;
    const padding = 6; // distance from table edge

    if (table.shape === 'circle') {
      const cx = table.cx;
      const cy = table.cy;
      const r = table.r;

      for (let i = 0; i < cap; i++) {
        // Calculate chair positions distributed equally around circle
        const angle = (i * 2 * Math.PI) / cap - Math.PI / 2;
        const chairDistance = r + padding;
        const chairCx = cx + chairDistance * Math.cos(angle);
        const chairCy = cy + chairDistance * Math.sin(angle);
        chairsHtml += `<circle cx="${chairCx}" cy="${chairCy}" r="5" class="chair" />`;
      }
    } else {
      const x = table.x;
      const y = table.y;
      const w = table.w;
      const h = table.h;

      if (cap === 4) {
        // 4 chairs: 2 on top, 2 on bottom
        chairsHtml += `<circle cx="${x + w/4}" cy="${y - padding}" r="5" class="chair" />`;
        chairsHtml += `<circle cx="${x + 3*w/4}" cy="${y - padding}" r="5" class="chair" />`;
        chairsHtml += `<circle cx="${x + w/4}" cy="${y + h + padding}" r="5" class="chair" />`;
        chairsHtml += `<circle cx="${x + 3*w/4}" cy="${y + h + padding}" r="5" class="chair" />`;
      } else if (cap === 6) {
        // 6 chairs: 3 on top, 3 on bottom
        chairsHtml += `<circle cx="${x + w/6}" cy="${y - padding}" r="5" class="chair" />`;
        chairsHtml += `<circle cx="${x + w/2}" cy="${y - padding}" r="5" class="chair" />`;
        chairsHtml += `<circle cx="${x + 5*w/6}" cy="${y - padding}" r="5" class="chair" />`;
        chairsHtml += `<circle cx="${x + w/6}" cy="${y + h + padding}" r="5" class="chair" />`;
        chairsHtml += `<circle cx="${x + w/2}" cy="${y + h + padding}" r="5" class="chair" />`;
        chairsHtml += `<circle cx="${x + 5*w/6}" cy="${y + h + padding}" r="5" class="chair" />`;
      } else {
        // 2 chairs: 1 left, 1 right
        chairsHtml += `<circle cx="${x - padding}" cy="${y + h/2}" r="5" class="chair" />`;
        chairsHtml += `<circle cx="${x + w + padding}" cy="${y + h/2}" r="5" class="chair" />`;
      }
    }

    return chairsHtml;
  }

  bindEvents() {
    const tableElements = this.container.querySelectorAll('.table-group');

    tableElements.forEach(el => {
      // Mouse Enter (Tooltip Show)
      el.addEventListener('mouseenter', (e) => {
        const id = el.getAttribute('data-id');
        const name = el.getAttribute('data-name');
        const capacity = el.getAttribute('data-capacity');
        const category = el.getAttribute('data-category');
        const status = el.getAttribute('data-status');
        const bookedName = el.getAttribute('data-booked-name');

        const categoryLabels = {
          'Standard': 'Стандарт',
          'VIP': 'VIP',
          'Terrace': 'Терраса'
        };
        const categoryLabel = categoryLabels[category] || category;

        let statusText = 'Свободен';
        let statusColor = '#10b981';
        if (status === 'booked') {
          statusText = `Забронирован: ${bookedName}`;
          statusColor = '#ef4444';
        } else if (status === 'selected') {
          statusText = 'Ваш выбор';
          statusColor = '#6366f1';
        } else if (status === 'disabled') {
          statusText = `Мало мест (Макс: ${capacity} чел.)`;
          statusColor = '#6b7280';
        }

        this.tooltip.innerHTML = `
          <strong>${name}</strong><br/>
          <span style="font-size: 11px; color: rgba(255,255,255,0.7)">Категория: ${categoryLabel} | Макс: ${capacity} чел.</span><br/>
          <span style="color: ${statusColor}; font-weight: 600;">● ${statusText}</span>
        `;
        this.tooltip.style.opacity = 1;
      });

      // Mouse Move (Tooltip Follow)
      el.addEventListener('mousemove', (e) => {
        this.tooltip.style.left = e.pageX + 15 + 'px';
        this.tooltip.style.top = e.pageY + 15 + 'px';
      });

      // Mouse Leave (Tooltip Hide)
      el.addEventListener('mouseleave', () => {
        this.tooltip.style.opacity = 0;
      });

      // Table Click Selection
      el.addEventListener('click', () => {
        const id = parseInt(el.getAttribute('data-id'));
        const status = el.getAttribute('data-status');

        if (status === 'booked' || status === 'disabled') {
          return; // Prevent booking already booked or too small tables
        }

        if (this.selectedTableId === id) {
          // Deselect
          this.selectedTableId = null;
        } else {
          // Select
          this.selectedTableId = id;
        }

        // Re-render to update selected states
        this.render(this.currentDate, this.currentTimeSlot, this.currentPartySize);

        // Fire callback
        this.onTableSelect(this.selectedTableId);
      });
    });
  }

  selectSpecificTable(tableId) {
    this.selectedTableId = tableId;
    this.render(this.currentDate, this.currentTimeSlot, this.currentPartySize);
  }

  clearSelection() {
    this.selectedTableId = null;
    this.render(this.currentDate, this.currentTimeSlot, this.currentPartySize);
  }
}
