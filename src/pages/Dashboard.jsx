import { useEffect, useState } from 'react';
import '../styles/dashboard.css';

const navigation = [
  { id: 'overview', label: 'Dashboard', icon: 'bi-grid-1x2' },
  { id: 'patients', label: 'Patients', icon: 'bi-people' },
  { id: 'appointments', label: 'Rendez-vous', icon: 'bi-calendar2-week' },
  { id: 'records', label: 'Dossiers médicaux', icon: 'bi-clipboard2-pulse' },
  { id: 'billing', label: 'Facturation', icon: 'bi-receipt' },
  { id: 'inventory', label: 'Gestion du stock', icon: 'bi-box-seam' },
];

const initialPatients = [];

const initialInventory = [];
const inventoryStorageKey = 'denta-inventory';
const patientStorageKey = 'denta-patients';
const appointmentStorageKey = 'denta-appointments';
const invoiceStorageKey = 'denta-invoices';
const appointmentColors = ['blue', 'purple', 'green', 'orange'];
const chartColors = ['#08a9d2', '#8870d8', '#36a887', '#edae45', '#aab4c0'];
const initialSchedule = [];

const startOfWeek = (date) => {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
};

const addDays = (date, days) => {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
};

const sameDay = (first, second) =>
  first.getFullYear() === second.getFullYear()
  && first.getMonth() === second.getMonth()
  && first.getDate() === second.getDate();

const formatDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const formatCurrency = (amount) => `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(amount)} DH`;

function getRevenueForMonth(invoices, monthDate) {
  return invoices.reduce((total, invoice) => total + invoice.payments.reduce((invoiceTotal, payment) => {
    const paymentDate = new Date(payment.date);
    return paymentDate.getFullYear() === monthDate.getFullYear()
      && paymentDate.getMonth() === monthDate.getMonth()
      ? invoiceTotal + payment.amount
      : invoiceTotal;
  }, 0), 0);
}

function PaginationBar({ page, totalItems, itemsPerPage, onPageChange, onItemsPerPageChange }) {
  if (totalItems === 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const start = (page - 1) * itemsPerPage + 1;
  const end = Math.min(page * itemsPerPage, totalItems);

  return (
    <div className="pagination-bar">
      <label className="pagination-size">
        Afficher
        <select value={itemsPerPage} onChange={(event) => onItemsPerPageChange(Number(event.target.value))} aria-label="Éléments par page">
          <option value={10}>10</option>
          <option value={25}>25</option>
          <option value={50}>50</option>
        </select>
        éléments / page
      </label>
      <span>Affichage de {start} à {end} sur {totalItems}</span>
      <div className="pagination-controls">
        <button type="button" className="pagination-btn" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <i className="bi bi-chevron-left" aria-hidden="true"></i> Précédent
        </button>
        <span className="pagination-page-info">Page {page} / {totalPages}</span>
        <button type="button" className="pagination-btn" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Suivant <i className="bi bi-chevron-right" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  );
}

function ConfirmDeleteModal({ itemName, itemType, onCancel, onConfirm }) {
  return (
    <div className="appointment-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onCancel();
    }}>
      <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
        <div className="appointment-modal-heading">
          <div><p className="dashboard-eyebrow">CONFIRMATION</p><h2 id="delete-modal-title">Confirmer la suppression</h2></div>
          <button type="button" className="modal-close" aria-label="Fermer" onClick={onCancel}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
        </div>
        <p className="confirm-modal-message">Voulez-vous vraiment supprimer {itemType} <strong>« {itemName} »</strong> ?</p>
        <div className="confirm-modal-warning"><i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>Cette action est définitive.</div>
        <div className="appointment-form-actions">
          <button type="button" className="calendar-today" onClick={onCancel}>Annuler</button>
          <button type="button" className="btn-confirm-delete" onClick={onConfirm}><i className="bi bi-trash" aria-hidden="true"></i>Supprimer</button>
        </div>
      </section>
    </div>
  );
}

function loadInventory() {
  const storedInventory = localStorage.getItem(inventoryStorageKey);
  if (storedInventory === null) return initialInventory;

  let parsedInventory;
  try {
    parsedInventory = JSON.parse(storedInventory);
  } catch (error) {
    console.error('Impossible de lire le stock enregistré.', error);
    throw new Error('Les données du stock enregistrées sont invalides.');
  }

  if (!Array.isArray(parsedInventory) || parsedInventory.some((item) => (
    !item
    || typeof item.id !== 'number'
    || typeof item.name !== 'string'
    || typeof item.type !== 'string'
    || typeof item.sku !== 'string'
    || typeof item.supplier !== 'string'
    || !Number.isFinite(item.quantity)
    || !Number.isFinite(item.minimum)
    || typeof item.unit !== 'string'
    || !Number.isFinite(item.unitPrice)
  ))) {
    throw new Error('Les données du stock enregistrées ont un format invalide.');
  }

  return parsedInventory;
}

function loadPatients() {
  const storedPatients = localStorage.getItem(patientStorageKey);
  if (storedPatients === null) return initialPatients;

  let parsedPatients;
  try {
    parsedPatients = JSON.parse(storedPatients);
  } catch (error) {
    console.error('Impossible de lire les patients enregistrés.', error);
    throw new Error('Les données des patients enregistrées sont invalides.');
  }

  if (!Array.isArray(parsedPatients) || parsedPatients.some((patient) => (
    !patient
    || typeof patient.initials !== 'string'
    || typeof patient.name !== 'string'
    || typeof patient.detail !== 'string'
    || typeof patient.phone !== 'string'
    || typeof patient.email !== 'string'
    || typeof patient.status !== 'string'
    || typeof patient.createdAt !== 'string'
    || !Number.isFinite(Date.parse(patient.createdAt))
  ))) {
    throw new Error('Les données des patients enregistrées ont un format invalide.');
  }

  return parsedPatients.map((patient, index) => ({
    ...patient,
    id: Number.isFinite(patient.id) ? patient.id : Date.now() + index,
  }));
}

function loadAppointments() {
  const storedAppointments = localStorage.getItem(appointmentStorageKey);
  if (storedAppointments === null) return initialSchedule;

  let parsedAppointments;
  try {
    parsedAppointments = JSON.parse(storedAppointments);
  } catch (error) {
    console.error('Impossible de lire les rendez-vous enregistrés.', error);
    throw new Error('Les données des rendez-vous enregistrées sont invalides.');
  }

  if (!Array.isArray(parsedAppointments) || parsedAppointments.some((appointment) => (
    !appointment
    || typeof appointment.id !== 'number'
    || typeof appointment.date !== 'string'
    || !Number.isFinite(Date.parse(`${appointment.date}T00:00:00`))
    || typeof appointment.start !== 'string'
    || typeof appointment.patient !== 'string'
    || typeof appointment.reason !== 'string'
    || typeof appointment.duration !== 'number'
    || typeof appointment.color !== 'string'
    || !['Confirmé', 'En attente', 'Annulé', 'Terminé'].includes(appointment.status)
  ))) {
    throw new Error('Les données des rendez-vous enregistrées ont un format invalide.');
  }

  return parsedAppointments;
}

function loadInvoices() {
  const storedInvoices = localStorage.getItem(invoiceStorageKey);
  if (storedInvoices === null) return [];

  let parsedInvoices;
  try {
    parsedInvoices = JSON.parse(storedInvoices);
  } catch (error) {
    console.error('Impossible de lire les factures enregistrées.', error);
    throw new Error('Les données des factures enregistrées sont invalides.');
  }

  if (!Array.isArray(parsedInvoices) || parsedInvoices.some((invoice) => (
    !invoice
    || typeof invoice.id !== 'number'
    || typeof invoice.reference !== 'string'
    || typeof invoice.patient !== 'string'
    || !Number.isFinite(invoice.amount)
    || invoice.amount <= 0
    || !Number.isFinite(invoice.paidAmount)
    || invoice.paidAmount < 0
    || invoice.paidAmount > invoice.amount
    || (invoice.payments !== undefined && (!Array.isArray(invoice.payments) || invoice.payments.some((payment) => (
      !payment
      || typeof payment.id !== 'number'
      || !Number.isFinite(payment.amount)
      || payment.amount <= 0
      || typeof payment.date !== 'string'
      || !Number.isFinite(Date.parse(payment.date))
    ))))
  ))) {
    throw new Error('Les données des factures enregistrées ont un format invalide.');
  }

  return parsedInvoices.map((invoice) => ({
    ...invoice,
    payments: invoice.payments || [],
  }));
}

function Dashboard() {
  const [activeSection, setActiveSection] = useState('overview');
  const [today] = useState(() => new Date());
  const [patientList, setPatientList] = useState(loadPatients);
  const [inventoryItems, setInventoryItems] = useState(loadInventory);
  const [appointmentList, setAppointmentList] = useState(loadAppointments);
  const [invoiceList, setInvoiceList] = useState(loadInvoices);
  const todayLabel = today.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const todayAppointments = appointmentList
    .filter((appointment) => appointment.date === formatDateKey(today))
    .sort((first, second) => first.start.localeCompare(second.start));
  const completedAppointmentsToday = todayAppointments.filter((appointment) => appointment.status === 'Terminé').length;
  const newPatientsCount = patientList.filter((patient) => patient.status === 'Nouveau').length;
  const inventoryAlertCount = inventoryItems.filter((item) => item.quantity <= item.minimum).length;
  const currentMonthRevenue = getRevenueForMonth(invoiceList, today);
  const previousMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const previousMonthRevenue = getRevenueForMonth(invoiceList, previousMonth);
  const revenueTrend = previousMonthRevenue > 0
    ? `${currentMonthRevenue > previousMonthRevenue ? '+' : ''}${((currentMonthRevenue - previousMonthRevenue) / previousMonthRevenue * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} % vs mois dernier`
    : currentMonthRevenue > 0 ? 'Nouveau ce mois' : 'Aucun encaissement ce mois';
  const revenueTrendIcon = currentMonthRevenue >= previousMonthRevenue ? 'bi-arrow-up-right' : 'bi-arrow-down-right';
  const revenueMonths = Array.from({ length: 8 }, (_, index) => {
    const monthDate = new Date(today.getFullYear(), today.getMonth() - 7 + index, 1);
    const monthLabel = monthDate.toLocaleDateString('fr-FR', { month: 'short' });
    return {
      label: monthLabel.charAt(0).toLocaleUpperCase('fr') + monthLabel.slice(1),
      amount: getRevenueForMonth(invoiceList, monthDate),
    };
  });
  const revenueMax = Math.max(...revenueMonths.map((month) => month.amount));
  const revenueScale = revenueMax || 1;
  const revenuePoints = revenueMonths.map(({ amount }, index) => {
    const x = index * 336 / (revenueMonths.length - 1);
    const y = revenueMax ? 80 - amount / revenueScale * 60 : 80;
    return `${x},${y}`;
  }).join(' ');
  const revenueChartLabels = revenueMax
    ? [revenueMax, revenueMax * 2 / 3, revenueMax / 3, 0]
    : [0, 0, 0, 0];

  useEffect(() => {
    localStorage.setItem(patientStorageKey, JSON.stringify(patientList));
  }, [patientList]);

  useEffect(() => {
    localStorage.setItem(inventoryStorageKey, JSON.stringify(inventoryItems));
  }, [inventoryItems]);

  useEffect(() => {
    localStorage.setItem(appointmentStorageKey, JSON.stringify(appointmentList));
  }, [appointmentList]);

  useEffect(() => {
    localStorage.setItem(invoiceStorageKey, JSON.stringify(invoiceList));
  }, [invoiceList]);

  const renderOverview = () => (
    <>
      <section className="dashboard-stats" aria-label="Statistiques générales">
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon patients-icon"><i className="bi bi-people" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Total patients</span>
          <strong>{patientList.length}</strong>
          <span className="dashboard-stat-note">Patients enregistrés</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon appointments-icon"><i className="bi bi-calendar2-check" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Rendez-vous aujourd’hui</span>
          <strong>{todayAppointments.length}</strong>
          <span className="dashboard-stat-note">{todayAppointments.length} rendez-vous programmés</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon revenue-icon"><i className="bi bi-cash-coin" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Revenus ce mois</span>
          <strong>{formatCurrency(currentMonthRevenue)}</strong>
          <span className="dashboard-stat-note"><i className={`bi ${revenueTrendIcon}`} aria-hidden="true"></i> {revenueTrend}</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon new-patients-icon"><i className="bi bi-person-plus" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Nouveaux patients</span>
          <strong>{newPatientsCount}</strong>
          <span className="dashboard-stat-note">À suivre</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon treatments-icon"><i className="bi bi-clipboard2-check" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Soins réalisés</span>
          <strong>{completedAppointmentsToday}</strong>
          <span className="dashboard-stat-note">Aujourd’hui</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon stock-alert-icon"><i className="bi bi-exclamation-triangle" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Alertes de stock</span>
          <strong>{inventoryAlertCount}</strong>
          <span className="dashboard-stat-note">Produits à réapprovisionner</span>
        </article>
      </section>

      <section className="dashboard-overview-grid">
        <article className="dashboard-panel revenue-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Revenus du cabinet</h2>
              <p>Encaissements des factures · 8 derniers mois</p>
            </div>
            <span className="dashboard-period">8 derniers mois</span>
          </div>
          <div className="revenue-total">{formatCurrency(currentMonthRevenue)}<span className={currentMonthRevenue < previousMonthRevenue ? 'is-negative' : ''}>{revenueTrend}</span></div>
          <div className="revenue-chart" role="img" aria-label={`Revenus encaissés par mois : ${revenueMonths.map(({ label, amount }) => `${label} ${formatCurrency(amount)}`).join(', ')}`}>
            <div className="chart-y-labels">{revenueChartLabels.map((label, index) => <span key={`${label}-${index}`}>{new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(label)}</span>)}</div>
            <svg viewBox="0 0 336 100" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#00bfff" stopOpacity=".22" />
                  <stop offset="100%" stopColor="#00bfff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`M ${revenuePoints.replaceAll(' ', ' L ')} L 336 100 L 0 100 Z`} fill="url(#revenueFill)" />
              <polyline points={revenuePoints} fill="none" stroke="#00a9dc" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              {revenuePoints.split(' ').map((point) => {
                const [cx, cy] = point.split(',');
                return <circle key={point} cx={cx} cy={cy} r="3.5" fill="#fff" stroke="#00a9dc" strokeWidth="2" vectorEffect="non-scaling-stroke" />;
              })}
            </svg>
            <div className="chart-x-labels">{revenueMonths.map(({ label }) => <span key={label}>{label}</span>)}</div>
          </div>
        </article>

        <article className="dashboard-panel appointments-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Rendez-vous du jour</h2>
              <p className="dashboard-date-label">{todayLabel} · {todayAppointments.length} rendez-vous</p>
            </div>
            <button className="text-button" onClick={() => setActiveSection('appointments')}>{todayAppointments.length ? 'Tout voir' : 'Ajouter'} <i className="bi bi-arrow-right" aria-hidden="true"></i></button>
          </div>
          <div className="appointment-list">
            {todayAppointments.length === 0 && <p className="appointment-list-empty">Aucun rendez-vous prévu aujourd’hui.</p>}
            {todayAppointments.slice(0, 4).map((appointment) => (
              <div className="appointment-row" key={appointment.id}>
                <time>{appointment.start}</time>
                <span className="appointment-avatar">{appointment.patient.split(' ').map((part) => part[0]).join('')}</span>
                <div className="appointment-patient">
                  <strong>{appointment.patient}</strong>
                  <span>{appointment.reason}</span>
                </div>
                <span className={`appointment-status ${appointment.status === 'Confirmé' ? 'is-confirmed' : appointment.status === 'Annulé' ? 'is-cancelled' : appointment.status === 'Terminé' ? 'is-completed' : 'is-pending'}`}>{appointment.status}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <DashboardCharts patients={patientList} appointments={appointmentList} currentDate={today} />

      <section className="dashboard-panel recent-patients-panel">
        <div className="dashboard-panel-heading">
          <div>
            <h2>Patients récents</h2>
            <p>Les dernières activités de vos patients</p>
          </div>
          <button className="text-button" onClick={() => setActiveSection('patients')}>Voir tous les patients <i className="bi bi-arrow-right" aria-hidden="true"></i></button>
        </div>
        <PatientList patients={patientList} />
      </section>
    </>
  );

  const renderSection = () => {
    if (activeSection === 'appointments') {
      return <AppointmentCalendar appointments={appointmentList} onAppointmentsChange={setAppointmentList} />;
    }
    if (activeSection === 'records') {
      return <MedicalRecords patients={patientList} onAddPatient={() => setActiveSection('patients')} />;
    }
    if (activeSection === 'inventory') {
      return <InventoryManagement inventory={inventoryItems} onInventoryChange={setInventoryItems} />;
    }
    if (activeSection === 'patients') {
      return (
        <PatientsManagement
          patients={patientList}
          onPatientsChange={setPatientList}
          onPatientRenamed={(previousName, nextName) => {
            setAppointmentList((current) => current.map((appointment) => (
              appointment.patient === previousName ? { ...appointment, patient: nextName } : appointment
            )));
            setInvoiceList((current) => current.map((invoice) => (
              invoice.patient === previousName ? { ...invoice, patient: nextName } : invoice
            )));
          }}
        />
      );
    }
    if (activeSection === 'billing') {
      return <BillingManagement invoices={invoiceList} onInvoicesChange={setInvoiceList} patients={patientList} />;
    }
    return renderOverview();
  };

  return (
    <main className="dashboard-page">
      <div className="dashboard-layout">
        <aside className="dashboard-sidebar" aria-label="Navigation du tableau de bord">
          <div className="sidebar-title">ESPACE CABINET</div>
          <nav>
            {navigation.map((item) => (
              <button
                className={`dashboard-nav-link ${activeSection === item.id ? 'is-active' : ''}`}
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                aria-current={activeSection === item.id ? 'page' : undefined}
              >
                <i className={`bi ${item.icon}`} aria-hidden="true"></i>
                {item.label}
                {item.id === 'inventory' && inventoryAlertCount > 0 && <span className="sidebar-alert" aria-label={`${inventoryAlertCount} alertes de stock`}>{inventoryAlertCount}</span>}
              </button>
            ))}
          </nav>
          <div className="sidebar-help">
            <i className="bi bi-info-circle" aria-hidden="true"></i>
            <div><strong>Besoin d’aide ?</strong><span>Contactez l’assistance du cabinet.</span></div>
          </div>
        </aside>

        <div className="dashboard-content">
          <div className="dashboard-mobile-heading">
            <span>ESPACE CABINET</span>
            <select value={activeSection} onChange={(event) => setActiveSection(event.target.value)} aria-label="Choisir une section">
              {navigation.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}
            </select>
          </div>
          {activeSection === 'overview' ? renderOverview() : renderSection()}
        </div>
      </div>
    </main>
  );
}

function AppointmentCalendar({ appointments, onAppointmentsChange }) {
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [visibleMonth, setVisibleMonth] = useState(() => new Date());
  const [view, setView] = useState('day');
  const [formOpen, setFormOpen] = useState(false);

  const weekStart = startOfWeek(selectedDate);
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const columns = view === 'day'
    ? [{ id: 'day', name: 'Rendez-vous' }]
    : weekDays.map((date, index) => ({
      id: String(index),
      date,
      label: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
    }));
  const monthStart = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
  const monthDayCount = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
  const monthOffset = (monthStart.getDay() + 6) % 7;
  const calendarTitle = view === 'day'
    ? selectedDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : `${weekDays[0].toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} – ${weekDays[6].toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const appointmentsForColumn = (column) => {
    const columnDate = view === 'day' ? selectedDate : column.date;
    return appointments
      .filter((appointment) => appointment.date === formatDateKey(columnDate))
      .sort((first, second) => first.start.localeCompare(second.start));
  };

  const changeDate = (amount) => {
    const nextDate = addDays(selectedDate, amount);
    setSelectedDate(nextDate);
    setVisibleMonth(new Date(nextDate.getFullYear(), nextDate.getMonth(), 1));
  };

  const addAppointment = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const start = formData.get('start');
    const patient = formData.get('patient').trim();
    const reason = formData.get('reason').trim();
    const status = formData.get('status');

    if (!patient || !reason) return;

    onAppointmentsChange((current) => [...current, {
      id: Date.now(),
      date: formatDateKey(selectedDate),
      start,
      duration: 60,
      patient,
      reason,
      status,
      color: appointmentColors[current.length % appointmentColors.length],
    }]);
    setFormOpen(false);
    event.currentTarget.reset();
  };

  return (
    <section className="appointments-page">
      <header className="appointments-heading">
        <div>
          <p className="dashboard-eyebrow">PLANNING</p>
          <h1>Rendez-vous</h1>
          <p>Organisez les consultations et suivez le planning.</p>
        </div>
        <button className="dashboard-primary-button" onClick={() => setFormOpen(true)}>
          <i className="bi bi-plus-lg" aria-hidden="true"></i>
          Nouveau rendez-vous
        </button>
      </header>

      <div className="appointment-toolbar">
        <div className="appointment-date-controls">
          <button className="calendar-arrow" aria-label="Période précédente" onClick={() => changeDate(view === 'day' ? -1 : -7)}>
            <i className="bi bi-chevron-left" aria-hidden="true"></i>
          </button>
          <button className="calendar-today" onClick={() => {
            const today = new Date();
            setSelectedDate(today);
            setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
          }}>Aujourd’hui</button>
          <button className="calendar-arrow" aria-label="Période suivante" onClick={() => changeDate(view === 'day' ? 1 : 7)}>
            <i className="bi bi-chevron-right" aria-hidden="true"></i>
          </button>
          <h2>{calendarTitle}</h2>
        </div>
        <div className="calendar-view-switch" role="group" aria-label="Mode d’affichage">
          <button className={view === 'day' ? 'is-selected' : ''} onClick={() => setView('day')}>Jour</button>
          <button className={view === 'week' ? 'is-selected' : ''} onClick={() => setView('week')}>Semaine</button>
        </div>
      </div>

      <div className="appointment-calendar-layout">
        <div className="schedule-card">
          <div className="schedule-scroll">
            <div className={`schedule-grid ${view === 'week' ? 'schedule-week-view' : ''}`}>
              <div className="schedule-grid-header" style={{ gridTemplateColumns: `54px repeat(${columns.length}, minmax(${view === 'day' ? '150px' : '96px'}, 1fr))` }}>
                <div className="schedule-corner"><i className="bi bi-clock" aria-hidden="true"></i></div>
                {columns.map((column) => (
                  <div className={`schedule-column-heading ${view === 'week' && sameDay(column.date, selectedDate) ? 'is-current-day' : ''}`} key={column.id}>
                    {view === 'day' ? (
                      <strong>{column.name}</strong>
                    ) : (
                      <>
                        <span>{column.label}</span>
                        <strong>{column.date.getDate()}</strong>
                      </>
                    )}
                  </div>
                ))}
              </div>
              <div className="schedule-grid-body" style={{ gridTemplateColumns: `54px repeat(${columns.length}, minmax(${view === 'day' ? '150px' : '96px'}, 1fr))` }}>
                <div className="schedule-time-column">
                  {Array.from({ length: 9 }, (_, index) => <span key={index}>{`${String(index + 9).padStart(2, '0')}:00`}</span>)}
                </div>
                {columns.map((column) => (
                  <div className="schedule-track" key={column.id}>
                    {appointmentsForColumn(column).map((appointment) => {
                      const [hour, minute] = appointment.start.split(':').map(Number);
                      const top = ((hour - 9) * 60 + minute) / 60 * 66;
                      const height = Math.max(appointment.duration / 60 * 66 - 4, 42);
                      return (
                        <article
                          className={`schedule-event event-${appointment.color}`}
                          key={appointment.id}
                          style={{ top: `${top}px`, height: `${height}px` }}
                        >
                          <strong>{appointment.start} · {appointment.patient}</strong>
                          <span>{appointment.reason}</span>
                        </article>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="schedule-note"><i className="bi bi-info-circle" aria-hidden="true"></i> Horaires de 09:00 à 18:00</div>
        </div>

        <aside className="appointment-side-panel">
          <section className="mini-calendar">
            <div className="mini-calendar-heading">
              <strong>{visibleMonth.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</strong>
              <div>
                <button aria-label="Mois précédent" onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))}><i className="bi bi-chevron-left" aria-hidden="true"></i></button>
                <button aria-label="Mois suivant" onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))}><i className="bi bi-chevron-right" aria-hidden="true"></i></button>
              </div>
            </div>
            <div className="mini-calendar-grid mini-calendar-weekdays">
              {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}
            </div>
            <div className="mini-calendar-grid">
              {Array.from({ length: monthOffset }, (_, index) => <span key={`empty-${index}`} />)}
              {Array.from({ length: monthDayCount }, (_, index) => {
                const day = index + 1;
                const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day);
                return (
                  <button
                    className={`${sameDay(date, selectedDate) ? 'is-selected' : ''} ${sameDay(date, new Date()) ? 'is-today' : ''}`}
                    key={day}
                    onClick={() => setSelectedDate(date)}
                    aria-label={date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    aria-pressed={sameDay(date, selectedDate)}
                  >{day}</button>
                );
              })}
            </div>
          </section>

        </aside>
      </div>

      {formOpen && (
        <div className="appointment-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setFormOpen(false);
        }}>
          <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="appointment-form-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">PLANNING</p><h2 id="appointment-form-title">Nouveau rendez-vous</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setFormOpen(false)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">{selectedDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <form onSubmit={addAppointment}>
              <label>Nom du patient<input name="patient" required autoFocus placeholder="Ex. Sara Bennani" /></label>
              <label>Heure<select name="start" defaultValue="09:00">{Array.from({ length: 9 }, (_, index) => `${String(index + 9).padStart(2, '0')}:00`).map((time) => <option key={time}>{time}</option>)}</select></label>
              <label>Motif<input name="reason" required placeholder="Ex. Consultation" /></label>
              <label>Statut<select name="status" defaultValue="Confirmé"><option>En attente</option><option>Confirmé</option><option>Terminé</option><option>Annulé</option></select></label>
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => setFormOpen(false)}>Annuler</button>
                <button type="submit" className="dashboard-primary-button">Ajouter au planning</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

function PatientList({ patients, compact = false }) {
  return (
    <div className={`patient-list ${compact ? 'patient-list-compact' : ''}`}>
      {patients.length === 0 && <p className="patient-list-empty">Aucun patient ajouté. Ajoutez votre premier patient pour le voir ici.</p>}
      {patients.map((patient) => (
        <div className="patient-row" key={patient.name}>
          <span className="patient-avatar">{patient.initials}</span>
          <div className="patient-info"><strong>{patient.name}</strong><span>{patient.detail}</span></div>
          <span className={`table-badge ${patient.status === 'Nouveau' ? 'badge-info' : 'badge-success'}`}>{patient.status}</span>
          <button className="row-more" aria-label={`Plus d'options pour ${patient.name}`}><i className="bi bi-three-dots" aria-hidden="true"></i></button>
        </div>
      ))}
    </div>
  );
}

function PatientsManagement({ patients, onPatientsChange, onPatientRenamed }) {
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [patientToDelete, setPatientToDelete] = useState(null);
  const [patientToEdit, setPatientToEdit] = useState(null);
  const filteredPatients = patients.filter((patient) =>
    [patient.name, patient.phone, patient.email]
      .some((value) => value.toLocaleLowerCase('fr').includes(search.trim().toLocaleLowerCase('fr'))));
  const visiblePatients = filteredPatients.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const confirmPatientDelete = () => {
    if (!patientToDelete) return;
    const updatedPatients = patients.filter((patient) => patient !== patientToDelete);
    const remainingMatches = updatedPatients.filter((patient) =>
      [patient.name, patient.phone, patient.email]
        .some((value) => value.toLocaleLowerCase('fr').includes(search.trim().toLocaleLowerCase('fr'))));
    onPatientsChange(updatedPatients);
    setCurrentPage(Math.min(currentPage, Math.max(1, Math.ceil(remainingMatches.length / itemsPerPage))));
    setPatientToDelete(null);
  };

  const savePatientEdit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get('name') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const email = String(formData.get('email') || '').trim();

    if (!patientToEdit || !name || !phone) return;

    const previousName = patientToEdit.name;
    const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0].toLocaleUpperCase('fr')).join('');
    onPatientsChange((current) => current.map((patient) => (
      patient.id === patientToEdit.id
        ? { ...patient, initials, name, phone, email: email || '—' }
        : patient
    )));
    if (previousName !== name) onPatientRenamed(previousName, name);
    setPatientToEdit(null);
  };

  const addPatient = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = formData.get('name').trim();
    const phone = formData.get('phone').trim();
    const email = formData.get('email').trim();
    if (!name || !phone) return;

    const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0].toLocaleUpperCase('fr')).join('');
    const id = Date.now();
    onPatientsChange((current) => [
      { id, initials, name, phone, email: email || '—', detail: 'Patient ajouté', status: 'Nouveau', createdAt: new Date().toISOString() },
      ...current,
    ]);
    setFormOpen(false);
    setCurrentPage(1);
    form.reset();
  };

  return (
    <section className="patients-management">
      <header className="patients-heading">
        <div>
          <p className="dashboard-eyebrow">VOTRE CABINET</p>
          <h1>Gestion des patients</h1>
          <p>Consultez les patients et retrouvez rapidement leurs informations.</p>
        </div>
        <button className="dashboard-primary-button" onClick={() => setFormOpen(true)}>
          <i className="bi bi-person-plus" aria-hidden="true"></i>
          Ajouter un patient
        </button>
      </header>

      <section className="dashboard-panel patients-management-panel">
        <div className="patients-list-toolbar">
          <div><h2>Liste des patients</h2><span>{patients.length} patients</span></div>
          <label className="inventory-search">
            <i className="bi bi-search" aria-hidden="true"></i>
            <input value={search} onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }} placeholder="Rechercher un patient..." aria-label="Rechercher un patient" />
          </label>
        </div>
        <div className="dashboard-table-wrap">
          <table className="dashboard-table patients-table">
            <thead><tr><th>Patient</th><th>Téléphone</th><th>Email</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody>
              {visiblePatients.map((patient) => (
                <tr key={patient.id}>
                  <td><span className="patient-avatar patients-table-avatar">{patient.initials}</span>{patient.name}</td>
                  <td>{patient.phone}</td>
                  <td>{patient.email}</td>
                  <td><span className={`table-badge ${patient.status === 'Nouveau' ? 'badge-info' : 'badge-success'}`}>{patient.status}</span></td>
                  <td className="patient-table-actions">
                    <button type="button" className="btn-edit-row" aria-label={`Modifier le patient ${patient.name}`} onClick={() => setPatientToEdit(patient)}><i className="bi bi-pencil" aria-hidden="true"></i>Modifier</button>
                    <button type="button" className="btn-delete-row" aria-label={`Supprimer le patient ${patient.name}`} onClick={() => setPatientToDelete(patient)}><i className="bi bi-trash" aria-hidden="true"></i>Supprimer</button>
                  </td>
                </tr>
              ))}
              {filteredPatients.length === 0 && <tr><td className="inventory-empty" colSpan="5">{patients.length ? 'Aucun patient ne correspond à cette recherche.' : 'Aucun patient enregistré. Utilisez « Ajouter un patient » pour commencer.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <PaginationBar
          page={currentPage}
          totalItems={filteredPatients.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(value) => { setItemsPerPage(value); setCurrentPage(1); }}
        />
      </section>

      {patientToDelete && (
        <ConfirmDeleteModal
          itemName={patientToDelete.name}
          itemType="le patient"
          onCancel={() => setPatientToDelete(null)}
          onConfirm={confirmPatientDelete}
        />
      )}

      {patientToEdit && (
        <div className="appointment-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPatientToEdit(null);
        }}>
          <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="edit-patient-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">GESTION DES PATIENTS</p><h2 id="edit-patient-title">Modifier le patient</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setPatientToEdit(null)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">Modifiez les coordonnées du patient.</p>
            <form onSubmit={savePatientEdit}>
              <label>Nom complet<input name="name" required autoFocus defaultValue={patientToEdit.name} /></label>
              <label>Téléphone<input name="phone" type="tel" required defaultValue={patientToEdit.phone} /></label>
              <label>Email (facultatif)<input name="email" type="email" defaultValue={patientToEdit.email === '—' ? '' : patientToEdit.email} /></label>
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => setPatientToEdit(null)}>Annuler</button>
                <button type="submit" className="dashboard-primary-button">Enregistrer les modifications</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {formOpen && (
        <div className="appointment-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setFormOpen(false);
        }}>
          <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="patient-form-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">GESTION DES PATIENTS</p><h2 id="patient-form-title">Ajouter un patient</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setFormOpen(false)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">Renseignez les coordonnées du nouveau patient.</p>
            <form onSubmit={addPatient}>
              <label>Nom complet<input name="name" required autoFocus placeholder="Ex. Sara Bennani" /></label>
              <label>Téléphone<input name="phone" type="tel" required placeholder="+212 6 00 00 00 00" /></label>
              <label>Email (facultatif)<input name="email" type="email" placeholder="patient@example.com" /></label>
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => setFormOpen(false)}>Annuler</button>
                <button type="submit" className="dashboard-primary-button"><i className="bi bi-person-plus" aria-hidden="true"></i>Enregistrer le patient</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

function BillingManagement({ invoices, onInvoicesChange, patients }) {
  const [formOpen, setFormOpen] = useState(false);
  const [paymentInvoiceId, setPaymentInvoiceId] = useState(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState(null);
  const [invoiceToEdit, setInvoiceToEdit] = useState(null);
  const [formError, setFormError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const paymentInvoice = invoices.find((invoice) => invoice.id === paymentInvoiceId);
  const visibleInvoices = invoices.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const collectedAmount = invoices.reduce((total, invoice) => total + invoice.paidAmount, 0);
  const remainingAmount = invoices.reduce((total, invoice) => total + invoice.amount - invoice.paidAmount, 0);

  const addInvoice = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const patient = String(formData.get('patient') || '').trim();
    const amount = Math.round(Number(formData.get('amount')) * 100) / 100;
    const paidAmount = Math.round(Number(formData.get('paidAmount') || 0) * 100) / 100;

    if (!patients.some((item) => item.name === patient) || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(paidAmount) || paidAmount < 0 || paidAmount > amount) {
      setFormError('Vérifiez le nom du patient et les montants saisis.');
      return;
    }

    const id = Date.now();
    const year = new Date().getFullYear();
    onInvoicesChange((current) => {
      const sequence = current.filter((invoice) => invoice.reference.startsWith(`FAC-${year}-`)).length + 1;
      return [{
        id,
        reference: `FAC-${year}-${String(sequence).padStart(3, '0')}`,
        patient,
        amount,
        paidAmount,
        payments: paidAmount > 0 ? [{ id, amount: paidAmount, date: new Date().toISOString() }] : [],
      }, ...current];
    });
    setFormOpen(false);
    setFormError('');
    setCurrentPage(1);
    form.reset();
  };

  const addPayment = (event) => {
    event.preventDefault();
    const invoice = invoices.find((item) => item.id === paymentInvoiceId);
    const form = event.currentTarget;
    const payment = Math.round(Number(new FormData(form).get('payment')) * 100) / 100;
    const due = invoice ? invoice.amount - invoice.paidAmount : 0;

    if (!invoice || !Number.isFinite(payment) || payment <= 0 || payment > due) {
      setFormError('Le paiement doit être supérieur à 0 et ne pas dépasser le montant restant.');
      return;
    }

    const paymentRecord = { id: Date.now(), amount: payment, date: new Date().toISOString() };
    onInvoicesChange((current) => current.map((item) => (
      item.id === invoice.id
        ? {
          ...item,
          paidAmount: Math.min(item.amount, Math.round((item.paidAmount + payment) * 100) / 100),
          payments: [...item.payments, paymentRecord],
        }
        : item
    )));
    setPaymentInvoiceId(null);
    setFormError('');
    form.reset();
  };

  const openInvoiceForm = () => {
    setFormError('');
    setFormOpen(true);
  };

  const openPaymentForm = (invoice) => {
    setFormError('');
    setPaymentInvoiceId(invoice.id);
  };

  const confirmInvoiceDelete = () => {
    if (!invoiceToDelete) return;
    const updatedInvoices = invoices.filter((invoice) => invoice.id !== invoiceToDelete.id);
    onInvoicesChange(updatedInvoices);
    setCurrentPage(Math.min(currentPage, Math.max(1, Math.ceil(updatedInvoices.length / itemsPerPage))));
    setInvoiceToDelete(null);
  };

  const saveInvoiceEdit = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const patient = String(formData.get('patient') || '').trim();
    const amount = Math.round(Number(formData.get('amount')) * 100) / 100;
    const patientExists = patients.some((item) => item.name === patient) || patient === invoiceToEdit?.patient;

    if (!invoiceToEdit || !patientExists || !Number.isFinite(amount) || amount <= 0 || amount < invoiceToEdit.paidAmount) {
      setFormError('Le total doit être positif, couvrir les paiements déjà enregistrés et le patient doit être valide.');
      return;
    }

    onInvoicesChange((current) => current.map((invoice) => (
      invoice.id === invoiceToEdit.id ? { ...invoice, patient, amount } : invoice
    )));
    setInvoiceToEdit(null);
    setFormError('');
  };

  return (
    <section className="billing-page">
      <header className="inventory-heading">
        <div>
          <p className="dashboard-eyebrow">FINANCES</p>
          <h1>Facturation et paiements</h1>
          <p>Suivez les factures, les paiements reçus et les montants restants.</p>
        </div>
        <button className="dashboard-primary-button" onClick={openInvoiceForm} disabled={patients.length === 0}>
          <i className="bi bi-file-earmark-plus" aria-hidden="true"></i>
          Créer une facture
        </button>
      </header>
      {patients.length === 0 && <p className="billing-patient-notice">Ajoutez d’abord un patient dans « Patients » pour pouvoir créer une facture.</p>}

      <section className="inventory-summary billing-summary" aria-label="Résumé de la facturation">
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon asset-icon"><i className="bi bi-receipt" aria-hidden="true"></i></span>
          <div><span>Factures enregistrées</span><strong>{invoices.length}</strong></div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon product-icon"><i className="bi bi-cash-coin" aria-hidden="true"></i></span>
          <div><span>Montant encaissé</span><strong>{formatCurrency(collectedAmount)}</strong></div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon alert-icon"><i className="bi bi-hourglass-split" aria-hidden="true"></i></span>
          <div><span>Montant restant</span><strong>{formatCurrency(remainingAmount)}</strong></div>
        </article>
      </section>

      <section className="inventory-panel">
        <div className="dashboard-table-wrap">
          <table className="dashboard-table billing-table">
            <thead>
              <tr><th>Référence</th><th>Patient</th><th>Montant</th><th>Payé</th><th>Reste</th><th>Statut</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {visibleInvoices.map((invoice) => {
                const due = invoice.amount - invoice.paidAmount;
                const status = due === 0 ? 'Payée' : invoice.paidAmount > 0 ? 'Partiellement payée' : 'En attente';
                const statusClass = due === 0 ? 'badge-success' : invoice.paidAmount > 0 ? 'badge-info' : 'badge-warning';
                return (
                  <tr key={invoice.id}>
                    <td>{invoice.reference}</td>
                    <td>{invoice.patient}</td>
                    <td>{formatCurrency(invoice.amount)}</td>
                    <td>{formatCurrency(invoice.paidAmount)}</td>
                    <td>{formatCurrency(due)}</td>
                    <td><span className={`table-badge ${statusClass}`}>{status}</span></td>
                    <td className="billing-table-actions">
                      <button type="button" className="btn-edit-row" aria-label={`Modifier la facture ${invoice.reference}`} onClick={() => { setFormError(''); setInvoiceToEdit(invoice); }}>
                        <i className="bi bi-pencil" aria-hidden="true"></i>Modifier
                      </button>
                      {due > 0 && (
                        <button className="billing-payment-button" onClick={() => openPaymentForm(invoice)}>
                          Enregistrer un paiement
                        </button>
                      )}
                      <button type="button" className="btn-delete-row" aria-label={`Supprimer la facture ${invoice.reference}`} onClick={() => setInvoiceToDelete(invoice)}>
                        <i className="bi bi-trash" aria-hidden="true"></i>Supprimer
                      </button>
                    </td>
                  </tr>
                );
              })}
              {invoices.length === 0 && (
                <tr><td className="inventory-empty" colSpan="7">Aucune facture enregistrée. Utilisez « Créer une facture » pour commencer.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          page={currentPage}
          totalItems={invoices.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(value) => { setItemsPerPage(value); setCurrentPage(1); }}
        />
      </section>

      {formOpen && (
        <div className="appointment-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            setFormOpen(false);
            setFormError('');
          }
        }}>
          <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-form-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">FINANCES</p><h2 id="invoice-form-title">Créer une facture</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => { setFormOpen(false); setFormError(''); }}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">Saisissez les informations de la facture.</p>
            <form onSubmit={addInvoice}>
              <label>Patient
                <select name="patient" required defaultValue="" autoFocus>
                  <option value="" disabled>Choisir un patient</option>
                  {patients.map((patient) => (
                    <option key={`${patient.name}-${patient.phone}`} value={patient.name}>
                      {patient.name}{patient.phone ? ` · ${patient.phone}` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>Montant total (DH)<input name="amount" type="number" min="0.01" step="0.01" required /></label>
              <label>Montant déjà payé (DH)<input name="paidAmount" type="number" min="0" step="0.01" defaultValue="0" required /></label>
              {formError && <p className="billing-form-error" role="alert">{formError}</p>}
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => { setFormOpen(false); setFormError(''); }}>Annuler</button>
                <button type="submit" className="dashboard-primary-button">Enregistrer la facture</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {paymentInvoice && (
        <div className="appointment-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            setPaymentInvoiceId(null);
            setFormError('');
          }
        }}>
          <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="payment-form-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">FACTURE {paymentInvoice.reference}</p><h2 id="payment-form-title">Enregistrer un paiement</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => { setPaymentInvoiceId(null); setFormError(''); }}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">Montant restant : {formatCurrency(paymentInvoice.amount - paymentInvoice.paidAmount)}</p>
            <form onSubmit={addPayment}>
              <label>Montant du paiement (DH)<input name="payment" type="number" min="0.01" max={(paymentInvoice.amount - paymentInvoice.paidAmount).toFixed(2)} step="0.01" required autoFocus /></label>
              {formError && <p className="billing-form-error" role="alert">{formError}</p>}
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => { setPaymentInvoiceId(null); setFormError(''); }}>Annuler</button>
                <button type="submit" className="dashboard-primary-button">Enregistrer le paiement</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {invoiceToDelete && (
        <ConfirmDeleteModal
          itemName={invoiceToDelete.reference}
          itemType="la facture"
          onCancel={() => setInvoiceToDelete(null)}
          onConfirm={confirmInvoiceDelete}
        />
      )}
      {invoiceToEdit && (
        <div className="appointment-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            setInvoiceToEdit(null);
            setFormError('');
          }
        }}>
          <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="edit-invoice-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">FINANCES · {invoiceToEdit.reference}</p><h2 id="edit-invoice-title">Modifier la facture</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => { setInvoiceToEdit(null); setFormError(''); }}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">Les paiements déjà enregistrés restent inchangés.</p>
            <form onSubmit={saveInvoiceEdit}>
              <label>Patient
                <select name="patient" required defaultValue={invoiceToEdit.patient}>
                  {!patients.some((patient) => patient.name === invoiceToEdit.patient) && <option value={invoiceToEdit.patient}>{invoiceToEdit.patient}</option>}
                  {patients.map((patient) => (
                    <option key={`${patient.name}-${patient.phone}`} value={patient.name}>
                      {patient.name}{patient.phone ? ` · ${patient.phone}` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>Montant total (DH)<input name="amount" type="number" min={Math.max(0.01, invoiceToEdit.paidAmount)} step="0.01" defaultValue={invoiceToEdit.amount} required /></label>
              {formError && <p className="billing-form-error" role="alert">{formError}</p>}
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => { setInvoiceToEdit(null); setFormError(''); }}>Annuler</button>
                <button type="submit" className="dashboard-primary-button">Enregistrer les modifications</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

function DashboardCharts({ patients, appointments, currentDate }) {
  const currentWeekStart = startOfWeek(currentDate);
  const monthlyPatients = Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 5 + index, 1);
    const count = patients.filter((patient) => {
      const createdAt = new Date(patient.createdAt);
      return createdAt.getFullYear() === monthDate.getFullYear()
        && createdAt.getMonth() === monthDate.getMonth();
    }).length;

    return {
      month: monthDate.toLocaleDateString('fr-FR', { month: 'short' }),
      count,
      x: 42 + index * 59,
    };
  });
  const chartMax = Math.max(3, Math.ceil(Math.max(...monthlyPatients.map((month) => month.count)) / 3) * 3);
  const chartPoints = monthlyPatients.map((month) => ({
    ...month,
    y: 145 - (month.count / chartMax) * 110,
  }));
  const areaPoints = chartPoints.map(({ x, y }) => `${x},${y}`).join(' ');
  const areaPath = `M ${chartPoints.map(({ x, y }) => `${x} ${y}`).join(' L ')} L ${chartPoints.at(-1).x} 145 L ${chartPoints[0].x} 145 Z`;
  const chartLabels = [chartMax, Math.round(chartMax * 2 / 3), Math.round(chartMax / 3), 0];
  const monthlyAppointmentReasons = appointments
    .filter((appointment) => {
      const appointmentDate = new Date(`${appointment.date}T00:00:00`);
      return appointment.status !== 'Annulé'
        && appointmentDate.getFullYear() === currentDate.getFullYear()
        && appointmentDate.getMonth() === currentDate.getMonth();
    })
    .reduce((counts, appointment) => {
      counts.set(appointment.reason, (counts.get(appointment.reason) || 0) + 1);
      return counts;
    }, new Map());
  const sortedReasons = [...monthlyAppointmentReasons.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((first, second) => second.count - first.count || first.label.localeCompare(second.label))
    .slice(0, 4);
  const otherReasonCount = [...monthlyAppointmentReasons.values()].reduce((total, count) => total + count, 0)
    - sortedReasons.reduce((total, reason) => total + reason.count, 0);
  if (otherReasonCount > 0) sortedReasons.push({ label: 'Autres', count: otherReasonCount });
  const appointmentReasonTotal = sortedReasons.reduce((total, reason) => total + reason.count, 0);
  const appointmentReasonSegments = sortedReasons.map((reason, index) => {
    const countBefore = sortedReasons.slice(0, index).reduce((total, item) => total + item.count, 0);
    return {
      ...reason,
      color: chartColors[index % chartColors.length],
      percentage: Math.round(reason.count / appointmentReasonTotal * 100),
      start: countBefore / appointmentReasonTotal * 100,
      end: (countBefore + reason.count) / appointmentReasonTotal * 100,
    };
  });
  const pieBackground = appointmentReasonTotal
    ? `conic-gradient(${appointmentReasonSegments.map((segment) => `${segment.color} ${segment.start}% ${segment.end}%`).join(', ')})`
    : '#edf1f5';
  const appointmentStatuses = [
    { label: 'Confirmés', value: appointments.filter((appointment) => appointment.status === 'Confirmé').length, className: 'donut-confirmed', legendClass: 'legend-green' },
    { label: 'En attente', value: appointments.filter((appointment) => appointment.status === 'En attente').length, className: 'donut-pending', legendClass: 'legend-orange' },
    { label: 'Terminés', value: appointments.filter((appointment) => appointment.status === 'Terminé').length, className: 'donut-completed', legendClass: 'legend-cyan' },
    { label: 'Annulés', value: appointments.filter((appointment) => appointment.status === 'Annulé').length, className: 'donut-cancelled', legendClass: 'legend-muted' },
  ];
  const appointmentTotal = appointments.length;
  const donutCircumference = 2 * Math.PI * 52;
  let donutOffset = 0;
  const donutSegments = appointmentStatuses.map((status) => {
    const length = appointmentTotal ? status.value / appointmentTotal * donutCircumference : 0;
    const segment = { ...status, length, offset: -donutOffset };
    donutOffset += length;
    return segment;
  });
  const appointmentsByDay = Array.from({ length: 6 }, (_, index) => {
    const date = addDays(currentWeekStart, index);
    return {
      day: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
      count: appointments.filter((appointment) => appointment.date === formatDateKey(date)).length,
      x: 48 + index * 52,
    };
  });
  const appointmentChartMax = Math.max(5, Math.ceil(Math.max(...appointmentsByDay.map((day) => day.count)) / 5) * 5);
  const appointmentChartLabels = [
    appointmentChartMax,
    Math.round(appointmentChartMax * 2 / 3),
    Math.round(appointmentChartMax / 3),
    0,
  ];

  return (
    <section className="dashboard-chart-grid" aria-label="Analyses graphiques">
      <article className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-heading">
          <div><h2>Motifs des rendez-vous</h2><p>Rendez-vous non annulés · ce mois</p></div>
        </div>
        <div className="pie-chart-content">
          <div
            className={`pie-chart ${appointmentReasonTotal ? '' : 'pie-chart-empty'}`}
            style={{ background: pieBackground }}
            role="img"
            aria-label={appointmentReasonTotal
              ? `Motifs des rendez-vous : ${appointmentReasonSegments.map(({ label, percentage }) => `${label} ${percentage} %`).join(', ')}`
              : 'Aucun rendez-vous non annulé ce mois'}
          >
            {!appointmentReasonTotal && <span>0</span>}
          </div>
          <div className="dashboard-chart-legend">
            {appointmentReasonSegments.map((segment) => (
              <span key={segment.label}>
                <i className="chart-legend-dot" style={{ backgroundColor: segment.color }}></i>
                {segment.label} <strong>{segment.percentage} %</strong>
              </span>
            ))}
            {!appointmentReasonTotal && <span className="chart-empty-note">Aucun rendez-vous enregistré</span>}
          </div>
        </div>
      </article>

      <article className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-heading">
          <div><h2>Statut des rendez-vous</h2><p>Répartition des consultations planifiées</p></div>
        </div>
        <div className="donut-chart-content">
          <svg className="donut-chart" viewBox="0 0 140 140" role="img" aria-label={`Rendez-vous : ${appointmentStatuses.map((status) => `${status.value} ${status.label.toLowerCase()}`).join(', ')}`}>
            <circle className="donut-track" cx="70" cy="70" r="52" />
            {donutSegments.map((segment) => (
              <circle
                className={`donut-segment ${segment.className}`}
                cx="70"
                cy="70"
                r="52"
                key={segment.className}
                style={{ strokeDasharray: `${segment.length} ${donutCircumference}`, strokeDashoffset: segment.offset }}
              />
            ))}
            <text className="donut-total" x="70" y="67" textAnchor="middle">{appointmentTotal}</text>
            <text className="donut-caption" x="70" y="84" textAnchor="middle">rendez-vous</text>
          </svg>
          <div className="dashboard-chart-legend">
            {appointmentStatuses.map((status) => (
              <span key={status.className}><i className={`chart-legend-dot ${status.legendClass}`}></i>{status.label} <strong>{status.value}</strong></span>
            ))}
          </div>
        </div>
      </article>

      <article className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-heading">
          <div><h2>Rendez-vous par jour</h2><p>Volume des consultations cette semaine</p></div>
        </div>
        <div className="dashboard-bar-chart" role="img" aria-label={`Rendez-vous par jour : ${appointmentsByDay.map(({ day, count }) => `${day} ${count}`).join(', ')}`}>
          <svg viewBox="0 0 360 170" preserveAspectRatio="none" aria-hidden="true">
            <line className="chart-grid-line" x1="28" y1="25" x2="355" y2="25" />
            <line className="chart-grid-line" x1="28" y1="65" x2="355" y2="65" />
            <line className="chart-grid-line" x1="28" y1="105" x2="355" y2="105" />
            <line className="chart-grid-line" x1="28" y1="145" x2="355" y2="145" />
            {appointmentChartLabels.map((label, index) => <text className="bar-axis-label" x="0" y={29 + index * 40} key={`${label}-${index}`}>{label}</text>)}
            {appointmentsByDay.map(({ day, count, x }) => {
              const height = count / appointmentChartMax * 120;
              return (
              <g key={day}>
                <rect className="bar-chart-bar" x={x} y={145 - height} width="29" height={height} rx="5" />
                <text className="bar-value-label" x={x + 14.5} y={139 - height} textAnchor="middle">{count}</text>
                <text className="bar-day-label" x={x + 14.5} y="164" textAnchor="middle">{day}</text>
              </g>
              );
            })}
          </svg>
        </div>
      </article>

      <article className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-heading">
          <div><h2>Nouveaux patients</h2><p>Inscriptions enregistrées · 6 derniers mois</p></div>
        </div>
        <div className="dashboard-area-chart" role="img" aria-label={`Nouveaux patients par mois : ${monthlyPatients.map(({ month, count }) => `${month} ${count}`).join(', ')}`}>
          <svg viewBox="0 0 360 170" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="patientAreaFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#8870d8" stopOpacity=".28" />
                <stop offset="100%" stopColor="#8870d8" stopOpacity=".02" />
              </linearGradient>
            </defs>
            <line className="chart-grid-line" x1="27" y1="25" x2="355" y2="25" />
            <line className="chart-grid-line" x1="27" y1="65" x2="355" y2="65" />
            <line className="chart-grid-line" x1="27" y1="105" x2="355" y2="105" />
            <line className="chart-grid-line" x1="27" y1="145" x2="355" y2="145" />
            {chartLabels.map((label, index) => <text className="bar-axis-label" x="0" y={29 + index * 40} key={`${label}-${index}`}>{label}</text>)}
            <path className="area-chart-fill" d={areaPath} />
            <polyline className="area-chart-line" points={areaPoints} />
            {chartPoints.map(({ month, count, x, y }) => (
              <g key={month}>
                <circle className="area-chart-point" cx={x} cy={y} r="4" />
                <text className="bar-day-label" x={x} y="164" textAnchor="middle">{month}</text>
                <title>{month}: {count} nouveau(x) patient(s)</title>
              </g>
            ))}
          </svg>
        </div>
      </article>
    </section>
  );
}

function InventoryManagement({ inventory, onInventoryChange }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);

  const getStatus = (item) => {
    if (item.quantity === 0) return 'out';
    if (item.quantity <= item.minimum) return 'low';
    return 'in';
  };
  const lowStockItems = inventory.filter((item) => getStatus(item) === 'low');
  const outOfStockItems = inventory.filter((item) => getStatus(item) === 'out');
  const totalAssetValue = inventory.reduce((total, item) => total + item.quantity * item.unitPrice, 0);
  const filteredInventory = inventory.filter((item) => {
    const matchesType = typeFilter === 'all' || item.type === typeFilter;
    const status = getStatus(item);
    const matchesStatus = activeFilter === 'all'
      || status === activeFilter
      || (activeFilter === 'alerts' && (status === 'low' || status === 'out'));
    const query = search.trim().toLocaleLowerCase('fr');
    const matchesSearch = !query || [item.name, item.type, item.sku, item.supplier]
      .some((value) => value.toLocaleLowerCase('fr').includes(query));
    return matchesType && matchesStatus && matchesSearch;
  });

  const changeQuantity = (itemId, adjustment) => {
    onInventoryChange((current) => current.map((item) => item.id === itemId
      ? { ...item, quantity: Math.max(0, item.quantity + adjustment) }
      : item));
  };

  const addProduct = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const id = Date.now();
    const name = formData.get('name').trim();
    const supplier = formData.get('supplier').trim();
    if (!name || !supplier) return;

    onInventoryChange((current) => [...current, {
      id,
      name,
      type: formData.get('type'),
      sku: `DNT-${String(id).slice(-5)}`,
      supplier,
      quantity: Number(formData.get('quantity')),
      minimum: Number(formData.get('minimum')),
      unit: formData.get('unit'),
      unitPrice: Number(formData.get('unitPrice')),
    }]);
    setFormOpen(false);
    form.reset();
  };

  const filterTabs = [
    { id: 'all', label: 'Tous les produits', count: inventory.length },
    { id: 'in', label: 'En stock', count: inventory.filter((item) => getStatus(item) === 'in').length },
    { id: 'alerts', label: 'Alertes', count: lowStockItems.length + outOfStockItems.length },
  ];

  return (
    <section className="inventory-page">
      <header className="inventory-heading">
        <div>
          <p className="dashboard-eyebrow">GESTION DES FOURNITURES</p>
          <h1>Gestion du stock</h1>
          <p>Suivez les médicaments et le matériel dentaire disponibles.</p>
        </div>
        <button className="dashboard-primary-button" onClick={() => setFormOpen(true)}>
          <i className="bi bi-plus-lg" aria-hidden="true"></i>
          Nouveau produit
        </button>
      </header>

      <section className="inventory-summary" aria-label="Résumé du stock">
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon asset-icon"><i className="bi bi-currency-exchange" aria-hidden="true"></i></span>
          <div><span>Valeur du stock</span><strong>{totalAssetValue.toLocaleString('fr-FR')} DH</strong></div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon product-icon"><i className="bi bi-box-seam" aria-hidden="true"></i></span>
          <div><span>Produits référencés</span><strong>{inventory.length} <small>produits</small></strong></div>
        </article>
        <article className="inventory-alert-card">
          <span className="inventory-summary-icon alert-icon"><i className="bi bi-exclamation-triangle" aria-hidden="true"></i></span>
          <div>
            <strong>{lowStockItems.length + outOfStockItems.length} alertes de stock</strong>
            <span>{lowStockItems.length} faible · {outOfStockItems.length} en rupture</span>
          </div>
        </article>
      </section>

      <div className="inventory-stock-overview" aria-label="Répartition des produits">
        <div className="inventory-stock-bar">
          <span className="stock-bar-in" style={{ width: `${inventory.length ? inventory.filter((item) => getStatus(item) === 'in').length / inventory.length * 100 : 0}%` }}></span>
          <span className="stock-bar-low" style={{ width: `${inventory.length ? lowStockItems.length / inventory.length * 100 : 0}%` }}></span>
          <span className="stock-bar-out" style={{ width: `${inventory.length ? outOfStockItems.length / inventory.length * 100 : 0}%` }}></span>
        </div>
        <div className="inventory-stock-legend">
          <span><i className="status-dot dot-in"></i>En stock : {inventory.filter((item) => getStatus(item) === 'in').length}</span>
          <span><i className="status-dot dot-low"></i>Stock faible : {lowStockItems.length}</span>
          <span><i className="status-dot dot-out"></i>Rupture : {outOfStockItems.length}</span>
        </div>
      </div>

      {lowStockItems.length + outOfStockItems.length > 0 && (
        <div className="inventory-alert-banner" role="status">
          <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
          <span><strong>Vérifiez les niveaux de stock.</strong> {lowStockItems.length + outOfStockItems.length} produit(s) nécessitent un réapprovisionnement.</span>
          <button onClick={() => setActiveFilter('alerts')}>Voir les alertes <i className="bi bi-arrow-right" aria-hidden="true"></i></button>
        </div>
      )}

      <section className="inventory-panel">
        <div className="inventory-tabs" role="tablist" aria-label="Filtrer les produits par état">
          {filterTabs.map((tab) => (
            <button className={`inventory-tab ${activeFilter === tab.id ? 'is-active' : ''}`} role="tab" aria-selected={activeFilter === tab.id} key={tab.id} onClick={() => setActiveFilter(tab.id)}>
              {tab.label}<span>{tab.count}</span>
            </button>
          ))}
        </div>
        <div className="inventory-toolbar">
          <label className="inventory-search">
            <i className="bi bi-search" aria-hidden="true"></i>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un produit, SKU ou fournisseur..." aria-label="Rechercher dans le stock" />
          </label>
          <label className="inventory-type-filter">
            <i className="bi bi-filter" aria-hidden="true"></i>
            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filtrer par catégorie">
              <option value="all">Toutes les catégories</option>
              <option value="Médicaments">Médicaments</option>
              <option value="Matériel dentaire">Matériel dentaire</option>
            </select>
          </label>
        </div>

        <div className="inventory-table-wrap">
          <table className="inventory-table">
            <thead>
              <tr><th>Produit</th><th>Catégorie</th><th>SKU</th><th>Fournisseur</th><th>Quantité</th><th>Statut</th><th>Valeur</th></tr>
            </thead>
            <tbody>
              {filteredInventory.map((item) => {
                const status = getStatus(item);
                const statusLabels = { in: 'En stock', low: 'Stock faible', out: 'Rupture' };
                return (
                  <tr key={item.id}>
                    <td><span className={`inventory-product-icon ${item.type === 'Médicaments' ? 'medicine-product' : 'supply-product'}`}><i className={`bi ${item.type === 'Médicaments' ? 'bi-capsule' : 'bi-box2'}`} aria-hidden="true"></i></span><strong>{item.name}</strong></td>
                    <td>{item.type}</td>
                    <td className="inventory-sku">{item.sku}</td>
                    <td><i className="bi bi-building inventory-vendor-icon" aria-hidden="true"></i>{item.supplier}</td>
                    <td><div className="inventory-quantity-control">
                      <button onClick={() => changeQuantity(item.id, -1)} disabled={item.quantity === 0} aria-label={`Retirer une unité de ${item.name}`}><i className="bi bi-dash" aria-hidden="true"></i></button>
                      <strong>{item.quantity}</strong><span>{item.unit}</span>
                      <button onClick={() => changeQuantity(item.id, 1)} aria-label={`Ajouter une unité à ${item.name}`}><i className="bi bi-plus" aria-hidden="true"></i></button>
                    </div></td>
                    <td><span className={`inventory-status status-${status}`}><i></i>{statusLabels[status]}</span></td>
                    <td className="inventory-value">{(item.quantity * item.unitPrice).toLocaleString('fr-FR')} DH</td>
                  </tr>
                );
              })}
              {filteredInventory.length === 0 && (
                <tr>
                  <td className="inventory-empty" colSpan="7">
                    <div>
                      <i className={`bi ${inventory.length ? 'bi-search' : 'bi-box-seam'}`} aria-hidden="true"></i>
                      <span>{inventory.length ? 'Aucun produit ne correspond à ces filtres.' : 'Votre stock est vide. Ajoutez les produits de votre cabinet.'}</span>
                      {!inventory.length && <button className="text-button" onClick={() => setFormOpen(true)}>Ajouter un produit <i className="bi bi-arrow-right" aria-hidden="true"></i></button>}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="inventory-table-footer">Affichage de {filteredInventory.length} sur {inventory.length} produits · Données de démonstration</div>
      </section>

      {formOpen && (
        <div className="appointment-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setFormOpen(false);
        }}>
          <section className="appointment-modal inventory-modal" role="dialog" aria-modal="true" aria-labelledby="inventory-form-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">GESTION DU STOCK</p><h2 id="inventory-form-title">Ajouter un produit</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setFormOpen(false)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">Renseignez les informations de l’article et son seuil d’alerte.</p>
            <form onSubmit={addProduct}>
              <label>Nom du produit<input name="name" required autoFocus placeholder="Ex. Gants nitrile" /></label>
              <label>Catégorie<select name="type" defaultValue="Matériel dentaire"><option>Médicaments</option><option>Matériel dentaire</option></select></label>
              <div className="appointment-form-row">
                <label>Quantité initiale<input name="quantity" type="number" min="0" step="1" required defaultValue="0" /></label>
                <label>Seuil d’alerte<input name="minimum" type="number" min="0" step="1" required defaultValue="5" /></label>
              </div>
              <div className="appointment-form-row">
                <label>Unité<select name="unit" defaultValue="unités"><option>unités</option><option>boîtes</option><option>flacons</option><option>tubes</option></select></label>
                <label>Prix unitaire (DH)<input name="unitPrice" type="number" min="0" step="0.01" required defaultValue="0" /></label>
              </div>
              <label>Fournisseur<input name="supplier" required placeholder="Nom du fournisseur" /></label>
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => setFormOpen(false)}>Annuler</button>
                <button type="submit" className="dashboard-primary-button"><i className="bi bi-plus-lg" aria-hidden="true"></i>Ajouter au stock</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

const upperTeeth = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const lowerTeeth = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
const toothStatusLabels = {
  healthy: 'Sain',
  'to-treat': 'À traiter',
  completed: 'Soin réalisé',
  crown: 'Couronne',
  absent: 'Dent absente',
};
const initialToothStatuses = {
  11: 'completed',
  16: 'to-treat',
  26: 'crown',
  36: 'completed',
  44: 'to-treat',
};

function MedicalRecords({ patients, onAddPatient }) {
  const [activeTab, setActiveTab] = useState('odontogram');
  const [selectedPatient, setSelectedPatient] = useState(() => patients[0]?.name || '');
  const [toothStatuses, setToothStatuses] = useState(initialToothStatuses);
  const [toothNotes, setToothNotes] = useState({});
  const [selectedTooth, setSelectedTooth] = useState(null);
  const [draftStatus, setDraftStatus] = useState('healthy');
  const [draftNote, setDraftNote] = useState('');
  const [history, setHistory] = useState([
    { date: '18 déc. 2026', type: 'Traitement', title: 'Détartrage complet', detail: 'Séance réalisée · contrôle conseillé dans 6 mois' },
    { date: '02 oct. 2026', type: 'Diagnostic', title: 'Sensibilité dentaire', detail: 'Sensibilité légère au froid · surveillance recommandée' },
    { date: '14 juin 2026', type: 'Consultation', title: 'Bilan bucco-dentaire', detail: 'Examen de routine · hygiène satisfaisante' },
  ]);
  const [documents, setDocuments] = useState([
    { name: 'Radiographie panoramique', detail: '18 déc. 2026 · Image radiographique', icon: 'bi-image' },
    { name: 'Compte rendu de consultation', detail: '02 oct. 2026 · Document PDF', icon: 'bi-file-earmark-text' },
  ]);
  const currentPatient = patients.find((patient) => patient.name === selectedPatient) || patients[0];

  const selectTooth = (tooth) => {
    setSelectedTooth(tooth);
    setDraftStatus(toothStatuses[tooth] || 'healthy');
    setDraftNote(toothNotes[tooth] || '');
  };

  const saveToothNote = (event) => {
    event.preventDefault();
    setToothStatuses((current) => ({ ...current, [selectedTooth]: draftStatus }));
    setToothNotes((current) => ({ ...current, [selectedTooth]: draftNote.trim() }));
    setHistory((current) => [{
      date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }),
      type: draftStatus === 'completed' ? 'Traitement' : 'Diagnostic',
      title: `Dent ${selectedTooth} · ${toothStatusLabels[draftStatus]}`,
      detail: draftNote.trim() || 'Mise à jour de l’odontogramme',
    }, ...current]);
  };

  const addDocuments = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setDocuments((current) => [
      ...files.map((file) => ({
        name: file.name,
        detail: `${(file.size / 1024).toFixed(0)} Ko · Ajout local`,
        icon: file.type.startsWith('image/') ? 'bi-image' : 'bi-file-earmark-text',
      })),
      ...current,
    ]);
    event.target.value = '';
  };

  const renderTooth = (tooth, index, arch) => {
    const isUpper = arch === 'upper';
    const x = index < 8 ? 35 + index * 46 : 443 + (index - 8) * 46;
    const y = isUpper
      ? 57 + Math.abs(index - 7.5) * 2.5
      : 229 + Math.abs(index - 7.5) * 2.5;
    const status = toothStatuses[tooth] || 'healthy';
    return (
      <g
        className={`odontogram-tooth ${selectedTooth === tooth ? 'is-selected' : ''}`}
        key={tooth}
        role="button"
        tabIndex="0"
        aria-label={`Dent ${tooth} : ${toothStatusLabels[status]}`}
        aria-pressed={selectedTooth === tooth}
        onClick={() => selectTooth(tooth)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            selectTooth(tooth);
          }
        }}
        transform={`translate(${x} ${y})`}
      >
        <rect className="tooth-hit-area" x="-20" y="-27" width="40" height="80" rx="9" />
        <path className={`tooth-shape tooth-${status}`} transform={isUpper ? undefined : 'scale(1 -1)'} d="M-15 12 C-18 3 -17 -11 -12 -16 C-8 -20 -3 -16 0 -7 C3 -16 8 -20 12 -16 C17 -11 18 3 15 12 C13 17 9 17 6 11 L3 4 Q0 1 -3 4 L-6 11 C-9 17 -13 17 -15 12Z" />
        <text className="tooth-number" x="0" y="48" textAnchor="middle">{tooth}</text>
        {toothNotes[tooth] && <circle className="tooth-note-marker" cx="14" cy="-18" r="3" />}
      </g>
    );
  };

  if (!currentPatient) {
    return (
      <section className="records-content records-empty-state">
        <i className="bi bi-person-plus" aria-hidden="true"></i>
        <h1>Aucun dossier médical</h1>
        <p>Ajoutez d’abord un patient pour créer et consulter son dossier médical.</p>
        <button className="dashboard-primary-button" onClick={onAddPatient}>
          <i className="bi bi-person-plus" aria-hidden="true"></i>
          Ajouter un patient
        </button>
      </section>
    );
  }

  return (
    <section className="medical-records-page">
      <header className="records-heading">
        <div>
          <p className="dashboard-eyebrow">SUIVI DES SOINS</p>
          <h1>Dossiers médicaux</h1>
          <p>Odontogramme, historique de soins, prescriptions et documents.</p>
        </div>
        <label className="records-patient-select">
          <i className="bi bi-person" aria-hidden="true"></i>
          <select value={selectedPatient} onChange={(event) => setSelectedPatient(event.target.value)} aria-label="Choisir un patient">
            {patients.map((patient) => <option key={patient.name}>{patient.name}</option>)}
          </select>
        </label>
      </header>

      <section className="records-patient-card">
        <span className="records-patient-avatar">{currentPatient.initials}</span>
        <div className="records-patient-info">
          <h2>{currentPatient.name}</h2>
          <span>Dossier patient · Dernière visite : 18 déc. 2026</span>
        </div>
        <div className="records-patient-detail"><span>Âge</span><strong>32 ans</strong></div>
        <div className="records-patient-detail"><span>Allergies</span><strong>Aucune connue</strong></div>
        <span className="table-badge badge-info">Données de démonstration</span>
      </section>

      <div className="records-tabs" role="tablist" aria-label="Sections du dossier médical">
        {[
          { id: 'odontogram', label: 'Odontogramme', icon: 'bi-grid-3x3' },
          { id: 'history', label: 'Diagnostic & traitements', icon: 'bi-clipboard2-pulse' },
          { id: 'prescriptions', label: 'Prescriptions', icon: 'bi-prescription2' },
          { id: 'documents', label: 'Radiographies & documents', icon: 'bi-folder2-open' },
        ].map((tab) => (
          <button
            className={`records-tab ${activeTab === tab.id ? 'is-active' : ''}`}
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
          >
            <i className={`bi ${tab.icon}`} aria-hidden="true"></i>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'odontogram' && (
        <div className="records-content odontogram-content" role="tabpanel">
          <div className="records-panel-heading">
            <div><h2>Odontogramme</h2><p>Sélectionnez une dent pour consulter ou modifier son état.</p></div>
            <span className="odontogram-type"><i className="bi bi-circle" aria-hidden="true"></i> Dentition permanente</span>
          </div>
          <div className="odontogram-scroll">
            <svg className="odontogram-svg" viewBox="0 0 800 330" role="img" aria-label="Odontogramme interactif des 32 dents permanentes">
              <text className="arch-label" x="400" y="16" textAnchor="middle">MAXILLAIRE</text>
              <line className="odontogram-midline" x1="400" y1="25" x2="400" y2="311" />
              <line className="odontogram-divider" x1="15" y1="166" x2="785" y2="166" />
              {upperTeeth.map((tooth, index) => renderTooth(tooth, index, 'upper'))}
              {lowerTeeth.map((tooth, index) => renderTooth(tooth, index, 'lower'))}
              <text className="arch-label" x="400" y="326" textAnchor="middle">MANDIBULAIRE</text>
            </svg>
          </div>
          <div className="odontogram-legend">
            {Object.entries(toothStatusLabels).map(([status, label]) => (
              <span key={status}><i className={`legend-tooth tooth-${status}`}></i>{label}</span>
            ))}
          </div>
          {selectedTooth && (
            <form className="tooth-editor" onSubmit={saveToothNote}>
              <div className="tooth-editor-title"><strong>Dent {selectedTooth}</strong><span>{toothStatusLabels[toothStatuses[selectedTooth] || 'healthy']}</span></div>
              <label>État
                <select value={draftStatus} onChange={(event) => setDraftStatus(event.target.value)}>
                  {Object.entries(toothStatusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
                </select>
              </label>
              <label className="tooth-note-field">Note clinique
                <input value={draftNote} onChange={(event) => setDraftNote(event.target.value)} placeholder="Diagnostic ou soin à prévoir" />
              </label>
              <button className="dashboard-primary-button" type="submit"><i className="bi bi-check2" aria-hidden="true"></i>Enregistrer</button>
            </form>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <section className="records-content" role="tabpanel">
          <div className="records-panel-heading">
            <div><h2>Diagnostic & traitements</h2><p>Historique des consultations et des soins réalisés.</p></div>
            <span className="records-count">{history.length} entrées</span>
          </div>
          <div className="medical-history-list">
            {history.map((entry, index) => (
              <article className="medical-history-entry" key={`${entry.title}-${index}`}>
                <span className={`history-entry-icon history-${entry.type.toLowerCase()}`}><i className={`bi ${entry.type === 'Traitement' ? 'bi-bandaid' : 'bi-clipboard2-pulse'}`} aria-hidden="true"></i></span>
                <div><div className="history-entry-heading"><strong>{entry.title}</strong><span>{entry.date}</span></div><p>{entry.detail}</p><span className="history-category">{entry.type}</span></div>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'prescriptions' && (
        <section className="records-content" role="tabpanel">
          <div className="records-panel-heading">
            <div><h2>Prescriptions</h2><p>Ordonnances et recommandations médicales du patient.</p></div>
            <span className="records-count">1 ordonnance active</span>
          </div>
          <article className="prescription-card">
            <span className="document-icon prescription-icon"><i className="bi bi-prescription2" aria-hidden="true"></i></span>
            <div><strong>Ordonnance · Soins post-détartrage</strong><span>18 déc. 2026 · Ordonnance médicale</span><p>Bain de bouche antiseptique · 2 fois par jour pendant 7 jours</p></div>
            <span className="table-badge badge-success">En cours</span>
          </article>
          <div className="records-demo-note"><i className="bi bi-info-circle" aria-hidden="true"></i> Exemple de données de démonstration.</div>
        </section>
      )}

      {activeTab === 'documents' && (
        <section className="records-content" role="tabpanel">
          <div className="records-panel-heading">
            <div><h2>Radiographies & documents</h2><p>Images médicales et documents associés au dossier.</p></div>
            <label className="dashboard-primary-button records-upload-button">
              <i className="bi bi-upload" aria-hidden="true"></i>Ajouter un document
              <input type="file" accept="image/*,.pdf" multiple onChange={addDocuments} />
            </label>
          </div>
          <div className="medical-documents-list">
            {documents.map((document, index) => (
              <article className="medical-document" key={`${document.name}-${index}`}>
                <span className="document-icon"><i className={`bi ${document.icon}`} aria-hidden="true"></i></span>
                <div><strong>{document.name}</strong><span>{document.detail}</span></div>
                <i className="bi bi-three-dots document-more" aria-hidden="true"></i>
              </article>
            ))}
          </div>
          <div className="records-demo-note"><i className="bi bi-info-circle" aria-hidden="true"></i> Les fichiers ajoutés sont visibles uniquement dans cette session de démonstration.</div>
        </section>
      )}
    </section>
  );
}

export default Dashboard;