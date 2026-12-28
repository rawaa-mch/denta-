import { useEffect, useState } from 'react';
import { useLangue } from '../i18n/i18n.jsx';
import '../styles/dashboard.css';
import {
  DASHBOARD_STORAGE_KEYS,
  chargerDonneesTableauDeBord,
  reinitialiserDonneesTableauDeBord,
} from '../components/dashboard/dashboardHelpers';
import DashboardOverview from '../components/dashboard/DashboardOverview';
import PatientsSection from '../components/dashboard/PatientsSection';
import AppointmentsSection from '../components/dashboard/AppointmentsSection';
import BillingSection from '../components/dashboard/BillingSection';
import InventorySection from '../components/dashboard/InventorySection';
import MedicalRecordsSection from '../components/dashboard/MedicalRecordsSection';

// Menu latéral du tableau de bord
const navigation = [
  { id: 'overview', labelKey: 'dash.nav.overview', icon: 'bi-grid-1x2' },
  { id: 'patients', labelKey: 'dash.nav.patients', icon: 'bi-people' },
  { id: 'appointments', labelKey: 'dash.nav.appointments', icon: 'bi-calendar2-week' },
  { id: 'records', labelKey: 'dash.nav.records', icon: 'bi-clipboard2-pulse' },
  { id: 'billing', labelKey: 'dash.nav.billing', icon: 'bi-receipt' },
  { id: 'inventory', labelKey: 'dash.nav.inventory', icon: 'bi-box-seam' },
];

// Clés utilisées dans localStorage
const {
  patients: PATIENT_KEY,
  inventory: INVENTORY_KEY,
  appointments: APPOINTMENT_KEY,
  invoices: INVOICE_KEY,
} = DASHBOARD_STORAGE_KEYS;

function Dashboard() {
  const { t } = useLangue();
  const [activeSection, definirSectionActive] = useState('overview');
  const [dataLoaded, definirDonneesChargees] = useState(false);
  const [loadError, definirErreurChargement] = useState('');
  const [loadAttempt, definirTentativeChargement] = useState(0);
  const [resetOpen, definirConfirmationReinitialisation] = useState(false);
  const [resetting, definirReinitialisationEnCours] = useState(false);
  const [resetError, definirErreurReinitialisation] = useState('');
  const [patientList, definirListePatients] = useState([]);
  const [inventoryItems, definirProduits] = useState([]);
  const [appointmentList, definirListeRendezVous] = useState([]);
  const [invoiceList, definirFactures] = useState([]);

  useEffect(() => {
    let isMounted = true;

    async function initialiserTableauDeBord() {
      definirDonneesChargees(false);
      definirErreurChargement('');

      try {
        const data = await chargerDonneesTableauDeBord();
        if (!isMounted) return;

        definirListePatients(data.patients);
        definirProduits(data.inventory);
        definirListeRendezVous(data.appointments);
        definirFactures(data.invoices);
        definirDonneesChargees(true);
      } catch (error) {
        console.error('Erreur de chargement du tableau de bord :', error);
        if (isMounted) {
          definirErreurChargement(error instanceof Error ? error.message : 'common.unknownError');
        }
      }
    }

    initialiserTableauDeBord();

    return () => {
      isMounted = false;
    };
  }, [loadAttempt]);

  // 2. Sauvegarde automatique dans localStorage dès qu'une liste change
  useEffect(() => {
    if (!dataLoaded) return;
    localStorage.setItem(PATIENT_KEY, JSON.stringify(patientList));
  }, [dataLoaded, patientList]);

  useEffect(() => {
    if (!dataLoaded) return;
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(inventoryItems));
  }, [dataLoaded, inventoryItems]);

  useEffect(() => {
    if (!dataLoaded) return;
    localStorage.setItem(APPOINTMENT_KEY, JSON.stringify(appointmentList));
  }, [dataLoaded, appointmentList]);

  useEffect(() => {
    if (!dataLoaded) return;
    localStorage.setItem(INVOICE_KEY, JSON.stringify(invoiceList));
  }, [dataLoaded, invoiceList]);

  // 3. Compter les produits en alerte de stock
  const inventoryAlertCount = inventoryItems.filter((item) => item.quantity <= item.minimum).length;

  // 4. Mettre à jour le nom d'un patient dans ses rendez-vous et factures s'il est renommé
  const mettreAJourNomPatient = (oldName, newName) => {
    definirListeRendezVous(
      appointmentList.map((a) => (a.patient === oldName ? { ...a, patient: newName } : a))
    );
    definirFactures(
      invoiceList.map((inv) => (inv.patient === oldName ? { ...inv, patient: newName } : inv))
    );
  };

  const reinitialiserDonnees = async () => {
    definirReinitialisationEnCours(true);
    definirErreurReinitialisation('');
    try {
      await reinitialiserDonneesTableauDeBord();
      window.location.reload();
    } catch (error) {
      console.error('Erreur de réinitialisation des données :', error);
      definirErreurReinitialisation(
        error instanceof Error ? error.message : 'common.resetFailed'
      );
      definirReinitialisationEnCours(false);
    }
  };

  // 5. Choisir le composant à afficher selon le menu sélectionné
  const afficherContenu = () => {
    if (activeSection === 'patients') {
      return (
        <PatientsSection
          patients={patientList}
          mettreAJourPatients={definirListePatients}
          apresRenommerPatient={mettreAJourNomPatient}
        />
      );
    }

    if (activeSection === 'appointments') {
      return (
        <AppointmentsSection
          appointments={appointmentList}
          mettreAJourRendezVous={definirListeRendezVous}
        />
      );
    }

    if (activeSection === 'records') {
      return (
        <MedicalRecordsSection
          patients={patientList}
          ajouterPatient={() => definirSectionActive('patients')}
        />
      );
    }

    if (activeSection === 'billing') {
      return (
        <BillingSection
          invoices={invoiceList}
          mettreAJourFactures={definirFactures}
          patients={patientList}
        />
      );
    }

    if (activeSection === 'inventory') {
      return (
        <InventorySection
          inventory={inventoryItems}
          mettreAJourStock={definirProduits}
        />
      );
    }

    return (
      <DashboardOverview
        patients={patientList}
        appointments={appointmentList}
        invoices={invoiceList}
        inventoryAlertCount={inventoryAlertCount}
        naviguerVers={definirSectionActive}
      />
    );
  };

  if (!dataLoaded) {
    return (
      <main className="dashboard-page">
        <div className="dashboard-load-state" role={loadError ? 'alert' : 'status'}>
          {loadError ? (
            <>
              <p>{t('common.dashboardLoadError')} {t(loadError)}</p>
              <button type="button" className="dashboard-primary-button" onClick={() => definirTentativeChargement((attempt) => attempt + 1)}>
                {t('common.retry')}
              </button>
            </>
          ) : (
            <p>{t('common.loadingDashboard')}</p>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="dashboard-page">
      <div className="dashboard-layout">
        {/* Menu de navigation à gauche */}
        <aside className="dashboard-sidebar" aria-label={t('dash.sidebar.navAria')}>
          <div className="sidebar-title">{t('dash.space')}</div>
          <nav>
            {navigation.map((item) => (
              <button
                className={`dashboard-nav-link ${activeSection === item.id ? 'is-active' : ''}`}
                key={item.id}
                onClick={() => definirSectionActive(item.id)}
                aria-current={activeSection === item.id ? 'page' : undefined}
              >
                <i className={`bi ${item.icon}`} aria-hidden="true"></i>
                {t(item.labelKey)}
                {item.id === 'inventory' && inventoryAlertCount > 0 && (
                  <span className="sidebar-alert" aria-label={`${inventoryAlertCount} ${t('common.stockAlerts')}`}>
                    {inventoryAlertCount}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="sidebar-help">
            <i className="bi bi-info-circle" aria-hidden="true"></i>
            <div>
              <strong>{t('dash.helpTitle')}</strong>
              <span>{t('dash.helpText')}</span>
            </div>
          </div>
          <button
            type="button"
            className="dashboard-reset-button"
            onClick={() => { definirErreurReinitialisation(''); definirConfirmationReinitialisation(true); }}
          >
            <i className="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
            {t('dash.reset')}
          </button>
        </aside>

        {/* Contenu principal à droite */}
        <div className="dashboard-content">
          <div className="dashboard-mobile-heading">
            <span>{t('dash.space')}</span>
            <select
              value={activeSection}
              onChange={(e) => definirSectionActive(e.target.value)}
              aria-label={t('dash.chooseSection')}
            >
              {navigation.map((item) => (
                <option value={item.id} key={item.id}>{t(item.labelKey)}</option>
              ))}
            </select>
            <button
              type="button"
              className="dashboard-reset-button dashboard-reset-button-mobile"
              aria-label={t('dash.reset')}
              onClick={() => { definirErreurReinitialisation(''); definirConfirmationReinitialisation(true); }}
            >
              <i className="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
            </button>
          </div>

          {afficherContenu()}
        </div>
      </div>
      {resetOpen && (
        <div className="appointment-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !resetting) definirConfirmationReinitialisation(false);
        }}>
          <section className="appointment-modal" role="alertdialog" aria-modal="true" aria-labelledby="reset-dialog-title">
            <div className="appointment-modal-heading">
              <div>
                <p className="dashboard-eyebrow">{t('dash.resetEyebrow')}</p>
                <h2 id="reset-dialog-title">{t('dash.resetTitle')}</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                aria-label={t('common.close')}
                disabled={resetting}
                onClick={() => definirConfirmationReinitialisation(false)}
              >
                <i className="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            </div>
            <p className="confirm-modal-message">
              {t('dash.resetMessage')}
            </p>
            <div className="confirm-modal-warning">
              <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
              {t('dash.resetWarning')}
            </div>
            {resetError && <p className="billing-form-error" role="alert">{t(resetError)}</p>}
            <div className="appointment-form-actions">
              <button
                type="button"
                className="calendar-today"
                disabled={resetting}
                onClick={() => definirConfirmationReinitialisation(false)}
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                className="btn-confirm-delete"
                disabled={resetting}
                onClick={reinitialiserDonnees}
              >
                <i className="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
                {resetting ? t('dash.resetInProgress') : t('dash.resetTitle')}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default Dashboard;
