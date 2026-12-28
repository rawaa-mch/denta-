// src/pages/Contact.jsx
import '../styles/contact.css';
import { useLangue } from '../i18n/i18n.jsx';

function Contact() {
  const { t } = useLangue();

  // Fonction simple pour gérer l'envoi du formulaire
  const soumettreFormulaire = (e) => {
    e.preventDefault(); // Empêche le rechargement de la page
    alert(t('contact.success'));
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
                <input type="text" placeholder={t('form.namePlaceholder')} required />
              </div>
              <div className="input-group">
                <i className="bi bi-envelope"></i>
                <input type="email" placeholder={t('form.yourEmail')} required />
              </div>
            </div>
            
            <div className="input-group">
              <i className="bi bi-chat-left-text"></i>
              <textarea rows="5" placeholder={t('form.yourMessage')} required></textarea>
            </div>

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