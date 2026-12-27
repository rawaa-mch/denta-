import { useState } from 'react';
import { calculerAge, afficherAge, formaterDateNaissance, obtenirInitiales, lireDateNaissance } from './dashboardHelpers';
import PaginationBar from './PaginationBar';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import EntityDetails from './EntityDetails';
import { comparerValeurs, exporterCSV } from './dashboardHelpers';

// Listes simples pour choisir le jour et le mois de naissance
const daysList = [];
for (let d = 1; d <= 31; d++) {
  daysList.push(String(d).padStart(2, '0'));
}

const monthsList = [
  { value: '01', label: 'Janvier' },
  { value: '02', label: 'Février' },
  { value: '03', label: 'Mars' },
  { value: '04', label: 'Avril' },
  { value: '05', label: 'Mai' },
  { value: '06', label: 'Juin' },
  { value: '07', label: 'Juillet' },
  { value: '08', label: 'Août' },
  { value: '09', label: 'Septembre' },
  { value: '10', label: 'Octobre' },
  { value: '11', label: 'Novembre' },
  { value: '12', label: 'Décembre' },
];

// Petite liste des patients récents affichée sur la page d'accueil du Dashboard
export function PatientList({ patients, compact = false }) {
  return (
    <div className={`patient-list ${compact ? 'patient-list-compact' : ''}`}>
      {patients.length === 0 && (
        <p className="patient-list-empty">
          Aucun patient ajouté. Ajoutez votre premier patient pour le voir ici.
        </p>
      )}
      {patients.map((patient) => (
        <div className="patient-row" key={patient.id}>
          <span className="patient-avatar">{patient.initials}</span>
          <div className="patient-info">
            <strong>{patient.name}</strong>
            <span>{patient.detail}</span>
          </div>
          <span className={`table-badge ${patient.status === 'Nouveau' ? 'badge-info' : 'badge-success'}`}>
            {patient.status}
          </span>
          <button className="row-more" aria-label={`Plus d'options pour ${patient.name}`}>
            <i className="bi bi-three-dots" aria-hidden="true"></i>
          </button>
        </div>
      ))}
    </div>
  );
}

// Modal pour ajouter ou modifier un patient (avec calcul automatique de l'âge)
function PatientFormModal({ patient, fermer, enregistrer }) {
  const isEditing = Boolean(patient);
  const [currentYear] = useState(() => new Date().getFullYear());
  const initialBirth = patient
    ? lireDateNaissance(patient.birthDate, patient.birthYear)
    : { day: '', month: '', year: '' };

  // 1. États simples pour chaque champ du formulaire
  const [name, definirNom] = useState(patient ? patient.name : '');
  const [birthDay, definirJourNaissance] = useState(initialBirth.day);
  const [birthMonth, definirMoisNaissance] = useState(initialBirth.month);
  const [birthYear, definirAnneeNaissance] = useState(initialBirth.year);
  const [gender, definirGenre] = useState(patient && patient.gender ? patient.gender : 'Femme');
  const [status, definirStatut] = useState(patient && patient.status ? patient.status : 'Nouveau');
  const [phone, definirTelephone] = useState(patient ? patient.phone : '');
  const [email, definirCourriel] = useState(patient && patient.email !== '—' ? patient.email : '');
  const [bloodGroup, definirGroupeSanguin] = useState(patient && patient.bloodGroup ? patient.bloodGroup : 'Non renseigné');
  const [address, definirAdresse] = useState(patient && patient.address !== '—' ? patient.address : '');
  const [allergies, definirAllergies] = useState(
    patient && patient.allergies && patient.allergies !== 'Aucune connue' ? patient.allergies : ''
  );
  const [error, definirErreur] = useState('');

  // 2. Calcul automatique de l'âge dès que le jour, le mois ou l'année change
  const hasAnyBirthDate = Boolean(birthDay || birthMonth || birthYear);
  const hasFullBirthDate = Boolean(birthDay && birthMonth && birthYear);
  const fullBirthDate = hasFullBirthDate ? formaterDateNaissance(birthDay, birthMonth, birthYear) : '';
  const hasLegacyBirthYear = Boolean(
    patient && !patient.birthDate && patient.birthYear && !birthDay && !birthMonth && birthYear
  );
  const hasValidLegacyBirthYear = hasLegacyBirthYear && calculerAge('', birthYear) !== null;
  const hasIncompleteBirthDate = hasAnyBirthDate && !hasFullBirthDate && !hasValidLegacyBirthYear;
  const calculatedAge = hasFullBirthDate
    ? calculerAge(fullBirthDate)
    : hasValidLegacyBirthYear
      ? calculerAge('', birthYear)
      : null;

  let ageDisplay = hasIncompleteBirthDate ? 'Date incomplète' : 'Non renseigné';
  if (calculatedAge !== null) {
    ageDisplay = calculatedAge > 1 ? `${calculatedAge} ans` : `${calculatedAge} an`;
  }

  // 3. Enregistrement du formulaire
  const soumettreFormulaire = (e) => {
    e.preventDefault();
    definirErreur('');

    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      definirErreur('Veuillez saisir le nom complet du patient.');
      return;
    }

    if (hasIncompleteBirthDate || (hasFullBirthDate && calculatedAge === null)) {
      definirErreur(`Veuillez saisir une date de naissance complète et valide (entre 1900 et aujourd'hui), ou laisser les trois champs vides.`);
      return;
    }

    const emailInput = e.currentTarget.elements.namedItem('email');
    if (email.trim() && emailInput && !emailInput.checkValidity()) {
      definirErreur('Veuillez saisir une adresse email valide.');
      return;
    }

    const cleanAllergies = allergies.trim() || 'Aucune connue';
    const details = [];
    if (calculatedAge !== null) details.push(ageDisplay);
    if (cleanAllergies !== 'Aucune connue') {
      details.push(`Allergies : ${cleanAllergies}`);
    }
    if (cleanPhone) details.push(cleanPhone);

    enregistrer({
      initials: obtenirInitiales(cleanName),
      name: cleanName,
      birthDate: fullBirthDate,
      birthYear: hasFullBirthDate || hasValidLegacyBirthYear ? Number(birthYear) : null,
      gender,
      status,
      phone: cleanPhone,
      email: email.trim() || '—',
      bloodGroup,
      address: address.trim() || '—',
      allergies: cleanAllergies,
      detail: details.join(' · ') || 'Informations complémentaires non renseignées',
    });
  };

  return (
    <div
      className="appointment-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          fermer();
        }
      }}
    >
      <section className="appointment-modal patient-modal" role="dialog" aria-modal="true" aria-labelledby="patient-form-title">
        <div className="appointment-modal-heading">
          <div>
            <p className="dashboard-eyebrow">GESTION DES PATIENTS</p>
            <h2 id="patient-form-title">{isEditing ? 'Modifier le patient' : 'Ajouter un patient'}</h2>
          </div>
          <button type="button" className="modal-close" aria-label="Fermer" onClick={fermer}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        <p className="appointment-form-date">
          {isEditing ? 'Modifiez les informations du patient.' : 'Renseignez les informations du nouveau patient.'}
        </p>

        <form noValidate onSubmit={soumettreFormulaire}>
          <label>
            Nom complet
            <input
              type="text"
              value={name}
              onChange={(e) => definirNom(e.target.value)}
              placeholder="Ex. Sara Bennani"
              required
              autoFocus
            />
          </label>

          {/* Date de naissance (Jour / Mois / Année) */}
          <div className="birth-date-group">
            <span className="birth-date-label">Date de naissance (facultative)</span>
            <div className="birth-date-row">
              <select
                aria-label="Jour de naissance"
                value={birthDay}
                onChange={(e) => {
                  definirJourNaissance(e.target.value);
                  definirErreur('');
                }}
              >
                <option value="">Jour</option>
                {daysList.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>

              <select
                aria-label="Mois de naissance"
                value={birthMonth}
                onChange={(e) => {
                  definirMoisNaissance(e.target.value);
                  definirErreur('');
                }}
              >
                <option value="">Mois</option>
                {monthsList.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>

              <input
                type="number"
                aria-label="Année de naissance"
                min="1900"
                max={currentYear}
                value={birthYear}
                onChange={(e) => {
                  definirAnneeNaissance(e.target.value);
                  definirErreur('');
                }}
                placeholder="Année (ex. 1995)"
              />
            </div>
          </div>

          <div className="appointment-form-row">
            <label>
              Âge (calculé automatiquement)
              <input
                type="text"
                readOnly
                className="readonly-age-input"
                value={ageDisplay}
                aria-label="Âge calculé automatiquement"
              />
            </label>
            <label>
              Sexe
              <select value={gender} onChange={(e) => definirGenre(e.target.value)}>
                <option value="Femme">Femme</option>
                <option value="Homme">Homme</option>
                <option value="Non précisé">Non précisé</option>
              </select>
            </label>
          </div>

          <div className="appointment-form-row">
            <label>
              Téléphone (facultatif)
              <input
                type="tel"
                value={phone}
                onChange={(e) => definirTelephone(e.target.value)}
                placeholder="+212 6 00 00 00 00"
              />
            </label>
            <label>
              Email (facultatif)
              <input
                type="email"
                name="email"
                value={email}
                onChange={(e) => definirCourriel(e.target.value)}
                placeholder="patient@example.com"
              />
            </label>
          </div>

          <div className="appointment-form-row">
            <label>
              Groupe sanguin
              <select value={bloodGroup} onChange={(e) => definirGroupeSanguin(e.target.value)}>
                <option value="Non renseigné">Non renseigné</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </label>
            <label>
              Statut
              <select value={status} onChange={(e) => definirStatut(e.target.value)}>
                <option value="Nouveau">Nouveau</option>
                <option value="Actif">Actif</option>
              </select>
            </label>
          </div>

          <label>
            Adresse (facultatif)
            <input
              type="text"
              value={address}
              onChange={(e) => definirAdresse(e.target.value)}
              placeholder="Ex. Casablanca"
            />
          </label>

          <label>
            Allergies (facultatif)
            <input
              type="text"
              value={allergies}
              onChange={(e) => definirAllergies(e.target.value)}
              placeholder="Ex. Pénicilline, Latex, Lidocaïne (laisser vide si aucune)"
            />
          </label>

          {error && <p className="billing-form-error" role="alert">{error}</p>}

          <div className="appointment-form-actions">
            <button type="button" className="calendar-today" onClick={fermer}>
              Annuler
            </button>
            <button type="submit" className="dashboard-primary-button">
              <i className={`bi ${isEditing ? 'bi-check2' : 'bi-person-plus'}`} aria-hidden="true"></i>
              {isEditing ? 'Enregistrer les modifications' : 'Enregistrer le patient'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

// Section principale : Liste des patients avec recherche, pagination et suppression
function PatientsSection({ patients, mettreAJourPatients, apresRenommerPatient }) {
  const [formOpen, definirFormulaireOuvert] = useState(false);
  const [search, definirRecherche] = useState('');
  const [statusFilter, definirFiltreStatut] = useState('all');
  const [sortKey, definirTri] = useState('name');
  const [currentPage, definirPageActuelle] = useState(1);
  const [itemsPerPage, definirElementsParPage] = useState(10);
  const [patientToDelete, definirPatientASupprimer] = useState(null);
  const [patientToEdit, definirPatientAModifier] = useState(null);
  const [patientDetail, definirPatientDetail] = useState(null);
  const [successMessage, definirMessageSucces] = useState('');

  // 1. Filtrer les patients selon le texte recherché
  const searchLower = search.trim().toLowerCase();
  const filteredPatients = patients.filter((patient) => {
    const text = `${patient.name} ${patient.phone} ${patient.email} ${patient.allergies || ''} ${patient.address || ''} ${patient.birthDate || ''} ${patient.birthYear || ''}`.toLowerCase();
    return (!searchLower || text.includes(searchLower))
      && (statusFilter === 'all' || patient.status === statusFilter);
  });

  const patientsTries = [...filteredPatients].sort((a, b) => {
    return comparerValeurs(a[sortKey], b[sortKey]);
  });

  // 2. Découper la liste pour afficher uniquement les éléments de la page actuelle
  const startIndex = (currentPage - 1) * itemsPerPage;
  const visiblePatients = patientsTries.slice(startIndex, startIndex + itemsPerPage);

  const exporterPatientsCSV = () => {
    const colonnes = ['Nom', 'Date de naissance', 'Sexe', 'Téléphone', 'Email', 'Groupe sanguin', 'Statut', 'Adresse', 'Allergies'];
    const lignes = patientsTries.map((patient) => [
      patient.name, patient.birthDate || patient.birthYear, patient.gender, patient.phone,
      patient.email, patient.bloodGroup, patient.status, patient.address, patient.allergies,
    ]);
    exporterCSV('patients.csv', colonnes, lignes);
  };

  if (patientDetail) {
    const patient = patients.find((entry) => entry.id === patientDetail.id) || patientDetail;
    return (
      <section className="patients-management">
        <EntityDetails
          title={patient.name}
          subtitle={`Dossier patient · ${patient.status}`}
          fields={[
            { label: 'Date de naissance', value: patient.birthDate || patient.birthYear },
            { label: 'Âge', value: afficherAge(patient.birthDate, patient.birthYear) },
            { label: 'Téléphone', value: patient.phone },
            { label: 'Email', value: patient.email },
            { label: 'Sexe', value: patient.gender },
            { label: 'Groupe sanguin', value: patient.bloodGroup },
            { label: 'Adresse', value: patient.address },
            { label: 'Allergies', value: patient.allergies },
          ]}
          onBack={() => definirPatientDetail(null)}
          onEdit={() => {
            definirPatientDetail(null);
            definirPatientAModifier(patient);
          }}
          onDelete={() => {
            definirPatientDetail(null);
            definirPatientASupprimer(patient);
          }}
        />
        {patientToDelete && (
          <ConfirmDeleteModal
            itemName={patientToDelete.name}
            itemType="le patient"
            annuler={() => definirPatientASupprimer(null)}
            confirmer={confirmerSuppressionPatient}
          />
        )}
      </section>
    );
  }

  // 3. Supprimer un patient après confirmation dans la modal
  const confirmerSuppressionPatient = () => {
    if (!patientToDelete) return;

    const updatedPatients = patients.filter((p) => p.id !== patientToDelete.id);
    mettreAJourPatients(updatedPatients);

    const remainingCount = filteredPatients.length - 1;
    const maxPage = Math.max(1, Math.ceil(remainingCount / itemsPerPage));
    if (currentPage > maxPage) {
      definirPageActuelle(maxPage);
    }

    definirMessageSucces(`Le patient « ${patientToDelete.name} » a bien été supprimé.`);
    definirPatientASupprimer(null);
  };

  // 4. Ajouter ou modifier un patient
  const enregistrerPatient = (patientData) => {
    if (patientToEdit) {
      const oldName = patientToEdit.name;
      const updatedPatients = patients.map((p) => (
        p.id === patientToEdit.id ? { ...p, ...patientData } : p
      ));
      mettreAJourPatients(updatedPatients);

      if (oldName !== patientData.name) {
        apresRenommerPatient(oldName, patientData.name);
      }

      definirMessageSucces(`Les informations de « ${patientData.name} » ont été mises à jour.`);
      definirPatientAModifier(null);
    } else {
      const newPatient = {
        id: Date.now(),
        ...patientData,
        createdAt: new Date().toISOString(),
      };
      mettreAJourPatients([newPatient, ...patients]);
      definirFormulaireOuvert(false);
      definirPageActuelle(1);
      definirMessageSucces(`Le patient « ${patientData.name} » a bien été ajouté.`);
    }
  };

  return (
    <section className="patients-management">
      <header className="patients-heading">
        <div>
          <p className="dashboard-eyebrow">VOTRE CABINET</p>
          <h1>Gestion des patients</h1>
          <p>Consultez les patients et retrouvez rapidement leurs informations.</p>
        </div>
        <button className="dashboard-primary-button" onClick={() => definirFormulaireOuvert(true)}>
          <i className="bi bi-person-plus" aria-hidden="true"></i>
          Ajouter un patient
        </button>
      </header>

      {/* Message de confirmation après ajout, modification ou suppression */}
      {successMessage && (
        <div className="delete-success-banner" role="status">
          <span>
            <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
            {successMessage}
          </span>
          <button
            type="button"
            className="delete-success-close"
            aria-label="Fermer le message"
            onClick={() => definirMessageSucces('')}
          >
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      )}

      <section className="dashboard-panel patients-management-panel">
        <div className="patients-list-toolbar">
          <div>
            <h2>Liste des patients</h2>
            <span>{patients.length} patients</span>
          </div>
          <label className="inventory-search">
            <i className="bi bi-search" aria-hidden="true"></i>
            <input
              value={search}
              onChange={(e) => {
                definirRecherche(e.target.value);
                definirPageActuelle(1);
              }}
              placeholder="Rechercher un patient, allergie..."
              aria-label="Rechercher un patient"
            />
          </label>
        </div>
        <div className="entity-list-filters">
          <label>Statut
            <select value={statusFilter} onChange={(e) => { definirFiltreStatut(e.target.value); definirPageActuelle(1); }}>
              <option value="all">Tous les statuts</option>
              <option value="Nouveau">Nouveau</option>
              <option value="Actif">Actif</option>
            </select>
          </label>
          <label>Trier par
            <select value={sortKey} onChange={(e) => definirTri(e.target.value)}>
              <option value="name">Nom</option>
              <option value="status">Statut</option>
              <option value="phone">Téléphone</option>
              <option value="birthYear">Année de naissance</option>
            </select>
          </label>
          <button type="button" className="calendar-today" onClick={exporterPatientsCSV}>
            <i className="bi bi-download" aria-hidden="true"></i> Exporter CSV
          </button>
        </div>

        <div className="dashboard-table-wrap">
          <table className="dashboard-table patients-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Âge</th>
                <th>Téléphone</th>
                <th>Email</th>
                <th>Allergies</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visiblePatients.map((patient) => {
                const hasAllergy = patient.allergies && patient.allergies !== 'Aucune connue';
                const extraList = [];
                if (patient.gender && patient.gender !== 'Non précisé') extraList.push(patient.gender);
                if (patient.bloodGroup && patient.bloodGroup !== 'Non renseigné') extraList.push(patient.bloodGroup);
                if (patient.address && patient.address !== '—') extraList.push(patient.address);

                let birthInfo = '';
                if (patient.birthDate) {
                  birthInfo = `Né(e) le ${patient.birthDate}`;
                } else if (patient.birthYear) {
                  birthInfo = `Né(e) en ${patient.birthYear}`;
                }

                return (
                  <tr key={patient.id}>
                    <td>
                      <div className="patient-table-name">
                        <span className="patient-avatar patients-table-avatar">{patient.initials}</span>
                        <div>
                          <strong>{patient.name}</strong>
                          {extraList.length > 0 && (
                            <span className="patient-table-meta">{extraList.join(' · ')}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="patient-age-cell">
                        <strong>{afficherAge(patient.birthDate, patient.birthYear)}</strong>
                        {birthInfo && <span>{birthInfo}</span>}
                      </div>
                    </td>
                    <td>{patient.phone}</td>
                    <td>{patient.email}</td>
                    <td>
                      {hasAllergy ? (
                        <span className="table-badge badge-danger">{patient.allergies}</span>
                      ) : (
                        <span className="allergy-none">Aucune connue</span>
                      )}
                    </td>
                    <td>
                      <span className={`table-badge ${patient.status === 'Nouveau' ? 'badge-info' : 'badge-success'}`}>
                        {patient.status}
                      </span>
                    </td>
                    <td className="patient-table-actions">
                      <button type="button" className="text-button" onClick={() => definirPatientDetail(patient)}>Détails</button>
                      <button
                        type="button"
                        className="btn-edit-row"
                        aria-label={`Modifier le patient ${patient.name}`}
                        onClick={() => definirPatientAModifier(patient)}
                      >
                        <i className="bi bi-pencil" aria-hidden="true"></i>Modifier
                      </button>
                      <button
                        type="button"
                        className="btn-delete-row"
                        aria-label={`Supprimer le patient ${patient.name}`}
                        onClick={() => definirPatientASupprimer(patient)}
                      >
                        <i className="bi bi-trash" aria-hidden="true"></i>Supprimer
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredPatients.length === 0 && (
                <tr>
                  <td className="inventory-empty" colSpan="7">
                    {patients.length
                      ? 'Aucun patient ne correspond à cette recherche.'
                      : 'Aucun patient enregistré. Utilisez « Ajouter un patient » pour commencer.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={currentPage}
          totalItems={filteredPatients.length}
          itemsPerPage={itemsPerPage}
          changerPage={definirPageActuelle}
          changerNombreParPage={(value) => {
            definirElementsParPage(value);
            definirPageActuelle(1);
          }}
        />
      </section>

      {patientToDelete && (
        <ConfirmDeleteModal
          itemName={patientToDelete.name}
          itemType="le patient"
          annuler={() => definirPatientASupprimer(null)}
          confirmer={confirmerSuppressionPatient}
        />
      )}

      {(formOpen || patientToEdit) && (
        <PatientFormModal
          key={patientToEdit ? `edit-${patientToEdit.id}` : 'add-patient'}
          patient={patientToEdit}
          fermer={() => {
            definirFormulaireOuvert(false);
            definirPatientAModifier(null);
          }}
          enregistrer={enregistrerPatient}
        />
      )}
    </section>
  );
}

export default PatientsSection;
