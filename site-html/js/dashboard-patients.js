'use strict';

// Section Patients + Dossier médical (Historique, Ordonnances, Documents, Export PDF/CSV)
(function () {
  const { t } = window.DentaI18n;
  const {
    MEDICAL_RECORDS_STORAGE_KEY,
    escapeHtml,
    calculerAge,
    afficherAge,
    formaterDateNaissance,
    lireDateNaissance,
    obtenirInitiales,
    comparerValeurs,
    exporterCSV,
  } = window.DentaUtils;

  const daysList = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
  const monthsList = [
    { value: '01', labelKey: 'dash.patients.monthJan' },
    { value: '02', labelKey: 'dash.patients.monthFeb' },
    { value: '03', labelKey: 'dash.patients.monthMar' },
    { value: '04', labelKey: 'dash.patients.monthApr' },
    { value: '05', labelKey: 'dash.patients.monthMay' },
    { value: '06', labelKey: 'dash.patients.monthJun' },
    { value: '07', labelKey: 'dash.patients.monthJul' },
    { value: '08', labelKey: 'dash.patients.monthAug' },
    { value: '09', labelKey: 'dash.patients.monthSep' },
    { value: '10', labelKey: 'dash.patients.monthOct' },
    { value: '11', labelKey: 'dash.patients.monthNov' },
    { value: '12', labelKey: 'dash.patients.monthDec' },
  ];

  const ui = {
    search: '',
    statusFilter: 'all',
    genderFilter: 'all',
    sortOrder: 'asc',
    currentPage: 1,
    itemsPerPage: 10,
    successMessage: '',
    detailPatientId: null,
    activeRecordTab: 'history',
    historyToEdit: null,
    editingPrescriptionId: null,
    recordSuccess: '',
  };

  function traduireStatut(statut) {
    if (statut === 'Nouveau') return t('dash.patients.statusNew');
    if (statut === 'Actif') return t('dash.patients.statusActive');
    return statut;
  }

  function traduireValeur(valeur) {
    if (valeur === 'Femme') return t('dash.patients.genderFemale');
    if (valeur === 'Homme') return t('dash.patients.genderMale');
    if (valeur === 'Non précisé') return t('dash.patients.genderUnspecified');
    if (valeur === 'Non renseigné') return t('dash.patients.notSpecified');
    if (valeur === 'Consultation') return t('dash.records.typeConsultation');
    if (valeur === 'Diagnostic') return t('dash.records.typeDiagnostic');
    if (valeur === 'Traitement') return t('dash.records.typeTreatment');
    return valeur;
  }

  function emptyRecord() {
    return { history: [], documents: [], prescriptions: [] };
  }

  function loadRecords() {
    const raw = localStorage.getItem(MEDICAL_RECORDS_STORAGE_KEY);
    if (raw === null) return { records: {}, error: '' };
    try {
      const records = JSON.parse(raw);
      if (!records || Array.isArray(records) || typeof records !== 'object') {
        throw new Error(t('dash.records.invalidFormat'));
      }
      return { records, error: '' };
    } catch (error) {
      console.error(error);
      return { records: {}, error: t('dash.records.storageReadError') };
    }
  }

  function saveRecords(records) {
    localStorage.setItem(MEDICAL_RECORDS_STORAGE_KEY, JSON.stringify(records));
  }

  function renderPagination(page, totalItems, itemsPerPage) {
    if (totalItems === 0) return '';
    const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
    const start = (page - 1) * itemsPerPage + 1;
    const end = Math.min(page * itemsPerPage, totalItems);
    return `
      <div class="pagination-bar">
        <label class="pagination-size">
          ${escapeHtml(t('common.show'))}
          <select id="patients-page-size" aria-label="${escapeHtml(t('dash.pagination.itemsPerPageAria'))}">
            <option value="10" ${itemsPerPage === 10 ? 'selected' : ''}>10</option>
            <option value="25" ${itemsPerPage === 25 ? 'selected' : ''}>25</option>
            <option value="50" ${itemsPerPage === 50 ? 'selected' : ''}>50</option>
          </select>
          ${escapeHtml(t('common.itemsPerPage'))}
        </label>
        <span>${escapeHtml(t('dash.pagination.showing'))} ${start} ${escapeHtml(t('dash.pagination.to'))} ${end} ${escapeHtml(t('dash.pagination.of'))} ${totalItems}</span>
        <div class="pagination-controls">
          <button type="button" class="pagination-btn" id="patients-prev" ${page <= 1 ? 'disabled' : ''}>
            <i class="bi bi-chevron-left" aria-hidden="true"></i> ${escapeHtml(t('common.prev'))}
          </button>
          <span class="pagination-page-info">${escapeHtml(t('common.page'))} ${page} / ${totalPages}</span>
          <button type="button" class="pagination-btn" id="patients-next" ${page >= totalPages ? 'disabled' : ''}>
            ${escapeHtml(t('common.next'))} <i class="bi bi-chevron-right" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    `;
  }

  function openPatientForm(patient, state, actions, rerender) {
    const isEditing = Boolean(patient);
    const currentYear = new Date().getFullYear();
    const birth = patient ? lireDateNaissance(patient.birthDate, patient.birthYear) : { day: '', month: '', year: '' };
    const modalRoot = document.getElementById('dashboard-modal-root');

    modalRoot.innerHTML = `
      <div class="appointment-modal-backdrop" id="patient-modal-backdrop">
        <section class="appointment-modal patient-modal" role="dialog" aria-modal="true" aria-labelledby="patient-form-title">
          <div class="appointment-modal-heading">
            <div>
              <p class="dashboard-eyebrow">${escapeHtml(t('dash.patients.manageEyebrow'))}</p>
              <h2 id="patient-form-title">${escapeHtml(isEditing ? t('dash.patients.editPatient') : t('dash.patients.addPatient'))}</h2>
            </div>
            <button type="button" class="modal-close" id="patient-modal-close" aria-label="${escapeHtml(t('common.close'))}">
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
          <p class="appointment-form-date">${escapeHtml(isEditing ? t('dash.patients.editHint') : t('dash.patients.addHint'))}</p>
          <form noValidate id="patient-form">
            <label>
              ${escapeHtml(t('form.fullName'))}
              <input type="text" id="pf-name" value="${escapeHtml(patient ? patient.name : '')}" placeholder="${escapeHtml(t('dash.patients.exampleAbbr'))} Sara Bennani" required />
            </label>
            <div class="birth-date-group">
              <span class="birth-date-label">${escapeHtml(t('dash.patients.birthDateOptional'))}</span>
              <div class="birth-date-row">
                <select id="pf-day" aria-label="${escapeHtml(t('dash.patients.birthDayAria'))}">
                  <option value="">${escapeHtml(t('dash.patients.day'))}</option>
                  ${daysList.map((d) => `<option value="${d}" ${birth.day === d ? 'selected' : ''}>${d}</option>`).join('')}
                </select>
                <select id="pf-month" aria-label="${escapeHtml(t('dash.patients.birthMonthAria'))}">
                  <option value="">${escapeHtml(t('dash.patients.month'))}</option>
                  ${monthsList.map((m) => `<option value="${m.value}" ${birth.month === m.value ? 'selected' : ''}>${escapeHtml(t(m.labelKey))}</option>`).join('')}
                </select>
                <input type="number" id="pf-year" min="1900" max="${currentYear}" value="${escapeHtml(birth.year)}" placeholder="${escapeHtml(t('common.year'))} (${escapeHtml(t('dash.patients.exampleAbbr'))} 1995)" aria-label="${escapeHtml(t('dash.patients.birthYearAria'))}" />
              </div>
            </div>
            <div class="appointment-form-row">
              <label>
                ${escapeHtml(t('dash.patients.ageAutoLabel'))}
                <input type="text" id="pf-age" readonly class="readonly-age-input" aria-label="${escapeHtml(t('dash.patients.ageAutoAria'))}" />
              </label>
              <label>
                ${escapeHtml(t('dash.patients.gender'))}
                <select id="pf-gender">
                  <option value="Femme" ${(!patient || patient.gender === 'Femme') ? 'selected' : ''}>${escapeHtml(t('dash.patients.genderFemale'))}</option>
                  <option value="Homme" ${(patient && patient.gender === 'Homme') ? 'selected' : ''}>${escapeHtml(t('dash.patients.genderMale'))}</option>
                  <option value="Non précisé" ${(patient && patient.gender === 'Non précisé') ? 'selected' : ''}>${escapeHtml(t('dash.patients.genderUnspecified'))}</option>
                </select>
              </label>
            </div>
            <div class="appointment-form-row">
              <label>
                ${escapeHtml(t('dash.patients.phoneOptional'))}
                <input type="tel" id="pf-phone" value="${escapeHtml(patient ? patient.phone : '')}" placeholder="+212 6 00 00 00 00" />
              </label>
              <label>
                ${escapeHtml(t('dash.patients.emailOptional'))}
                <input type="email" id="pf-email" value="${escapeHtml(patient && patient.email !== '—' ? patient.email : '')}" placeholder="patient@example.com" />
              </label>
            </div>
            <label>
              ${escapeHtml(t('common.status'))}
              <select id="pf-status">
                <option value="Nouveau" ${(!patient || patient.status === 'Nouveau') ? 'selected' : ''}>${escapeHtml(t('dash.patients.statusNew'))}</option>
                <option value="Actif" ${(patient && patient.status === 'Actif') ? 'selected' : ''}>${escapeHtml(t('dash.patients.statusActive'))}</option>
              </select>
            </label>
            <label>
              ${escapeHtml(t('dash.patients.addressOptional'))}
              <input type="text" id="pf-address" value="${escapeHtml(patient && patient.address !== '—' ? patient.address : '')}" placeholder="${escapeHtml(t('dash.patients.exampleAbbr'))} Casablanca" />
            </label>
            <p class="billing-form-error" id="pf-error" role="alert" style="display:none;"></p>
            <div class="appointment-form-actions">
              <button type="button" class="calendar-today" id="pf-cancel">${escapeHtml(t('common.cancel'))}</button>
              <button type="submit" class="dashboard-primary-button">
                <i class="bi ${isEditing ? 'bi-check2' : 'bi-person-plus'}" aria-hidden="true"></i>
                ${escapeHtml(isEditing ? t('dash.patients.saveChanges') : t('dash.patients.savePatient'))}
              </button>
            </div>
          </form>
        </section>
      </div>
    `;

    const close = () => { modalRoot.innerHTML = ''; };
    const dayEl = document.getElementById('pf-day');
    const monthEl = document.getElementById('pf-month');
    const yearEl = document.getElementById('pf-year');
    const ageEl = document.getElementById('pf-age');
    const errEl = document.getElementById('pf-error');

    function computeBirth() {
      const d = dayEl.value;
      const m = monthEl.value;
      const y = yearEl.value.trim();
      const hasAny = Boolean(d || m || y);
      const hasFull = Boolean(d && m && y);
      const fullDate = hasFull ? formaterDateNaissance(d, m, y) : '';
      const hasLegacy = Boolean(patient && !patient.birthDate && patient.birthYear && !d && !m && y);
      const validLegacy = hasLegacy && calculerAge('', y) !== null;
      const incomplete = hasAny && !hasFull && !validLegacy;
      const age = hasFull ? calculerAge(fullDate) : validLegacy ? calculerAge('', y) : null;
      let display = incomplete ? t('dash.patients.dateIncomplete') : t('dash.patients.notSpecified');
      if (age !== null) display = age > 1 ? `${age} ${t('common.years')}` : `${age} ${t('dash.patients.ageYear')}`;
      return { hasFull, fullDate, validLegacy, incomplete, age, display, y };
    }

    const updateAge = () => {
      ageEl.value = computeBirth().display;
      errEl.style.display = 'none';
    };
    updateAge();
    [dayEl, monthEl, yearEl].forEach((el) => {
      el.addEventListener('change', updateAge);
      el.addEventListener('input', updateAge);
    });

    document.getElementById('patient-modal-close').addEventListener('click', close);
    document.getElementById('pf-cancel').addEventListener('click', close);
    document.getElementById('patient-modal-backdrop').addEventListener('mousedown', (e) => {
      if (e.target === e.currentTarget) close();
    });

    document.getElementById('patient-form').addEventListener('submit', (e) => {
      e.preventDefault();
      errEl.style.display = 'none';
      const cleanName = document.getElementById('pf-name').value.trim();
      const cleanPhone = document.getElementById('pf-phone').value.trim();
      const emailInput = document.getElementById('pf-email');
      const cleanEmail = emailInput.value.trim();
      const cleanAddress = document.getElementById('pf-address').value.trim();
      const gender = document.getElementById('pf-gender').value;
      const status = document.getElementById('pf-status').value;
      const b = computeBirth();

      if (!cleanName) {
        errEl.textContent = t('dash.patients.errorNameRequired');
        errEl.style.display = 'block';
        return;
      }
      if (b.incomplete || (b.hasFull && b.age === null)) {
        errEl.textContent = t('dash.patients.errorBirthDate');
        errEl.style.display = 'block';
        return;
      }
      if (cleanEmail && !emailInput.checkValidity()) {
        errEl.textContent = t('dash.patients.errorEmailInvalid');
        errEl.style.display = 'block';
        return;
      }

      const details = [];
      if (b.age !== null) details.push(b.display);
      if (cleanPhone) details.push(cleanPhone);

      const patientData = {
        initials: obtenirInitiales(cleanName),
        name: cleanName,
        birthDate: b.fullDate,
        birthYear: b.hasFull || b.validLegacy ? Number(b.y) : null,
        gender,
        status,
        phone: cleanPhone,
        email: cleanEmail || '—',
        address: cleanAddress || '—',
        detail: details.join(' · ') || t('dash.patients.noAdditionalInfo'),
      };

      if (isEditing) {
        const oldName = patient.name;
        const updated = state.patients.map((p) => (p.id === patient.id ? { ...p, ...patientData } : p));
        actions.setPatients(updated);
        if (oldName !== patientData.name) actions.renamePatientRefs(oldName, patientData.name);
        ui.successMessage = `${t('dash.patients.updatedSuccessPrefix')} « ${patientData.name} » ${t('dash.patients.updatedSuccessSuffix')}`;
      } else {
        const newPatient = { id: Date.now(), ...patientData, createdAt: new Date().toISOString() };
        actions.setPatients([newPatient, ...state.patients]);
        ui.currentPage = 1;
        ui.successMessage = `${t('dash.patients.addedSuccessPrefix')} « ${patientData.name} » ${t('dash.patients.addedSuccessSuffix')}`;
      }
      close();
      rerender();
    });

    document.getElementById('pf-name').focus();
  }

  function renderPatientDetail(container, patient, state, actions, rerender) {
    const { records, error: storageError } = loadRecords();
    const record = records[String(patient.id)] || emptyRecord();
    const history = Array.isArray(record.history) ? record.history : [];
    const prescriptions = Array.isArray(record.prescriptions) ? record.prescriptions : [];
    const documents = Array.isArray(record.documents) ? record.documents : [];
    const exportDate = new Date().toLocaleDateString('fr-FR');

    const fields = [
      { label: t('dash.patients.birthDate'), value: patient.birthDate || patient.birthYear },
      { label: t('dash.patients.age'), value: afficherAge(patient.birthDate, patient.birthYear) },
      { label: t('common.phone'), value: patient.phone },
      { label: t('common.email'), value: patient.email },
      { label: t('dash.patients.gender'), value: traduireValeur(patient.gender) },
      { label: t('common.address'), value: patient.address },
    ];

    container.innerHTML = `
      <section class="patients-management">
        <section class="entity-detail-page" aria-label="${escapeHtml(t('dash.details.ariaLabel'))} ${escapeHtml(patient.name)}">
          <div class="entity-detail-actions">
            <button type="button" class="calendar-today" id="pd-back">
              <i class="bi bi-arrow-left" aria-hidden="true"></i> ${escapeHtml(t('common.back'))}
            </button>
            <div>
              <button type="button" class="btn-edit-row" id="pd-edit">
                <i class="bi bi-pencil" aria-hidden="true"></i> ${escapeHtml(t('common.edit'))}
              </button>
              <button type="button" class="btn-delete-row" id="pd-delete">
                <i class="bi bi-trash" aria-hidden="true"></i> ${escapeHtml(t('common.delete'))}
              </button>
              <button type="button" class="dashboard-primary-button" id="pd-print">
                <i class="bi bi-file-earmark-pdf" aria-hidden="true"></i> ${escapeHtml(t('common.pdf'))}
              </button>
            </div>
          </div>
          <article class="dashboard-panel entity-detail-card">
            <p class="dashboard-eyebrow">${escapeHtml(t('common.detailSheet'))}</p>
            <h1>${escapeHtml(patient.name)}</h1>
            <p class="entity-detail-subtitle">${escapeHtml(t('dash.patients.recordPrefix'))} · ${escapeHtml(traduireStatut(patient.status))}</p>
            <dl>
              ${fields
                .map(
                  (f) => `<div><dt>${escapeHtml(f.label)}</dt><dd>${escapeHtml(f.value === null || f.value === undefined || f.value === '' ? '—' : f.value)}</dd></div>`
                )
                .join('')}
            </dl>
          </article>
        </section>

        <section class="medical-records-page">
          <header class="records-heading">
            <div>
              <p class="dashboard-eyebrow">${escapeHtml(t('dash.records.eyebrow'))}</p>
              <h2>${escapeHtml(t('dash.nav.records'))}</h2>
              <p>${escapeHtml(t('dash.records.subtitle'))}</p>
            </div>
            <div class="records-actions">
              <button type="button" class="dashboard-primary-button" id="mr-pdf-btn">
                <i class="bi bi-file-earmark-pdf" aria-hidden="true"></i> ${escapeHtml(t('common.pdf'))}
              </button>
            </div>
          </header>

          ${storageError ? `<p class="billing-form-error" role="alert">${escapeHtml(storageError)}</p>` : ''}
          ${ui.recordSuccess ? `<p class="delete-success-banner" role="status">${escapeHtml(ui.recordSuccess)}</p>` : ''}

          <div class="records-tabs" role="tablist" aria-label="${escapeHtml(t('dash.records.tabsAria'))}">
            <button type="button" class="records-tab ${ui.activeRecordTab === 'history' ? 'is-active' : ''}" data-rtab="history" role="tab">
              <i class="bi bi-clipboard2-pulse" aria-hidden="true"></i> ${escapeHtml(t('dash.records.tabHistory'))}
            </button>
            <button type="button" class="records-tab ${ui.activeRecordTab === 'prescriptions' ? 'is-active' : ''}" data-rtab="prescriptions" role="tab">
              <i class="bi bi-prescription2" aria-hidden="true"></i> ${escapeHtml(t('dash.records.prescriptions'))}
            </button>
            <button type="button" class="records-tab ${ui.activeRecordTab === 'documents' ? 'is-active' : ''}" data-rtab="documents" role="tab">
              <i class="bi bi-folder2-open" aria-hidden="true"></i> ${escapeHtml(t('dash.records.tabDocuments'))}
            </button>
          </div>

          ${
            ui.activeRecordTab === 'history'
              ? `
            <section class="records-content" role="tabpanel">
              <div class="records-panel-heading">
                <div><h2>${escapeHtml(t('dash.records.tabHistory'))}</h2><p>${escapeHtml(t('dash.records.historySubtitle'))}</p></div>
                <span class="records-count">${history.length} ${escapeHtml(t('dash.records.entriesCount'))}</span>
              </div>
              <form class="records-entry-form" id="mr-history-form">
                <h3>${escapeHtml(ui.historyToEdit ? t('dash.records.editEntry') : t('dash.records.addToRecord'))}</h3>
                <div class="appointment-form-row">
                  <label>${escapeHtml(t('dash.records.entryType'))}
                    <select id="mr-h-type">
                      <option value="Consultation" ${(!ui.historyToEdit || ui.historyToEdit.type === 'Consultation') ? 'selected' : ''}>${escapeHtml(t('dash.records.typeConsultation'))}</option>
                      <option value="Diagnostic" ${(ui.historyToEdit && ui.historyToEdit.type === 'Diagnostic') ? 'selected' : ''}>${escapeHtml(t('dash.records.typeDiagnostic'))}</option>
                      <option value="Traitement" ${(ui.historyToEdit && ui.historyToEdit.type === 'Traitement') ? 'selected' : ''}>${escapeHtml(t('dash.records.typeTreatment'))}</option>
                    </select>
                  </label>
                  <label>${escapeHtml(t('dash.records.actOrDiagnostic'))}
                    <input id="mr-h-title" value="${escapeHtml(ui.historyToEdit ? ui.historyToEdit.title : '')}" required />
                  </label>
                </div>
                <label>${escapeHtml(t('dash.records.details'))}
                  <input id="mr-h-detail" value="${escapeHtml(ui.historyToEdit ? ui.historyToEdit.detail : '')}" required />
                </label>
                <div class="appointment-form-actions">
                  ${ui.historyToEdit ? `<button type="button" class="calendar-today" id="mr-h-cancel">${escapeHtml(t('dash.records.cancelEdit'))}</button>` : ''}
                  <button type="submit" class="dashboard-primary-button">${escapeHtml(ui.historyToEdit ? t('dash.records.saveChanges') : t('dash.records.addToRecord'))}</button>
                </div>
              </form>
              <div class="medical-history-list">
                ${history
                  .map(
                    (entry) => `
                  <article class="medical-history-entry">
                    <span class="history-entry-icon history-${escapeHtml(entry.type.toLowerCase())}">
                      <i class="bi ${entry.type === 'Traitement' ? 'bi-bandaid' : 'bi-clipboard2-pulse'}" aria-hidden="true"></i>
                    </span>
                    <div>
                      <div class="history-entry-heading"><strong>${escapeHtml(entry.title)}</strong><span>${escapeHtml(entry.date)}</span></div>
                      <p>${escapeHtml(entry.detail)}</p>
                      <span class="history-category">${escapeHtml(traduireValeur(entry.type))}</span>
                      <div class="record-entry-actions">
                        <button type="button" class="btn-edit-row" data-edit-history="${escapeHtml(entry.id)}">${escapeHtml(t('common.edit'))}</button>
                        <button type="button" class="btn-delete-row" data-del-kind="history" data-del-id="${escapeHtml(entry.id)}">${escapeHtml(t('common.delete'))}</button>
                      </div>
                    </div>
                  </article>
                `
                  )
                  .join('')}
                ${!history.length ? `<p>${escapeHtml(t('dash.records.noHistory'))}</p>` : ''}
              </div>
            </section>
          `
              : ''
          }

          ${
            ui.activeRecordTab === 'prescriptions'
              ? `
            <section class="records-content" role="tabpanel">
              <div class="records-panel-heading">
                <div><h2>${escapeHtml(t('dash.records.prescriptions'))}</h2><p>${escapeHtml(t('dash.records.prescriptionsSubtitle'))}</p></div>
                <span class="records-count">${prescriptions.length} ${escapeHtml(t('dash.records.prescriptionCount'))}</span>
              </div>
              ${(() => {
                const editRx = ui.editingPrescriptionId ? prescriptions.find((p) => String(p.id) === String(ui.editingPrescriptionId)) : null;
                return `
                  <form class="records-entry-form" id="mr-rx-form">
                    <h3>${escapeHtml(editRx ? t('dash.records.editPrescription') : t('dash.records.addPrescription'))}</h3>
                    <label>${escapeHtml(t('dash.records.prescriptionName'))}
                      <input id="mr-rx-title" value="${escapeHtml(editRx ? editRx.title : '')}" required />
                    </label>
                    <label>${escapeHtml(t('dash.records.prescriptionDetail'))}
                      <input id="mr-rx-detail" value="${escapeHtml(editRx ? editRx.detail : '')}" required />
                    </label>
                    <div class="appointment-form-actions">
                      ${editRx ? `<button type="button" class="calendar-today" id="mr-rx-cancel">${escapeHtml(t('dash.records.cancelEdit'))}</button>` : ''}
                      <button type="submit" class="dashboard-primary-button">${escapeHtml(editRx ? t('dash.records.saveChanges') : t('dash.records.savePrescription'))}</button>
                    </div>
                  </form>
                `;
              })()}
              ${prescriptions
                .map(
                  (rx) => `
                <article class="prescription-card">
                  <span class="document-icon prescription-icon"><i class="bi bi-prescription2" aria-hidden="true"></i></span>
                  <div><strong>${escapeHtml(rx.title)}</strong><span>${escapeHtml(rx.date)} · ${escapeHtml(t('dash.records.medicalPrescription'))}</span><p>${escapeHtml(rx.detail)}</p></div>
                  <div class="record-entry-actions">
                    <button type="button" class="btn-edit-row" data-edit-rx="${escapeHtml(rx.id)}">${escapeHtml(t('common.edit'))}</button>
                    <button type="button" class="btn-delete-row" data-del-kind="prescriptions" data-del-id="${escapeHtml(rx.id)}">${escapeHtml(t('common.delete'))}</button>
                  </div>
                </article>
              `
                )
                .join('')}
              ${!prescriptions.length ? `<p>${escapeHtml(t('dash.records.noPrescriptions'))}</p>` : ''}
            </section>
          `
              : ''
          }

          ${
            ui.activeRecordTab === 'documents'
              ? `
            <section class="records-content" role="tabpanel">
              <div class="records-panel-heading">
                <div><h2>${escapeHtml(t('dash.records.tabDocuments'))}</h2><p>${escapeHtml(t('dash.records.documentsSubtitle'))}</p></div>
                <label class="dashboard-primary-button records-upload-button">
                  <i class="bi bi-upload" aria-hidden="true"></i>${escapeHtml(t('dash.records.addDocument'))}
                  <input type="file" id="mr-doc-upload" accept="image/*,.pdf" multiple />
                </label>
              </div>
              <div class="medical-documents-list">
                ${documents
                  .map(
                    (doc) => `
                  <article class="medical-document">
                    <span class="document-icon"><i class="bi ${escapeHtml(doc.icon || 'bi-file-earmark-text')}" aria-hidden="true"></i></span>
                    <div><strong>${escapeHtml(doc.name)}</strong><span>${escapeHtml(doc.detail)}</span></div>
                    <button type="button" class="btn-delete-row" data-del-kind="documents" data-del-id="${escapeHtml(doc.id || doc.name)}">
                      <i class="bi bi-trash" aria-hidden="true"></i> ${escapeHtml(t('common.delete'))}
                    </button>
                  </article>
                `
                  )
                  .join('')}
                ${!documents.length ? `<p>${escapeHtml(t('dash.records.noDocuments'))}</p>` : ''}
              </div>
              <div class="records-demo-note"><i class="bi bi-info-circle" aria-hidden="true"></i> ${escapeHtml(t('dash.records.demoNote'))}</div>
            </section>
          `
              : ''
          }

          <article class="print-record-sheet" aria-hidden="true">
            <header class="print-record-header">
              <div>
                <strong>Denta · ${escapeHtml(t('hero.badge'))}</strong>
                <p>12 Rue des Dents, Casablanca · +212 6 52 23 93 85</p>
              </div>
              <div class="print-record-meta">
                <strong>${escapeHtml(t('dash.records.printTitle'))}</strong>
                <p>${escapeHtml(t('dash.records.exportedOn'))} ${escapeHtml(exportDate)}</p>
              </div>
            </header>
            <section class="print-record-section">
              <h3>${escapeHtml(t('dash.records.printPatientInfo'))}</h3>
              <div class="print-patient-grid">
                <div><span>${escapeHtml(t('dash.records.printFullName'))}</span> <strong>${escapeHtml(patient.name)}</strong></div>
                <div><span>${escapeHtml(t('dash.records.printBirthDate'))}</span> <strong>${escapeHtml(patient.birthDate || patient.birthYear || '—')}</strong></div>
                <div><span>${escapeHtml(t('dash.records.printAge'))}</span> <strong>${escapeHtml(afficherAge(patient.birthDate, patient.birthYear))}</strong></div>
                <div><span>${escapeHtml(t('dash.records.printGender'))}</span> <strong>${escapeHtml(traduireValeur(patient.gender || 'Non précisé'))}</strong></div>
                <div><span>${escapeHtml(t('dash.records.printPhone'))}</span> <strong>${escapeHtml(patient.phone || '—')}</strong></div>
                <div><span>${escapeHtml(t('dash.records.printEmail'))}</span> <strong>${escapeHtml(patient.email || '—')}</strong></div>
                <div><span>${escapeHtml(t('dash.records.printAddress'))}</span> <strong>${escapeHtml(patient.address || '—')}</strong></div>
              </div>
            </section>
            <section class="print-record-section">
              <h3>${escapeHtml(t('dash.records.printHistoryTitle'))}</h3>
              <table class="print-record-table">
                <thead><tr><th>${escapeHtml(t('dash.records.printDate'))}</th><th>${escapeHtml(t('dash.records.entryType'))}</th><th>${escapeHtml(t('dash.records.printActColumn'))}</th><th>${escapeHtml(t('dash.records.details'))}</th></tr></thead>
                <tbody>
                  ${history.map((e) => `<tr><td>${escapeHtml(e.date)}</td><td>${escapeHtml(traduireValeur(e.type))}</td><td>${escapeHtml(e.title)}</td><td>${escapeHtml(e.detail)}</td></tr>`).join('')}
                </tbody>
              </table>
            </section>
            <section class="print-record-section">
              <h3>${escapeHtml(t('dash.records.prescriptions'))}</h3>
              ${prescriptions.length ? prescriptions.map((rx) => `<p class="print-prescription-item"><strong>${escapeHtml(rx.title)}</strong> (${escapeHtml(rx.date)}) — ${escapeHtml(rx.detail)}</p>`).join('') : `<p>${escapeHtml(t('dash.records.noPrescriptionsPrint'))}</p>`}
            </section>
            <section class="print-record-section">
              <h3>${escapeHtml(t('dash.records.printDocumentsTitle'))}</h3>
              <ul class="print-docs-list">
                ${documents.map((doc) => `<li><strong>${escapeHtml(doc.name)}</strong> — ${escapeHtml(doc.detail)}</li>`).join('')}
              </ul>
            </section>
          </article>
        </section>
      </section>
    `;

    const printPdf = () => {
      const oldTitle = document.title;
      document.title = `${t('dash.records.printFilePrefix')}${patient.name.split(' ').join('-')}`;
      window.onafterprint = () => {
        document.title = oldTitle;
        window.onafterprint = null;
      };
      window.print();
    };

    document.getElementById('pd-back').addEventListener('click', () => {
      ui.detailPatientId = null;
      ui.historyToEdit = null;
      ui.editingPrescriptionId = null;
      ui.recordSuccess = '';
      rerender();
    });
    document.getElementById('pd-edit').addEventListener('click', () => openPatientForm(patient, state, actions, rerender));
    document.getElementById('pd-delete').addEventListener('click', () => {
      actions.confirmDelete(patient.name, 'dash.patients.deleteItemType', () => {
        actions.setPatients(state.patients.filter((p) => p.id !== patient.id));
        ui.detailPatientId = null;
        ui.successMessage = `${t('dash.patients.deletedSuccessPrefix')} « ${patient.name} » ${t('dash.patients.deletedSuccessSuffix')}`;
        rerender();
      });
    });
    document.getElementById('pd-print').addEventListener('click', printPdf);
    document.getElementById('mr-pdf-btn').addEventListener('click', printPdf);

    container.querySelectorAll('[data-rtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.activeRecordTab = btn.getAttribute('data-rtab');
        ui.recordSuccess = '';
        rerender();
      });
    });

    const updatePatientRecord = (patch) => {
      const current = loadRecords().records;
      const updated = {
        ...current,
        [String(patient.id)]: { ...emptyRecord(), ...(current[String(patient.id)] || {}), ...patch },
      };
      saveRecords(updated);
    };

    const hForm = document.getElementById('mr-history-form');
    if (hForm) {
      hForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const type = document.getElementById('mr-h-type').value;
        const title = document.getElementById('mr-h-title').value.trim();
        const detail = document.getElementById('mr-h-detail').value.trim();
        if (!title || !detail) return;
        const entry = {
          ...(ui.historyToEdit || {}),
          id: ui.historyToEdit ? ui.historyToEdit.id : Date.now(),
          date: ui.historyToEdit ? ui.historyToEdit.date : new Date().toLocaleDateString('fr-FR'),
          type,
          title,
          detail,
        };
        const nextHistory = ui.historyToEdit
          ? history.map((item) => (String(item.id) === String(ui.historyToEdit.id) ? entry : item))
          : [entry, ...history];
        updatePatientRecord({ history: nextHistory });
        ui.historyToEdit = null;
        ui.recordSuccess = t('dash.records.entrySaved');
        rerender();
      });
    }
    const hCancel = document.getElementById('mr-h-cancel');
    if (hCancel) hCancel.addEventListener('click', () => { ui.historyToEdit = null; rerender(); });

    container.querySelectorAll('[data-edit-history]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-edit-history');
        ui.historyToEdit = history.find((item) => String(item.id) === String(id)) || null;
        rerender();
      });
    });

    const rxForm = document.getElementById('mr-rx-form');
    if (rxForm) {
      rxForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('mr-rx-title').value.trim();
        const detail = document.getElementById('mr-rx-detail').value.trim();
        if (!title || !detail) return;
        const existing = ui.editingPrescriptionId ? prescriptions.find((p) => String(p.id) === String(ui.editingPrescriptionId)) : null;
        const rx = {
          ...(existing || {}),
          id: existing ? existing.id : Date.now(),
          title,
          detail,
          date: existing ? existing.date : new Date().toLocaleDateString('fr-FR'),
        };
        const nextRx = existing
          ? prescriptions.map((item) => (String(item.id) === String(existing.id) ? rx : item))
          : [rx, ...prescriptions];
        updatePatientRecord({ prescriptions: nextRx });
        ui.editingPrescriptionId = null;
        ui.recordSuccess = t('dash.records.prescriptionSaved');
        rerender();
      });
    }
    const rxCancel = document.getElementById('mr-rx-cancel');
    if (rxCancel) rxCancel.addEventListener('click', () => { ui.editingPrescriptionId = null; rerender(); });

    container.querySelectorAll('[data-edit-rx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.editingPrescriptionId = btn.getAttribute('data-edit-rx');
        rerender();
      });
    });

    const docUpload = document.getElementById('mr-doc-upload');
    if (docUpload) {
      docUpload.addEventListener('change', (e) => {
        const files = e.target.files;
        if (!files || !files.length) return;
        const newDocs = [];
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          newDocs.push({
            id: `${Date.now()}-${i}`,
            name: f.name,
            detail: `${Math.round(f.size / 1024)} ${t('dash.records.kbLocal')}`,
            icon: f.type.startsWith('image/') ? 'bi-image' : 'bi-file-earmark-text',
          });
        }
        updatePatientRecord({ documents: [...newDocs, ...documents] });
        rerender();
      });
    }

    container.querySelectorAll('[data-del-kind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = btn.getAttribute('data-del-kind');
        const id = btn.getAttribute('data-del-id');
        const list = kind === 'history' ? history : kind === 'prescriptions' ? prescriptions : documents;
        const item = list.find((it) => String(it.id || it.name) === String(id));
        if (!item) return;
        actions.confirmDelete(item.title || item.name, 'dash.records.deleteItemType', () => {
          updatePatientRecord({ [kind]: list.filter((it) => String(it.id || it.name) !== String(id)) });
          ui.recordSuccess = t('dash.records.entryDeleted');
          rerender();
        });
      });
    });
  }

  window.DashboardPatients = {
    render(container, state, actions, rerender) {
      if (ui.detailPatientId !== null) {
        const found = state.patients.find((p) => String(p.id) === String(ui.detailPatientId));
        if (found) {
          renderPatientDetail(container, found, state, actions, rerender);
          return;
        }
        ui.detailPatientId = null;
      }

      const searchLower = ui.search.trim().toLowerCase();
      const filtered = state.patients.filter((p) => {
        const text = `${p.name} ${p.phone} ${p.email} ${p.address || ''} ${p.birthDate || ''} ${p.birthYear || ''}`.toLowerCase();
        return (!searchLower || text.includes(searchLower))
          && (ui.statusFilter === 'all' || p.status === ui.statusFilter)
          && (ui.genderFilter === 'all' || p.gender === ui.genderFilter);
      });
      const sorted = [...filtered].sort((a, b) => {
        const r = comparerValeurs(a.name, b.name);
        return ui.sortOrder === 'asc' ? r : -r;
      });
      const maxPage = Math.max(1, Math.ceil(sorted.length / ui.itemsPerPage));
      if (ui.currentPage > maxPage) ui.currentPage = maxPage;
      const startIndex = (ui.currentPage - 1) * ui.itemsPerPage;
      const visible = sorted.slice(startIndex, startIndex + ui.itemsPerPage);

      container.innerHTML = `
        <section class="patients-management">
          <header class="patients-heading">
            <div>
              <p class="dashboard-eyebrow">${escapeHtml(t('dash.patients.yourClinicEyebrow'))}</p>
              <h1>${escapeHtml(t('dash.patients.title'))}</h1>
              <p>${escapeHtml(t('dash.patients.subtitle'))}</p>
            </div>
            <button type="button" class="dashboard-primary-button" id="patients-add-btn">
              <i class="bi bi-person-plus" aria-hidden="true"></i> ${escapeHtml(t('dash.patients.addPatient'))}
            </button>
          </header>

          ${
            ui.successMessage
              ? `
            <div class="delete-success-banner" role="status">
              <span><i class="bi bi-check-circle-fill" aria-hidden="true"></i> ${escapeHtml(ui.successMessage)}</span>
              <button type="button" class="delete-success-close" id="patients-close-msg" aria-label="${escapeHtml(t('dash.patients.closeMessage'))}">
                <i class="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            </div>
          `
              : ''
          }

          <section class="dashboard-panel patients-management-panel">
            <div class="patients-list-toolbar">
              <div>
                <h2>${escapeHtml(t('dash.patients.listTitle'))}</h2>
                <span>${state.patients.length} ${escapeHtml(t('dash.patients.patientsCount'))}</span>
              </div>
              <label class="inventory-search">
                <i class="bi bi-search" aria-hidden="true"></i>
                <input id="patients-search" value="${escapeHtml(ui.search)}" placeholder="${escapeHtml(t('dash.patients.searchPlaceholder'))}" aria-label="${escapeHtml(t('dash.patients.searchAria'))}" />
              </label>
            </div>

            <div class="entity-list-filters">
              <label>${escapeHtml(t('common.status'))}
                <select id="patients-status-filter">
                  <option value="all" ${ui.statusFilter === 'all' ? 'selected' : ''}>${escapeHtml(t('dash.patients.allStatuses'))}</option>
                  <option value="Nouveau" ${ui.statusFilter === 'Nouveau' ? 'selected' : ''}>${escapeHtml(t('dash.patients.statusNew'))}</option>
                  <option value="Actif" ${ui.statusFilter === 'Actif' ? 'selected' : ''}>${escapeHtml(t('dash.patients.statusActive'))}</option>
                </select>
              </label>
              <label>${escapeHtml(t('dash.patients.gender'))}
                <select id="patients-gender-filter">
                  <option value="all" ${ui.genderFilter === 'all' ? 'selected' : ''}>${escapeHtml(t('dash.patients.allStatuses'))}</option>
                  <option value="Femme" ${ui.genderFilter === 'Femme' ? 'selected' : ''}>${escapeHtml(t('dash.patients.genderFemale'))}</option>
                  <option value="Homme" ${ui.genderFilter === 'Homme' ? 'selected' : ''}>${escapeHtml(t('dash.patients.genderMale'))}</option>
                  <option value="Non précisé" ${ui.genderFilter === 'Non précisé' ? 'selected' : ''}>${escapeHtml(t('dash.patients.genderUnspecified'))}</option>
                </select>
              </label>
              <label>${escapeHtml(t('dash.patients.sortBy'))}
                <select id="patients-sort-order">
                  <option value="asc" ${ui.sortOrder === 'asc' ? 'selected' : ''}>${escapeHtml(t('common.name'))} (A → Z)</option>
                  <option value="desc" ${ui.sortOrder === 'desc' ? 'selected' : ''}>${escapeHtml(t('common.name'))} (Z → A)</option>
                </select>
              </label>
              <button type="button" class="calendar-today" id="patients-export-csv">
                <i class="bi bi-download" aria-hidden="true"></i> ${escapeHtml(t('dash.patients.exportCsv'))}
              </button>
            </div>

            <div class="dashboard-table-wrap">
              <table class="dashboard-table patients-table">
                <thead>
                  <tr>
                    <th>${escapeHtml(t('dash.patients.patientColumn'))}</th>
                    <th>${escapeHtml(t('dash.patients.age'))}</th>
                    <th>${escapeHtml(t('common.phone'))}</th>
                    <th>${escapeHtml(t('common.email'))}</th>
                    <th>${escapeHtml(t('common.status'))}</th>
                    <th>${escapeHtml(t('common.actions'))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${visible
                    .map((p) => {
                      const extra = [];
                      if (p.gender && p.gender !== 'Non précisé') extra.push(traduireValeur(p.gender));
                      if (p.address && p.address !== '—') extra.push(p.address);
                      let birthInfo = '';
                      if (p.birthDate) birthInfo = `${t('dash.patients.bornOn')} ${p.birthDate}`;
                      else if (p.birthYear) birthInfo = `${t('dash.patients.bornIn')} ${p.birthYear}`;
                      return `
                        <tr>
                          <td>
                            <div class="patient-table-name">
                              <span class="patient-avatar patients-table-avatar">${escapeHtml(p.initials)}</span>
                              <div>
                                <strong>${escapeHtml(p.name)}</strong>
                                ${extra.length ? `<span class="patient-table-meta">${escapeHtml(extra.join(' · '))}</span>` : ''}
                              </div>
                            </div>
                          </td>
                          <td>
                            <div class="patient-age-cell">
                              <strong>${escapeHtml(afficherAge(p.birthDate, p.birthYear))}</strong>
                              ${birthInfo ? `<span>${escapeHtml(birthInfo)}</span>` : ''}
                            </div>
                          </td>
                          <td>${escapeHtml(p.phone)}</td>
                          <td>${escapeHtml(p.email)}</td>
                          <td><span class="table-badge ${p.status === 'Nouveau' ? 'badge-info' : 'badge-success'}">${escapeHtml(traduireStatut(p.status))}</span></td>
                          <td class="patient-table-actions">
                            <button type="button" class="text-button" data-p-detail="${escapeHtml(p.id)}">${escapeHtml(t('dash.patients.details'))}</button>
                            <button type="button" class="btn-edit-row" data-p-edit="${escapeHtml(p.id)}"><i class="bi bi-pencil" aria-hidden="true"></i>${escapeHtml(t('common.edit'))}</button>
                            <button type="button" class="btn-delete-row" data-p-del="${escapeHtml(p.id)}"><i class="bi bi-trash" aria-hidden="true"></i>${escapeHtml(t('common.delete'))}</button>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                  ${
                    filtered.length === 0
                      ? `<tr><td class="inventory-empty" colspan="6">${escapeHtml(state.patients.length ? t('dash.patients.noSearchResults') : t('dash.patients.noRegisteredPatients'))}</td></tr>`
                      : ''
                  }
                </tbody>
              </table>
            </div>

            ${renderPagination(ui.currentPage, filtered.length, ui.itemsPerPage)}
          </section>
        </section>
      `;

      document.getElementById('patients-add-btn').addEventListener('click', () => openPatientForm(null, state, actions, rerender));
      const closeMsg = document.getElementById('patients-close-msg');
      if (closeMsg) closeMsg.addEventListener('click', () => { ui.successMessage = ''; rerender(); });

      const searchEl = document.getElementById('patients-search');
      const debouncedSearch = window.DentaUtils.debounce((val) => {
        ui.search = val;
        ui.currentPage = 1;
        rerender();
        const next = document.getElementById('patients-search');
        if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
      }, 200);
      searchEl.addEventListener('input', (e) => debouncedSearch(e.target.value));

      document.getElementById('patients-status-filter').addEventListener('change', (e) => {
        ui.statusFilter = e.target.value;
        ui.currentPage = 1;
        rerender();
      });
      document.getElementById('patients-gender-filter').addEventListener('change', (e) => {
        ui.genderFilter = e.target.value;
        ui.currentPage = 1;
        rerender();
      });
      document.getElementById('patients-sort-order').addEventListener('change', (e) => {
        ui.sortOrder = e.target.value;
        rerender();
      });
      document.getElementById('patients-export-csv').addEventListener('click', () => {
        exporterCSV(
          'patients.csv',
          [t('common.name'), t('dash.patients.birthDate'), t('dash.patients.gender'), t('common.phone'), t('common.email'), t('common.status'), t('common.address')],
          sorted.map((p) => [p.name, p.birthDate || p.birthYear, p.gender, p.phone, p.email, p.status, p.address])
        );
      });

      const pageSize = document.getElementById('patients-page-size');
      if (pageSize) pageSize.addEventListener('change', (e) => { ui.itemsPerPage = Number(e.target.value); ui.currentPage = 1; rerender(); });
      const prev = document.getElementById('patients-prev');
      if (prev) prev.addEventListener('click', () => { ui.currentPage -= 1; rerender(); });
      const next = document.getElementById('patients-next');
      if (next) next.addEventListener('click', () => { ui.currentPage += 1; rerender(); });

      container.querySelectorAll('[data-p-detail]').forEach((btn) => {
        btn.addEventListener('click', () => { ui.detailPatientId = btn.getAttribute('data-p-detail'); ui.recordSuccess = ''; rerender(); });
      });
      container.querySelectorAll('[data-p-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = state.patients.find((it) => String(it.id) === btn.getAttribute('data-p-edit'));
          if (p) openPatientForm(p, state, actions, rerender);
        });
      });
      container.querySelectorAll('[data-p-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = state.patients.find((it) => String(it.id) === btn.getAttribute('data-p-del'));
          if (!p) return;
          actions.confirmDelete(p.name, 'dash.patients.deleteItemType', () => {
            actions.setPatients(state.patients.filter((it) => it.id !== p.id));
            ui.successMessage = `${t('dash.patients.deletedSuccessPrefix')} « ${p.name} » ${t('dash.patients.deletedSuccessSuffix')}`;
            rerender();
          });
        });
      });
    },
  };
})();
