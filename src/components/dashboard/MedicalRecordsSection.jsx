import { useState } from 'react';
import { afficherAge, MEDICAL_RECORDS_STORAGE_KEY } from './dashboardHelpers';
import ConfirmDeleteModal from './ConfirmDeleteModal';

const upperTeeth = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const lowerTeeth = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

const toothStatusList = [
  { id: 'healthy', label: 'Sain' },
  { id: 'to-treat', label: 'À traiter' },
  { id: 'completed', label: 'Soin réalisé' },
  { id: 'crown', label: 'Couronne' },
  { id: 'absent', label: 'Dent absente' },
];

// Trouver le nom en français d'un état de dent
function libelleStatutDent(statusId) {
  for (let i = 0; i < toothStatusList.length; i++) {
    if (toothStatusList[i].id === statusId) {
      return toothStatusList[i].label;
    }
  }
  return 'Sain';
}

function creerDossierMedicalVide() {
  return { toothStatuses: {}, toothNotes: {}, history: [], documents: [], prescriptions: [] };
}

function lireDossiersMedicaux() {
  const donnees = localStorage.getItem(MEDICAL_RECORDS_STORAGE_KEY);
  if (donnees === null) return { records: {}, error: '' };
  try {
    const records = JSON.parse(donnees);
    if (!records || Array.isArray(records) || typeof records !== 'object') {
      throw new Error('Le format des dossiers médicaux est invalide.');
    }
    const dossiersValides = Object.entries(records).every(([, dossier]) => (
      dossier && !Array.isArray(dossier) && typeof dossier === 'object'
      && dossier.toothStatuses && !Array.isArray(dossier.toothStatuses) && typeof dossier.toothStatuses === 'object'
      && dossier.toothNotes && !Array.isArray(dossier.toothNotes) && typeof dossier.toothNotes === 'object'
      && Array.isArray(dossier.history)
      && Array.isArray(dossier.documents)
      && Array.isArray(dossier.prescriptions)
    ));
    if (!dossiersValides) {
      throw new Error('Le format des dossiers médicaux est invalide.');
    }
    return {
      records: Object.fromEntries(Object.entries(records).map(([id, dossier]) => [
        id,
        { ...creerDossierMedicalVide(), ...dossier },
      ])),
      error: '',
    };
  } catch (error) {
    console.error('Erreur de lecture des dossiers médicaux :', error);
    return { records: {}, error: 'Impossible de lire les dossiers médicaux sauvegardés. Les données existantes n’ont pas été remplacées.' };
  }
}

// Section Dossiers médicaux : odontogramme, historique, prescriptions et documents
function MedicalRecordsSection({ patients, ajouterPatient }) {
  const [activeTab, definirOngletActif] = useState('odontogram');
  const [selectedPatientId, definirPatientSelectionne] = useState(() => patients[0]?.id ?? '');
  const [initialStorage] = useState(lireDossiersMedicaux);
  const [recordsByPatient, definirDossiersMedicaux] = useState(initialStorage.records);
  const [storageError, definirErreurStockage] = useState(initialStorage.error);
  const [allowStorageWrite, autoriserEcritureStockage] = useState(!initialStorage.error);
  const [selectedTooth, definirDentSelectionnee] = useState(null);
  const [draftStatus, definirStatutProvisoire] = useState('healthy');
  const [draftNote, definirNoteProvisoire] = useState('');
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
  const { toothStatuses, toothNotes, history, documents, prescriptions } = currentRecord;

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
      console.error('Erreur de sauvegarde des dossiers médicaux :', error);
      definirErreurStockage('Impossible de sauvegarder les dossiers médicaux dans ce navigateur.');
      autoriserEcritureStockage(false);
      return false;
    }
  };

  // Si aucun patient n'est enregistré, afficher un message clair
  if (!currentPatient) {
    return (
      <section className="records-content records-empty-state">
        <i className="bi bi-person-plus" aria-hidden="true"></i>
        <h1>Aucun dossier médical</h1>
        <p>Ajoutez d’abord un patient pour créer et consulter son dossier médical.</p>
        <button className="dashboard-primary-button" onClick={ajouterPatient}>
          <i className="bi bi-person-plus" aria-hidden="true"></i>
          Ajouter un patient
        </button>
      </section>
    );
  }

  // Sélectionner une dent sur l'odontogramme
  const selectionnerDent = (toothNumber) => {
    definirDentSelectionnee(toothNumber);
    definirStatutProvisoire(toothStatuses[toothNumber] || 'healthy');
    definirNoteProvisoire(toothNotes[toothNumber] || '');
  };

  // Enregistrer l'état et la note d'une dent
  const enregistrerNoteDent = (e) => {
    e.preventDefault();
    const updatedStatuses = { ...toothStatuses, [selectedTooth]: draftStatus };
    const updatedNotes = { ...toothNotes, [selectedTooth]: draftNote.trim() };
    const newEntry = {
      id: Date.now(),
      date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }),
      type: draftStatus === 'completed' ? 'Traitement' : 'Diagnostic',
      title: `Dent ${selectedTooth} · ${libelleStatutDent(draftStatus)}`,
      detail: draftNote.trim() || 'Mise à jour de l’odontogramme',
    };
    if (!mettreAJourDossier({ toothStatuses: updatedStatuses, toothNotes: updatedNotes, history: [newEntry, ...history] })) return;
    definirMessageSucces('Les informations de la dent ont été sauvegardées.');
  };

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
    definirMessageSucces('L’entrée du dossier a été sauvegardée.');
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
    definirMessageSucces('L’ordonnance a été sauvegardée.');
  };

  const confirmerSuppressionEntree = () => {
    if (!entryToDelete) return;
    const collection = currentRecord[entryToDelete.kind];
    if (!mettreAJourDossier({
      [entryToDelete.kind]: collection.filter((item) => item.id !== entryToDelete.item.id),
    })) return;
    definirMessageSucces('L’élément a été supprimé du dossier.');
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
        detail: `${Math.round(file.size / 1024)} Ko · Ajout local`,
        icon: file.type.startsWith('image/') ? 'bi-image' : 'bi-file-earmark-text',
      });
    }

    if (!mettreAJourDossier({ documents: [...newDocs, ...documents] })) return;
    e.target.value = '';
  };

  // Dessiner une dent dans le SVG
  const afficherDent = (tooth, index, arch) => {
    const isUpper = arch === 'upper';
    const x = index < 8 ? 35 + index * 46 : 443 + (index - 8) * 46;
    const y = isUpper ? 57 + Math.abs(index - 7.5) * 2.5 : 229 + Math.abs(index - 7.5) * 2.5;
    const status = toothStatuses[tooth] || 'healthy';

    return (
      <g
        className={`odontogram-tooth ${selectedTooth === tooth ? 'is-selected' : ''}`}
        key={tooth}
        role="button"
        tabIndex="0"
        aria-label={`Dent ${tooth} : ${libelleStatutDent(status)}`}
        aria-pressed={selectedTooth === tooth}
        onClick={() => selectionnerDent(tooth)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectionnerDent(tooth);
          }
        }}
        transform={`translate(${x} ${y})`}
      >
        <rect className="tooth-hit-area" x="-20" y="-27" width="40" height="80" rx="9" />
        <path
          className={`tooth-shape tooth-${status}`}
          transform={isUpper ? undefined : 'scale(1 -1)'}
          d="M-15 12 C-18 3 -17 -11 -12 -16 C-8 -20 -3 -16 0 -7 C3 -16 8 -20 12 -16 C17 -11 18 3 15 12 C13 17 9 17 6 11 L3 4 Q0 1 -3 4 L-6 11 C-9 17 -13 17 -15 12Z"
        />
        <text className="tooth-number" x="0" y="48" textAnchor="middle">{tooth}</text>
        {toothNotes[tooth] && <circle className="tooth-note-marker" cx="14" cy="-18" r="3" />}
      </g>
    );
  };

  // Exporter le dossier médical complet en PDF (via la fenêtre d'impression du navigateur)
  const exporterDossierPdf = () => {
    const oldTitle = document.title;
    document.title = `Dossier-Medical-${currentPatient.name.split(' ').join('-')}`;

    window.onafterprint = () => {
      document.title = oldTitle;
      window.onafterprint = null;
    };

    window.print();
  };

  // Liste des dents qui ont un soin, un problème ou une note pour le PDF
  const allTeeth = [...upperTeeth, ...lowerTeeth];
  const notedTeeth = [];
  for (let i = 0; i < allTeeth.length; i++) {
    const tooth = allTeeth[i];
    const toothStatus = toothStatuses[tooth] || 'healthy';
    const note = toothNotes[tooth] || '';
    if (toothStatus !== 'healthy' || note !== '') {
      notedTeeth.push({
        tooth,
        statusLabel: libelleStatutDent(toothStatus),
        note,
      });
    }
  }

  let ageText = afficherAge(currentPatient.birthDate, currentPatient.birthYear);
  if (currentPatient.birthDate) {
    ageText += ` (${currentPatient.birthDate})`;
  } else if (currentPatient.birthYear) {
    ageText += ` (${currentPatient.birthYear})`;
  }

  // Informations résumées du patient
  const patientSubtitle = [];
  if (currentPatient.gender && currentPatient.gender !== 'Non précisé') patientSubtitle.push(currentPatient.gender);
  if (currentPatient.bloodGroup && currentPatient.bloodGroup !== 'Non renseigné') patientSubtitle.push(`Groupe ${currentPatient.bloodGroup}`);
  if (currentPatient.phone) patientSubtitle.push(currentPatient.phone);

  const hasAllergy = currentPatient.allergies && currentPatient.allergies !== 'Aucune connue';

  return (
    <section className="medical-records-page">
      <header className="records-heading">
        <div>
          <p className="dashboard-eyebrow">SUIVI DES SOINS</p>
          <h1>Dossiers médicaux</h1>
          <p>Odontogramme, historique de soins, prescriptions et documents.</p>
        </div>
        <div className="records-actions">
          <label className="records-patient-select">
            <i className="bi bi-person" aria-hidden="true"></i>
            <select value={String(currentPatient.id)} onChange={(e) => definirPatientSelectionne(e.target.value)} aria-label="Choisir un patient">
              {patients.map((p) => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
            </select>
          </label>
          <button type="button" className="dashboard-primary-button" onClick={exporterDossierPdf}>
            <i className="bi bi-file-earmark-pdf" aria-hidden="true"></i>
            Exporter en PDF
          </button>
        </div>
      </header>

      {storageError && <p className="billing-form-error" role="alert">{storageError}</p>}
      {recordSuccess && <p className="delete-success-banner" role="status">{recordSuccess}</p>}

      <section className="records-patient-card">
        <span className="records-patient-avatar">{currentPatient.initials}</span>
        <div className="records-patient-info">
          <h2>{currentPatient.name}</h2>
          <span>{patientSubtitle.join(' · ') || 'Dossier patient'}</span>
        </div>
        <div className="records-patient-detail">
          <span>Âge</span>
          <strong>{ageText}</strong>
        </div>
        <div className="records-patient-detail">
          <span>Allergies</span>
          <strong className={hasAllergy ? 'text-allergy-alert' : ''}>
            {currentPatient.allergies || 'Aucune connue'}
          </strong>
        </div>
        <span className={`table-badge ${currentPatient.status === 'Nouveau' ? 'badge-info' : 'badge-success'}`}>
          {currentPatient.status}
        </span>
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
            onClick={() => definirOngletActif(tab.id)}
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
              {upperTeeth.map((tooth, index) => afficherDent(tooth, index, 'upper'))}
              {lowerTeeth.map((tooth, index) => afficherDent(tooth, index, 'lower'))}
              <text className="arch-label" x="400" y="326" textAnchor="middle">MANDIBULAIRE</text>
            </svg>
          </div>
          <div className="odontogram-legend">
            {toothStatusList.map((item) => (
              <span key={item.id}><i className={`legend-tooth tooth-${item.id}`}></i>{item.label}</span>
            ))}
          </div>
          {selectedTooth && (
            <form className="tooth-editor" onSubmit={enregistrerNoteDent}>
              <div className="tooth-editor-title">
                <strong>Dent {selectedTooth}</strong>
                <span>{libelleStatutDent(toothStatuses[selectedTooth] || 'healthy')}</span>
              </div>
              <label>
                État
                <select value={draftStatus} onChange={(e) => definirStatutProvisoire(e.target.value)}>
                  {toothStatusList.map((item) => (
                    <option key={item.id} value={item.id}>{item.label}</option>
                  ))}
                </select>
              </label>
              <label className="tooth-note-field">
                Note clinique
                <input value={draftNote} onChange={(e) => definirNoteProvisoire(e.target.value)} placeholder="Diagnostic ou soin à prévoir" />
              </label>
              <button className="dashboard-primary-button" type="submit">
                <i className="bi bi-check2" aria-hidden="true"></i>Enregistrer
              </button>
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
          <form className="records-entry-form" onSubmit={enregistrerEntreeHistorique}>
            <h3>{historyToEdit ? 'Modifier une entrée' : 'Ajouter au dossier'}</h3>
            <div className="appointment-form-row">
              <label>Type
                <select value={historyDraft.type} onChange={(e) => definirHistoriqueProvisoire({ ...historyDraft, type: e.target.value })}>
                  <option>Consultation</option><option>Diagnostic</option><option>Traitement</option>
                </select>
              </label>
              <label>Acte ou diagnostic
                <input value={historyDraft.title} onChange={(e) => definirHistoriqueProvisoire({ ...historyDraft, title: e.target.value })} required />
              </label>
            </div>
            <label>Détails
              <input value={historyDraft.detail} onChange={(e) => definirHistoriqueProvisoire({ ...historyDraft, detail: e.target.value })} required />
            </label>
            <div className="appointment-form-actions">
              {historyToEdit && <button type="button" className="calendar-today" onClick={() => { definirHistoriqueAModifier(null); definirHistoriqueProvisoire({ type: 'Consultation', title: '', detail: '' }); }}>Annuler la modification</button>}
              <button type="submit" className="dashboard-primary-button">{historyToEdit ? 'Enregistrer les modifications' : 'Ajouter au dossier'}</button>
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
                  <span className="history-category">{entry.type}</span>
                  <div className="record-entry-actions">
                    <button type="button" className="btn-edit-row" onClick={() => { definirHistoriqueAModifier(entry); definirHistoriqueProvisoire({ type: entry.type, title: entry.title, detail: entry.detail }); }}>Modifier</button>
                    <button type="button" className="btn-delete-row" onClick={() => definirEntreeASupprimer({ kind: 'history', item: entry })}>Supprimer</button>
                  </div>
                </div>
              </article>
            ))}
            {!history.length && <p>Aucune entrée. Ajoutez le premier diagnostic ou soin du patient.</p>}
          </div>
        </section>
      )}

      {activeTab === 'prescriptions' && (
        <section className="records-content" role="tabpanel">
          <div className="records-panel-heading">
            <div><h2>Prescriptions</h2><p>Ordonnances et recommandations médicales du patient.</p></div>
            <span className="records-count">{prescriptions.length} ordonnance(s)</span>
          </div>
          <form className="records-entry-form" onSubmit={enregistrerOrdonnance}>
            <h3>{editingPrescriptionId ? 'Modifier une ordonnance' : 'Ajouter une ordonnance'}</h3>
            <label>Nom de l’ordonnance
              <input value={prescriptionDraft.title} onChange={(e) => definirOrdonnanceProvisoire({ ...prescriptionDraft, title: e.target.value })} required />
            </label>
            <label>Prescription et posologie
              <input value={prescriptionDraft.detail} onChange={(e) => definirOrdonnanceProvisoire({ ...prescriptionDraft, detail: e.target.value })} required />
            </label>
            <div className="appointment-form-actions">
              {editingPrescriptionId && <button type="button" className="calendar-today" onClick={() => { definirOrdonnanceAModifier(null); definirOrdonnanceProvisoire({ title: '', detail: '' }); }}>Annuler la modification</button>}
              <button type="submit" className="dashboard-primary-button">{editingPrescriptionId ? 'Enregistrer les modifications' : 'Ajouter l’ordonnance'}</button>
            </div>
          </form>
          {prescriptions.map((prescription) => (
            <article className="prescription-card" key={prescription.id}>
              <span className="document-icon prescription-icon"><i className="bi bi-prescription2" aria-hidden="true"></i></span>
              <div><strong>{prescription.title}</strong><span>{prescription.date} · Ordonnance médicale</span><p>{prescription.detail}</p></div>
              <div className="record-entry-actions">
                <button type="button" className="btn-edit-row" onClick={() => { definirOrdonnanceAModifier(prescription.id); definirOrdonnanceProvisoire({ title: prescription.title, detail: prescription.detail }); }}>Modifier</button>
                <button type="button" className="btn-delete-row" onClick={() => definirEntreeASupprimer({ kind: 'prescriptions', item: prescription })}>Supprimer</button>
              </div>
            </article>
          ))}
          {!prescriptions.length && <p>Aucune ordonnance enregistrée pour ce patient.</p>}
        </section>
      )}

      {activeTab === 'documents' && (
        <section className="records-content" role="tabpanel">
          <div className="records-panel-heading">
            <div><h2>Radiographies & documents</h2><p>Images médicales et documents associés au dossier.</p></div>
            <label className="dashboard-primary-button records-upload-button">
              <i className="bi bi-upload" aria-hidden="true"></i>Ajouter un document
              <input type="file" accept="image/*,.pdf" multiple onChange={ajouterDocuments} />
            </label>
          </div>
          <div className="medical-documents-list">
            {documents.map((doc, index) => (
              <article className="medical-document" key={`${doc.name}-${index}`}>
                <span className="document-icon"><i className={`bi ${doc.icon}`} aria-hidden="true"></i></span>
                <div><strong>{doc.name}</strong><span>{doc.detail}</span></div>
                <button type="button" className="btn-delete-row" onClick={() => definirEntreeASupprimer({ kind: 'documents', item: doc })}>
                  <i className="bi bi-trash" aria-hidden="true"></i> Supprimer
                </button>
              </article>
            ))}
            {!documents.length && <p>Aucun document associé à ce dossier.</p>}
          </div>
          <div className="records-demo-note"><i className="bi bi-info-circle" aria-hidden="true"></i> Les informations des fichiers sont sauvegardées ; les fichiers originaux doivent être conservés sur votre appareil.</div>
        </section>
      )}

      {/* Version imprimable / exportable en PDF du dossier médical complet */}
      <article className="print-record-sheet" aria-hidden="true">
        <header className="print-record-header">
          <div>
            <strong>Denta · Cabinet Dentaire</strong>
            <p>12 Rue des Dents, Casablanca · +212 6 52 23 93 85</p>
          </div>
          <div className="print-record-meta">
            <strong>DOSSIER MÉDICAL PATIENT</strong>
            <p>Exporté le {exportDate}</p>
          </div>
        </header>

        <section className="print-record-section">
          <h3>Informations du patient</h3>
          <div className="print-patient-grid">
            <div><span>Nom complet :</span> <strong>{currentPatient.name}</strong></div>
            <div><span>Date de naissance :</span> <strong>{currentPatient.birthDate || currentPatient.birthYear || '—'}</strong></div>
            <div><span>Âge :</span> <strong>{afficherAge(currentPatient.birthDate, currentPatient.birthYear)}</strong></div>
            <div><span>Sexe :</span> <strong>{currentPatient.gender || 'Non précisé'}</strong></div>
            <div><span>Téléphone :</span> <strong>{currentPatient.phone || '—'}</strong></div>
            <div><span>Email :</span> <strong>{currentPatient.email || '—'}</strong></div>
            <div><span>Groupe sanguin :</span> <strong>{currentPatient.bloodGroup || 'Non renseigné'}</strong></div>
            <div><span>Adresse :</span> <strong>{currentPatient.address || '—'}</strong></div>
            <div className="print-patient-allergies">
              <span>Allergies :</span>{' '}
              <strong className={hasAllergy ? 'text-allergy-alert' : ''}>
                {currentPatient.allergies || 'Aucune connue'}
              </strong>
            </div>
          </div>
        </section>

        <section className="print-record-section">
          <h3>État dentaire (Odontogramme)</h3>
          {notedTeeth.length === 0 ? (
            <p className="print-empty-note">Aucune anomalie ou note particulière enregistrée.</p>
          ) : (
            <table className="print-record-table">
              <thead>
                <tr>
                  <th>Dent</th>
                  <th>État</th>
                  <th>Note clinique</th>
                </tr>
              </thead>
              <tbody>
                {notedTeeth.map((item) => (
                  <tr key={item.tooth}>
                    <td>Dent {item.tooth}</td>
                    <td>{item.statusLabel}</td>
                    <td>{item.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="print-record-section">
          <h3>Historique des diagnostics et traitements</h3>
          <table className="print-record-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Acte / Diagnostic</th>
                <th>Détails</th>
              </tr>
            </thead>
            <tbody>
              {history.map((entry, index) => (
                <tr key={entry.id || `${entry.title}-${index}`}>
                  <td>{entry.date}</td>
                  <td>{entry.type}</td>
                  <td>{entry.title}</td>
                  <td>{entry.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="print-record-section">
          <h3>Prescriptions</h3>
          {prescriptions.length
            ? prescriptions.map((prescription) => (
                <p className="print-prescription-item" key={prescription.id}>
                  <strong>{prescription.title}</strong> ({prescription.date}) — {prescription.detail}
                </p>
              ))
            : <p>Aucune ordonnance enregistrée.</p>}
        </section>

        <section className="print-record-section">
          <h3>Radiographies et documents</h3>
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
          itemType="cet élément du dossier"
          annuler={() => definirEntreeASupprimer(null)}
          confirmer={confirmerSuppressionEntree}
        />
      )}
    </section>
  );
}

export default MedicalRecordsSection;
