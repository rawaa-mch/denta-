// src/components/Footer.jsx
import '../styles/footer.css';
import logo from '../assets/logo.png';

function Footer() {
  return (
    <footer className="footer">
      
      {/* ================= LA VAGUE ================= */}
      <div className="footer-wave">
        <svg viewBox="0 0 1440 200" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          {/* On garde uniquement le chemin de la vague */}
          <path d="M0,120 C150,160 300,80 450,100 C600,120 700,180 850,150 C1000,120 1100,60 1250,80 C1350,90 1400,120 1440,110 L1440,200 L0,200 Z" fill="var(--primary-dark)" />
        </svg>
      </div>

      {/* ================= LE CONTENU DU FOOTER ================= */}
      <div className="footer-container">
        <div className="footer-col">
          <img src={logo} alt="Logo Denta" className="footer-logo" />
          <p className="footer-desc">
            Votre partenaire de confiance pour un sourire éclatant. Des soins de qualité, une équipe attentive et des technologies modernes à Casablanca.
          </p>
          <div className="social-links">
            <a href="#"><i className="bi bi-facebook"></i></a>
            <a href="#"><i className="bi bi-instagram"></i></a>
            <a href="#"><i className="bi bi-whatsapp"></i></a>
            <a href="#"><i className="bi bi-linkedin"></i></a>
          </div>
        </div>

        <div className="footer-col">
          <h3>Liens Rapides</h3>
          <ul className="footer-links">
            <li><a href="#home">Accueil</a></li>
            <li><a href="#about">À propos</a></li>
            <li><a href="#specialites">Nos Spécialités</a></li>
            <li><a href="#contact">Contact</a></li>
          </ul>
        </div>

        <div className="footer-col">
          <h3>Horaires d'ouverture</h3>
          <ul className="footer-links">
            <li>Lundi - Vendredi : <span>09h00 - 19h00</span></li>
            <li>Samedi : <span>09h00 - 14h00</span></li>
            <li>Dimanche : <span>Fermé</span></li>
          </ul>
        </div>

        <div className="footer-col">
          <h3>Contact</h3>
          <ul className="footer-contact">
            <li><i className="bi bi-geo-alt-fill"></i> 12 Rue des Dents, Casablanca</li>
            <li><i className="bi bi-telephone-fill"></i> +212 6 52 23 93 85</li>
            <li><i className="bi bi-envelope-fill"></i> contact@dentacare.ma</li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; 2026 Denta Cabinet Dentaire. Tous droits réservés.</p>
      </div>
    </footer>
  );
}

export default Footer;