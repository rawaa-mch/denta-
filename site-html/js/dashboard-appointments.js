'use strict';

// Section Rendez-vous : calendrier Jour / Semaine + mini-calendrier + tableau CRUD
(function () {
  const { t, getLocale } = window.DentaI18n;
  const { escapeHtml, ajouterJours, formaterCleDate, estMemeJour, debutDeSemaine, comparerValeurs, exporterCSV } = window.DentaUtils;

  const appointmentColors = ['blue', 'purple', 'green', 'orange'];
  const hoursList = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
  const weekdayKeys = ['dash.appointments.mon', 'dash.appointments.tue', 'dash.appointments.wed', 'dash.appointments.thu', 'dash.appointments.fri', 'dash.appointments.sat', 'dash.appointments.sun'];
  const weekdayInitialKeys = ['dash.appointments.monInit', 'dash.appointments.tueInit', 'dash.appointments.wedInit', 'dash.appointments.thuInit', 'dash.appointments.friInit', 'dash.appointments.satInit', 'dash.appointments.sunInit'];

  const ui = {
    todayDate: new Date(),
    selectedDate: new Date(),
    visibleMonth: new Date(),
    view: 'day',
    search: '',
    statusFilter: 'all',
    patientFilter: 'all',
    sortOrder: 'asc',
    currentPage: 1,
    itemsPerPage: 10,
    successMessage: '',
    detailId: null,
  };

  function statutLibelle(statut) {
    if (statut === 'En attente') return t('dash.appointments.pending');
    if (statut === 'Confirmé') return t('dash.appointments.confirmed');
    if (statut === 'Terminé') return t('dash.appointments.completed');
    if (statut === 'Annulé') return t('dash.appointments.cancelled');
    return statut;
  }

  function openAppointmentForm(appointment, state, actions, rerender) {
    const isEdit = Boolean(appointment);
    const modalRoot = document.getElementById('dashboard-modal-root');

    modalRoot.innerHTML = `
      <div class="appointment-modal-backdrop" id="app-modal-backdrop">
        <section class="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="appointment-form-title">
          <div class="appointment-modal-heading">
            <div>
              <p class="dashboard-eyebrow">${escapeHtml(t('dash.appointments.eyebrow'))}</p>
              <h2 id="appointment-form-title">${escapeHtml(isEdit ? t('dash.appointments.editTitle') : t('dash.appointments.new'))}</h2>
            </div>
            <button type="button" class="modal-close" id="app-modal-close" aria-label="${escapeHtml(t('common.close'))}">
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
          <p class="appointment-form-date">${escapeHtml(t('dash.appointments.formIntro'))}</p>
          <form id="app-form">
            <label>
              ${escapeHtml(t('dash.appointments.patientName'))}
              <input id="af-patient" value="${escapeHtml(isEdit ? appointment.patient : '')}" required placeholder="${escapeHtml(t('dash.appointments.patientPlaceholder'))}" />
            </label>
            <label>
              ${escapeHtml(t('dash.appointments.date'))}
              <input id="af-date" type="date" value="${escapeHtml(isEdit ? appointment.date : formaterCleDate(ui.selectedDate))}" required />
            </label>
            <label>
              ${escapeHtml(t('dash.appointments.time'))}
              <select id="af-time">
                ${hoursList.map((hr) => `<option value="${hr}" ${(isEdit ? appointment.start : '09:00') === hr ? 'selected' : ''}>${hr}</option>`).join('')}
              </select>
            </label>
            <label>
              ${escapeHtml(t('dash.appointments.reason'))}
              <input id="af-reason" value="${escapeHtml(isEdit ? appointment.reason : '')}" required placeholder="${escapeHtml(t('dash.appointments.reasonPlaceholder'))}" />
            </label>
            <label>
              ${escapeHtml(t('common.status'))}
              <select id="af-status">
                ${['En attente', 'Confirmé', 'Terminé', 'Annulé']
                  .map((s) => `<option value="${s}" ${(isEdit ? appointment.status : 'Confirmé') === s ? 'selected' : ''}>${escapeHtml(statutLibelle(s))}</option>`)
                  .join('')}
              </select>
            </label>
            <p class="billing-form-error" id="af-error" role="alert" style="display:none;"></p>
            <div class="appointment-form-actions">
              <button type="button" class="calendar-today" id="af-cancel">${escapeHtml(t('common.cancel'))}</button>
              <button type="submit" class="dashboard-primary-button">${escapeHtml(isEdit ? t('dash.appointments.saveChanges') : t('dash.appointments.addToSchedule'))}</button>
            </div>
          </form>
        </section>
      </div>
    `;

    const close = () => { modalRoot.innerHTML = ''; };
    document.getElementById('app-modal-close').addEventListener('click', close);
    document.getElementById('af-cancel').addEventListener('click', close);
    document.getElementById('app-modal-backdrop').addEventListener('mousedown', (e) => { if (e.target === e.currentTarget) close(); });

    document.getElementById('app-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const patient = document.getElementById('af-patient').value.trim();
      const date = document.getElementById('af-date').value;
      const start = document.getElementById('af-time').value;
      const reason = document.getElementById('af-reason').value.trim();
      const status = document.getElementById('af-status').value;
      const errEl = document.getElementById('af-error');

      if (!patient || !reason || !date || !hoursList.includes(start)) {
        errEl.textContent = t('dash.appointments.formError');
        errEl.style.display = 'block';
        return;
      }

      const nextApp = {
        ...(appointment || {}),
        id: isEdit ? appointment.id : Date.now(),
        date,
        start,
        duration: 60,
        patient,
        reason,
        status,
        color: isEdit ? appointment.color : appointmentColors[state.appointments.length % appointmentColors.length],
      };

      actions.setAppointments(
        isEdit ? state.appointments.map((a) => (a.id === appointment.id ? nextApp : a)) : [...state.appointments, nextApp]
      );
      ui.successMessage = isEdit ? t('dash.appointments.updated') : t('dash.appointments.added');
      close();
      rerender();
    });

    document.getElementById('af-patient').focus();
  }

  window.DashboardAppointments = {
    render(container, state, actions, rerender) {
      const dateLocale = getLocale();

      if (ui.detailId !== null) {
        const app = state.appointments.find((a) => String(a.id) === String(ui.detailId));
        if (app) {
          container.innerHTML = `
            <section class="appointments-page">
              <section class="entity-detail-page">
                <div class="entity-detail-actions">
                  <button type="button" class="calendar-today" id="ad-back"><i class="bi bi-arrow-left" aria-hidden="true"></i> ${escapeHtml(t('common.back'))}</button>
                  <div>
                    <button type="button" class="btn-edit-row" id="ad-edit"><i class="bi bi-pencil" aria-hidden="true"></i> ${escapeHtml(t('common.edit'))}</button>
                    <button type="button" class="btn-delete-row" id="ad-del"><i class="bi bi-trash" aria-hidden="true"></i> ${escapeHtml(t('common.delete'))}</button>
                    <button type="button" class="dashboard-primary-button" id="ad-print"><i class="bi bi-file-earmark-pdf" aria-hidden="true"></i> ${escapeHtml(t('common.pdf'))}</button>
                  </div>
                </div>
                <article class="dashboard-panel entity-detail-card">
                  <p class="dashboard-eyebrow">${escapeHtml(t('common.detailSheet'))}</p>
                  <h1>${escapeHtml(t('dash.nav.appointments'))} · ${escapeHtml(app.patient)}</h1>
                  <p class="entity-detail-subtitle">${escapeHtml(app.date)} ${escapeHtml(t('dash.appointments.at'))} ${escapeHtml(app.start)}</p>
                  <dl>
                    <div><dt>${escapeHtml(t('dash.appointments.patient'))}</dt><dd>${escapeHtml(app.patient)}</dd></div>
                    <div><dt>${escapeHtml(t('dash.appointments.date'))}</dt><dd>${escapeHtml(app.date)}</dd></div>
                    <div><dt>${escapeHtml(t('dash.appointments.time'))}</dt><dd>${escapeHtml(app.start)}</dd></div>
                    <div><dt>${escapeHtml(t('dash.appointments.reason'))}</dt><dd>${escapeHtml(app.reason)}</dd></div>
                    <div><dt>${escapeHtml(t('common.status'))}</dt><dd>${escapeHtml(statutLibelle(app.status))}</dd></div>
                  </dl>
                </article>
              </section>
            </section>
          `;
          document.getElementById('ad-back').addEventListener('click', () => { ui.detailId = null; rerender(); });
          document.getElementById('ad-edit').addEventListener('click', () => { ui.detailId = null; openAppointmentForm(app, state, actions, rerender); });
          document.getElementById('ad-print').addEventListener('click', () => window.print());
          document.getElementById('ad-del').addEventListener('click', () => {
            actions.confirmDelete(`${app.patient} · ${app.date} ${t('dash.appointments.at')} ${app.start}`, 'dash.appointments.deleteItemType', () => {
              actions.setAppointments(state.appointments.filter((a) => a.id !== app.id));
              ui.detailId = null;
              ui.successMessage = `${t('dash.appointments.deleteSuccessPrefix')} ${app.patient}${t('dash.appointments.deleteSuccessSuffix')}`;
              rerender();
            });
          });
          return;
        }
        ui.detailId = null;
      }

      const weekStart = debutDeSemaine(ui.selectedDate);
      const weekDays = Array.from({ length: 7 }, (_, i) => ajouterJours(weekStart, i));
      const columns =
        ui.view === 'day'
          ? [{ id: 'day', name: t('dash.nav.appointments'), date: ui.selectedDate }]
          : weekDays.map((date, index) => ({ id: String(index), date, label: t(weekdayKeys[(date.getDay() + 6) % 7]) }));

      const monthStart = new Date(ui.visibleMonth.getFullYear(), ui.visibleMonth.getMonth(), 1);
      const monthDayCount = new Date(ui.visibleMonth.getFullYear(), ui.visibleMonth.getMonth() + 1, 0).getDate();
      const monthOffset = (monthStart.getDay() + 6) % 7;

      const calendarTitle =
        ui.view === 'day'
          ? ui.selectedDate.toLocaleDateString(dateLocale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
          : `${weekDays[0].toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' })} – ${weekDays[6].toLocaleDateString(dateLocale, { day: 'numeric', month: 'short', year: 'numeric' })}`;

      const filtered = [...state.appointments]
        .filter((a) => {
          const matchesSearch = `${a.patient} ${a.reason}`.toLowerCase().includes(ui.search.trim().toLowerCase());
          const matchesStatus = ui.statusFilter === 'all' || a.status === ui.statusFilter;
          const matchesPatient = ui.patientFilter === 'all' || a.patient === ui.patientFilter;
          return matchesSearch && matchesStatus && matchesPatient;
        })
        .sort((a, b) => {
          const r = comparerValeurs(a.date, b.date);
          return ui.sortOrder === 'asc' ? r : -r;
        });
      const uniquePatients = [...new Set(state.appointments.map((a) => a.patient))].sort((a, b) => a.localeCompare(b, 'fr'));
      const maxPage = Math.max(1, Math.ceil(filtered.length / ui.itemsPerPage));
      if (ui.currentPage > maxPage) ui.currentPage = maxPage;
      const visible = filtered.slice((ui.currentPage - 1) * ui.itemsPerPage, ui.currentPage * ui.itemsPerPage);

      container.innerHTML = `
        <section class="appointments-page">
          <header class="appointments-heading">
            <div>
              <p class="dashboard-eyebrow">${escapeHtml(t('dash.appointments.eyebrow'))}</p>
              <h1>${escapeHtml(t('dash.nav.appointments'))}</h1>
              <p>${escapeHtml(t('dash.appointments.subtitle'))}</p>
            </div>
            <button type="button" class="dashboard-primary-button" id="app-add-btn">
              <i class="bi bi-plus-lg" aria-hidden="true"></i> ${escapeHtml(t('dash.appointments.new'))}
            </button>
          </header>

          ${ui.successMessage ? `<p class="delete-success-banner" role="status">${escapeHtml(ui.successMessage)}</p>` : ''}

          <div class="appointment-toolbar">
            <div class="appointment-date-controls">
              <button type="button" class="calendar-arrow" id="app-prev-period" aria-label="${escapeHtml(t('dash.appointments.prevPeriod'))}"><i class="bi bi-chevron-left" aria-hidden="true"></i></button>
              <button type="button" class="calendar-today" id="app-today">${escapeHtml(t('dash.appointments.today'))}</button>
              <button type="button" class="calendar-arrow" id="app-next-period" aria-label="${escapeHtml(t('dash.appointments.nextPeriod'))}"><i class="bi bi-chevron-right" aria-hidden="true"></i></button>
              <h2>${escapeHtml(calendarTitle)}</h2>
            </div>
            <div class="calendar-view-switch" role="group" aria-label="${escapeHtml(t('dash.appointments.viewMode'))}">
              <button type="button" class="${ui.view === 'day' ? 'is-selected' : ''}" id="app-view-day">${escapeHtml(t('dash.appointments.day'))}</button>
              <button type="button" class="${ui.view === 'week' ? 'is-selected' : ''}" id="app-view-week">${escapeHtml(t('dash.appointments.week'))}</button>
            </div>
          </div>

          <div class="appointment-calendar-layout">
            <div class="schedule-card">
              <div class="schedule-scroll">
                <div class="schedule-grid ${ui.view === 'week' ? 'schedule-week-view' : ''}">
                  <div class="schedule-grid-header" style="grid-template-columns: 54px repeat(${columns.length}, minmax(${ui.view === 'day' ? '150px' : '96px'}, 1fr));">
                    <div class="schedule-corner"><i class="bi bi-clock" aria-hidden="true"></i></div>
                    ${columns
                      .map(
                        (col) => `
                      <div class="schedule-column-heading ${ui.view === 'week' && estMemeJour(col.date, ui.selectedDate) ? 'is-current-day' : ''}">
                        ${ui.view === 'day' ? `<strong>${escapeHtml(col.name)}</strong>` : `<span>${escapeHtml(col.label)}</span><strong>${col.date.getDate()}</strong>`}
                      </div>
                    `
                      )
                      .join('')}
                  </div>
                  <div class="schedule-grid-body" style="grid-template-columns: 54px repeat(${columns.length}, minmax(${ui.view === 'day' ? '150px' : '96px'}, 1fr));">
                    <div class="schedule-time-column">${hoursList.map((h) => `<span>${h}</span>`).join('')}</div>
                    ${columns
                      .map((col) => {
                        const key = formaterCleDate(col.date);
                        const dayApps = state.appointments.filter((a) => a.date === key).sort((a, b) => a.start.localeCompare(b.start));
                        return `
                          <div class="schedule-track">
                            ${dayApps
                              .map((a) => {
                                const [hr, min] = a.start.split(':').map(Number);
                                const top = (((hr - 9) * 60 + min) / 60) * 66;
                                const height = Math.max(((a.duration || 60) / 60) * 66 - 4, 42);
                                return `<article class="schedule-event event-${escapeHtml(a.color || 'blue')}" style="top:${top}px;height:${height}px;"><strong>${escapeHtml(a.start)} · ${escapeHtml(a.patient)}</strong><span>${escapeHtml(a.reason)}</span></article>`;
                              })
                              .join('')}
                          </div>
                        `;
                      })
                      .join('')}
                  </div>
                </div>
              </div>
              <div class="schedule-note"><i class="bi bi-info-circle" aria-hidden="true"></i> ${escapeHtml(t('dash.appointments.hoursPrefix'))} 09:00 ${escapeHtml(t('dash.appointments.hoursTo'))} 18:00</div>
            </div>

            <aside class="appointment-side-panel">
              <section class="mini-calendar">
                <div class="mini-calendar-heading">
                  <strong>${escapeHtml(ui.visibleMonth.toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' }))}</strong>
                  <div>
                    <button type="button" id="mini-prev-month" aria-label="${escapeHtml(t('dash.appointments.prevMonth'))}"><i class="bi bi-chevron-left" aria-hidden="true"></i></button>
                    <button type="button" id="mini-next-month" aria-label="${escapeHtml(t('dash.appointments.nextMonth'))}"><i class="bi bi-chevron-right" aria-hidden="true"></i></button>
                  </div>
                </div>
                <div class="mini-calendar-grid mini-calendar-weekdays">${weekdayInitialKeys.map((k) => `<span>${escapeHtml(t(k))}</span>`).join('')}</div>
                <div class="mini-calendar-grid">
                  ${Array.from({ length: monthOffset }, () => '<span></span>').join('')}
                  ${Array.from({ length: monthDayCount }, (_, i) => {
                    const day = i + 1;
                    const date = new Date(ui.visibleMonth.getFullYear(), ui.visibleMonth.getMonth(), day);
                    return `<button type="button" data-mini-day="${day}" class="${estMemeJour(date, ui.selectedDate) ? 'is-selected' : ''} ${estMemeJour(date, ui.todayDate) ? 'is-today' : ''}">${day}</button>`;
                  }).join('')}
                </div>
              </section>
            </aside>
          </div>

          <section class="inventory-panel appointment-list-panel">
            <div class="patients-list-toolbar">
              <div><h2>${escapeHtml(t('dash.appointments.listTitle'))}</h2><span>${filtered.length} ${escapeHtml(t('dash.appointments.countLabel'))}</span></div>
            </div>
            <div class="entity-list-filters">
              <label>${escapeHtml(t('common.search'))}
                <input id="app-search" value="${escapeHtml(ui.search)}" placeholder="${escapeHtml(t('dash.appointments.searchPlaceholder'))}" />
              </label>
              <label>${escapeHtml(t('common.status'))}
                <select id="app-status-filter">
                  <option value="all" ${ui.statusFilter === 'all' ? 'selected' : ''}>${escapeHtml(t('dash.patients.allStatuses'))}</option>
                  <option value="En attente" ${ui.statusFilter === 'En attente' ? 'selected' : ''}>${escapeHtml(t('dash.appointments.pending'))}</option>
                  <option value="Confirmé" ${ui.statusFilter === 'Confirmé' ? 'selected' : ''}>${escapeHtml(t('dash.appointments.confirmed'))}</option>
                  <option value="Terminé" ${ui.statusFilter === 'Terminé' ? 'selected' : ''}>${escapeHtml(t('dash.appointments.completed'))}</option>
                  <option value="Annulé" ${ui.statusFilter === 'Annulé' ? 'selected' : ''}>${escapeHtml(t('dash.appointments.cancelled'))}</option>
                </select>
              </label>
              <label>${escapeHtml(t('dash.appointments.patient'))}
                <select id="app-patient-filter">
                  <option value="all">${escapeHtml(t('dash.billing.allPatients'))}</option>
                  ${uniquePatients.map((p) => `<option value="${escapeHtml(p)}" ${ui.patientFilter === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}
                </select>
              </label>
              <label>${escapeHtml(t('dash.patients.sortBy'))}
                <select id="app-sort-order">
                  <option value="asc" ${ui.sortOrder === 'asc' ? 'selected' : ''}>${escapeHtml(t('dash.appointments.date'))} (↑)</option>
                  <option value="desc" ${ui.sortOrder === 'desc' ? 'selected' : ''}>${escapeHtml(t('dash.appointments.date'))} (↓)</option>
                </select>
              </label>
              <button type="button" class="calendar-today" id="app-export-csv">
                <i class="bi bi-download" aria-hidden="true"></i> ${escapeHtml(t('dash.appointments.exportCsv'))}
              </button>
            </div>
            <div class="dashboard-table-wrap">
              <table class="dashboard-table">
                <thead><tr><th>${escapeHtml(t('dash.appointments.patient'))}</th><th>${escapeHtml(t('dash.appointments.date'))}</th><th>${escapeHtml(t('dash.appointments.time'))}</th><th>${escapeHtml(t('dash.appointments.reason'))}</th><th>${escapeHtml(t('common.status'))}</th><th>${escapeHtml(t('common.actions'))}</th></tr></thead>
                <tbody>
                  ${visible
                    .map(
                      (a) => `
                    <tr>
                      <td>${escapeHtml(a.patient)}</td>
                      <td>${escapeHtml(a.date)}</td>
                      <td>${escapeHtml(a.start)}</td>
                      <td>${escapeHtml(a.reason)}</td>
                      <td>${escapeHtml(statutLibelle(a.status))}</td>
                      <td class="patient-table-actions">
                        <button type="button" class="text-button" data-a-detail="${escapeHtml(a.id)}">${escapeHtml(t('dash.appointments.details'))}</button>
                        <button type="button" class="btn-edit-row" data-a-edit="${escapeHtml(a.id)}">${escapeHtml(t('common.edit'))}</button>
                        <button type="button" class="btn-delete-row" data-a-del="${escapeHtml(a.id)}">${escapeHtml(t('common.delete'))}</button>
                      </td>
                    </tr>
                  `
                    )
                    .join('')}
                  ${!filtered.length ? `<tr><td class="inventory-empty" colspan="6">${escapeHtml(t('dash.appointments.emptyFiltered'))}</td></tr>` : ''}
                </tbody>
              </table>
            </div>
            ${
              filtered.length
                ? `
              <div class="pagination-bar">
                <label class="pagination-size">${escapeHtml(t('common.show'))}
                  <select id="app-page-size">
                    <option value="10" ${ui.itemsPerPage === 10 ? 'selected' : ''}>10</option>
                    <option value="25" ${ui.itemsPerPage === 25 ? 'selected' : ''}>25</option>
                    <option value="50" ${ui.itemsPerPage === 50 ? 'selected' : ''}>50</option>
                  </select>
                  ${escapeHtml(t('common.itemsPerPage'))}
                </label>
                <span>${escapeHtml(t('dash.pagination.showing'))} ${(ui.currentPage - 1) * ui.itemsPerPage + 1} ${escapeHtml(t('dash.pagination.to'))} ${Math.min(ui.currentPage * ui.itemsPerPage, filtered.length)} ${escapeHtml(t('dash.pagination.of'))} ${filtered.length}</span>
                <div class="pagination-controls">
                  <button type="button" class="pagination-btn" id="app-prev-page" ${ui.currentPage <= 1 ? 'disabled' : ''}><i class="bi bi-chevron-left"></i> ${escapeHtml(t('common.prev'))}</button>
                  <span class="pagination-page-info">${escapeHtml(t('common.page'))} ${ui.currentPage} / ${maxPage}</span>
                  <button type="button" class="pagination-btn" id="app-next-page" ${ui.currentPage >= maxPage ? 'disabled' : ''}>${escapeHtml(t('common.next'))} <i class="bi bi-chevron-right"></i></button>
                </div>
              </div>
            `
                : ''
            }
          </section>
        </section>
      `;

      const shiftDate = (days) => {
        ui.selectedDate = ajouterJours(ui.selectedDate, days);
        ui.visibleMonth = new Date(ui.selectedDate.getFullYear(), ui.selectedDate.getMonth(), 1);
        rerender();
      };

      document.getElementById('app-add-btn').addEventListener('click', () => openAppointmentForm(null, state, actions, rerender));
      document.getElementById('app-prev-period').addEventListener('click', () => shiftDate(ui.view === 'day' ? -1 : -7));
      document.getElementById('app-next-period').addEventListener('click', () => shiftDate(ui.view === 'day' ? 1 : 7));
      document.getElementById('app-today').addEventListener('click', () => {
        ui.selectedDate = new Date();
        ui.visibleMonth = new Date(ui.selectedDate.getFullYear(), ui.selectedDate.getMonth(), 1);
        rerender();
      });
      document.getElementById('app-view-day').addEventListener('click', () => { ui.view = 'day'; rerender(); });
      document.getElementById('app-view-week').addEventListener('click', () => { ui.view = 'week'; rerender(); });
      document.getElementById('mini-prev-month').addEventListener('click', () => {
        ui.visibleMonth = new Date(ui.visibleMonth.getFullYear(), ui.visibleMonth.getMonth() - 1, 1);
        rerender();
      });
      document.getElementById('mini-next-month').addEventListener('click', () => {
        ui.visibleMonth = new Date(ui.visibleMonth.getFullYear(), ui.visibleMonth.getMonth() + 1, 1);
        rerender();
      });
      container.querySelectorAll('[data-mini-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.selectedDate = new Date(ui.visibleMonth.getFullYear(), ui.visibleMonth.getMonth(), Number(btn.getAttribute('data-mini-day')));
          rerender();
        });
      });

      const debouncedAppSearch = window.DentaUtils.debounce((val) => {
        ui.search = val;
        ui.currentPage = 1;
        rerender();
        const next = document.getElementById('app-search');
        if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
      }, 200);
      document.getElementById('app-search').addEventListener('input', (e) => debouncedAppSearch(e.target.value));
      document.getElementById('app-status-filter').addEventListener('change', (e) => {
        ui.statusFilter = e.target.value;
        ui.currentPage = 1;
        rerender();
      });
      document.getElementById('app-patient-filter').addEventListener('change', (e) => {
        ui.patientFilter = e.target.value;
        ui.currentPage = 1;
        rerender();
      });
      document.getElementById('app-sort-order').addEventListener('change', (e) => {
        ui.sortOrder = e.target.value;
        rerender();
      });
      document.getElementById('app-export-csv').addEventListener('click', () => {
        exporterCSV(
          'rendez-vous.csv',
          [t('dash.appointments.patient'), t('dash.appointments.date'), t('dash.appointments.time'), t('dash.appointments.reason'), t('common.status')],
          filtered.map((a) => [a.patient, a.date, a.start, a.reason, statutLibelle(a.status)])
        );
      });

      const ps = document.getElementById('app-page-size');
      if (ps) ps.addEventListener('change', (e) => { ui.itemsPerPage = Number(e.target.value); ui.currentPage = 1; rerender(); });
      const prev = document.getElementById('app-prev-page');
      if (prev) prev.addEventListener('click', () => { ui.currentPage -= 1; rerender(); });
      const next = document.getElementById('app-next-page');
      if (next) next.addEventListener('click', () => { ui.currentPage += 1; rerender(); });

      container.querySelectorAll('[data-a-detail]').forEach((btn) => {
        btn.addEventListener('click', () => { ui.detailId = btn.getAttribute('data-a-detail'); rerender(); });
      });
      container.querySelectorAll('[data-a-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const a = state.appointments.find((it) => String(it.id) === btn.getAttribute('data-a-edit'));
          if (a) openAppointmentForm(a, state, actions, rerender);
        });
      });
      container.querySelectorAll('[data-a-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const a = state.appointments.find((it) => String(it.id) === btn.getAttribute('data-a-del'));
          if (!a) return;
          actions.confirmDelete(`${a.patient} · ${a.date} ${t('dash.appointments.at')} ${a.start}`, 'dash.appointments.deleteItemType', () => {
            actions.setAppointments(state.appointments.filter((it) => it.id !== a.id));
            ui.successMessage = `${t('dash.appointments.deleteSuccessPrefix')} ${a.patient}${t('dash.appointments.deleteSuccessSuffix')}`;
            rerender();
          });
        });
      });
    },
  };
})();
