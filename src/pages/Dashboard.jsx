import { useEffect, useState } from 'react';
import '../styles/dashboard.css';
import { loadFromStorage } from '../components/dashboard/dashboardHelpers';
import DashboardOverview from '../components/dashboard/DashboardOverview';
import PatientsSection from '../components/dashboard/PatientsSection';
import AppointmentsSection from '../components/dashboard/AppointmentsSection';
import BillingSection from '../components/dashboard/BillingSection';
import InventorySection from '../components/dashboard/InventorySection';
import MedicalRecordsSection from '../components/dashboard/MedicalRecordsSection';

// Menu latéral du tableau de bord
const navigation = [
  { id: 'overview', label: 'Dashboard', icon: 'bi-grid-1x2' },
  { id: 'patients', label: 'Patients', icon: 'bi-people' },
  { id: 'appointments', label: 'Rendez-vous', icon: 'bi-calendar2-week' },
  { id: 'records', label: 'Dossiers médicaux', icon: 'bi-clipboard2-pulse' },
  { id: 'billing', label: 'Facturation', icon: 'bi-receipt' },
  { id: 'inventory', label: 'Gestion du stock', icon: 'bi-box-seam' },
];

// Clés utilisées dans localStorage
const PATIENT_KEY = 'denta-patients';
const INVENTORY_KEY = 'denta-inventory';
const APPOINTMENT_KEY = 'denta-appointments';
const INVOICE_KEY = 'denta-invoices';

function Dashboard() {
  const [activeSection, setActiveSection] = useState('overview');

  // 1. Chargement initial des données depuis localStorage (tableaux vides par défaut)
  const [patientList, setPatientList] = useState(() => loadFromStorage(PATIENT_KEY));
  const [inventoryItems, setInventoryItems] = useState(() => loadFromStorage(INVENTORY_KEY));
  const [appointmentList, setAppointmentList] = useState(() => loadFromStorage(APPOINTMENT_KEY));
  const [invoiceList, setInvoiceList] = useState(() => loadFromStorage(INVOICE_KEY));

  // 2. Sauvegarde automatique dans localStorage dès qu'une liste change
  useEffect(() => {
    localStorage.setItem(PATIENT_KEY, JSON.stringify(patientList));
  }, [patientList]);

  useEffect(() => {
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(inventoryItems));
  }, [inventoryItems]);

  useEffect(() => {
    localStorage.setItem(APPOINTMENT_KEY, JSON.stringify(appointmentList));
  }, [appointmentList]);

  useEffect(() => {
    localStorage.setItem(INVOICE_KEY, JSON.stringify(invoiceList));
  }, [invoiceList]);

  // 3. Compter les produits en alerte de stock
  const inventoryAlertCount = inventoryItems.filter((item) => item.quantity <= item.minimum).length;

  // 4. Mettre à jour le nom d'un patient dans ses rendez-vous et factures s'il est renommé
  const handlePatientRenamed = (oldName, newName) => {
    setAppointmentList(
      appointmentList.map((a) => (a.patient === oldName ? { ...a, patient: newName } : a))
    );
    setInvoiceList(
      invoiceList.map((inv) => (inv.patient === oldName ? { ...inv, patient: newName } : inv))
    );
  };

  // 5. Choisir le composant à afficher selon le menu sélectionné
  const renderContent = () => {
    if (activeSection === 'patients') {
      return (
        <PatientsSection
          patients={patientList}
          onPatientsChange={setPatientList}
          onPatientRenamed={handlePatientRenamed}
        />
      );
    }

    if (activeSection === 'appointments') {
      return (
        <AppointmentsSection
          appointments={appointmentList}
          onAppointmentsChange={setAppointmentList}
        />
      );
    }

    if (activeSection === 'records') {
      return (
        <MedicalRecordsSection
          patients={patientList}
          onAddPatient={() => setActiveSection('patients')}
        />
      );
    }

    if (activeSection === 'billing') {
      return (
        <BillingSection
          invoices={invoiceList}
          onInvoicesChange={setInvoiceList}
          patients={patientList}
        />
      );
    }

    if (activeSection === 'inventory') {
      return (
        <InventorySection
          inventory={inventoryItems}
          onInventoryChange={setInventoryItems}
        />
      );
    }

    return (
      <DashboardOverview
        patients={patientList}
        appointments={appointmentList}
        invoices={invoiceList}
        inventoryAlertCount={inventoryAlertCount}
        onNavigate={setActiveSection}
      />
    );
  };

  return (
    <main className="dashboard-page">
      <div className="dashboard-layout">
        {/* Menu de navigation à gauche */}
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
                {item.id === 'inventory' && inventoryAlertCount > 0 && (
                  <span className="sidebar-alert" aria-label={`${inventoryAlertCount} alertes de stock`}>
                    {inventoryAlertCount}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="sidebar-help">
            <i className="bi bi-info-circle" aria-hidden="true"></i>
            <div>
              <strong>Besoin d’aide ?</strong>
              <span>Contactez l’assistance du cabinet.</span>
            </div>
          </div>
        </aside>

        {/* Contenu principal à droite */}
        <div className="dashboard-content">
          <div className="dashboard-mobile-heading">
            <span>ESPACE CABINET</span>
            <select
              value={activeSection}
              onChange={(e) => setActiveSection(e.target.value)}
              aria-label="Choisir une section"
            >
              {navigation.map((item) => (
                <option value={item.id} key={item.id}>{item.label}</option>
              ))}
            </select>
          </div>

          {renderContent()}
        </div>
      </div>
    </main>
  );
}

export default Dashboard;
