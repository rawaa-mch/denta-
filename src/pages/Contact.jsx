// src/pages/Contact.jsx
import { useState } from 'react';
import '../styles/contact.css';
import { useLangue } from '../i18n/i18n.jsx';
import {
  APPOINTMENT_NOTIFICATIONS_KEY,
  DASHBOARD_STORAGE_KEYS,
  formaterCleDate,
} from '../components/dashboard/dashboardHelpers';

const appointmentColors = ['blue', 'purple', 'green', 'orange'];
const hoursList = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

// Lire une liste enregistrée dans localStorage
function lireListe(cle) {
  try {
    return JSON.parse(localStorage.getItem(cle)) || [];
  } catch {
    return [];
  }
}

function Contact() {
  const { t } = useLangue();
  const todayKey = formaterCleDate(new Date());
  const [name, definirNom] = useState('');
  const [email, definirEmail] = useState('');
  const [appointmentDate, definirDateRendezVous] = useState(todayKey);
  const [appointmentTime, definirHeureRendezVous] = useState('09:00');
  const [message, definirMessage] = useState('');
  const [submitted, definirSoumis] = useState(false);

  // Enregistrer le rendez-vous et prévenir l'administrateur
  const soumettreFormulaire = (e) => {
    e.preventDefault();

    // 1. Créer le nouveau rendez-vous
    const rendezVous = lireListe(DASHBOARD_STORAGE_KEYS.appointments);
    const nouveauRdv = {
      id: Date.now(),
      date: appointmentDate,
      start: appointmentTime,
      duration: 60,
      patient: name.trim(),
      reason: message.trim(),
      status: 'En attente',
      color: appointmentColors[rendezVous.length % appointmentColors.length],
    };
    localStorage.setItem(DASHBOARD_STORAGE_KEYS.appointments, JSON.stringify([...rendezVous, nouveauRdv]));

    // 2. Ajouter une notification pour l'administrateur
    const notifs = lireListe(APPOINTMENT_NOTIFICATIONS_KEY);
    const nouvelleNotif = { id: nouveauRdv.id, patient: nouveauRdv.patient, date: nouveauRdv.date, start: nouveauRdv.start };
    localStorage.setItem(APPOINTMENT_NOTIFICATIONS_KEY, JSON.stringify([...notifs, nouvelleNotif]));

    // 3. Réinitialiser le formulaire et afficher le message de succès
    definirNom('');
    definirEmail('');
    definirDateRendezVous(todayKey);
    definirHeureRendezVous('09:00');
    definirMessage('');
    definirSoumis(true);
  };

  return (
    <div className="contact-page">
      
      {/* ================= CARTES DE CONTACT ================= */}
      <section className="contact-cards-container">
        
        {/* Carte Gauche : Coordonnées */}
        <div className="contact-card">
          <h2>{t('contact.coordinates')}</h2>
          <p className="card-desc">
            {t('contact.coordinatesDesc')}
          </p>
          
          <div className="info-list">
            <div className="info-item">
              <div className="icon-box"><i className="bi bi-telephone-fill"></i></div>
              <div>
                <h4>{t('contact.phone')}</h4>
                <p>+212 5 22 12 34 56</p>
              </div>
            </div>
            
            <div className="info-item">
              <div className="icon-box"><i className="bi bi-envelope-fill"></i></div>
              <div>
                <h4>{t('form.email')}</h4>
                <p>contact@denta.ma</p>
              </div>
            </div>

            <div className="info-item">
              <div className="icon-box"><i className="bi bi-geo-alt-fill"></i></div>
              <div>
                <h4>{t('contact.address')}</h4>
                <p>{t('contact.addressValue')}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Carte Droite : Formulaire */}
        <div className="contact-card">
          <h2>{t('contact.sendTitle')}</h2>
          <p className="card-desc">
            {t('contact.sendDesc')}
          </p>

          <form className="contact-form" onSubmit={soumettreFormulaire}>
            <div className="form-row">
              <div className="input-group">
                <i className="bi bi-person"></i>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => { definirNom(e.target.value); definirSoumis(false); }}
                  placeholder={t('form.namePlaceholder')}
                  required
                />
              </div>
              <div className="input-group">
                <i className="bi bi-envelope"></i>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { definirEmail(e.target.value); definirSoumis(false); }}
                  placeholder={t('form.yourEmail')}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="contact-field-wrapper">
                <label className="contact-field-label" htmlFor="contact-appointment-date">
                  {t('contact.appointmentDate')}
                </label>
                <div className="input-group">
                  <i className="bi bi-calendar-event"></i>
                  <input
                    id="contact-appointment-date"
                    type="date"
                    min={todayKey}
                    value={appointmentDate}
                    onChange={(e) => { definirDateRendezVous(e.target.value); definirSoumis(false); }}
                    required
                  />
                </div>
              </div>
              <div className="contact-field-wrapper">
                <label className="contact-field-label" htmlFor="contact-appointment-time">
                  {t('contact.appointmentTime')}
                </label>
                <div className="input-group">
                  <i className="bi bi-clock"></i>
                  <select
                    id="contact-appointment-time"
                    value={appointmentTime}
                    onChange={(e) => { definirHeureRendezVous(e.target.value); definirSoumis(false); }}
                    required
                  >
                    {hoursList.map((hour) => (
                      <option key={hour} value={hour}>{hour}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="input-group">
              <i className="bi bi-chat-left-text"></i>
              <textarea
                rows="5"
                value={message}
                onChange={(e) => { definirMessage(e.target.value); definirSoumis(false); }}
                placeholder={t('form.yourMessage')}
                required
              ></textarea>
            </div>

            {submitted && (
              <div className="contact-success-banner" role="status">
                {t('contact.success')}
              </div>
            )}

            <button type="submit" className="btn-submit">
              <i className="bi bi-send-fill"></i> {t('contact.submit')}
            </button>
          </form>
        </div>

      </section>

      {/* ================= BANNIÈRE DU BAS ================= */}
      <section className="contact-bottom-banner">
        <div className="banner-item">
          <i className="bi bi-clock"></i>
          <div>
            <h4>{t('contact.hours')}</h4>
            <p>{t('contact.hoursWeek')}<br/>{t('contact.hoursSat')}</p>
          </div>
        </div>
        
        <div className="banner-item">
          <i className="bi bi-geo-alt"></i>
          <div>
            <h4>{t('contact.ourAddress')}</h4>
            <p>{t('contact.addressValue')}</p>
          </div>
        </div>

        <div className="banner-item">
          <i className="bi bi-headset"></i>
          <div>
            <h4>{t('contact.support')}</h4>
            <p>{t('contact.supportDesc')}</p>
          </div>
        </div>

        <div className="banner-signature">
          <h3>{t('contact.signature1')}<br/>{t('contact.signature2')} <i className="bi bi-heart"></i></h3>
        </div>
      </section>

    </div>
  );
}

export default Contact;