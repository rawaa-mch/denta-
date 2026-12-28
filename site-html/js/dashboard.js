'use strict';

// Contrôleur principal du tableau de bord
(function () {
  const { t, onLangChange } = window.DentaI18n;
  const {
    DASHBOARD_STORAGE_KEYS,
    APPOINTMENT_NOTIFICATIONS_KEY,
    escapeHtml,
    getSession,
    readList,
    chargerDonneesTableauDeBord,
    reinitialiserDonneesTableauDeBord,
  } = window.DentaUtils;

  const session = getSession();
  if (!session || session.role !== 'admin') {
    window.location.replace('login.html');
    return;
  }

  const navigation = [
    { id: 'overview', labelKey: 'dash.nav.overview', icon: 'bi-grid-1x2' },
    { id: 'patients', labelKey: 'dash.nav.patients', icon: 'bi-people' },
    { id: 'appointments', labelKey: 'dash.nav.appointments', icon: 'bi-calendar2-week' },
    { id: 'billing', labelKey: 'dash.nav.billing', icon: 'bi-receipt' },
    { id: 'inventory', labelKey: 'dash.nav.inventory', icon: 'bi-box-seam' },
  ];

  let activeSection = 'overview';
  let state = { patients: [], inventory: [], appointments: [], invoices: [] };
  let notifications = readList(APPOINTMENT_NOTIFICATIONS_KEY);

  function saveList(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function confirmDelete(itemName, itemTypeKey, onConfirm) {
    const modalRoot = document.getElementById('dashboard-modal-root');
    modalRoot.innerHTML = `
      <div class="appointment-modal-backdrop" id="del-modal-backdrop">
        <section class="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
          <div class="appointment-modal-heading">
            <div>
              <p class="dashboard-eyebrow">${escapeHtml(t('common.confirmation'))}</p>
              <h2 id="delete-modal-title">${escapeHtml(t('common.confirmDelete'))}</h2>
            </div>
            <button type="button" class="modal-close" id="del-modal-close" aria-label="${escapeHtml(t('common.close'))}">
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
          <p class="confirm-modal-message">
            ${escapeHtml(t('dash.deleteModal.question'))} ${escapeHtml(t(itemTypeKey))} <strong>« ${escapeHtml(itemName)} »</strong> ?
          </p>
          <div class="confirm-modal-warning">
            <i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
            ${escapeHtml(t('common.deleteWarning'))}
          </div>
          <div class="appointment-form-actions">
            <button type="button" class="calendar-today" id="del-cancel">${escapeHtml(t('common.cancel'))}</button>
            <button type="button" class="btn-confirm-delete" id="del-confirm">
              <i class="bi bi-trash" aria-hidden="true"></i> ${escapeHtml(t('common.delete'))}
            </button>
          </div>
        </section>
      </div>
    `;
    const close = () => { modalRoot.innerHTML = ''; };
    document.getElementById('del-modal-close').addEventListener('click', close);
    document.getElementById('del-cancel').addEventListener('click', close);
    document.getElementById('del-modal-backdrop').addEventListener('mousedown', (e) => {
      if (e.target === e.currentTarget) close();
    });
    document.getElementById('del-confirm').addEventListener('click', () => {
      close();
      onConfirm();
    });
  }

  function openResetModal() {
    const modalRoot = document.getElementById('dashboard-modal-root');
    modalRoot.innerHTML = `
      <div class="appointment-modal-backdrop" id="reset-modal-backdrop">
        <section class="appointment-modal" role="alertdialog" aria-modal="true" aria-labelledby="reset-dialog-title">
          <div class="appointment-modal-heading">
            <div>
              <p class="dashboard-eyebrow">${escapeHtml(t('dash.resetEyebrow'))}</p>
              <h2 id="reset-dialog-title">${escapeHtml(t('dash.resetTitle'))}</h2>
            </div>
            <button type="button" class="modal-close" id="reset-modal-close" aria-label="${escapeHtml(t('common.close'))}">
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
          <p class="confirm-modal-message">${escapeHtml(t('dash.resetMessage'))}</p>
          <div class="confirm-modal-warning">
            <i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
            ${escapeHtml(t('dash.resetWarning'))}
          </div>
          <div class="appointment-form-actions">
            <button type="button" class="calendar-today" id="reset-cancel">${escapeHtml(t('common.cancel'))}</button>
            <button type="button" class="btn-confirm-delete" id="reset-confirm">
              <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> ${escapeHtml(t('dash.resetTitle'))}
            </button>
          </div>
        </section>
      </div>
    `;
    const close = () => { modalRoot.innerHTML = ''; };
    document.getElementById('reset-modal-close').addEventListener('click', close);
    document.getElementById('reset-cancel').addEventListener('click', close);
    document.getElementById('reset-modal-backdrop').addEventListener('mousedown', (e) => {
      if (e.target === e.currentTarget) close();
    });
    document.getElementById('reset-confirm').addEventListener('click', () => {
      reinitialiserDonneesTableauDeBord();
      window.location.reload();
    });
  }

  const actions = {
    navigate(section) {
      activeSection = section;
      render();
    },
    setPatients(list) {
      state.patients = list;
      saveList(DASHBOARD_STORAGE_KEYS.patients, list);
    },
    setAppointments(list) {
      state.appointments = list;
      saveList(DASHBOARD_STORAGE_KEYS.appointments, list);
    },
    setInvoices(list) {
      state.invoices = list;
      saveList(DASHBOARD_STORAGE_KEYS.invoices, list);
    },
    setInventory(list) {
      state.inventory = list;
      saveList(DASHBOARD_STORAGE_KEYS.inventory, list);
    },
    renamePatientRefs(oldName, newName) {
      actions.setAppointments(state.appointments.map((a) => (a.patient === oldName ? { ...a, patient: newName } : a)));
      actions.setInvoices(state.invoices.map((inv) => (inv.patient === oldName ? { ...inv, patient: newName } : inv)));
    },
    confirmDelete,
  };

  function dismissNotifications() {
    localStorage.removeItem(APPOINTMENT_NOTIFICATIONS_KEY);
    notifications = [];
  }

  function render() {
    const root = document.getElementById('dashboard-root');
    if (!root) return;

    const inventoryAlertCount = state.inventory.filter((item) => item.quantity <= item.minimum).length;

    root.innerHTML = `
      <div class="dashboard-layout">
        <aside class="dashboard-sidebar" aria-label="${escapeHtml(t('dash.sidebar.navAria'))}">
          <div class="sidebar-title">${escapeHtml(t('dash.space'))}</div>
          <nav>
            ${navigation
              .map(
                (item) => `
              <button type="button" class="dashboard-nav-link ${activeSection === item.id ? 'is-active' : ''}" data-section="${item.id}" ${activeSection === item.id ? 'aria-current="page"' : ''}>
                <i class="bi ${item.icon}" aria-hidden="true"></i>
                ${escapeHtml(t(item.labelKey))}
                ${item.id === 'appointments' && notifications.length > 0 ? `<span class="sidebar-alert">${notifications.length}</span>` : ''}
                ${item.id === 'inventory' && inventoryAlertCount > 0 ? `<span class="sidebar-alert">${inventoryAlertCount}</span>` : ''}
              </button>
            `
              )
              .join('')}
          </nav>

          <button type="button" class="dashboard-reset-button" id="dash-reset-btn">
            <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
            ${escapeHtml(t('dash.reset'))}
          </button>
        </aside>

        <div class="dashboard-content">
          <div class="dashboard-mobile-heading">
            <span>${escapeHtml(t('dash.space'))}</span>
            <select id="dash-mobile-select" aria-label="${escapeHtml(t('dash.chooseSection'))}">
              ${navigation.map((item) => `<option value="${item.id}" ${activeSection === item.id ? 'selected' : ''}>${escapeHtml(t(item.labelKey))}</option>`).join('')}
            </select>
            <button type="button" class="dashboard-reset-button dashboard-reset-button-mobile" id="dash-reset-mobile" aria-label="${escapeHtml(t('dash.reset'))}">
              <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
            </button>
          </div>

          ${
            notifications.length > 0
              ? `
            <div class="dashboard-notif-banner" role="status">
              <div class="dashboard-notif-content">
                <i class="bi bi-bell-fill" aria-hidden="true"></i>
                <div>
                  <strong>${escapeHtml(notifications.length === 1 ? t('dash.notif.newAppointment') : `${notifications.length} ${t('dash.notif.multipleAppointments')}`)}</strong>
                  <span>${escapeHtml(notifications[notifications.length - 1].patient)} · ${escapeHtml(notifications[notifications.length - 1].date)} ${escapeHtml(notifications[notifications.length - 1].start)}</span>
                </div>
              </div>
              <div class="dashboard-notif-actions">
                <button type="button" class="text-button" id="notif-view-btn">${escapeHtml(t('dash.notif.viewAppointments'))}</button>
                <button type="button" class="modal-close" id="notif-dismiss-btn" aria-label="${escapeHtml(t('dash.notif.dismiss'))}">
                  <i class="bi bi-x-lg" aria-hidden="true"></i>
                </button>
              </div>
            </div>
          `
              : ''
          }

          <div id="dashboard-section-body"></div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-section]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSection = btn.getAttribute('data-section');
        render();
      });
    });

    const mobileSelect = document.getElementById('dash-mobile-select');
    if (mobileSelect) {
      mobileSelect.addEventListener('change', (e) => {
        activeSection = e.target.value;
        render();
      });
    }

    document.getElementById('dash-reset-btn').addEventListener('click', openResetModal);
    document.getElementById('dash-reset-mobile').addEventListener('click', openResetModal);

    const notifView = document.getElementById('notif-view-btn');
    if (notifView) {
      notifView.addEventListener('click', () => {
        activeSection = 'appointments';
        dismissNotifications();
        render();
      });
    }
    const notifDismiss = document.getElementById('notif-dismiss-btn');
    if (notifDismiss) {
      notifDismiss.addEventListener('click', () => {
        dismissNotifications();
        render();
      });
    }

    const body = document.getElementById('dashboard-section-body');
    if (activeSection === 'patients') {
      window.DashboardPatients.render(body, state, actions, render);
    } else if (activeSection === 'appointments') {
      window.DashboardAppointments.render(body, state, actions, render);
    } else if (activeSection === 'billing') {
      window.DashboardBilling.render(body, state, actions, render);
    } else if (activeSection === 'inventory') {
      window.DashboardInventory.render(body, state, actions, render);
    } else {
      window.DashboardOverview.render(body, state, actions);
    }
  }

  async function init() {
    const root = document.getElementById('dashboard-root');
    try {
      state = await chargerDonneesTableauDeBord();
      render();
    } catch (error) {
      console.error('Erreur de chargement du tableau de bord :', error);
      const errKey = error instanceof Error ? error.message : 'common.unknownError';
      root.innerHTML = `
        <div class="dashboard-load-state" role="alert">
          <p>${escapeHtml(t('common.dashboardLoadError'))} ${escapeHtml(t(errKey))}</p>
          <button type="button" class="dashboard-primary-button" id="dash-retry-btn">${escapeHtml(t('common.retry'))}</button>
        </div>
      `;
      document.getElementById('dash-retry-btn').addEventListener('click', init);
    }
  }

  window.addEventListener('storage', (event) => {
    if (event.key === APPOINTMENT_NOTIFICATIONS_KEY) {
      notifications = readList(APPOINTMENT_NOTIFICATIONS_KEY);
      render();
    }
    if (event.key === DASHBOARD_STORAGE_KEYS.appointments) {
      state.appointments = readList(DASHBOARD_STORAGE_KEYS.appointments);
      render();
    }
  });

  onLangChange(() => render());

  document.addEventListener('DOMContentLoaded', init);
})();
