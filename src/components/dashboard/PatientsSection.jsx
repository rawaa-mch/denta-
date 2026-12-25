import { useState } from 'react';
import { calculateAge, formatAge, formatBirthDate, getInitials, parseBirthDate } from './dashboardHelpers';
import PaginationBar from './PaginationBar';
import ConfirmDeleteModal from './ConfirmDeleteModal';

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
function PatientFormModal({ patient, onClose, onSave }) {
  const isEditing = Boolean(patient);
  const [currentYear] = useState(() => new Date().getFullYear());
  const initialBirth = patient
    ? parseBirthDate(patient.birthDate, patient.birthYear)
    : { day: '', month: '', year: '' };

  // 1. États simples pour chaque champ du formulaire
  const [name, setName] = useState(patient ? patient.name : '');
  const [birthDay, setBirthDay] = useState(initialBirth.day);
  const [birthMonth, setBirthMonth] = useState(initialBirth.month);
  const [birthYear, setBirthYear] = useState(initialBirth.year);
  const [gender, setGender] = useState(patient && patient.gender ? patient.gender : 'Femme');
  const [status, setStatus] = useState(patient && patient.status ? patient.status : 'Nouveau');
  const [phone, setPhone] = useState(patient ? patient.phone : '');
  const [email, setEmail] = useState(patient && patient.email !== '—' ? patient.email : '');
  const [bloodGroup, setBloodGroup] = useState(patient && patient.bloodGroup ? patient.bloodGroup : 'Non renseigné');
  const [address, setAddress] = useState(patient && patient.address !== '—' ? patient.address : '');
  const [allergies, setAllergies] = useState(
    patient && patient.allergies && patient.allergies !== 'Aucune connue' ? patient.allergies : ''
  );
  const [error, setError] = useState('');

  // 2. Calcul automatique de l'âge dès que le jour, le mois ou l'année change
  const hasFullBirthDate = Boolean(birthDay && birthMonth && birthYear);
  const fullBirthDate = hasFullBirthDate ? formatBirthDate(birthDay, birthMonth, birthYear) : '';
  const hasLegacyBirthYear = Boolean(
    patient && !patient.birthDate && patient.birthYear && !birthDay && !birthMonth && birthYear
  );
  const hasValidLegacyBirthYear = hasLegacyBirthYear && calculateAge('', birthYear) !== null;
  const hasIncompleteBirthDate = Boolean(
    (birthDay || birthMonth || birthYear) && !hasFullBirthDate && !hasValidLegacyBirthYear
  );
  const calculatedAge = hasFullBirthDate
    ? calculateAge(fullBirthDate)
    : hasValidLegacyBirthYear
      ? calculateAge('', birthYear)
      : null;

  let ageDisplay = hasIncompleteBirthDate ? 'Saisir une date complète' : '—';
  if (calculatedAge !== null) {
    ageDisplay = calculatedAge > 1 ? `${calculatedAge} ans` : `${calculatedAge} an`;
  }

  // 3. Enregistrement du formulaire
  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanName || !cleanPhone || hasIncompleteBirthDate || (hasFullBirthDate && calculatedAge === null)) {
      setError(`Veuillez saisir le nom et le téléphone. Si vous renseignez une date de naissance, complétez-la avec une date valide (entre 1900 et aujourd'hui).`);
      return;
    }

    const emailInput = e.currentTarget.elements.namedItem('email');
    if (email.trim() && emailInput && !emailInput.checkValidity()) {
      setError('Veuillez saisir une adresse email valide.');
      return;
    }

    const cleanAllergies = allergies.trim() || 'Aucune connue';
    const numericYear = Number(birthYear);

    // Résumé affiché dans la liste "Patients récents"
    const detailParts = [];
    if (calculatedAge !== null) {
      detailParts.push(ageDisplay);
    }
    if (cleanAllergies !== 'Aucune connue') {
      detailParts.push(`Allergies : ${cleanAllergies}`);
    } else {
      detailParts.push(cleanPhone);
    }

    onSave({
      initials: getInitials(cleanName),
      name: cleanName,
      birthDate: hasFullBirthDate ? fullBirthDate : '',
      birthYear: hasFullBirthDate || hasValidLegacyBirthYear ? numericYear : null,
      gender,
      status,
      phone: cleanPhone,
      email: email.trim() || '—',
      bloodGroup,
      address: address.trim() || '—',
      allergies: cleanAllergies,
      detail: detailParts.join(' · '),
    });
  };

  return (
    <div
      className="appointment-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <section className="appointment-modal patient-modal" role="dialog" aria-modal="true" aria-labelledby="patient-form-title">
        <div className="appointment-modal-heading">
          <div>
            <p className="dashboard-eyebrow">GESTION DES PATIENTS</p>
            <h2 id="patient-form-title">{isEditing ? 'Modifier le patient' : 'Ajouter un patient'}</h2>
          </div>
          <button type="button" className="modal-close" aria-label="Fermer" onClick={onClose}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        <p className="appointment-form-date">
          {isEditing ? 'Modifiez les informations du patient.' : 'Renseignez les informations du nouveau patient.'}
        </p>

        <form noValidate onSubmit={handleSubmit}>
          <label>
            Nom complet
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Sara Bennani"
              required
              autoFocus
            />
          </label>

          {/* Date de naissance (Jour / Mois / Année) */}
          <div className="birth-date-group">
            <span className="birth-date-label">Date de naissance (facultative : Jour / Mois / Année)</span>
            <div className="birth-date-row">
              <select
                aria-label="Jour de naissance"
                value={birthDay}
                onChange={(e) => {
                  setBirthDay(e.target.value);
                  setError('');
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
                  setBirthMonth(e.target.value);
                  setError('');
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
                  setBirthYear(e.target.value);
                  setError('');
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
              <select value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="Femme">Femme</option>
                <option value="Homme">Homme</option>
                <option value="Non précisé">Non précisé</option>
              </select>
            </label>
          </div>

          <div className="appointment-form-row">
            <label>
              Téléphone
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+212 6 00 00 00 00"
                required
              />
            </label>
            <label>
              Email (facultatif)
              <input
                type="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@example.com"
              />
            </label>
          </div>

          <div className="appointment-form-row">
            <label>
              Groupe sanguin
              <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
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
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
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
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ex. Casablanca"
            />
          </label>

          <label>
            Allergies (facultatif)
            <input
              type="text"
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              placeholder="Ex. Pénicilline, Latex, Lidocaïne (laisser vide si aucune)"
            />
          </label>

          {error && <p className="billing-form-error" role="alert">{error}</p>}

          <div className="appointment-form-actions">
            <button type="button" className="calendar-today" onClick={onClose}>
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
function PatientsSection({ patients, onPatientsChange, onPatientRenamed }) {
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [patientToDelete, setPatientToDelete] = useState(null);
  const [patientToEdit, setPatientToEdit] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  // 1. Filtrer les patients selon le texte recherché
  const searchLower = search.trim().toLowerCase();
  const filteredPatients = patients.filter((patient) => {
    if (!searchLower) return true;
    const text = `${patient.name} ${patient.phone} ${patient.email} ${patient.allergies || ''} ${patient.address || ''} ${patient.birthDate || ''} ${patient.birthYear || ''}`.toLowerCase();
    return text.includes(searchLower);
  });

  // 2. Découper la liste pour afficher uniquement les éléments de la page actuelle
  const startIndex = (currentPage - 1) * itemsPerPage;
  const visiblePatients = filteredPatients.slice(startIndex, startIndex + itemsPerPage);

  // 3. Supprimer un patient après confirmation dans la modal
  const confirmPatientDelete = () => {
    if (!patientToDelete) return;

    const updatedPatients = patients.filter((p) => p.id !== patientToDelete.id);
    onPatientsChange(updatedPatients);

    const remainingCount = filteredPatients.length - 1;
    const maxPage = Math.max(1, Math.ceil(remainingCount / itemsPerPage));
    if (currentPage > maxPage) {
      setCurrentPage(maxPage);
    }

    setSuccessMessage(`Le patient « ${patientToDelete.name} » a bien été supprimé.`);
    setPatientToDelete(null);
  };

  // 4. Ajouter ou modifier un patient
  const handleSavePatient = (patientData) => {
    if (patientToEdit) {
      const oldName = patientToEdit.name;
      const updatedPatients = patients.map((p) => (
        p.id === patientToEdit.id ? { ...p, ...patientData } : p
      ));
      onPatientsChange(updatedPatients);

      if (oldName !== patientData.name) {
        onPatientRenamed(oldName, patientData.name);
      }

      setSuccessMessage(`Les informations de « ${patientData.name} » ont été mises à jour.`);
      setPatientToEdit(null);
    } else {
      const newPatient = {
        id: Date.now(),
        ...patientData,
        createdAt: new Date().toISOString(),
      };
      onPatientsChange([newPatient, ...patients]);
      setFormOpen(false);
      setCurrentPage(1);
      setSuccessMessage(`Le patient « ${patientData.name} » a bien été ajouté.`);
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
        <button className="dashboard-primary-button" onClick={() => setFormOpen(true)}>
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
            onClick={() => setSuccessMessage('')}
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
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Rechercher un patient, allergie..."
              aria-label="Rechercher un patient"
            />
          </label>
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
                        <strong>{formatAge(patient.birthDate, patient.birthYear)}</strong>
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
                      <button
                        type="button"
                        className="btn-edit-row"
                        aria-label={`Modifier le patient ${patient.name}`}
                        onClick={() => setPatientToEdit(patient)}
                      >
                        <i className="bi bi-pencil" aria-hidden="true"></i>Modifier
                      </button>
                      <button
                        type="button"
                        className="btn-delete-row"
                        aria-label={`Supprimer le patient ${patient.name}`}
                        onClick={() => setPatientToDelete(patient)}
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
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(value) => {
            setItemsPerPage(value);
            setCurrentPage(1);
          }}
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

      {(formOpen || patientToEdit) && (
        <PatientFormModal
          key={patientToEdit ? `edit-${patientToEdit.id}` : 'add-patient'}
          patient={patientToEdit}
          onClose={() => {
            setFormOpen(false);
            setPatientToEdit(null);
          }}
          onSave={handleSavePatient}
        />
      )}
    </section>
  );
}

export default PatientsSection;
