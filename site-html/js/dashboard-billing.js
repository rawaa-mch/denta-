'use strict';

// Section Facturation et paiements : CRUD, enregistrement des paiements, filtres, pagination, CSV
(function () {
  const { t, getLocale } = window.DentaI18n;
  const { escapeHtml, formaterMontant, comparerValeurs, exporterCSV } = window.DentaUtils;

  const ui = {
    search: '',
    patientFilter: 'all',
    statusFilter: 'all',
    sortOrder: 'asc',
    currentPage: 1,
    itemsPerPage: 10,
    successMessage: '',
    detailId: null,
  };

  function statutLibelle(statut) {
    if (statut === 'Payée') return t('dash.billing.paid');
    if (statut === 'Partiellement payée') return t('dash.billing.partiallyPaid');
    return t('dash.billing.pending');
  }

  function openCreateInvoiceModal(state, actions, rerender) {
    const modalRoot = document.getElementById('dashboard-modal-root');
    modalRoot.innerHTML = `
      <div class="appointment-modal-backdrop" id="inv-modal-backdrop">
        <section class="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-form-title">
          <div class="appointment-modal-heading">
            <div><p class="dashboard-eyebrow">${escapeHtml(t('dash.billing.eyebrow'))}</p><h2 id="invoice-form-title">${escapeHtml(t('dash.billing.createInvoice'))}</h2></div>
            <button type="button" class="modal-close" id="inv-modal-close" aria-label="${escapeHtml(t('common.close'))}"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
          </div>
          <p class="appointment-form-date">${escapeHtml(t('dash.billing.formIntro'))}</p>
          <form id="inv-create-form">
            <label>
              ${escapeHtml(t('dash.billing.patient'))}
              <select id="bf-patient" required>
                <option value="" disabled selected>${escapeHtml(t('dash.billing.choosePatient'))}</option>
                ${state.patients.map((p) => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}${p.phone ? ` · ${escapeHtml(p.phone)}` : ''}</option>`).join('')}
              </select>
            </label>
            <label>${escapeHtml(t('dash.billing.totalAmount'))} (DH)<input id="bf-amount" type="number" min="1" step="0.01" required /></label>
            <label>${escapeHtml(t('dash.billing.alreadyPaidAmount'))} (DH)<input id="bf-paid" type="number" min="0" step="0.01" value="0" required /></label>
            <p class="billing-form-error" id="bf-error" role="alert" style="display:none;"></p>
            <div class="appointment-form-actions">
              <button type="button" class="calendar-today" id="bf-cancel">${escapeHtml(t('common.cancel'))}</button>
              <button type="submit" class="dashboard-primary-button">${escapeHtml(t('dash.billing.saveInvoice'))}</button>
            </div>
          </form>
        </section>
      </div>
    `;
    const close = () => { modalRoot.innerHTML = ''; };
    document.getElementById('inv-modal-close').addEventListener('click', close);
    document.getElementById('bf-cancel').addEventListener('click', close);
    document.getElementById('inv-modal-backdrop').addEventListener('mousedown', (e) => { if (e.target === e.currentTarget) close(); });

    document.getElementById('inv-create-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const patient = document.getElementById('bf-patient').value;
      const amount = Number(document.getElementById('bf-amount').value);
      const paidAmount = Number(document.getElementById('bf-paid').value || 0);
      const errEl = document.getElementById('bf-error');
      if (!patient || amount <= 0 || paidAmount < 0 || paidAmount > amount) {
        errEl.textContent = t('dash.billing.formError');
        errEl.style.display = 'block';
        return;
      }
      const id = Date.now();
      const reference = `FAC-${new Date().getFullYear()}-${String(state.invoices.length + 1).padStart(3, '0')}`;
      const newInv = {
        id,
        reference,
        patient,
        amount,
        paidAmount,
        payments: paidAmount > 0 ? [{ id, amount: paidAmount, date: new Date().toISOString() }] : [],
      };
      actions.setInvoices([newInv, ...state.invoices]);
      ui.currentPage = 1;
      ui.successMessage = `${t('dash.billing.createdPrefix')} « ${reference} »${t('dash.billing.createdSuffix')}`;
      close();
      rerender();
    });
  }

  function openPaymentModal(invoice, state, actions, rerender) {
    const due = invoice.amount - invoice.paidAmount;
    const modalRoot = document.getElementById('dashboard-modal-root');
    modalRoot.innerHTML = `
      <div class="appointment-modal-backdrop" id="pay-modal-backdrop">
        <section class="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="payment-form-title">
          <div class="appointment-modal-heading">
            <div><p class="dashboard-eyebrow">${escapeHtml(t('dash.billing.invoiceEyebrow'))} ${escapeHtml(invoice.reference)}</p><h2 id="payment-form-title">${escapeHtml(t('dash.billing.recordPayment'))}</h2></div>
            <button type="button" class="modal-close" id="pay-modal-close" aria-label="${escapeHtml(t('common.close'))}"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
          </div>
          <p class="appointment-form-date">${escapeHtml(t('dash.billing.remainingAmount'))} : ${escapeHtml(formaterMontant(due))}</p>
          <form id="pay-form">
            <label>${escapeHtml(t('dash.billing.paymentAmount'))} (DH)<input id="pay-amount" type="number" min="1" max="${due}" step="0.01" required /></label>
            <p class="billing-form-error" id="pay-error" role="alert" style="display:none;"></p>
            <div class="appointment-form-actions">
              <button type="button" class="calendar-today" id="pay-cancel">${escapeHtml(t('common.cancel'))}</button>
              <button type="submit" class="dashboard-primary-button">${escapeHtml(t('dash.billing.savePayment'))}</button>
            </div>
          </form>
        </section>
      </div>
    `;
    const close = () => { modalRoot.innerHTML = ''; };
    document.getElementById('pay-modal-close').addEventListener('click', close);
    document.getElementById('pay-cancel').addEventListener('click', close);
    document.getElementById('pay-modal-backdrop').addEventListener('mousedown', (e) => { if (e.target === e.currentTarget) close(); });

    document.getElementById('pay-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const payment = Number(document.getElementById('pay-amount').value);
      const errEl = document.getElementById('pay-error');
      if (payment <= 0 || payment > due) {
        errEl.textContent = t('dash.billing.paymentError');
        errEl.style.display = 'block';
        return;
      }
      const record = { id: Date.now(), amount: payment, date: new Date().toISOString() };
      actions.setInvoices(
        state.invoices.map((inv) =>
          inv.id === invoice.id
            ? { ...inv, paidAmount: Math.min(inv.amount, inv.paidAmount + payment), payments: [...(inv.payments || []), record] }
            : inv
        )
      );
      ui.successMessage = `${t('dash.billing.paymentRecordedPrefix')} ${formaterMontant(payment)} ${t('dash.billing.paymentRecordedMiddle')} « ${invoice.reference} »${t('dash.billing.paymentRecordedSuffix')}`;
      close();
      rerender();
    });
    document.getElementById('pay-amount').focus();
  }

  function openEditInvoiceModal(invoice, state, actions, rerender) {
    const hasPatient = state.patients.some((p) => p.name === invoice.patient);
    const modalRoot = document.getElementById('dashboard-modal-root');
    modalRoot.innerHTML = `
      <div class="appointment-modal-backdrop" id="edit-inv-backdrop">
        <section class="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="edit-invoice-title">
          <div class="appointment-modal-heading">
            <div><p class="dashboard-eyebrow">${escapeHtml(t('dash.billing.eyebrow'))} · ${escapeHtml(invoice.reference)}</p><h2 id="edit-invoice-title">${escapeHtml(t('dash.billing.editInvoice'))}</h2></div>
            <button type="button" class="modal-close" id="edit-inv-close" aria-label="${escapeHtml(t('common.close'))}"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
          </div>
          <p class="appointment-form-date">${escapeHtml(t('dash.billing.editIntro'))}</p>
          <form id="edit-inv-form">
            <label>
              ${escapeHtml(t('dash.billing.patient'))}
              <select id="einv-patient" required>
                ${!hasPatient ? `<option value="${escapeHtml(invoice.patient)}" selected>${escapeHtml(invoice.patient)}</option>` : ''}
                ${state.patients.map((p) => `<option value="${escapeHtml(p.name)}" ${p.name === invoice.patient ? 'selected' : ''}>${escapeHtml(p.name)}${p.phone ? ` · ${escapeHtml(p.phone)}` : ''}</option>`).join('')}
              </select>
            </label>
            <label>${escapeHtml(t('dash.billing.totalAmount'))} (DH)<input id="einv-amount" type="number" min="${Math.max(1, invoice.paidAmount)}" step="0.01" value="${escapeHtml(invoice.amount)}" required /></label>
            <p class="billing-form-error" id="einv-error" role="alert" style="display:none;"></p>
            <div class="appointment-form-actions">
              <button type="button" class="calendar-today" id="einv-cancel">${escapeHtml(t('common.cancel'))}</button>
              <button type="submit" class="dashboard-primary-button">${escapeHtml(t('dash.billing.saveChanges'))}</button>
            </div>
          </form>
        </section>
      </div>
    `;
    const close = () => { modalRoot.innerHTML = ''; };
    document.getElementById('edit-inv-close').addEventListener('click', close);
    document.getElementById('einv-cancel').addEventListener('click', close);
    document.getElementById('edit-inv-backdrop').addEventListener('mousedown', (e) => { if (e.target === e.currentTarget) close(); });

    document.getElementById('edit-inv-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const patient = document.getElementById('einv-patient').value;
      const amount = Number(document.getElementById('einv-amount').value);
      const errEl = document.getElementById('einv-error');
      if (!patient || amount <= 0 || amount < invoice.paidAmount) {
        errEl.textContent = t('dash.billing.editError');
        errEl.style.display = 'block';
        return;
      }
      actions.setInvoices(state.invoices.map((inv) => (inv.id === invoice.id ? { ...inv, patient, amount } : inv)));
      ui.successMessage = `${t('dash.billing.updatedPrefix')} « ${invoice.reference} »${t('dash.billing.updatedSuffix')}`;
      close();
      rerender();
    });
  }

  window.DashboardBilling = {
    render(container, state, actions, rerender) {
      const dateLocale = getLocale();

      if (ui.detailId !== null) {
        const inv = state.invoices.find((entry) => String(entry.id) === String(ui.detailId));
        if (inv) {
          const paiements = inv.payments || [];
          const status = inv.paidAmount === inv.amount ? 'Payée' : inv.paidAmount > 0 ? 'Partiellement payée' : 'En attente';
          const historyText = paiements.length
            ? paiements.map((p) => `${new Date(p.date).toLocaleDateString(dateLocale)} · ${formaterMontant(p.amount)}`).join(' ; ')
            : t('dash.billing.noPayments');
          container.innerHTML = `
            <section class="billing-page">
              <section class="entity-detail-page">
                <div class="entity-detail-actions">
                  <button type="button" class="calendar-today" id="bd-back"><i class="bi bi-arrow-left"></i> ${escapeHtml(t('common.back'))}</button>
                  <div>
                    <button type="button" class="btn-edit-row" id="bd-edit"><i class="bi bi-pencil"></i> ${escapeHtml(t('common.edit'))}</button>
                    <button type="button" class="btn-delete-row" id="bd-del"><i class="bi bi-trash"></i> ${escapeHtml(t('common.delete'))}</button>
                    <button type="button" class="dashboard-primary-button" id="bd-print"><i class="bi bi-file-earmark-pdf"></i> ${escapeHtml(t('common.pdf'))}</button>
                  </div>
                </div>
                <article class="dashboard-panel entity-detail-card">
                  <p class="dashboard-eyebrow">${escapeHtml(t('common.detailSheet'))}</p>
                  <h1>${escapeHtml(t('dash.billing.invoice'))} ${escapeHtml(inv.reference)}</h1>
                  <p class="entity-detail-subtitle">${escapeHtml(t('dash.billing.patient'))} : ${escapeHtml(inv.patient)}</p>
                  <dl>
                    <div><dt>${escapeHtml(t('dash.billing.totalAmount'))}</dt><dd>${escapeHtml(formaterMontant(inv.amount))}</dd></div>
                    <div><dt>${escapeHtml(t('dash.billing.paidAmount'))}</dt><dd>${escapeHtml(formaterMontant(inv.paidAmount))}</dd></div>
                    <div><dt>${escapeHtml(t('dash.billing.remainingAmount'))}</dt><dd>${escapeHtml(formaterMontant(inv.amount - inv.paidAmount))}</dd></div>
                    <div><dt>${escapeHtml(t('common.status'))}</dt><dd>${escapeHtml(statutLibelle(status))}</dd></div>
                    <div><dt>${escapeHtml(t('dash.billing.paymentHistory'))}</dt><dd>${escapeHtml(historyText)}</dd></div>
                  </dl>
                </article>
              </section>
            </section>
          `;
          document.getElementById('bd-back').addEventListener('click', () => { ui.detailId = null; rerender(); });
          document.getElementById('bd-edit').addEventListener('click', () => { ui.detailId = null; openEditInvoiceModal(inv, state, actions, rerender); });
          document.getElementById('bd-print').addEventListener('click', () => window.print());
          document.getElementById('bd-del').addEventListener('click', () => {
            actions.confirmDelete(inv.reference, 'dash.billing.deleteItemType', () => {
              actions.setInvoices(state.invoices.filter((i) => i.id !== inv.id));
              ui.detailId = null;
              ui.successMessage = `${t('dash.billing.deletedPrefix')} « ${inv.reference} »${t('dash.billing.deletedSuffix')}`;
              rerender();
            });
          });
          return;
        }
        ui.detailId = null;
      }

      const { collectedAmount, remainingAmount } = state.invoices.reduce(
        (totals, inv) => {
          totals.collectedAmount += inv.paidAmount;
          totals.remainingAmount += inv.amount - inv.paidAmount;
          return totals;
        },
        { collectedAmount: 0, remainingAmount: 0 }
      );

      const filtered = state.invoices
        .filter((inv) => {
          const matchesSearch = inv.patient.toLowerCase().includes(ui.search.trim().toLowerCase()) || inv.reference.toLowerCase().includes(ui.search.trim().toLowerCase());
          const invStatus = inv.paidAmount === inv.amount ? 'Payée' : inv.paidAmount > 0 ? 'Partiellement payée' : 'En attente';
          return matchesSearch
            && (ui.patientFilter === 'all' || inv.patient === ui.patientFilter)
            && (ui.statusFilter === 'all' || invStatus === ui.statusFilter);
        })
        .sort((a, b) => {
          const r = comparerValeurs(a.patient, b.patient);
          return ui.sortOrder === 'asc' ? r : -r;
        });

      const maxPage = Math.max(1, Math.ceil(filtered.length / ui.itemsPerPage));
      if (ui.currentPage > maxPage) ui.currentPage = maxPage;
      const visible = filtered.slice((ui.currentPage - 1) * ui.itemsPerPage, ui.currentPage * ui.itemsPerPage);
      const uniquePatients = [...new Set(state.invoices.map((inv) => inv.patient))].sort((a, b) => a.localeCompare(b, 'fr'));

      container.innerHTML = `
        <section class="billing-page">
          <header class="inventory-heading">
            <div>
              <p class="dashboard-eyebrow">${escapeHtml(t('dash.billing.eyebrow'))}</p>
              <h1>${escapeHtml(t('dash.billing.title'))}</h1>
              <p>${escapeHtml(t('dash.billing.subtitle'))}</p>
            </div>
            <button type="button" class="dashboard-primary-button" id="bill-add-btn" ${state.patients.length === 0 ? 'disabled' : ''}>
              <i class="bi bi-file-earmark-plus" aria-hidden="true"></i> ${escapeHtml(t('dash.billing.createInvoice'))}
            </button>
          </header>

          ${state.patients.length === 0 ? `<p class="billing-patient-notice">${escapeHtml(t('dash.billing.noPatientNoticeStart'))} « ${escapeHtml(t('dash.nav.patients'))} » ${escapeHtml(t('dash.billing.noPatientNoticeEnd'))}</p>` : ''}

          ${
            ui.successMessage
              ? `
            <div class="delete-success-banner" role="status">
              <span><i class="bi bi-check-circle-fill" aria-hidden="true"></i> ${escapeHtml(ui.successMessage)}</span>
              <button type="button" class="delete-success-close" id="bill-close-msg" aria-label="${escapeHtml(t('dash.billing.closeMessage'))}"><i class="bi bi-x-lg"></i></button>
            </div>
          `
              : ''
          }

          <section class="inventory-summary billing-summary" aria-label="${escapeHtml(t('dash.billing.summaryAria'))}">
            <article class="inventory-summary-card">
              <span class="inventory-summary-icon asset-icon"><i class="bi bi-receipt"></i></span>
              <div><span>${escapeHtml(t('dash.billing.recordedInvoices'))}</span><strong>${state.invoices.length}</strong></div>
            </article>
            <article class="inventory-summary-card">
              <span class="inventory-summary-icon product-icon"><i class="bi bi-cash-coin"></i></span>
              <div><span>${escapeHtml(t('dash.billing.collectedAmount'))}</span><strong>${escapeHtml(formaterMontant(collectedAmount))}</strong></div>
            </article>
            <article class="inventory-summary-card">
              <span class="inventory-summary-icon alert-icon"><i class="bi bi-hourglass-split"></i></span>
              <div><span>${escapeHtml(t('dash.billing.remainingAmount'))}</span><strong>${escapeHtml(formaterMontant(remainingAmount))}</strong></div>
            </article>
          </section>

          <section class="inventory-panel">
            <div class="entity-list-filters">
              <label>${escapeHtml(t('common.search'))}
                <input id="bill-search" value="${escapeHtml(ui.search)}" placeholder="${escapeHtml(t('dash.billing.searchPlaceholder'))}" />
              </label>
              <label>${escapeHtml(t('dash.billing.patient'))}
                <select id="bill-patient-filter">
                  <option value="all">${escapeHtml(t('dash.billing.allPatients'))}</option>
                  ${uniquePatients.map((name) => `<option value="${escapeHtml(name)}" ${ui.patientFilter === name ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('')}
                </select>
              </label>
              <label>${escapeHtml(t('common.status'))}
                <select id="bill-status-filter">
                  <option value="all" ${ui.statusFilter === 'all' ? 'selected' : ''}>${escapeHtml(t('dash.patients.allStatuses'))}</option>
                  <option value="Payée" ${ui.statusFilter === 'Payée' ? 'selected' : ''}>${escapeHtml(t('dash.billing.paid'))}</option>
                  <option value="Partiellement payée" ${ui.statusFilter === 'Partiellement payée' ? 'selected' : ''}>${escapeHtml(t('dash.billing.partiallyPaid'))}</option>
                  <option value="En attente" ${ui.statusFilter === 'En attente' ? 'selected' : ''}>${escapeHtml(t('dash.billing.pending'))}</option>
                </select>
              </label>
              <label>${escapeHtml(t('dash.patients.sortBy'))}
                <select id="bill-sort-order">
                  <option value="asc" ${ui.sortOrder === 'asc' ? 'selected' : ''}>${escapeHtml(t('dash.billing.patient'))} (A → Z)</option>
                  <option value="desc" ${ui.sortOrder === 'desc' ? 'selected' : ''}>${escapeHtml(t('dash.billing.patient'))} (Z → A)</option>
                </select>
              </label>
              <button type="button" class="calendar-today" id="bill-export-csv"><i class="bi bi-download"></i> ${escapeHtml(t('dash.billing.exportCsv'))}</button>
            </div>

            <div class="dashboard-table-wrap">
              <table class="dashboard-table billing-table">
                <thead>
                  <tr>
                    <th>${escapeHtml(t('dash.billing.reference'))}</th>
                    <th>${escapeHtml(t('dash.billing.patient'))}</th>
                    <th>${escapeHtml(t('dash.billing.amount'))}</th>
                    <th>${escapeHtml(t('dash.billing.paid'))}</th>
                    <th>${escapeHtml(t('dash.billing.remaining'))}</th>
                    <th>${escapeHtml(t('common.status'))}</th>
                    <th>${escapeHtml(t('common.actions'))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${visible
                    .map((inv) => {
                      const due = inv.amount - inv.paidAmount;
                      let status = 'En attente';
                      let statusClass = 'badge-warning';
                      if (due === 0) { status = 'Payée'; statusClass = 'badge-success'; }
                      else if (inv.paidAmount > 0) { status = 'Partiellement payée'; statusClass = 'badge-info'; }
                      return `
                        <tr>
                          <td>${escapeHtml(inv.reference)}</td>
                          <td>${escapeHtml(inv.patient)}</td>
                          <td>${escapeHtml(formaterMontant(inv.amount))}</td>
                          <td>${escapeHtml(formaterMontant(inv.paidAmount))}</td>
                          <td>${escapeHtml(formaterMontant(due))}</td>
                          <td><span class="table-badge ${statusClass}">${escapeHtml(statutLibelle(status))}</span></td>
                          <td class="billing-table-actions">
                            <button type="button" class="text-button" data-b-detail="${escapeHtml(inv.id)}">${escapeHtml(t('dash.billing.details'))}</button>
                            <button type="button" class="btn-edit-row" data-b-edit="${escapeHtml(inv.id)}"><i class="bi bi-pencil"></i>${escapeHtml(t('common.edit'))}</button>
                            ${due > 0 ? `<button type="button" class="billing-payment-button" data-b-pay="${escapeHtml(inv.id)}">${escapeHtml(t('dash.billing.recordPayment'))}</button>` : ''}
                            <button type="button" class="btn-delete-row" data-b-del="${escapeHtml(inv.id)}"><i class="bi bi-trash"></i>${escapeHtml(t('common.delete'))}</button>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                  ${
                    filtered.length === 0
                      ? `<tr><td class="inventory-empty" colspan="7">${escapeHtml(state.invoices.length === 0 ? `${t('dash.billing.emptyStart')} « ${t('dash.billing.createInvoice')} » ${t('dash.billing.emptyEnd')}` : t('dash.billing.emptyFiltered'))}</td></tr>`
                      : ''
                  }
                </tbody>
              </table>
            </div>

            ${
              filtered.length
                ? `
              <div class="pagination-bar">
                <label class="pagination-size">${escapeHtml(t('common.show'))}
                  <select id="bill-page-size">
                    <option value="10" ${ui.itemsPerPage === 10 ? 'selected' : ''}>10</option>
                    <option value="25" ${ui.itemsPerPage === 25 ? 'selected' : ''}>25</option>
                    <option value="50" ${ui.itemsPerPage === 50 ? 'selected' : ''}>50</option>
                  </select>
                  ${escapeHtml(t('common.itemsPerPage'))}
                </label>
                <span>${escapeHtml(t('dash.pagination.showing'))} ${(ui.currentPage - 1) * ui.itemsPerPage + 1} ${escapeHtml(t('dash.pagination.to'))} ${Math.min(ui.currentPage * ui.itemsPerPage, filtered.length)} ${escapeHtml(t('dash.pagination.of'))} ${filtered.length}</span>
                <div class="pagination-controls">
                  <button type="button" class="pagination-btn" id="bill-prev-page" ${ui.currentPage <= 1 ? 'disabled' : ''}><i class="bi bi-chevron-left"></i> ${escapeHtml(t('common.prev'))}</button>
                  <span class="pagination-page-info">${escapeHtml(t('common.page'))} ${ui.currentPage} / ${maxPage}</span>
                  <button type="button" class="pagination-btn" id="bill-next-page" ${ui.currentPage >= maxPage ? 'disabled' : ''}>${escapeHtml(t('common.next'))} <i class="bi bi-chevron-right"></i></button>
                </div>
              </div>
            `
                : ''
            }
          </section>
        </section>
      `;

      document.getElementById('bill-add-btn').addEventListener('click', () => openCreateInvoiceModal(state, actions, rerender));
      const closeMsg = document.getElementById('bill-close-msg');
      if (closeMsg) closeMsg.addEventListener('click', () => { ui.successMessage = ''; rerender(); });

      const debouncedBillSearch = window.DentaUtils.debounce((val) => {
        ui.search = val;
        ui.currentPage = 1;
        rerender();
        const next = document.getElementById('bill-search');
        if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
      }, 200);
      document.getElementById('bill-search').addEventListener('input', (e) => debouncedBillSearch(e.target.value));
      document.getElementById('bill-patient-filter').addEventListener('change', (e) => {
        ui.patientFilter = e.target.value;
        ui.currentPage = 1;
        rerender();
      });
      document.getElementById('bill-status-filter').addEventListener('change', (e) => {
        ui.statusFilter = e.target.value;
        ui.currentPage = 1;
        rerender();
      });
      document.getElementById('bill-sort-order').addEventListener('change', (e) => {
        ui.sortOrder = e.target.value;
        rerender();
      });
      document.getElementById('bill-export-csv').addEventListener('click', () => {
        exporterCSV(
          'factures.csv',
          [t('dash.billing.reference'), t('dash.billing.patient'), t('dash.billing.amount'), t('dash.billing.paid'), t('dash.billing.remaining'), t('common.status'), t('dash.billing.payments')],
          filtered.map((inv) => [
            inv.reference,
            inv.patient,
            inv.amount,
            inv.paidAmount,
            inv.amount - inv.paidAmount,
            statutLibelle(inv.paidAmount === inv.amount ? 'Payée' : inv.paidAmount > 0 ? 'Partiellement payée' : 'En attente'),
            (inv.payments || []).map((p) => `${p.date}: ${p.amount}`).join(' ; '),
          ])
        );
      });

      const ps = document.getElementById('bill-page-size');
      if (ps) ps.addEventListener('change', (e) => { ui.itemsPerPage = Number(e.target.value); ui.currentPage = 1; rerender(); });
      const prev = document.getElementById('bill-prev-page');
      if (prev) prev.addEventListener('click', () => { ui.currentPage -= 1; rerender(); });
      const next = document.getElementById('bill-next-page');
      if (next) next.addEventListener('click', () => { ui.currentPage += 1; rerender(); });

      container.querySelectorAll('[data-b-detail]').forEach((btn) => {
        btn.addEventListener('click', () => { ui.detailId = btn.getAttribute('data-b-detail'); rerender(); });
      });
      container.querySelectorAll('[data-b-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const inv = state.invoices.find((i) => String(i.id) === btn.getAttribute('data-b-edit'));
          if (inv) openEditInvoiceModal(inv, state, actions, rerender);
        });
      });
      container.querySelectorAll('[data-b-pay]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const inv = state.invoices.find((i) => String(i.id) === btn.getAttribute('data-b-pay'));
          if (inv) openPaymentModal(inv, state, actions, rerender);
        });
      });
      container.querySelectorAll('[data-b-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const inv = state.invoices.find((i) => String(i.id) === btn.getAttribute('data-b-del'));
          if (!inv) return;
          actions.confirmDelete(inv.reference, 'dash.billing.deleteItemType', () => {
            actions.setInvoices(state.invoices.filter((i) => i.id !== inv.id));
            ui.successMessage = `${t('dash.billing.deletedPrefix')} « ${inv.reference} »${t('dash.billing.deletedSuffix')}`;
            rerender();
          });
        });
      });
    },
  };
})();
