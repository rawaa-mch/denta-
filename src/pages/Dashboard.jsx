import { useState, useEffect } from 'react';
import '../styles/dashboard.css';

const navigation = [
  { id: 'overview', label: 'Dashboard', icon: 'bi-grid-1x2' },
  { id: 'patients', label: 'Patients', icon: 'bi-people' },
  { id: 'appointments', label: 'Rendez-vous', icon: 'bi-calendar2-week' },
  { id: 'records', label: 'Dossiers médicaux', icon: 'bi-clipboard2-pulse' },
  { id: 'billing', label: 'Facturation', icon: 'bi-receipt' },
  { id: 'inventory', label: 'Gestion du stock', icon: 'bi-box-seam' },
];

// Liste vide : les patients sont ajoutés manuellement par l'utilisateur
const initialPatients = [];

const initialInvoices = [
  { id: 1, ref: 'FAC-2026-084', patient: 'Sara Bennani', amount: '650 DH', status: 'Payée' },
  { id: 2, ref: 'FAC-2026-083', patient: 'Youssef Amrani', amount: '1 200 DH', status: 'En attente' },
  { id: 3, ref: 'FAC-2026-082', patient: 'Omar Mansouri', amount: '400 DH', status: 'Payée' },
  { id: 4, ref: 'FAC-2026-081', patient: 'Lina Alaoui', amount: '900 DH', status: 'Payée' },
  { id: 5, ref: 'FAC-2026-080', patient: 'Mehdi Fassi', amount: '550 DH', status: 'En attente' },
  { id: 6, ref: 'FAC-2026-079', patient: 'Imane Berrada', amount: '750 DH', status: 'Payée' },
  { id: 7, ref: 'FAC-2026-078', patient: 'Amine Tazi', amount: '1 500 DH', status: 'Payée' },
  { id: 8, ref: 'FAC-2026-077', patient: 'Salma Idrissi', amount: '350 DH', status: 'Payée' },
  { id: 9, ref: 'FAC-2026-076', patient: 'Adam Chraibi', amount: '800 DH', status: 'En attente' },
  { id: 10, ref: 'FAC-2026-075', patient: 'Kenza Zniber', amount: '600 DH', status: 'Payée' },
  { id: 11, ref: 'FAC-2026-074', patient: 'Hamza Benjelloun', amount: '950 DH', status: 'Payée' },
  { id: 12, ref: 'FAC-2026-073', patient: 'Nadia Kabbaj', amount: '450 DH', status: 'En attente' },
];

const appointments = [
  { time: '09:00', patient: 'Sara Bennani', treatment: 'Détartrage', status: 'Confirmé' },
  { time: '10:30', patient: 'Youssef Amrani', treatment: 'Consultation', status: 'En attente' },
  { time: '12:00', patient: 'Nadia Kabbaj', treatment: 'Première visite', status: 'Confirmé' },
  { time: '14:30', patient: 'Omar Mansouri', treatment: 'Contrôle', status: 'Confirmé' },
];

const revenuePoints = '0,76 48,66 96,72 144,44 192,52 240,30 288,42 336,14';
const initialInventory = [
  { id: 1, name: 'Anesthésie locale', type: 'Médicaments', sku: 'DNT-98124', supplier: 'Dentalku', quantity: 24, minimum: 8, unit: 'boîtes', unitPrice: 120 },
  { id: 2, name: 'Antiseptique buccal', type: 'Médicaments', sku: 'DNT-98123', supplier: 'PharmaDent', quantity: 7, minimum: 10, unit: 'flacons', unitPrice: 65 },
  { id: 3, name: 'Gants nitrile', type: 'Matériel dentaire', sku: 'DNT-98122', supplier: 'Barone LLC.', quantity: 8, minimum: 12, unit: 'boîtes', unitPrice: 85 },
  { id: 4, name: 'Masques chirurgicaux', type: 'Matériel dentaire', sku: 'DNT-98121', supplier: 'Dentalku', quantity: 0, minimum: 10, unit: 'boîtes', unitPrice: 40 },
  { id: 5, name: 'Composite dentaire', type: 'Matériel dentaire', sku: 'DNT-98120', supplier: 'K24', quantity: 18, minimum: 6, unit: 'unités', unitPrice: 210 },
  { id: 6, name: 'Aiguilles dentaires', type: 'Matériel dentaire', sku: 'DNT-98119', supplier: 'Barone LLC.', quantity: 30, minimum: 10, unit: 'boîtes', unitPrice: 55 },
  { id: 7, name: 'Paracétamol', type: 'Médicaments', sku: 'DNT-98118', supplier: 'PharmaDent', quantity: 5, minimum: 8, unit: 'boîtes', unitPrice: 32 },
  { id: 8, name: 'Compresses stériles', type: 'Matériel dentaire', sku: 'DNT-98117', supplier: 'Dentalku', quantity: 40, minimum: 15, unit: 'boîtes', unitPrice: 28 },
  { id: 9, name: 'Ciment dentaire', type: 'Matériel dentaire', sku: 'DNT-98116', supplier: 'K24', quantity: 12, minimum: 4, unit: 'unités', unitPrice: 175 },
  { id: 10, name: 'Gel fluoré', type: 'Médicaments', sku: 'DNT-98115', supplier: 'PharmaDent', quantity: 16, minimum: 5, unit: 'tubes', unitPrice: 90 },
  { id: 11, name: 'Miroirs dentaires', type: 'Matériel dentaire', sku: 'DNT-98114', supplier: 'Barone LLC.', quantity: 22, minimum: 8, unit: 'unités', unitPrice: 45 },
  { id: 12, name: 'Brosses à polir', type: 'Matériel dentaire', sku: 'DNT-98113', supplier: 'Dentalku', quantity: 14, minimum: 6, unit: 'boîtes', unitPrice: 60 },
];
const appointmentColors = ['blue', 'purple', 'green', 'orange'];
const initialSchedule = [
  { id: 1, day: 0, start: '09:00', duration: 60, patient: 'Sara Bennani', reason: 'Détartrage', color: 'blue' },
  { id: 2, day: 0, start: '11:00', duration: 90, patient: 'Youssef Amrani', reason: 'Consultation', color: 'purple' },
  { id: 3, day: 1, start: '10:00', duration: 60, patient: 'Nadia Kabbaj', reason: 'Première visite', color: 'green' },
  { id: 4, day: 1, start: '14:00', duration: 60, patient: 'Omar Mansouri', reason: 'Contrôle', color: 'blue' },
  { id: 5, day: 2, start: '09:30', duration: 90, patient: 'Lina Alaoui', reason: 'Soin dentaire', color: 'orange' },
  { id: 6, day: 2, start: '13:00', duration: 60, patient: 'Mehdi Fassi', reason: 'Consultation', color: 'purple' },
  { id: 7, day: 3, start: '10:00', duration: 60, patient: 'Imane Berrada', reason: 'Détartrage', color: 'blue' },
  { id: 8, day: 3, start: '15:00', duration: 90, patient: 'Amine Tazi', reason: 'Suivi orthodontique', color: 'green' },
  { id: 9, day: 4, start: '09:00', duration: 60, patient: 'Salma Idrissi', reason: 'Contrôle', color: 'purple' },
  { id: 10, day: 4, start: '12:00', duration: 90, patient: 'Adam Chraibi', reason: 'Soin dentaire', color: 'orange' },
  { id: 11, day: 5, start: '09:00', duration: 60, patient: 'Sara Bennani', reason: 'Détartrage', color: 'blue' },
  { id: 12, day: 5, start: '10:30', duration: 60, patient: 'Youssef Amrani', reason: 'Consultation', color: 'purple' },
  { id: 13, day: 5, start: '12:00', duration: 60, patient: 'Nadia Kabbaj', reason: 'Première visite', color: 'green' },
  { id: 14, day: 5, start: '14:30', duration: 60, patient: 'Omar Mansouri', reason: 'Contrôle', color: 'orange' },
];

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

// ============ COMPOSANT SIMPLE : BARRE DE PAGINATION ============
function PaginationBar({ page, totalItems, itemsPerPage, onPageChange, onItemsPerPageChange }) {
  // Nombre total de pages (minimum 1)
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const start = totalItems === 0 ? 0 : (page - 1) * itemsPerPage + 1;
  const end = Math.min(page * itemsPerPage, totalItems);

  return (
    <div className="pagination-bar">
      {/* Choix du nombre d'éléments par page : 10, 25 ou 50 */}
      <label className="pagination-size">
        Afficher
        <select
          value={itemsPerPage}
          onChange={(event) => onItemsPerPageChange(Number(event.target.value))}
        >
          <option value={10}>10</option>
          <option value={25}>25</option>
          <option value={50}>50</option>
        </select>
        éléments / page
      </label>

      <span>Affichage de {start} à {end} sur {totalItems}</span>

      {/* Boutons Précédent / Suivant */}
      <div className="pagination-controls">
        <button
          type="button"
          className="pagination-btn"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <i className="bi bi-chevron-left"></i> Précédent
        </button>
        <span className="pagination-page-info">Page {page} / {totalPages}</span>
        <button
          type="button"
          className="pagination-btn"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Suivant <i className="bi bi-chevron-right"></i>
        </button>
      </div>
    </div>
  );
}

// ============ COMPOSANT SIMPLE : MODAL DE CONFIRMATION ============
function ConfirmDeleteModal({ itemName, itemType, onCancel, onConfirm }) {
  return (
    <div
      className="appointment-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
        <div className="appointment-modal-heading">
          <div>
            <p className="dashboard-eyebrow">CONFIRMATION</p>
            <h2 id="delete-modal-title">Confirmer la suppression</h2>
          </div>
          <button type="button" className="modal-close" aria-label="Fermer" onClick={onCancel}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        {/* Message explicite avant suppression */}
        <p className="confirm-modal-message">
          Voulez-vous vraiment supprimer {itemType} <strong>« {itemName} »</strong> ?
        </p>

        <div className="confirm-modal-warning">
          <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
          Attention : cette action est définitive et ne peut pas être annulée.
        </div>

        <div className="appointment-form-actions">
          <button type="button" className="calendar-today" onClick={onCancel}>
            Annuler
          </button>
          <button type="button" className="btn-confirm-delete" onClick={onConfirm}>
            <i className="bi bi-trash" aria-hidden="true"></i>
            Oui, supprimer
          </button>
        </div>
      </section>
    </div>
  );
}

function Dashboard() {
  const [activeSection, setActiveSection] = useState('overview');
  const [inventoryItems, setInventoryItems] = useState(initialInventory);

  // Patients chargés depuis localStorage (liste vide au départ)
  const [patientItems, setPatientItems] = useState(() => {
    const saved = localStorage.getItem('patients');
    return saved ? JSON.parse(saved) : initialPatients;
  });
  const [patientFormOpen, setPatientFormOpen] = useState(false);

  const [invoiceItems, setInvoiceItems] = useState(initialInvoices);

  // Sauvegarder automatiquement les patients dans localStorage
  useEffect(() => {
    localStorage.setItem('patients', JSON.stringify(patientItems));
  }, [patientItems]);

  // États simples pour la pagination (Patients et Facturation)
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // États simples pour la suppression + message de confirmation
  const [itemToDelete, setItemToDelete] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  // Ajouter un patient manuellement depuis la modal
  const addPatient = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name').trim();
    const detail = formData.get('detail').trim() || 'Nouveau patient';
    const status = formData.get('status');
    if (!name) return;

    const initials = name
      .split(' ')
      .filter(Boolean)
      .map((mot) => mot[0].toUpperCase())
      .join('')
      .slice(0, 2);

    const newPatient = {
      id: Date.now(),
      initials,
      name,
      detail,
      status,
    };

    setPatientItems([...patientItems, newPatient]);
    setPatientFormOpen(false);
    setSuccessMessage(`Le patient « ${name} » a bien été ajouté.`);
  };

  const lowStockCount = inventoryItems.filter((item) => item.quantity > 0 && item.quantity <= item.minimum).length;

  // Quand on change de section dans le menu, on revient à la page 1
  const changeSection = (sectionId) => {
    setActiveSection(sectionId);
    setCurrentPage(1);
    setSuccessMessage('');
  };

  // Quand on change le nombre d'éléments par page (10, 25 ou 50)
  const handleItemsPerPageChange = (value) => {
    setItemsPerPage(value);
    setCurrentPage(1);
  };

  // Confirmer la suppression dans la modal
  const confirmDelete = () => {
    if (!itemToDelete) return;

    if (itemToDelete.section === 'patients') {
      const updated = patientItems.filter((p) => p.id !== itemToDelete.id);
      setPatientItems(updated);
      const maxPage = Math.max(1, Math.ceil(updated.length / itemsPerPage));
      if (currentPage > maxPage) setCurrentPage(maxPage);
      setSuccessMessage(`Le patient « ${itemToDelete.name} » a bien été supprimé.`);
    } else if (itemToDelete.section === 'billing') {
      const updated = invoiceItems.filter((f) => f.id !== itemToDelete.id);
      setInvoiceItems(updated);
      const maxPage = Math.max(1, Math.ceil(updated.length / itemsPerPage));
      if (currentPage > maxPage) setCurrentPage(maxPage);
      setSuccessMessage(`La facture « ${itemToDelete.name} » a bien été supprimée.`);
    }

    setItemToDelete(null); // Fermer la modal
  };

  const sectionContent = {
    patients: {
      eyebrow: 'VOTRE CABINET',
      title: 'Gestion des patients',
      description: 'Consultez les patients et retrouvez rapidement leurs informations.',
      action: 'Ajouter un patient',
      icon: 'bi-person-plus',
      columns: ['Patient', 'Informations', 'Statut', 'Actions'],
      itemType: 'le patient',
      rows: patientItems.map((patient) => ({
        id: patient.id,
        name: patient.name,
        cells: [patient.name, patient.detail, patient.status],
      })),
    },
    billing: {
      eyebrow: 'FINANCES',
      title: 'Facturation et paiements',
      description: 'Suivez les factures, les paiements reçus et les montants restants.',
      action: 'Créer une facture',
      icon: 'bi-file-earmark-plus',
      columns: ['Référence', 'Patient', 'Montant', 'Statut', 'Actions'],
      itemType: 'la facture',
      rows: invoiceItems.map((invoice) => ({
        id: invoice.id,
        name: invoice.ref,
        cells: [invoice.ref, invoice.patient, invoice.amount, invoice.status],
      })),
    },
  };

  const renderOverview = () => (
    <>
      <section className="dashboard-stats" aria-label="Statistiques générales">
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon patients-icon"><i className="bi bi-people" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Total patients</span>
          <strong>248</strong>
          <span className="dashboard-stat-note"><i className="bi bi-arrow-up-right" aria-hidden="true"></i> 12 nouveaux ce mois</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon appointments-icon"><i className="bi bi-calendar2-check" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Rendez-vous aujourd’hui</span>
          <strong>18</strong>
          <span className="dashboard-stat-note">4 prochains rendez-vous</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon revenue-icon"><i className="bi bi-cash-coin" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Revenus ce mois</span>
          <strong>12 500 <small>DH</small></strong>
          <span className="dashboard-stat-note"><i className="bi bi-arrow-up-right" aria-hidden="true"></i> +8,2 % vs mois dernier</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon new-patients-icon"><i className="bi bi-person-plus" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Nouveaux patients</span>
          <strong>12</strong>
          <span className="dashboard-stat-note">Depuis le début du mois</span>
        </article>
      </section>

      <section className="dashboard-overview-grid">
        <article className="dashboard-panel revenue-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Revenus du cabinet</h2>
              <p>Évolution de vos revenus sur les 8 derniers mois</p>
            </div>
            <span className="dashboard-period">Cette année <i className="bi bi-chevron-down" aria-hidden="true"></i></span>
          </div>
          <div className="revenue-total">12 500 <small>DH</small><span>+8,2 %</span></div>
          <div className="revenue-chart" role="img" aria-label="Graphique des revenus mensuels de mai à décembre">
            <div className="chart-y-labels"><span>15k</span><span>10k</span><span>5k</span><span>0</span></div>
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
            <div className="chart-x-labels"><span>Mai</span><span>Juin</span><span>Juil.</span><span>Août</span><span>Sept.</span><span>Oct.</span><span>Nov.</span><span>Déc.</span></div>
          </div>
        </article>

        <article className="dashboard-panel appointments-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Rendez-vous du jour</h2>
              <p>Samedi 19 décembre · 4 prochains</p>
            </div>
            <button className="text-button" onClick={() => setActiveSection('appointments')}>Tout voir <i className="bi bi-arrow-right" aria-hidden="true"></i></button>
          </div>
          <div className="appointment-list">
            {appointments.map((appointment) => (
              <div className="appointment-row" key={appointment.time}>
                <time>{appointment.time}</time>
                <span className="appointment-avatar">{appointment.patient.split(' ').map((part) => part[0]).join('')}</span>
                <div className="appointment-patient">
                  <strong>{appointment.patient}</strong>
                  <span>{appointment.treatment}</span>
                </div>
                <span className={`appointment-status ${appointment.status === 'Confirmé' ? 'is-confirmed' : 'is-pending'}`}>{appointment.status}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="dashboard-panel recent-patients-panel">
        <div className="dashboard-panel-heading">
          <div>
            <h2>Patients récents</h2>
            <p>Les dernières activités de vos patients</p>
          </div>
          <button className="text-button" onClick={() => changeSection('patients')}>Voir tous les patients <i className="bi bi-arrow-right" aria-hidden="true"></i></button>
        </div>
        <PatientList items={patientItems.slice(0, 4)} />
      </section>
    </>
  );

  const renderSection = () => {
    if (activeSection === 'appointments') {
      return <AppointmentCalendar />;
    }
    if (activeSection === 'records') {
      return <MedicalRecords patients={patientItems} />;
    }
    if (activeSection === 'inventory') {
      return <InventoryManagement inventory={inventoryItems} onInventoryChange={setInventoryItems} />;
    }

    const section = sectionContent[activeSection];
    if (!section) return renderOverview();

    // Calcul simple des lignes à afficher selon la page actuelle
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const visibleRows = section.rows.slice(startIndex, endIndex);

    return (
      <section className="dashboard-panel section-panel">
        <div className="section-heading">
          <div>
            <p className="dashboard-eyebrow">{section.eyebrow}</p>
            <h1>{section.title}</h1>
            <p>{section.description}</p>
          </div>
          <button
            className="dashboard-primary-button"
            onClick={() => {
              if (activeSection === 'patients') setPatientFormOpen(true);
            }}
          >
            <i className={`bi ${section.icon}`} aria-hidden="true"></i>
            {section.action}
          </button>
        </div>

        {/* Message de confirmation affiché après une suppression */}
        {successMessage && (
          <div className="delete-success-banner" role="status">
            <span><i className="bi bi-check-circle-fill" aria-hidden="true"></i>{successMessage}</span>
            <button type="button" className="delete-success-close" aria-label="Fermer le message" onClick={() => setSuccessMessage('')}>
              <i className="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
        )}

        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead><tr>{section.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.id}>
                  {row.cells.map((cell, index) => (
                    <td key={`${row.id}-${index}`}>
                      {index === row.cells.length - 1 ? <span className={`table-badge ${cell === 'Nouveau' || cell === 'En attente' || cell === 'Stock faible' ? 'badge-warning' : 'badge-success'}`}>{cell}</span> : cell}
                    </td>
                  ))}
                  <td>
                    <button
                      type="button"
                      className="btn-delete-row"
                      onClick={() => setItemToDelete({
                        id: row.id,
                        name: row.name,
                        itemType: section.itemType,
                        section: activeSection,
                      })}
                    >
                      <i className="bi bi-trash" aria-hidden="true"></i> Supprimer
                    </button>
                  </td>
                </tr>
              ))}
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={section.columns.length} style={{ textAlign: 'center', padding: '24px' }}>
                    Aucun élément à afficher.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination (10, 25 ou 50 éléments par page) */}
        <PaginationBar
          page={currentPage}
          totalItems={section.rows.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={handleItemsPerPageChange}
        />

        {/* Modal de confirmation avant suppression */}
        {itemToDelete && (
          <ConfirmDeleteModal
            itemName={itemToDelete.name}
            itemType={itemToDelete.itemType}
            onCancel={() => setItemToDelete(null)}
            onConfirm={confirmDelete}
          />
        )}

        {/* Modal simple pour ajouter un patient manuellement */}
        {patientFormOpen && (
          <div
            className="appointment-modal-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setPatientFormOpen(false);
            }}
          >
            <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="patient-form-title">
              <div className="appointment-modal-heading">
                <div>
                  <p className="dashboard-eyebrow">PATIENTS</p>
                  <h2 id="patient-form-title">Ajouter un patient</h2>
                </div>
                <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setPatientFormOpen(false)}>
                  <i className="bi bi-x-lg" aria-hidden="true"></i>
                </button>
              </div>
              <form onSubmit={addPatient}>
                <label>
                  Nom complet
                  <input name="name" required autoFocus placeholder="Ex. Sara Bennani" />
                </label>
                <label>
                  Informations (visite, téléphone...)
                  <input name="detail" placeholder="Ex. Dernière visite : 24 déc. 2026" />
                </label>
                <label>
                  Statut
                  <select name="status" defaultValue="Nouveau">
                    <option value="Nouveau">Nouveau</option>
                    <option value="Actif">Actif</option>
                  </select>
                </label>
                <div className="appointment-form-actions">
                  <button type="button" className="calendar-today" onClick={() => setPatientFormOpen(false)}>
                    Annuler
                  </button>
                  <button type="submit" className="dashboard-primary-button">
                    <i className="bi bi-person-plus" aria-hidden="true"></i> Enregistrer
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </section>
    );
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
                onClick={() => changeSection(item.id)}
                aria-current={activeSection === item.id ? 'page' : undefined}
              >
                <i className={`bi ${item.icon}`} aria-hidden="true"></i>
                {item.label}
                {item.id === 'inventory' && lowStockCount > 0 && <span className="sidebar-alert" aria-label={`${lowStockCount} produits en stock faible`}>{lowStockCount}</span>}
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
            <select value={activeSection} onChange={(event) => changeSection(event.target.value)} aria-label="Choisir une section">
              {navigation.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}
            </select>
          </div>
          {activeSection === 'overview' ? renderOverview() : renderSection()}
        </div>
      </div>
    </main>
  );
}

function AppointmentCalendar() {
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [visibleMonth, setVisibleMonth] = useState(() => new Date());
  const [view, setView] = useState('day');
  const [schedule, setSchedule] = useState(initialSchedule);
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
  const dateForColumn = (column) => view === 'day' ? selectedDate : column.date;
  const appointmentsForColumn = (column) => schedule.filter((appointment) => {
    const appointmentDate = addDays(weekStart, appointment.day);
    return sameDay(appointmentDate, dateForColumn(column));
  });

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

    if (!patient || !reason) return;

    setSchedule((current) => [...current, {
      id: Date.now(),
      day: (selectedDate.getDay() + 6) % 7,
      start,
      duration: 60,
      patient,
      reason,
      color: appointmentColors[schedule.length % appointmentColors.length],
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
          <div className="schedule-note"><i className="bi bi-info-circle" aria-hidden="true"></i> Planning de démonstration · horaires de 09:00 à 18:00</div>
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

function PatientList({ items = [], compact = false }) {
  if (items.length === 0) {
    return (
      <p style={{ color: '#8290a4', fontSize: '0.85rem', padding: '12px 0' }}>
        Aucun patient pour le moment. Ajoutez-en un dans la section Patients.
      </p>
    );
  }

  return (
    <div className={`patient-list ${compact ? 'patient-list-compact' : ''}`}>
      {items.map((patient) => (
        <div className="patient-row" key={patient.id}>
          <span className="patient-avatar">{patient.initials}</span>
          <div className="patient-info"><strong>{patient.name}</strong><span>{patient.detail}</span></div>
          <span className={`table-badge ${patient.status === 'Nouveau' ? 'badge-info' : 'badge-success'}`}>{patient.status}</span>
          <button className="row-more" aria-label={`Plus d'options pour ${patient.name}`}><i className="bi bi-three-dots" aria-hidden="true"></i></button>
        </div>
      ))}
    </div>
  );
}

function InventoryManagement({ inventory, onInventoryChange }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);

  // États simples pour la pagination et la suppression
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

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

  // Calcul simple des produits affichés sur la page actuelle
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const visibleInventory = filteredInventory.slice(startIndex, endIndex);

  const confirmDeleteProduct = () => {
    if (!itemToDelete) return;
    const updated = inventory.filter((item) => item.id !== itemToDelete.id);
    onInventoryChange(updated);
    const remainingFiltered = Math.max(0, filteredInventory.length - 1);
    const maxPage = Math.max(1, Math.ceil(remainingFiltered / itemsPerPage));
    if (currentPage > maxPage) setCurrentPage(maxPage);
    setSuccessMessage(`Le produit « ${itemToDelete.name} » a bien été supprimé.`);
    setItemToDelete(null);
  };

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

      {successMessage && (
        <div className="delete-success-banner" role="status">
          <span><i className="bi bi-check-circle-fill" aria-hidden="true"></i>{successMessage}</span>
          <button type="button" className="delete-success-close" aria-label="Fermer le message" onClick={() => setSuccessMessage('')}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      )}

      <section className="inventory-panel">
        <div className="inventory-tabs" role="tablist" aria-label="Filtrer les produits par état">
          {filterTabs.map((tab) => (
            <button className={`inventory-tab ${activeFilter === tab.id ? 'is-active' : ''}`} role="tab" aria-selected={activeFilter === tab.id} key={tab.id} onClick={() => { setActiveFilter(tab.id); setCurrentPage(1); }}>
              {tab.label}<span>{tab.count}</span>
            </button>
          ))}
        </div>
        <div className="inventory-toolbar">
          <label className="inventory-search">
            <i className="bi bi-search" aria-hidden="true"></i>
            <input value={search} onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }} placeholder="Rechercher un produit, SKU ou fournisseur..." aria-label="Rechercher dans le stock" />
          </label>
          <label className="inventory-type-filter">
            <i className="bi bi-filter" aria-hidden="true"></i>
            <select value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setCurrentPage(1); }} aria-label="Filtrer par catégorie">
              <option value="all">Toutes les catégories</option>
              <option value="Médicaments">Médicaments</option>
              <option value="Matériel dentaire">Matériel dentaire</option>
            </select>
          </label>
        </div>

        <div className="inventory-table-wrap">
          <table className="inventory-table">
            <thead>
              <tr><th>Produit</th><th>Catégorie</th><th>SKU</th><th>Fournisseur</th><th>Quantité</th><th>Statut</th><th>Valeur</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {visibleInventory.map((item) => {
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
                    <td>
                      <button
                        type="button"
                        className="btn-delete-row"
                        onClick={() => setItemToDelete(item)}
                      >
                        <i className="bi bi-trash" aria-hidden="true"></i> Supprimer
                      </button>
                    </td>
                  </tr>
                );
              })}
              {visibleInventory.length === 0 && (
                <tr><td className="inventory-empty" colSpan="8">Aucun produit ne correspond à ces filtres.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="inventory-table-footer">
          <PaginationBar
            page={currentPage}
            totalItems={filteredInventory.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={(value) => { setItemsPerPage(value); setCurrentPage(1); }}
          />
        </div>
      </section>

      {/* Modal de confirmation avant suppression d'un produit */}
      {itemToDelete && (
        <ConfirmDeleteModal
          itemName={itemToDelete.name}
          itemType="le produit"
          onCancel={() => setItemToDelete(null)}
          onConfirm={confirmDeleteProduct}
        />
      )}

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

function MedicalRecords({ patients = [] }) {
  const [activeTab, setActiveTab] = useState('odontogram');
  const [selectedPatient, setSelectedPatient] = useState(patients[0]?.name || '');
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

  if (!currentPatient) {
    return (
      <section className="dashboard-panel section-panel">
        <div className="section-heading">
          <div>
            <p className="dashboard-eyebrow">SUIVI DES SOINS</p>
            <h1>Dossiers médicaux</h1>
            <p>Aucun patient enregistré pour le moment. Ajoutez un patient dans la section Patients.</p>
          </div>
        </div>
      </section>
    );
  }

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