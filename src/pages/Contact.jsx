// src/pages/Contact.jsx
import '../styles/contact.css';
import toothImg from '../assets/hero1.png'; // On réutilise l'image de la dent 3D du Hero

function Contact() {
  
  // Fonction simple pour gérer l'envoi du formulaire
  const soumettreFormulaire = (e) => {
    e.preventDefault(); // Empêche le rechargement de la page
    alert("Votre message a bien été envoyé ! Nous vous répondrons rapidement.");
  };

  return (
    <div className="contact-page">
      
      {/* ================= CARTES DE CONTACT ================= */}
      <section className="contact-cards-container">
        
        {/* Carte Gauche : Coordonnées */}
        <div className="contact-card">
          <h2>Nos coordonnées</h2>
          <p className="card-desc">
            Vous pouvez nous joindre par différents moyens.
          </p>
          
          <div className="info-list">
            <div className="info-item">
              <div className="icon-box"><i className="bi bi-telephone-fill"></i></div>
              <div>
                <h4>Téléphone</h4>
                <p>+212 5 22 12 34 56</p>
              </div>
            </div>
            
            <div className="info-item">
              <div className="icon-box"><i className="bi bi-envelope-fill"></i></div>
              <div>
                <h4>Email</h4>
                <p>contact@denta.ma</p>
              </div>
            </div>

            <div className="info-item">
              <div className="icon-box"><i className="bi bi-geo-alt-fill"></i></div>
              <div>
                <h4>Adresse</h4>
                <p>123 Avenue Mohamed V,<br/>Casablanca, Maroc</p>
              </div>
            </div>
          </div>
        </div>

        {/* Carte Droite : Formulaire */}
        <div className="contact-card">
          <h2>Envoyez-nous un message</h2>
          <p className="card-desc">
            Remplissez le formulaire ci-dessous, nous vous répondrons bientôt.
          </p>

          <form className="contact-form" onSubmit={soumettreFormulaire}>
            <div className="form-row">
              <div className="input-group">
                <i className="bi bi-person"></i>
                <input type="text" placeholder="Votre nom" required />
              </div>
              <div className="input-group">
                <i className="bi bi-envelope"></i>
                <input type="email" placeholder="Votre email" required />
              </div>
            </div>
            
            <div className="input-group">
              <i className="bi bi-chat-left-text"></i>
              <textarea rows="5" placeholder="Votre message..." required></textarea>
            </div>

            <button type="submit" className="btn-submit">
              <i className="bi bi-send-fill"></i> Envoyer le message
            </button>
          </form>
        </div>

      </section>

      {/* ================= BANNIÈRE DU BAS ================= */}
      <section className="contact-bottom-banner">
        <div className="banner-item">
          <i className="bi bi-clock"></i>
          <div>
            <h4>Nos horaires</h4>
            <p>Lun - Ven : 8h30 – 19h00<br/>Sam : 9h00 – 14h00</p>
          </div>
        </div>
        
        <div className="banner-item">
          <i className="bi bi-geo-alt"></i>
          <div>
            <h4>Notre adresse</h4>
            <p>123 Avenue Mohamed V,<br/>Casablanca, Maroc</p>
          </div>
        </div>

        <div className="banner-item">
          <i className="bi bi-headset"></i>
          <div>
            <h4>Assistance</h4>
            <p>Disponible 7j/7<br/>par téléphone ou email</p>
          </div>
        </div>

        <div className="banner-signature">
          <h3>Votre sourire,<br/>notre priorité <i className="bi bi-heart"></i></h3>
        </div>
      </section>

    </div>
  );
}

export default Contact;