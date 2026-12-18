// src/pages/About.jsx
import '../styles/about.css';

function About() {
  return (
    <div className="about-page">
      
      {/* ================= EN-TÊTE DE LA PAGE ================= */}
      <section className="about-header">
        <div className="about-header-content">
          <h1 className="about-title">À propos de <span className="text-gradient">Denta</span></h1>
          <p className="about-subtitle">
            Plus de <strong>10 ans d'expérience</strong> à votre service pour des sourires éclatants et une santé bucco-dentaire irréprochable.
          </p>
        </div>
      </section>

      {/* ================= NOTRE HISTOIRE / MISSION ================= */}
      <section className="about-story">
        <div className="story-container">
          <div className="story-text">
            <h2>Notre Mission</h2>
            <p>
              Au sein du cabinet Denta, nous croyons que chaque patient mérite des soins personnalisés dans un environnement rassurant et moderne. 
              Depuis plus de 10 ans, notre équipe pluridisciplinaire met son expertise et sa bienveillance au service de votre sourire.
            </p>
            <p>
              Nous combinons des technologies de pointe (radiographie numérique, empreintes 3D, Invisalign) avec une approche humaine, 
              pour que chaque visite soit une expérience agréable et sans douleur.
            </p>
            <div className="story-stats">
              <div className="stat-item">
                <span className="stat-number">+10</span>
                <span className="stat-label">Années d'expérience</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">+2000</span>
                <span className="stat-label">Patients satisfaits</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">2</span>
                <span className="stat-label">Expertes dévouées</span>
              </div>
            </div>
          </div>
          <div className="story-image">
            <img src="https://images.unsplash.com/photo-1629909613654-28e377c37b09?q=80&w=800&auto=format&fit=crop" alt="Cabinet dentaire Denta" />
          </div>
        </div>
      </section>

      {/* ================= NOTRE ÉQUIPE ================= */}
      <section className="about-team">
        <div className="team-header">
          <div className="line"></div>
          <h2>Notre Équipe d'Expertes</h2>
          <div className="line"></div>
        </div>
        
        <div className="team-grid">
          
          {/* Carte Dr. Houda */}
          <div className="team-card">
            <div className="team-image-wrapper">
              <img src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=600&auto=format&fit=crop" alt="Dr. Houda" />
            </div>
            <div className="team-info">
              <h3>Dr. Houda</h3>
              <p className="team-role">Chirurgienne-Dentiste</p>
              
              <div className="team-details">
                <div className="detail-item">
                  <i className="bi bi-briefcase-fill"></i>
                  <span><strong>7 ans</strong> d'expérience</span>
                </div>
                <div className="detail-item">
                  <i className="bi bi-mortarboard-fill"></i>
                  <span>Diplômée de l'Université de <strong>Rabat</strong></span>
                </div>
              </div>
            </div>
          </div>

          {/* Carte Dr. Meryem */}
          <div className="team-card">
            <div className="team-image-wrapper">
              <img src="https://images.unsplash.com/photo-1594824476967-48c8b964273f?q=80&w=600&auto=format&fit=crop" alt="Dr. Meryem" />
            </div>
            <div className="team-info">
              <h3>Dr. Meryem</h3>
              <p className="team-role">Orthodontiste & Esthéticienne</p>
              
              <div className="team-details">
                <div className="detail-item">
                  <i className="bi bi-briefcase-fill"></i>
                  <span><strong>10 ans</strong> d'expérience</span>
                </div>
                <div className="detail-item">
                  <i className="bi bi-mortarboard-fill"></i>
                  <span>Diplômée au <strong>Canada</strong></span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ================= CALL TO ACTION ================= */}
      <section className="about-cta">
        <h2>Prêt à retrouver votre plus beau sourire ?</h2>
        <p>Prenez rendez-vous dès aujourd'hui avec l'une de nos expertes.</p>
        <a href="/login" className="btn-hero-primary">
          <i className="bi bi-calendar-check"></i> Prendre rendez-vous
        </a>
      </section>

    </div>
  );
}

export default About;