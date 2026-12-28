'use strict';

// Section Gestion du stock : KPIs, barre de répartition, alertes, CRUD, +/- quantité, CSV
(function () {
  const { t } = window.DentaI18n;
  const { escapeHtml, formaterMontant, comparerValeurs, exporterCSV } = window.DentaUtils;

  const ui = {
    activeFilter: 'all',
    search: '',
    typeFilter: 'all',
    sortKey: 'name',
    sortOrder: 'asc',
    currentPage: 1,
    itemsPerPage: 10,
    successMessage: '',
    detailId: null,
  };

  function typeLibelle(type) {
    return type === 'Médicaments' ? t('dash.inventory.medications') : t('dash.inventory.dentalSupplies');
  }

  function unitLibelle(unit) {
    if (unit === 'unités') return t('dash.inventory.units');
    if (unit === 'boîtes') return t('dash.inventory.boxes');
    if (unit === 'flacons') return t('dash.inventory.bottles');
    if (unit === 'tubes') return t('dash.inventory.tubes');
    return unit;
  }

  function statutStock(item) {
    if (item.quantity === 0) return 'out';
    if (item.quantity <= item.minimum) return 'low';
    return 'in';
  }

  function openProductModal(item, state, actions, rerender) {
    const isEdit = Boolean(item);
    const modalRoot = document.getElementById('dashboard-modal-root');

    modalRoot.innerHTML = `
      <div class="appointment-modal-backdrop" id="inv-p-backdrop">
        <section class="appointment-modal inventory-modal" role="dialog" aria-modal="true" aria-labelledby="inventory-form-title">
          <div class="appointment-modal-heading">
            <div><p class="dashboard-eyebrow">${escapeHtml(t('dash.inventory.modalEyebrow'))}</p><h2 id="inventory-form-title">${escapeHtml(isEdit ? t('dash.inventory.editProduct') : t('dash.inventory.addProduct'))}</h2></div>
            <button type="button" class="modal-close" id="inv-p-close" aria-label="${escapeHtml(t('common.close'))}"><i class="bi bi-x-lg"></i></button>
          </div>
          <p class="appointment-form-date">${escapeHtml(t('dash.inventory.formIntro'))}</p>
          <form noValidate id="inv-p-form">
            <label>${escapeHtml(t('dash.inventory.productName'))}<input id="ip-name" value="${escapeHtml(isEdit ? item.name : '')}" required placeholder="${escapeHtml(t('dash.inventory.productPlaceholder'))}" /></label>
            <label>
              ${escapeHtml(t('dash.inventory.category'))}
              <select id="ip-type">
                <option value="Médicaments" ${(isEdit && item.type === 'Médicaments') ? 'selected' : ''}>${escapeHtml(t('dash.inventory.medications'))}</option>
                <option value="Matériel dentaire" ${(!isEdit || item.type === 'Matériel dentaire') ? 'selected' : ''}>${escapeHtml(t('dash.inventory.dentalSupplies'))}</option>
              </select>
            </label>
            <div class="appointment-form-row">
              <label>${escapeHtml(t('dash.inventory.initialQuantity'))}<input id="ip-qty" type="number" min="0" step="1" value="${escapeHtml(isEdit ? item.quantity : 0)}" required /></label>
              <label>${escapeHtml(t('dash.inventory.alertThreshold'))}<input id="ip-min" type="number" min="0" step="1" value="${escapeHtml(isEdit ? item.minimum : 5)}" required /></label>
            </div>
            <div class="appointment-form-row">
              <label>
                ${escapeHtml(t('dash.inventory.unit'))}
                <select id="ip-unit">
                  <option value="unités" ${(!isEdit || item.unit === 'unités') ? 'selected' : ''}>${escapeHtml(t('dash.inventory.units'))}</option>
                  <option value="boîtes" ${(isEdit && item.unit === 'boîtes') ? 'selected' : ''}>${escapeHtml(t('dash.inventory.boxes'))}</option>
                  <option value="flacons" ${(isEdit && item.unit === 'flacons') ? 'selected' : ''}>${escapeHtml(t('dash.inventory.bottles'))}</option>
                  <option value="tubes" ${(isEdit && item.unit === 'tubes') ? 'selected' : ''}>${escapeHtml(t('dash.inventory.tubes'))}</option>
                </select>
              </label>
              <label>${escapeHtml(t('dash.inventory.unitPrice'))} (DH)<input id="ip-price" type="number" min="0" step="0.01" value="${escapeHtml(isEdit ? item.unitPrice : 0)}" required /></label>
            </div>
            <label>${escapeHtml(t('dash.inventory.supplier'))}<input id="ip-supplier" value="${escapeHtml(isEdit ? item.supplier : '')}" required placeholder="${escapeHtml(t('dash.inventory.supplierPlaceholder'))}" /></label>
            <p class="billing-form-error" id="ip-error" role="alert" style="display:none;"></p>
            <div class="appointment-form-actions">
              <button type="button" class="calendar-today" id="ip-cancel">${escapeHtml(t('common.cancel'))}</button>
              <button type="submit" class="dashboard-primary-button"><i class="bi bi-plus-lg"></i>${escapeHtml(isEdit ? t('dash.inventory.saveChanges') : t('dash.inventory.addToStock'))}</button>
            </div>
          </form>
        </section>
      </div>
    `;

    const close = () => { modalRoot.innerHTML = ''; };
    document.getElementById('inv-p-close').addEventListener('click', close);
    document.getElementById('ip-cancel').addEventListener('click', close);
    document.getElementById('inv-p-backdrop').addEventListener('mousedown', (e) => { if (e.target === e.currentTarget) close(); });

    document.getElementById('inv-p-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('ip-name').value.trim();
      const type = document.getElementById('ip-type').value;
      const quantity = Number(document.getElementById('ip-qty').value);
      const minimum = Number(document.getElementById('ip-min').value);
      const unit = document.getElementById('ip-unit').value;
      const unitPrice = Number(document.getElementById('ip-price').value);
      const supplier = document.getElementById('ip-supplier').value.trim();
      const errEl = document.getElementById('ip-error');

      if (
        !name || !supplier ||
        !Number.isFinite(quantity) || quantity < 0 || !Number.isInteger(quantity) ||
        !Number.isFinite(minimum) || minimum < 0 || !Number.isInteger(minimum) ||
        !Number.isFinite(unitPrice) || unitPrice < 0
      ) {
        errEl.textContent = t('dash.inventory.formError');
        errEl.style.display = 'block';
        return;
      }

      const id = isEdit ? item.id : Date.now();
      const product = {
        ...(item || {}),
        id,
        name,
        type,
        sku: isEdit ? item.sku : `DNT-${String(id).slice(-5)}`,
        supplier,
        quantity,
        minimum,
        unit,
        unitPrice,
      };
      actions.setInventory(
        isEdit ? state.inventory.map((it) => (it.id === item.id ? product : it)) : [...state.inventory, product]
      );
      ui.successMessage = isEdit
        ? `${t('dash.inventory.updatedPrefix')} « ${product.name} »${t('dash.inventory.updatedSuffix')}`
        : `${t('dash.inventory.addedPrefix')} « ${product.name} »${t('dash.inventory.addedSuffix')}`;
      close();
      rerender();
    });
    document.getElementById('ip-name').focus();
  }

  window.DashboardInventory = {
    render(container, state, actions, rerender) {
      if (ui.detailId !== null) {
        const item = state.inventory.find((p) => String(p.id) === String(ui.detailId));
        if (item) {
          const statusLabels = { in: t('dash.inventory.inStock'), low: t('dash.inventory.lowStock'), out: t('dash.inventory.outOfStock') };
          container.innerHTML = `
            <section class="inventory-page">
              <section class="entity-detail-page">
                <div class="entity-detail-actions">
                  <button type="button" class="calendar-today" id="id-back"><i class="bi bi-arrow-left"></i> ${escapeHtml(t('common.back'))}</button>
                  <div>
                    <button type="button" class="btn-edit-row" id="id-edit"><i class="bi bi-pencil"></i> ${escapeHtml(t('common.edit'))}</button>
                    <button type="button" class="btn-delete-row" id="id-del"><i class="bi bi-trash"></i> ${escapeHtml(t('common.delete'))}</button>
                    <button type="button" class="dashboard-primary-button" id="id-print"><i class="bi bi-file-earmark-pdf"></i> ${escapeHtml(t('common.pdf'))}</button>
                  </div>
                </div>
                <article class="dashboard-panel entity-detail-card">
                  <p class="dashboard-eyebrow">${escapeHtml(t('common.detailSheet'))}</p>
                  <h1>${escapeHtml(item.name)}</h1>
                  <p class="entity-detail-subtitle">${escapeHtml(t('dash.inventory.reference'))} ${escapeHtml(item.sku)} · ${escapeHtml(typeLibelle(item.type))}</p>
                  <dl>
                    <div><dt>${escapeHtml(t('dash.inventory.category'))}</dt><dd>${escapeHtml(typeLibelle(item.type))}</dd></div>
                    <div><dt>SKU</dt><dd>${escapeHtml(item.sku)}</dd></div>
                    <div><dt>${escapeHtml(t('dash.inventory.supplier'))}</dt><dd>${escapeHtml(item.supplier)}</dd></div>
                    <div><dt>${escapeHtml(t('dash.inventory.quantity'))}</dt><dd>${escapeHtml(item.quantity)} ${escapeHtml(unitLibelle(item.unit))}</dd></div>
                    <div><dt>${escapeHtml(t('dash.inventory.alertThreshold'))}</dt><dd>${escapeHtml(item.minimum)}</dd></div>
                    <div><dt>${escapeHtml(t('dash.inventory.unitPrice'))}</dt><dd>${escapeHtml(formaterMontant(item.unitPrice))}</dd></div>
                    <div><dt>${escapeHtml(t('dash.inventory.totalValue'))}</dt><dd>${escapeHtml(formaterMontant(item.quantity * item.unitPrice))}</dd></div>
                    <div><dt>${escapeHtml(t('common.status'))}</dt><dd>${escapeHtml(statusLabels[statutStock(item)])}</dd></div>
                  </dl>
                </article>
              </section>
            </section>
          `;
          document.getElementById('id-back').addEventListener('click', () => { ui.detailId = null; rerender(); });
          document.getElementById('id-edit').addEventListener('click', () => { ui.detailId = null; openProductModal(item, state, actions, rerender); });
          document.getElementById('id-print').addEventListener('click', () => window.print());
          document.getElementById('id-del').addEventListener('click', () => {
            actions.confirmDelete(item.name, 'dash.inventory.deleteItemType', () => {
              actions.setInventory(state.inventory.filter((it) => it.id !== item.id));
              ui.detailId = null;
              ui.successMessage = `${t('dash.inventory.deletedPrefix')} « ${item.name} »${t('dash.inventory.deletedSuffix')}`;
              rerender();
            });
          });
          return;
        }
        ui.detailId = null;
      }

      const { inStockCount, lowStockCount, outStockCount, totalAssetValue } = state.inventory.reduce(
        (totals, item) => {
          const st = statutStock(item);
          totals.totalAssetValue += item.quantity * item.unitPrice;
          if (st === 'in') totals.inStockCount++;
          if (st === 'low') totals.lowStockCount++;
          if (st === 'out') totals.outStockCount++;
          return totals;
        },
        { inStockCount: 0, lowStockCount: 0, outStockCount: 0, totalAssetValue: 0 }
      );
      const alertsCount = lowStockCount + outStockCount;
      const totalItems = state.inventory.length || 1;
      const statusLabels = { in: t('dash.inventory.inStock'), low: t('dash.inventory.lowStock'), out: t('dash.inventory.outOfStock') };

      const searchLower = ui.search.trim().toLowerCase();
      const filtered = state.inventory.filter((item) => {
        const matchesType = ui.typeFilter === 'all' || item.type === ui.typeFilter;
        const st = statutStock(item);
        const matchesStatus = ui.activeFilter === 'all' || st === ui.activeFilter || (ui.activeFilter === 'alerts' && (st === 'low' || st === 'out'));
        const text = `${item.name} ${item.type} ${item.sku} ${item.supplier}`.toLowerCase();
        return matchesType && matchesStatus && (!searchLower || text.includes(searchLower));
      });
      const sorted = [...filtered].sort((a, b) => {
        const r = comparerValeurs(a[ui.sortKey], b[ui.sortKey]);
        return ui.sortOrder === 'asc' ? r : -r;
      });
      const maxPage = Math.max(1, Math.ceil(sorted.length / ui.itemsPerPage));
      if (ui.currentPage > maxPage) ui.currentPage = maxPage;
      const visible = sorted.slice((ui.currentPage - 1) * ui.itemsPerPage, ui.currentPage * ui.itemsPerPage);

      container.innerHTML = `
        <section class="inventory-page">
          <header class="inventory-heading">
            <div>
              <p class="dashboard-eyebrow">${escapeHtml(t('dash.inventory.eyebrow'))}</p>
              <h1>${escapeHtml(t('dash.nav.inventory'))}</h1>
              <p>${escapeHtml(t('dash.inventory.subtitle'))}</p>
            </div>
            <button type="button" class="dashboard-primary-button" id="inv-add-btn">
              <i class="bi bi-plus-lg"></i> ${escapeHtml(t('dash.inventory.newProduct'))}
            </button>
          </header>

          ${
            ui.successMessage
              ? `
            <div class="delete-success-banner" role="status">
              <span><i class="bi bi-check-circle-fill"></i> ${escapeHtml(ui.successMessage)}</span>
              <button type="button" class="delete-success-close" id="inv-close-msg" aria-label="${escapeHtml(t('dash.inventory.closeMessage'))}"><i class="bi bi-x-lg"></i></button>
            </div>
          `
              : ''
          }

          <section class="inventory-summary" aria-label="${escapeHtml(t('dash.inventory.summaryAria'))}">
            <article class="inventory-summary-card">
              <span class="inventory-summary-icon asset-icon"><i class="bi bi-currency-exchange"></i></span>
              <div><span>${escapeHtml(t('dash.inventory.stockValue'))}</span><strong>${escapeHtml(formaterMontant(totalAssetValue))}</strong></div>
            </article>
            <article class="inventory-summary-card">
              <span class="inventory-summary-icon product-icon"><i class="bi bi-box-seam"></i></span>
              <div><span>${escapeHtml(t('dash.inventory.listedProducts'))}</span><strong>${state.inventory.length} <small>${escapeHtml(t('dash.inventory.productsCount'))}</small></strong></div>
            </article>
            <article class="inventory-alert-card">
              <span class="inventory-summary-icon alert-icon"><i class="bi bi-exclamation-triangle"></i></span>
              <div>
                <strong>${alertsCount} ${escapeHtml(t('common.stockAlerts'))}</strong>
                <span>${lowStockCount} ${escapeHtml(t('dash.inventory.lowShort'))} · ${outStockCount} ${escapeHtml(t('dash.inventory.outShort'))}</span>
              </div>
            </article>
          </section>

          <div class="inventory-stock-overview" aria-label="${escapeHtml(t('dash.inventory.distributionAria'))}">
            <div class="inventory-stock-bar">
              <span class="stock-bar-in" style="width: ${state.inventory.length ? (inStockCount / totalItems) * 100 : 0}%;"></span>
              <span class="stock-bar-low" style="width: ${state.inventory.length ? (lowStockCount / totalItems) * 100 : 0}%;"></span>
              <span class="stock-bar-out" style="width: ${state.inventory.length ? (outStockCount / totalItems) * 100 : 0}%;"></span>
            </div>
            <div class="inventory-stock-legend">
              <span><i class="status-dot dot-in"></i>${escapeHtml(t('dash.inventory.inStock'))} : ${inStockCount}</span>
              <span><i class="status-dot dot-low"></i>${escapeHtml(t('dash.inventory.lowStock'))} : ${lowStockCount}</span>
              <span><i class="status-dot dot-out"></i>${escapeHtml(t('dash.inventory.outOfStock'))} : ${outStockCount}</span>
            </div>
          </div>

          ${
            alertsCount > 0
              ? `
            <div class="inventory-alert-banner" role="status">
              <i class="bi bi-exclamation-circle"></i>
              <span><strong>${escapeHtml(t('dash.inventory.checkLevels'))}</strong> ${alertsCount} ${escapeHtml(t('dash.inventory.restockNeeded'))}</span>
              <button type="button" id="inv-view-alerts">${escapeHtml(t('dash.inventory.viewAlerts'))} <i class="bi bi-arrow-right"></i></button>
            </div>
          `
              : ''
          }

          <section class="inventory-panel">
            <div class="inventory-tabs" role="tablist" aria-label="${escapeHtml(t('dash.inventory.filterAria'))}">
              <button type="button" class="inventory-tab ${ui.activeFilter === 'all' ? 'is-active' : ''}" data-itap="all">${escapeHtml(t('dash.inventory.allProducts'))}<span>${state.inventory.length}</span></button>
              <button type="button" class="inventory-tab ${ui.activeFilter === 'in' ? 'is-active' : ''}" data-itap="in">${escapeHtml(t('dash.inventory.inStock'))}<span>${inStockCount}</span></button>
              <button type="button" class="inventory-tab ${ui.activeFilter === 'alerts' ? 'is-active' : ''}" data-itap="alerts">${escapeHtml(t('dash.inventory.alerts'))}<span>${alertsCount}</span></button>
            </div>

            <div class="inventory-toolbar">
              <label class="inventory-search">
                <i class="bi bi-search"></i>
                <input id="inv-search" value="${escapeHtml(ui.search)}" placeholder="${escapeHtml(t('dash.inventory.searchPlaceholder'))}" aria-label="${escapeHtml(t('dash.inventory.searchAria'))}" />
              </label>
              <label class="inventory-type-filter">
                <i class="bi bi-filter"></i>
                <select id="inv-type-filter" aria-label="${escapeHtml(t('dash.inventory.filterCategoryAria'))}">
                  <option value="all" ${ui.typeFilter === 'all' ? 'selected' : ''}>${escapeHtml(t('dash.inventory.allCategories'))}</option>
                  <option value="Médicaments" ${ui.typeFilter === 'Médicaments' ? 'selected' : ''}>${escapeHtml(t('dash.inventory.medications'))}</option>
                  <option value="Matériel dentaire" ${ui.typeFilter === 'Matériel dentaire' ? 'selected' : ''}>${escapeHtml(t('dash.inventory.dentalSupplies'))}</option>
                </select>
              </label>
              <label class="inventory-type-filter">
                <i class="bi bi-sort-down"></i>
                <select id="inv-sort" aria-label="${escapeHtml(t('dash.inventory.sortAria'))}">
                  <option value="name" ${ui.sortKey === 'name' ? 'selected' : ''}>${escapeHtml(t('common.name'))}</option>
                  <option value="type" ${ui.sortKey === 'type' ? 'selected' : ''}>${escapeHtml(t('dash.inventory.category'))}</option>
                  <option value="quantity" ${ui.sortKey === 'quantity' ? 'selected' : ''}>${escapeHtml(t('dash.inventory.quantity'))}</option>
                  <option value="unitPrice" ${ui.sortKey === 'unitPrice' ? 'selected' : ''}>${escapeHtml(t('dash.inventory.unitPrice'))}</option>
                </select>
              </label>
              <label class="inventory-type-filter">
                <select id="inv-sort-order" aria-label="${escapeHtml(t('dash.patients.sortBy'))}">
                  <option value="asc" ${ui.sortOrder === 'asc' ? 'selected' : ''}>↑</option>
                  <option value="desc" ${ui.sortOrder === 'desc' ? 'selected' : ''}>↓</option>
                </select>
              </label>
              <button type="button" class="calendar-today" id="inv-export-csv"><i class="bi bi-download"></i> ${escapeHtml(t('dash.inventory.exportCsv'))}</button>
            </div>

            <div class="inventory-table-wrap">
              <table class="inventory-table">
                <thead>
                  <tr>
                    <th>${escapeHtml(t('dash.inventory.product'))}</th>
                    <th>${escapeHtml(t('dash.inventory.category'))}</th>
                    <th>SKU</th>
                    <th>${escapeHtml(t('dash.inventory.supplier'))}</th>
                    <th>${escapeHtml(t('dash.inventory.quantity'))}</th>
                    <th>${escapeHtml(t('common.status'))}</th>
                    <th>${escapeHtml(t('dash.inventory.value'))}</th>
                    <th>${escapeHtml(t('common.actions'))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${visible
                    .map((item) => {
                      const st = statutStock(item);
                      return `
                        <tr>
                          <td>
                            <span class="inventory-product-icon ${item.type === 'Médicaments' ? 'medicine-product' : 'supply-product'}">
                              <i class="bi ${item.type === 'Médicaments' ? 'bi-capsule' : 'bi-box2'}"></i>
                            </span>
                            <strong>${escapeHtml(item.name)}</strong>
                          </td>
                          <td>${escapeHtml(typeLibelle(item.type))}</td>
                          <td class="inventory-sku">${escapeHtml(item.sku)}</td>
                          <td><i class="bi bi-building inventory-vendor-icon"></i>${escapeHtml(item.supplier)}</td>
                          <td>
                            <div class="inventory-quantity-control">
                              <button type="button" data-q-dec="${escapeHtml(item.id)}" ${item.quantity === 0 ? 'disabled' : ''} aria-label="${escapeHtml(t('dash.inventory.removeUnitPrefix'))} ${escapeHtml(item.name)}"><i class="bi bi-dash"></i></button>
                              <strong>${item.quantity}</strong><span>${escapeHtml(unitLibelle(item.unit))}</span>
                              <button type="button" data-q-inc="${escapeHtml(item.id)}" aria-label="${escapeHtml(t('dash.inventory.addUnitPrefix'))} ${escapeHtml(item.name)}"><i class="bi bi-plus"></i></button>
                            </div>
                          </td>
                          <td><span class="inventory-status status-${st}"><i></i>${escapeHtml(statusLabels[st])}</span></td>
                          <td class="inventory-value">${escapeHtml(formaterMontant(item.quantity * item.unitPrice))}</td>
                          <td>
                            <button type="button" class="text-button" data-i-detail="${escapeHtml(item.id)}">${escapeHtml(t('dash.inventory.details'))}</button>
                            <button type="button" class="btn-edit-row" data-i-edit="${escapeHtml(item.id)}"><i class="bi bi-pencil"></i>${escapeHtml(t('common.edit'))}</button>
                            <button type="button" class="btn-delete-row" data-i-del="${escapeHtml(item.id)}"><i class="bi bi-trash"></i>${escapeHtml(t('common.delete'))}</button>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                  ${
                    filtered.length === 0
                      ? `
                    <tr>
                      <td class="inventory-empty" colspan="8">
                        <div>
                          <i class="bi ${state.inventory.length ? 'bi-search' : 'bi-box-seam'}"></i>
                          <span>${escapeHtml(state.inventory.length ? t('dash.inventory.emptyFiltered') : t('dash.inventory.emptyStock'))}</span>
                          ${!state.inventory.length ? `<button type="button" class="text-button" id="inv-empty-add">${escapeHtml(t('dash.inventory.addProduct'))} <i class="bi bi-arrow-right"></i></button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `
                      : ''
                  }
                </tbody>
              </table>
            </div>

            ${
              filtered.length
                ? `
              <div class="inventory-table-footer">
                <div class="pagination-bar">
                  <label class="pagination-size">${escapeHtml(t('common.show'))}
                    <select id="inv-page-size">
                      <option value="10" ${ui.itemsPerPage === 10 ? 'selected' : ''}>10</option>
                      <option value="25" ${ui.itemsPerPage === 25 ? 'selected' : ''}>25</option>
                      <option value="50" ${ui.itemsPerPage === 50 ? 'selected' : ''}>50</option>
                    </select>
                    ${escapeHtml(t('common.itemsPerPage'))}
                  </label>
                  <span>${escapeHtml(t('dash.pagination.showing'))} ${(ui.currentPage - 1) * ui.itemsPerPage + 1} ${escapeHtml(t('dash.pagination.to'))} ${Math.min(ui.currentPage * ui.itemsPerPage, filtered.length)} ${escapeHtml(t('dash.pagination.of'))} ${filtered.length}</span>
                  <div class="pagination-controls">
                    <button type="button" class="pagination-btn" id="inv-prev-page" ${ui.currentPage <= 1 ? 'disabled' : ''}><i class="bi bi-chevron-left"></i> ${escapeHtml(t('common.prev'))}</button>
                    <span class="pagination-page-info">${escapeHtml(t('common.page'))} ${ui.currentPage} / ${maxPage}</span>
                    <button type="button" class="pagination-btn" id="inv-next-page" ${ui.currentPage >= maxPage ? 'disabled' : ''}>${escapeHtml(t('common.next'))} <i class="bi bi-chevron-right"></i></button>
                  </div>
                </div>
              </div>
            `
                : ''
            }
          </section>
        </section>
      `;

      document.getElementById('inv-add-btn').addEventListener('click', () => openProductModal(null, state, actions, rerender));
      const emptyAdd = document.getElementById('inv-empty-add');
      if (emptyAdd) emptyAdd.addEventListener('click', () => openProductModal(null, state, actions, rerender));
      const closeMsg = document.getElementById('inv-close-msg');
      if (closeMsg) closeMsg.addEventListener('click', () => { ui.successMessage = ''; rerender(); });
      const viewAlerts = document.getElementById('inv-view-alerts');
      if (viewAlerts) viewAlerts.addEventListener('click', () => { ui.activeFilter = 'alerts'; ui.currentPage = 1; rerender(); });

      container.querySelectorAll('[data-itap]').forEach((btn) => {
        btn.addEventListener('click', () => { ui.activeFilter = btn.getAttribute('data-itap'); ui.currentPage = 1; rerender(); });
      });

      const debouncedInvSearch = window.DentaUtils.debounce((val) => {
        ui.search = val;
        ui.currentPage = 1;
        rerender();
        const next = document.getElementById('inv-search');
        if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
      }, 200);
      document.getElementById('inv-search').addEventListener('input', (e) => debouncedInvSearch(e.target.value));
      document.getElementById('inv-type-filter').addEventListener('change', (e) => { ui.typeFilter = e.target.value; ui.currentPage = 1; rerender(); });
      document.getElementById('inv-sort').addEventListener('change', (e) => { ui.sortKey = e.target.value; rerender(); });
      document.getElementById('inv-sort-order').addEventListener('change', (e) => { ui.sortOrder = e.target.value; rerender(); });
      document.getElementById('inv-export-csv').addEventListener('click', () => {
        exporterCSV(
          'stock.csv',
          [t('common.name'), t('dash.inventory.category'), 'SKU', t('dash.inventory.supplier'), t('dash.inventory.quantity'), t('dash.inventory.unit'), t('dash.inventory.threshold'), t('dash.inventory.unitPrice')],
          sorted.map((it) => [it.name, typeLibelle(it.type), it.sku, it.supplier, it.quantity, unitLibelle(it.unit), it.minimum, it.unitPrice])
        );
      });

      const ps = document.getElementById('inv-page-size');
      if (ps) ps.addEventListener('change', (e) => { ui.itemsPerPage = Number(e.target.value); ui.currentPage = 1; rerender(); });
      const prev = document.getElementById('inv-prev-page');
      if (prev) prev.addEventListener('click', () => { ui.currentPage -= 1; rerender(); });
      const next = document.getElementById('inv-next-page');
      if (next) next.addEventListener('click', () => { ui.currentPage += 1; rerender(); });

      container.querySelectorAll('[data-q-dec]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-q-dec');
          actions.setInventory(state.inventory.map((it) => (String(it.id) === id ? { ...it, quantity: Math.max(0, it.quantity - 1) } : it)));
          rerender();
        });
      });
      container.querySelectorAll('[data-q-inc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-q-inc');
          actions.setInventory(state.inventory.map((it) => (String(it.id) === id ? { ...it, quantity: it.quantity + 1 } : it)));
          rerender();
        });
      });
      container.querySelectorAll('[data-i-detail]').forEach((btn) => {
        btn.addEventListener('click', () => { ui.detailId = btn.getAttribute('data-i-detail'); rerender(); });
      });
      container.querySelectorAll('[data-i-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = state.inventory.find((it) => String(it.id) === btn.getAttribute('data-i-edit'));
          if (item) openProductModal(item, state, actions, rerender);
        });
      });
      container.querySelectorAll('[data-i-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = state.inventory.find((it) => String(it.id) === btn.getAttribute('data-i-del'));
          if (!item) return;
          actions.confirmDelete(item.name, 'dash.inventory.deleteItemType', () => {
            actions.setInventory(state.inventory.filter((it) => it.id !== item.id));
            ui.successMessage = `${t('dash.inventory.deletedPrefix')} « ${item.name} »${t('dash.inventory.deletedSuffix')}`;
            rerender();
          });
        });
      });
    },
  };
})();
