'use strict';

// 5e entité CRUD : Dossiers médicaux (Créer, Lire, Détails + PDF, Modifier, Supprimer, CSV, 2 filtres, Tri, Pagination)
(function () {
  const { t } = window.DentaI18n;
  const { escapeHtml, comparerValeurs, exporterCSV, debounce } = window.DentaUtils;

  const ui = {
    search: '',
    typeFilter: 'all',
    patientFilter: 'all',
    sortKey: 'patientName',
    sortOrder: 'asc',
    currentPage: 1,
    itemsPerPage: 10,
    successMessage: '',
    detailId: null,
  };

  function typeLibelle(type) {
    if (type === 'Consultation') return t('dash.records.typeConsultation');
    if (type === 'Diagnostic') return t('dash.records.typeDiagnostic');
    if (type === 'Traitement') return t('dash.records.typeTreatment');
    return type;
  }

  function openRecordModal(record, state, actions, rerender) {
    const isEdit = Boolean(record);
    const modalRoot = document.getElementById('dashboard-modal-root');

    modalRoot.innerHTML = `
      <div class="appointment-modal-backdrop" id="rec-modal-backdrop">
        <section class="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="rec-form-title">
          <div class="appointment-modal-heading">
            <div>
              <p class="dashboard-eyebrow">${escapeHtml(t('dash.records.eyebrow'))}</p>
              <h2 id="rec-form-title">${escapeHtml(isEdit ? t('dash.records.editEntry') : t('dash.records.addToRecord'))}</h2>
            </div>
            <button type="button" class="modal-close" id="rec-modal-close" aria-label="${escapeHtml(t('common.close'))}">
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
          <p class="appointment-form-date">${escapeHtml(t('dash.records.subtitle'))}</p>
          <form noValidate id="rec-form">
            <label>
              ${escapeHtml(t('dash.appointments.patient'))}
              <select id="rf-patient" required>
                <option value="" disabled ${!isEdit ? 'selected' : ''}>${escapeHtml(t('dash.billing.choosePatient'))}</option>
                ${state.patients
                  .map(
                    (p) => `<option value="${escapeHtml(p.name)}" ${isEdit && record.patientName === p.name ? 'selected' : ''}>${escapeHtml(p.name)}</option>`
                  )
                  .join('')}
                ${
                  isEdit && !state.patients.some((p) => p.name === record.patientName)
                    ? `<option value="${escapeHtml(record.patientName)}" selected>${escapeHtml(record.patientName)}</option>`
                    : ''
                }
              </select>
            </label>
            <label>
              ${escapeHtml(t('dash.records.entryType'))}
              <select id="rf-type">
                <option value="Consultation" ${(!isEdit || record.type === 'Consultation') ? 'selected' : ''}>${escapeHtml(t('dash.records.typeConsultation'))}</option>
                <option value="Diagnostic" ${(isEdit && record.type === 'Diagnostic') ? 'selected' : ''}>${escapeHtml(t('dash.records.typeDiagnostic'))}</option>
                <option value="Traitement" ${(isEdit && record.type === 'Traitement') ? 'selected' : ''}>${escapeHtml(t('dash.records.typeTreatment'))}</option>
              </select>
            </label>
            <label>
              ${escapeHtml(t('dash.records.actOrDiagnostic'))}
              <input id="rf-title" value="${escapeHtml(isEdit ? record.title : '')}" required />
            </label>
            <label>
              ${escapeHtml(t('dash.records.details'))}
              <input id="rf-detail" value="${escapeHtml(isEdit ? record.detail : '')}" required />
            </label>
            <p class="billing-form-error" id="rf-error" role="alert" style="display:none;"></p>
            <div class="appointment-form-actions">
              <button type="button" class="calendar-today" id="rf-cancel">${escapeHtml(t('common.cancel'))}</button>
              <button type="submit" class="dashboard-primary-button">${escapeHtml(isEdit ? t('dash.records.saveChanges') : t('dash.records.addToRecord'))}</button>
            </div>
          </form>
        </section>
      </div>
    `;

    const close = () => { modalRoot.innerHTML = ''; };
    const errEl = document.getElementById('rf-error');
    const titleEl = document.getElementById('rf-title');
    const detailEl = document.getElementById('rf-detail');
    const patientEl = document.getElementById('rf-patient');

    const clearErr = () => { errEl.style.display = 'none'; };
    [patientEl, titleEl, detailEl].forEach((el) => el.addEventListener('input', clearErr));

    document.getElementById('rec-modal-close').addEventListener('click', close);
    document.getElementById('rf-cancel').addEventListener('click', close);
    document.getElementById('rec-modal-backdrop').addEventListener('mousedown', (e) => {
      if (e.target === e.currentTarget) close();
    });

    document.getElementById('rec-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const patientName = patientEl.value.trim();
      const type = document.getElementById('rf-type').value;
      const title = titleEl.value.trim();
      const detail = detailEl.value.trim();

      if (!patientName || !title || !detail) {
        errEl.textContent = t('dash.appointments.formError');
        errEl.style.display = 'block';
        return;
      }

      const patientObj = state.patients.find((p) => p.name === patientName);
      const nextRecord = {
        ...(record || {}),
        id: isEdit ? record.id : Date.now(),
        patientId: patientObj ? patientObj.id : (record ? record.patientId : null),
        patientName,
        type,
        title,
        detail,
        date: isEdit ? record.date : new Date().toLocaleDateString('fr-FR'),
      };

      actions.setRecords(
        isEdit
          ? state.medicalRecordsList.map((r) => (r.id === record.id ? nextRecord : r))
          : [nextRecord, ...state.medicalRecordsList]
      );
      ui.successMessage = t('dash.records.entrySaved');
      close();
      rerender();
    });

    titleEl.focus();
  }

  window.DashboardRecords = {
    render(container, state, actions, rerender) {
      const list = state.medicalRecordsList || [];

      if (ui.detailId !== null) {
        const rec = list.find((r) => String(r.id) === String(ui.detailId));
        if (rec) {
          container.innerHTML = `
            <section class="medical-records-page">
              <section class="entity-detail-page">
                <div class="entity-detail-actions">
                  <button type="button" class="calendar-today" id="rd-back"><i class="bi bi-arrow-left" aria-hidden="true"></i> ${escapeHtml(t('common.back'))}</button>
                  <div>
                    <button type="button" class="btn-edit-row" id="rd-edit"><i class="bi bi-pencil" aria-hidden="true"></i> ${escapeHtml(t('common.edit'))}</button>
                    <button type="button" class="btn-delete-row" id="rd-del"><i class="bi bi-trash" aria-hidden="true"></i> ${escapeHtml(t('common.delete'))}</button>
                    <button type="button" class="dashboard-primary-button" id="rd-print"><i class="bi bi-file-earmark-pdf" aria-hidden="true"></i> ${escapeHtml(t('common.pdf'))}</button>
                  </div>
                </div>
                <article class="dashboard-panel entity-detail-card">
                  <p class="dashboard-eyebrow">${escapeHtml(t('common.detailSheet'))}</p>
                  <h1>${escapeHtml(rec.title)}</h1>
                  <p class="entity-detail-subtitle">${escapeHtml(rec.patientName)} · ${escapeHtml(rec.date)}</p>
                  <dl>
                    <div><dt>${escapeHtml(t('dash.appointments.patient'))}</dt><dd>${escapeHtml(rec.patientName)}</dd></div>
                    <div><dt>${escapeHtml(t('dash.records.entryType'))}</dt><dd>${escapeHtml(typeLibelle(rec.type))}</dd></div>
                    <div><dt>${escapeHtml(t('dash.records.actOrDiagnostic'))}</dt><dd>${escapeHtml(rec.title)}</dd></div>
                    <div><dt>${escapeHtml(t('dash.records.details'))}</dt><dd>${escapeHtml(rec.detail)}</dd></div>
                    <div><dt>${escapeHtml(t('dash.appointments.date'))}</dt><dd>${escapeHtml(rec.date)}</dd></div>
                  </dl>
                </article>
              </section>
            </section>
          `;
          document.getElementById('rd-back').addEventListener('click', () => { ui.detailId = null; rerender(); });
          document.getElementById('rd-edit').addEventListener('click', () => { ui.detailId = null; openRecordModal(rec, state, actions, rerender); });
          document.getElementById('rd-print').addEventListener('click', () => window.print());
          document.getElementById('rd-del').addEventListener('click', () => {
            actions.confirmDelete(rec.title, 'dash.records.deleteItemType', () => {
              actions.setRecords(list.filter((r) => r.id !== rec.id));
              ui.detailId = null;
              ui.successMessage = t('dash.records.entryDeleted');
              rerender();
            });
          });
          return;
        }
        ui.detailId = null;
      }

      const searchLower = ui.search.trim().toLowerCase();
      const filtered = list.filter((rec) => {
        const text = `${rec.patientName} ${rec.title} ${rec.detail} ${rec.type}`.toLowerCase();
        return (
          (!searchLower || text.includes(searchLower)) &&
          (ui.typeFilter === 'all' || rec.type === ui.typeFilter) &&
          (ui.patientFilter === 'all' || rec.patientName === ui.patientFilter)
        );
      });

      const sorted = [...filtered].sort((a, b) => {
        const r = comparerValeurs(a[ui.sortKey], b[ui.sortKey]);
        return ui.sortOrder === 'asc' ? r : -r;
      });

      const maxPage = Math.max(1, Math.ceil(sorted.length / ui.itemsPerPage));
      if (ui.currentPage > maxPage) ui.currentPage = maxPage;
      const visible = sorted.slice((ui.currentPage - 1) * ui.itemsPerPage, ui.currentPage * ui.itemsPerPage);
      const uniquePatients = [...new Set(list.map((r) => r.patientName))].sort((a, b) => a.localeCompare(b, 'fr'));

      container.innerHTML = `
        <section class="medical-records-page">
          <header class="records-heading">
            <div>
              <p class="dashboard-eyebrow">${escapeHtml(t('dash.records.eyebrow'))}</p>
              <h1>${escapeHtml(t('dash.nav.records'))}</h1>
              <p>${escapeHtml(t('dash.records.subtitle'))}</p>
            </div>
            <button type="button" class="dashboard-primary-button" id="rec-add-btn">
              <i class="bi bi-plus-lg" aria-hidden="true"></i> ${escapeHtml(t('dash.records.addToRecord'))}
            </button>
          </header>

          ${
            ui.successMessage
              ? `
            <div class="delete-success-banner" role="status">
              <span><i class="bi bi-check-circle-fill" aria-hidden="true"></i> ${escapeHtml(ui.successMessage)}</span>
              <button type="button" class="delete-success-close" id="rec-close-msg" aria-label="${escapeHtml(t('common.close'))}">
                <i class="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            </div>
          `
              : ''
          }

          <section class="dashboard-panel">
            <div class="patients-list-toolbar">
              <div>
                <h2>${escapeHtml(t('dash.records.tabHistory'))}</h2>
                <span>${sorted.length} ${escapeHtml(t('dash.records.entriesCount'))}</span>
              </div>
              <label class="inventory-search">
                <i class="bi bi-search" aria-hidden="true"></i>
                <input id="rec-search" value="${escapeHtml(ui.search)}" placeholder="${escapeHtml(t('common.search'))}..." />
              </label>
            </div>

            <div class="entity-list-filters">
              <label>${escapeHtml(t('dash.records.entryType'))}
                <select id="rec-type-filter">
                  <option value="all" ${ui.typeFilter === 'all' ? 'selected' : ''}>${escapeHtml(t('dash.patients.allStatuses'))}</option>
                  <option value="Consultation" ${ui.typeFilter === 'Consultation' ? 'selected' : ''}>${escapeHtml(t('dash.records.typeConsultation'))}</option>
                  <option value="Diagnostic" ${ui.typeFilter === 'Diagnostic' ? 'selected' : ''}>${escapeHtml(t('dash.records.typeDiagnostic'))}</option>
                  <option value="Traitement" ${ui.typeFilter === 'Traitement' ? 'selected' : ''}>${escapeHtml(t('dash.records.typeTreatment'))}</option>
                </select>
              </label>
              <label>${escapeHtml(t('dash.appointments.patient'))}
                <select id="rec-patient-filter">
                  <option value="all">${escapeHtml(t('dash.billing.allPatients'))}</option>
                  ${uniquePatients.map((p) => `<option value="${escapeHtml(p)}" ${ui.patientFilter === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}
                </select>
              </label>
              <label>${escapeHtml(t('dash.patients.sortBy'))}
                <select id="rec-sort-order">
                  <option value="asc" ${ui.sortOrder === 'asc' ? 'selected' : ''}>${escapeHtml(t('dash.appointments.patient'))} (A → Z)</option>
                  <option value="desc" ${ui.sortOrder === 'desc' ? 'selected' : ''}>${escapeHtml(t('dash.appointments.patient'))} (Z → A)</option>
                </select>
              </label>
              <button type="button" class="calendar-today" id="rec-export-csv">
                <i class="bi bi-download" aria-hidden="true"></i> ${escapeHtml(t('dash.patients.exportCsv'))}
              </button>
            </div>

            <div class="dashboard-table-wrap">
              <table class="dashboard-table">
                <thead>
                  <tr>
                    <th>${escapeHtml(t('dash.appointments.patient'))}</th>
                    <th>${escapeHtml(t('dash.records.entryType'))}</th>
                    <th>${escapeHtml(t('dash.records.actOrDiagnostic'))}</th>
                    <th>${escapeHtml(t('dash.appointments.date'))}</th>
                    <th>${escapeHtml(t('common.actions'))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${visible
                    .map(
                      (rec) => `
                    <tr>
                      <td><strong>${escapeHtml(rec.patientName)}</strong></td>
                      <td><span class="table-badge badge-info">${escapeHtml(typeLibelle(rec.type))}</span></td>
                      <td>${escapeHtml(rec.title)}</td>
                      <td>${escapeHtml(rec.date)}</td>
                      <td class="patient-table-actions">
                        <button type="button" class="text-button" data-r-detail="${escapeHtml(rec.id)}">${escapeHtml(t('dash.patients.details'))}</button>
                        <button type="button" class="btn-edit-row" data-r-edit="${escapeHtml(rec.id)}"><i class="bi bi-pencil" aria-hidden="true"></i>${escapeHtml(t('common.edit'))}</button>
                        <button type="button" class="btn-delete-row" data-r-del="${escapeHtml(rec.id)}"><i class="bi bi-trash" aria-hidden="true"></i>${escapeHtml(t('common.delete'))}</button>
                      </td>
                    </tr>
                  `
                    )
                    .join('')}
                  ${!filtered.length ? `<tr><td class="inventory-empty" colspan="5">${escapeHtml(t('dash.records.noHistory'))}</td></tr>` : ''}
                </tbody>
              </table>
            </div>

            ${
              filtered.length
                ? `
              <div class="pagination-bar">
                <label class="pagination-size">${escapeHtml(t('common.show'))}
                  <select id="rec-page-size">
                    <option value="10" ${ui.itemsPerPage === 10 ? 'selected' : ''}>10</option>
                    <option value="25" ${ui.itemsPerPage === 25 ? 'selected' : ''}>25</option>
                    <option value="50" ${ui.itemsPerPage === 50 ? 'selected' : ''}>50</option>
                  </select>
                  ${escapeHtml(t('common.itemsPerPage'))}
                </label>
                <span>${escapeHtml(t('dash.pagination.showing'))} ${(ui.currentPage - 1) * ui.itemsPerPage + 1} ${escapeHtml(t('dash.pagination.to'))} ${Math.min(ui.currentPage * ui.itemsPerPage, filtered.length)} ${escapeHtml(t('dash.pagination.of'))} ${filtered.length}</span>
                <div class="pagination-controls">
                  <button type="button" class="pagination-btn" id="rec-prev-page" ${ui.currentPage <= 1 ? 'disabled' : ''}><i class="bi bi-chevron-left"></i> ${escapeHtml(t('common.prev'))}</button>
                  <span class="pagination-page-info">${escapeHtml(t('common.page'))} ${ui.currentPage} / ${maxPage}</span>
                  <button type="button" class="pagination-btn" id="rec-next-page" ${ui.currentPage >= maxPage ? 'disabled' : ''}>${escapeHtml(t('common.next'))} <i class="bi bi-chevron-right"></i></button>
                </div>
              </div>
            `
                : ''
            }
          </section>
        </section>
      `;

      document.getElementById('rec-add-btn').addEventListener('click', () => openRecordModal(null, state, actions, rerender));
      const closeMsg = document.getElementById('rec-close-msg');
      if (closeMsg) closeMsg.addEventListener('click', () => { ui.successMessage = ''; rerender(); });

      const debouncedRecSearch = debounce((val) => {
        ui.search = val;
        ui.currentPage = 1;
        rerender();
        const next = document.getElementById('rec-search');
        if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
      }, 200);
      document.getElementById('rec-search').addEventListener('input', (e) => debouncedRecSearch(e.target.value));
      document.getElementById('rec-type-filter').addEventListener('change', (e) => { ui.typeFilter = e.target.value; ui.currentPage = 1; rerender(); });
      document.getElementById('rec-patient-filter').addEventListener('change', (e) => { ui.patientFilter = e.target.value; ui.currentPage = 1; rerender(); });
      document.getElementById('rec-sort-order').addEventListener('change', (e) => { ui.sortOrder = e.target.value; rerender(); });
      document.getElementById('rec-export-csv').addEventListener('click', () => {
        exporterCSV(
          'dossiers-medicaux.csv',
          [t('dash.appointments.patient'), t('dash.records.entryType'), t('dash.records.actOrDiagnostic'), t('dash.records.details'), t('dash.appointments.date')],
          sorted.map((r) => [r.patientName, typeLibelle(r.type), r.title, r.detail, r.date])
        );
      });

      const ps = document.getElementById('rec-page-size');
      if (ps) ps.addEventListener('change', (e) => { ui.itemsPerPage = Number(e.target.value); ui.currentPage = 1; rerender(); });
      const prev = document.getElementById('rec-prev-page');
      if (prev) prev.addEventListener('click', () => { ui.currentPage -= 1; rerender(); });
      const next = document.getElementById('rec-next-page');
      if (next) next.addEventListener('click', () => { ui.currentPage += 1; rerender(); });

      container.querySelectorAll('[data-r-detail]').forEach((btn) => {
        btn.addEventListener('click', () => { ui.detailId = btn.getAttribute('data-r-detail'); rerender(); });
      });
      container.querySelectorAll('[data-r-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rec = list.find((r) => String(r.id) === btn.getAttribute('data-r-edit'));
          if (rec) openRecordModal(rec, state, actions, rerender);
        });
      });
      container.querySelectorAll('[data-r-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rec = list.find((r) => String(r.id) === btn.getAttribute('data-r-del'));
          if (!rec) return;
          actions.confirmDelete(rec.title, 'dash.records.deleteItemType', () => {
            actions.setRecords(list.filter((r) => r.id !== rec.id));
            ui.successMessage = t('dash.records.entryDeleted');
            rerender();
          });
        });
      });
    },
  };
})();
