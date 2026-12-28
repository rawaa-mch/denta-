import { useState } from 'react';
import { afficherAge, MEDICAL_RECORDS_STORAGE_KEY } from './dashboardHelpers';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import { useLangue } from '../../i18n/i18n.jsx';

function creerDossierMedicalVide() {
  return { history: [], documents: [], prescriptions: [] };
}

function lireDossiersMedicaux(t) {
  const donnees = localStorage.getItem(MEDICAL_RECORDS_STORAGE_KEY);
  if (donnees === null) return { records: {}, error: '' };
  try {
    const records = JSON.parse(donnees);
    if (!records || Array.isArray(records) || typeof records !== 'object') {
      throw new Error(t('dash.records.invalidFormat'));
    }
    const dossiersValides = Object.entries(records).every(([, dossier]) => (
      dossier && !Array.isArray(dossier) && typeof dossier === 'object'
      && Array.isArray(dossier.history)
      && Array.isArray(dossier.documents)
      && Array.isArray(dossier.prescriptions)
    ));
    if (!dossiersValides) {
      throw new Error(t('dash.records.invalidFormat'));
    }
    return {
      records: Object.fromEntries(Object.entries(records).map(([id, dossier]) => [
        id,
        { ...creerDossierMedicalVide(), ...dossier },
      ])),
      error: '',
    };
  } catch (error) {
    console.error(t('dash.records.readErrorLog'), error);
    return { records: {}, error: t('dash.records.storageReadError') };
  }
}

function traduireValeurDossier(valeur, t) {
  if (valeur === 'Nouveau') return t('dash.patients.statusNew');
  if (valeur === 'Actif') return t('dash.patients.statusActive');
  if (valeur === 'Femme') return t('dash.patients.genderFemale');
  if (valeur === 'Homme') return t('dash.patients.genderMale');
  if (valeur === 'Non précisé') return t('dash.patients.genderUnspecified');
  if (valeur === 'Non renseigné') return t('dash.patients.notSpecified');
  if (valeur === 'Aucune connue') return t('dash.patients.noKnownAllergies');
  if (valeur === 'Consultation') return t('dash.records.typeConsultation');
  if (valeur === 'Diagnostic') return t('dash.records.typeDiagnostic');
  if (valeur === 'Traitement') return t('dash.records.typeTreatment');
  return valeur;
}

// Section Dossiers médicaux : historique, prescriptions et documents
function MedicalRecordsSection({ patients, ajouterPatient }) {
  const { t } = useLangue();
  const [activeTab, definirOngletActif] = useState('history');
  const [selectedPatientId, definirPatientSelectionne] = useState(() => patients[0]?.id ?? '');
  const [initialStorage] = useState(() => lireDossiersMedicaux(t));
  const [recordsByPatient, definirDossiersMedicaux] = useState(initialStorage.records);
  const [storageError, definirErreurStockage] = useState(initialStorage.error);
  const [allowStorageWrite, autoriserEcritureStockage] = useState(!initialStorage.error);
  const [historyDraft, definirHistoriqueProvisoire] = useState({ type: 'Consultation', title: '', detail: '' });
  const [historyToEdit, definirHistoriqueAModifier] = useState(null);
  const [prescriptionDraft, definirOrdonnanceProvisoire] = useState({ title: '', detail: '' });
  const [editingPrescriptionId, definirOrdonnanceAModifier] = useState(null);
  const [entryToDelete, definirEntreeASupprimer] = useState(null);
  const [recordSuccess, definirMessageSucces] = useState('');

  const [exportDate] = useState(() => new Date().toLocaleDateString('fr-FR'));

  const currentPatient = patients.find((p) => String(p.id) === String(selectedPatientId)) || patients[0];
  const currentRecord = currentPatient
    ? recordsByPatient[String(currentPatient.id)] || creerDossierMedicalVide()
    : creerDossierMedicalVide();
  const { history, documents, prescriptions } = currentRecord;

  const mettreAJourDossier = (modifications) => {
    if (!currentPatient || !allowStorageWrite) return false;
    const dossiersMisAJour = {
      ...recordsByPatient,
      [String(currentPatient.id)]: {
        ...(recordsByPatient[String(currentPatient.id)] || creerDossierMedicalVide()),
        ...modifications,
      },
    };
    try {
      localStorage.setItem(MEDICAL_RECORDS_STORAGE_KEY, JSON.stringify(dossiersMisAJour));
      definirDossiersMedicaux(dossiersMisAJour);
      return true;
    } catch (error) {
      console.error(t('dash.records.saveErrorLog'), error);
      definirErreurStockage(t('dash.records.storageWriteError'));
      autoriserEcritureStockage(false);
      return false;
    }
  };

  // Si aucun patient n'est enregistré, afficher un message clair
  if (!currentPatient) {
    return (
      <section className="records-content records-empty-state">
        <i className="bi bi-person-plus" aria-hidden="true"></i>
        <h1>{t('dash.records.noRecords')}</h1>
        <p>{t('dash.records.addPatientFirst')}</p>
        <button className="dashboard-primary-button" onClick={ajouterPatient}>
          <i className="bi bi-person-plus" aria-hidden="true"></i>
          {t('dash.patients.addPatient')}
        </button>
      </section>
    );
  }

  const enregistrerEntreeHistorique = (e) => {
    e.preventDefault();
    if (!historyDraft.title.trim() || !historyDraft.detail.trim()) return;
    const entry = {
      ...(historyToEdit || {}),
      id: historyToEdit ? historyToEdit.id : Date.now(),
      date: historyToEdit ? historyToEdit.date : new Date().toLocaleDateString('fr-FR'),
      type: historyDraft.type,
      title: historyDraft.title.trim(),
      detail: historyDraft.detail.trim(),
    };
    if (!mettreAJourDossier({
      history: historyToEdit
        ? history.map((item) => item.id === historyToEdit.id ? entry : item)
        : [entry, ...history],
    })) return;
    definirHistoriqueProvisoire({ type: 'Consultation', title: '', detail: '' });
    definirHistoriqueAModifier(null);
    definirMessageSucces(t('dash.records.entrySaved'));
  };

  const enregistrerOrdonnance = (e) => {
    e.preventDefault();
    if (!prescriptionDraft.title.trim() || !prescriptionDraft.detail.trim()) return;
    const prescription = {
      ...(editingPrescriptionId ? prescriptions.find((item) => item.id === editingPrescriptionId) : {}),
      id: editingPrescriptionId || Date.now(),
      title: prescriptionDraft.title.trim(),
      detail: prescriptionDraft.detail.trim(),
      date: editingPrescriptionId
        ? prescriptions.find((item) => item.id === editingPrescriptionId)?.date
        : new Date().toLocaleDateString('fr-FR'),
    };
    if (!mettreAJourDossier({
      prescriptions: editingPrescriptionId
        ? prescriptions.map((item) => item.id === editingPrescriptionId ? prescription : item)
        : [prescription, ...prescriptions],
    })) return;
    definirOrdonnanceProvisoire({ title: '', detail: '' });
    definirOrdonnanceAModifier(null);
    definirMessageSucces(t('dash.records.prescriptionSaved'));
  };

  const confirmerSuppressionEntree = () => {
    if (!entryToDelete) return;
    const collection = currentRecord[entryToDelete.kind];
    if (!mettreAJourDossier({
      [entryToDelete.kind]: collection.filter((item) => item.id !== entryToDelete.item.id),
    })) return;
    definirMessageSucces(t('dash.records.entryDeleted'));
    definirEntreeASupprimer(null);
  };

  // Les fichiers originaux restent locaux à la session ; leurs fiches sont persistées.
  const ajouterDocuments = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newDocs = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      newDocs.push({
        id: `${Date.now()}-${i}`,
        name: file.name,
        detail: `${Math.round(file.size / 1024)} ${t('dash.records.kbLocal')}`,
        icon: file.type.startsWith('image/') ? 'bi-image' : 'bi-file-earmark-text',
      });
    }

    if (!mettreAJourDossier({ documents: [...newDocs, ...documents] })) return;
    e.target.value = '';
  };

  // Exporter le dossier médical complet en PDF (via la fenêtre d'impression du navigateur)
  const exporterDossierPdf = () => {
    const oldTitle = document.title;
    document.title = `${t('dash.records.printFilePrefix')}${currentPatient.name.split(' ').join('-')}`;

    window.onafterprint = () => {
      document.title = oldTitle;
      window.onafterprint = null;
    };

    window.print();
  };

  let ageText = afficherAge(currentPatient.birthDate, currentPatient.birthYear);
  if (currentPatient.birthDate) {
    ageText += ` (${currentPatient.birthDate})`;
  } else if (currentPatient.birthYear) {
    ageText += ` (${currentPatient.birthYear})`;
  }

  // Informations résumées du patient
  const patientSubtitle = [];
  if (currentPatient.gender && currentPatient.gender !== 'Non précisé') patientSubtitle.push(traduireValeurDossier(currentPatient.gender, t));
  if (currentPatient.bloodGroup && currentPatient.bloodGroup !== 'Non renseigné') patientSubtitle.push(`${t('dash.records.bloodGroupPrefix')} ${traduireValeurDossier(currentPatient.bloodGroup, t)}`);
  if (currentPatient.phone) patientSubtitle.push(currentPatient.phone);

  const hasAllergy = currentPatient.allergies && currentPatient.allergies !== 'Aucune connue';

  return (
    <section className="medical-records-page">
      <header className="records-heading">
        <div>
          <p className="dashboard-eyebrow">{t('dash.records.eyebrow')}</p>
          <h1>{t('dash.nav.records')}</h1>
          <p>{t('dash.records.subtitle')}</p>
        </div>
        <div className="records-actions">
          <label className="records-patient-select">
            <i className="bi bi-person" aria-hidden="true"></i>
            <select value={String(currentPatient.id)} onChange={(e) => definirPatientSelectionne(e.target.value)} aria-label={t('dash.records.choosePatient')}>
              {patients.map((p) => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
            </select>
          </label>
          <button type="button" className="dashboard-primary-button" onClick={exporterDossierPdf}>
            <i className="bi bi-file-earmark-pdf" aria-hidden="true"></i>
            {t('common.pdf')}
          </button>
        </div>
      </header>

      {storageError && <p className="billing-form-error" role="alert">{storageError}</p>}
      {recordSuccess && <p className="delete-success-banner" role="status">{recordSuccess}</p>}

      <section className="records-patient-card">
        <span className="records-patient-avatar">{currentPatient.initials}</span>
        <div className="records-patient-info">
          <h2>{currentPatient.name}</h2>
          <span>{patientSubtitle.join(' · ') || t('dash.patients.recordPrefix')}</span>
        </div>
        <div className="records-patient-detail">
          <span>{t('dash.patients.age')}</span>
          <strong>{ageText}</strong>
        </div>
        <div className="records-patient-detail">
          <span>{t('dash.patients.allergies')}</span>
          <strong className={hasAllergy ? 'text-allergy-alert' : ''}>
            {traduireValeurDossier(currentPatient.allergies || 'Aucune connue', t)}
          </strong>
        </div>
        <span className={`table-badge ${currentPatient.status === 'Nouveau' ? 'badge-info' : 'badge-success'}`}>
          {traduireValeurDossier(currentPatient.status, t)}
        </span>
      </section>

      <div className="records-tabs" role="tablist" aria-label={t('dash.records.tabsAria')}>
        {[
          { id: 'history', label: t('dash.records.tabHistory'), icon: 'bi-clipboard2-pulse' },
          { id: 'prescriptions', label: t('dash.records.prescriptions'), icon: 'bi-prescription2' },
          { id: 'documents', label: t('dash.records.tabDocuments'), icon: 'bi-folder2-open' },
        ].map((tab) => (
          <button
            className={`records-tab ${activeTab === tab.id ? 'is-active' : ''}`}
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => definirOngletActif(tab.id)}
          >
            <i className={`bi ${tab.icon}`} aria-hidden="true"></i>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'history' && (
        <section className="records-content" role="tabpanel">
          <div className="records-panel-heading">
            <div><h2>{t('dash.records.tabHistory')}</h2><p>{t('dash.records.historySubtitle')}</p></div>
            <span className="records-count">{history.length} {t('dash.records.entriesCount')}</span>
          </div>
          <form className="records-entry-form" onSubmit={enregistrerEntreeHistorique}>
            <h3>{historyToEdit ? t('dash.records.editEntry') : t('dash.records.addToRecord')}</h3>
            <div className="appointment-form-row">
              <label>{t('dash.records.entryType')}
                <select value={historyDraft.type} onChange={(e) => definirHistoriqueProvisoire({ ...historyDraft, type: e.target.value })}>
                  <option value="Consultation">{t('dash.records.typeConsultation')}</option>
                  <option value="Diagnostic">{t('dash.records.typeDiagnostic')}</option>
                  <option value="Traitement">{t('dash.records.typeTreatment')}</option>
                </select>
              </label>
              <label>{t('dash.records.actOrDiagnostic')}
                <input value={historyDraft.title} onChange={(e) => definirHistoriqueProvisoire({ ...historyDraft, title: e.target.value })} required />
              </label>
            </div>
            <label>{t('dash.records.details')}
              <input value={historyDraft.detail} onChange={(e) => definirHistoriqueProvisoire({ ...historyDraft, detail: e.target.value })} required />
            </label>
            <div className="appointment-form-actions">
              {historyToEdit && <button type="button" className="calendar-today" onClick={() => { definirHistoriqueAModifier(null); definirHistoriqueProvisoire({ type: 'Consultation', title: '', detail: '' }); }}>{t('dash.records.cancelEdit')}</button>}
              <button type="submit" className="dashboard-primary-button">{historyToEdit ? t('dash.records.saveChanges') : t('dash.records.addToRecord')}</button>
            </div>
          </form>
          <div className="medical-history-list">
            {history.map((entry, index) => (
              <article className="medical-history-entry" key={entry.id || `${entry.title}-${index}`}>
                <span className={`history-entry-icon history-${entry.type.toLowerCase()}`}>
                  <i className={`bi ${entry.type === 'Traitement' ? 'bi-bandaid' : 'bi-clipboard2-pulse'}`} aria-hidden="true"></i>
                </span>
                <div>
                  <div className="history-entry-heading"><strong>{entry.title}</strong><span>{entry.date}</span></div>
                  <p>{entry.detail}</p>
                  <span className="history-category">{traduireValeurDossier(entry.type, t)}</span>
                  <div className="record-entry-actions">
                    <button type="button" className="btn-edit-row" onClick={() => { definirHistoriqueAModifier(entry); definirHistoriqueProvisoire({ type: entry.type, title: entry.title, detail: entry.detail }); }}>{t('common.edit')}</button>
                    <button type="button" className="btn-delete-row" onClick={() => definirEntreeASupprimer({ kind: 'history', item: entry })}>{t('common.delete')}</button>
                  </div>
                </div>
              </article>
            ))}
            {!history.length && <p>{t('dash.records.noHistory')}</p>}
          </div>
        </section>
      )}

      {activeTab === 'prescriptions' && (
        <section className="records-content" role="tabpanel">
          <div className="records-panel-heading">
            <div><h2>{t('dash.records.prescriptions')}</h2><p>{t('dash.records.prescriptionsSubtitle')}</p></div>
            <span className="records-count">{prescriptions.length} {t('dash.records.prescriptionCount')}</span>
          </div>
          <form className="records-entry-form" onSubmit={enregistrerOrdonnance}>
            <h3>{editingPrescriptionId ? t('dash.records.editPrescription') : t('dash.records.addPrescription')}</h3>
            <label>{t('dash.records.prescriptionName')}
              <input value={prescriptionDraft.title} onChange={(e) => definirOrdonnanceProvisoire({ ...prescriptionDraft, title: e.target.value })} required />
            </label>
            <label>{t('dash.records.prescriptionDetail')}
              <input value={prescriptionDraft.detail} onChange={(e) => definirOrdonnanceProvisoire({ ...prescriptionDraft, detail: e.target.value })} required />
            </label>
            <div className="appointment-form-actions">
              {editingPrescriptionId && <button type="button" className="calendar-today" onClick={() => { definirOrdonnanceAModifier(null); definirOrdonnanceProvisoire({ title: '', detail: '' }); }}>{t('dash.records.cancelEdit')}</button>}
              <button type="submit" className="dashboard-primary-button">{editingPrescriptionId ? t('dash.records.saveChanges') : t('dash.records.savePrescription')}</button>
            </div>
          </form>
          {prescriptions.map((prescription) => (
            <article className="prescription-card" key={prescription.id}>
              <span className="document-icon prescription-icon"><i className="bi bi-prescription2" aria-hidden="true"></i></span>
              <div><strong>{prescription.title}</strong><span>{prescription.date} · {t('dash.records.medicalPrescription')}</span><p>{prescription.detail}</p></div>
              <div className="record-entry-actions">
                <button type="button" className="btn-edit-row" onClick={() => { definirOrdonnanceAModifier(prescription.id); definirOrdonnanceProvisoire({ title: prescription.title, detail: prescription.detail }); }}>{t('common.edit')}</button>
                <button type="button" className="btn-delete-row" onClick={() => definirEntreeASupprimer({ kind: 'prescriptions', item: prescription })}>{t('common.delete')}</button>
              </div>
            </article>
          ))}
          {!prescriptions.length && <p>{t('dash.records.noPrescriptions')}</p>}
        </section>
      )}

      {activeTab === 'documents' && (
        <section className="records-content" role="tabpanel">
          <div className="records-panel-heading">
            <div><h2>{t('dash.records.tabDocuments')}</h2><p>{t('dash.records.documentsSubtitle')}</p></div>
            <label className="dashboard-primary-button records-upload-button">
              <i className="bi bi-upload" aria-hidden="true"></i>{t('dash.records.addDocument')}
              <input type="file" accept="image/*,.pdf" multiple onChange={ajouterDocuments} />
            </label>
          </div>
          <div className="medical-documents-list">
            {documents.map((doc, index) => (
              <article className="medical-document" key={`${doc.name}-${index}`}>
                <span className="document-icon"><i className={`bi ${doc.icon}`} aria-hidden="true"></i></span>
                <div><strong>{doc.name}</strong><span>{doc.detail}</span></div>
                <button type="button" className="btn-delete-row" onClick={() => definirEntreeASupprimer({ kind: 'documents', item: doc })}>
                  <i className="bi bi-trash" aria-hidden="true"></i> {t('common.delete')}
                </button>
              </article>
            ))}
            {!documents.length && <p>{t('dash.records.noDocuments')}</p>}
          </div>
          <div className="records-demo-note"><i className="bi bi-info-circle" aria-hidden="true"></i> {t('dash.records.demoNote')}</div>
        </section>
      )}

      {/* Version imprimable / exportable en PDF du dossier médical complet */}
      <article className="print-record-sheet" aria-hidden="true">
        <header className="print-record-header">
          <div>
            <strong>Denta · {t('hero.badge')}</strong>
            <p>12 Rue des Dents, Casablanca · +212 6 52 23 93 85</p>
          </div>
          <div className="print-record-meta">
            <strong>{t('dash.records.printTitle')}</strong>
            <p>{t('dash.records.exportedOn')} {exportDate}</p>
          </div>
        </header>

        <section className="print-record-section">
          <h3>{t('dash.records.printPatientInfo')}</h3>
          <div className="print-patient-grid">
            <div><span>{t('dash.records.printFullName')}</span> <strong>{currentPatient.name}</strong></div>
            <div><span>{t('dash.records.printBirthDate')}</span> <strong>{currentPatient.birthDate || currentPatient.birthYear || '—'}</strong></div>
            <div><span>{t('dash.records.printAge')}</span> <strong>{afficherAge(currentPatient.birthDate, currentPatient.birthYear)}</strong></div>
            <div><span>{t('dash.records.printGender')}</span> <strong>{traduireValeurDossier(currentPatient.gender || 'Non précisé', t)}</strong></div>
            <div><span>{t('dash.records.printPhone')}</span> <strong>{currentPatient.phone || '—'}</strong></div>
            <div><span>{t('dash.records.printEmail')}</span> <strong>{currentPatient.email || '—'}</strong></div>
            <div><span>{t('dash.records.printBloodGroup')}</span> <strong>{traduireValeurDossier(currentPatient.bloodGroup || 'Non renseigné', t)}</strong></div>
            <div><span>{t('dash.records.printAddress')}</span> <strong>{currentPatient.address || '—'}</strong></div>
            <div className="print-patient-allergies">
              <span>{t('dash.records.printAllergies')}</span>{' '}
              <strong className={hasAllergy ? 'text-allergy-alert' : ''}>
                {traduireValeurDossier(currentPatient.allergies || 'Aucune connue', t)}
              </strong>
            </div>
          </div>
        </section>

        <section className="print-record-section">
          <h3>{t('dash.records.printHistoryTitle')}</h3>
          <table className="print-record-table">
            <thead>
              <tr>
                <th>{t('dash.records.printDate')}</th>
                <th>{t('dash.records.entryType')}</th>
                <th>{t('dash.records.printActColumn')}</th>
                <th>{t('dash.records.details')}</th>
              </tr>
            </thead>
            <tbody>
              {history.map((entry, index) => (
                <tr key={entry.id || `${entry.title}-${index}`}>
                  <td>{entry.date}</td>
                  <td>{traduireValeurDossier(entry.type, t)}</td>
                  <td>{entry.title}</td>
                  <td>{entry.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="print-record-section">
          <h3>{t('dash.records.prescriptions')}</h3>
          {prescriptions.length
            ? prescriptions.map((prescription) => (
                <p className="print-prescription-item" key={prescription.id}>
                  <strong>{prescription.title}</strong> ({prescription.date}) — {prescription.detail}
                </p>
              ))
            : <p>{t('dash.records.noPrescriptionsPrint')}</p>}
        </section>

        <section className="print-record-section">
          <h3>{t('dash.records.printDocumentsTitle')}</h3>
          <ul className="print-docs-list">
            {documents.map((doc, index) => (
              <li key={doc.id || `${doc.name}-${index}`}>
                <strong>{doc.name}</strong> — {doc.detail}
              </li>
            ))}
          </ul>
        </section>
      </article>
      {entryToDelete && (
        <ConfirmDeleteModal
          itemName={entryToDelete.item.title || entryToDelete.item.name}
          itemType={t('dash.records.deleteItemType')}
          annuler={() => definirEntreeASupprimer(null)}
          confirmer={confirmerSuppressionEntree}
        />
      )}
    </section>
  );
}

export default MedicalRecordsSection;
