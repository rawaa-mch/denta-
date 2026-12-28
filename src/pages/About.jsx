// src/pages/About.jsx
import '../styles/about.css';
import { Link } from 'react-router-dom';
import { useLangue } from '../i18n/i18n.jsx';

function About() {
  const { t } = useLangue();

  return (
    <div className="about-page">
      
      {/* ================= EN-TÊTE DE LA PAGE ================= */}
      <section className="about-header">
        <div className="about-header-content">
          <h1 className="about-title">{t('about.title')} <span className="text-gradient">Denta</span></h1>
          <p className="about-subtitle">
            {t('about.subtitle1')} <strong>{t('about.subtitleStrong')}</strong> {t('about.subtitle2')}
          </p>
        </div>
      </section>

      {/* ================= NOTRE HISTOIRE / MISSION ================= */}
      <section className="about-story">
        <div className="story-container">
          <div className="story-text">
            <h2>{t('about.mission')}</h2>
            <p>{t('about.missionP1')}</p>
            <p>{t('about.missionP2')}</p>
            <div className="story-stats">
              <div className="stat-item">
                <span className="stat-number">+10</span>
                <span className="stat-label">{t('about.statYears')}</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">+2000</span>
                <span className="stat-label">{t('about.statPatients')}</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">2</span>
                <span className="stat-label">{t('about.statExperts')}</span>
              </div>
            </div>
          </div>
          <div className="story-image">
            <img src="https://images.unsplash.com/photo-1629909613654-28e377c37b09?q=80&w=800&auto=format&fit=crop" alt={t('about.imageAlt')} />
          </div>
        </div>
      </section>

      {/* ================= NOTRE ÉQUIPE ================= */}
      <section className="about-team">
        <div className="team-header">
          <div className="line"></div>
          <h2>{t('about.teamTitle')}</h2>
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
              <p className="team-role">{t('about.roleSurgeon')}</p>
              
              <div className="team-details">
                <div className="detail-item">
                  <i className="bi bi-briefcase-fill"></i>
                  <span><strong>7 ans</strong> {t('about.yearsExperience')}</span>
                </div>
                <div className="detail-item">
                  <i className="bi bi-mortarboard-fill"></i>
                  <span>{t('about.degreeRabat1')} <strong>Rabat</strong></span>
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
              <p className="team-role">{t('about.roleOrtho')}</p>
              
              <div className="team-details">
                <div className="detail-item">
                  <i className="bi bi-briefcase-fill"></i>
                  <span><strong>10 ans</strong> {t('about.yearsExperience')}</span>
                </div>
                <div className="detail-item">
                  <i className="bi bi-mortarboard-fill"></i>
                  <span>{t('about.degreeCanada1')} <strong>Canada</strong></span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ================= CALL TO ACTION ================= */}
      <section className="about-cta">
        <h2>{t('about.ctaTitle')}</h2>
        <p>{t('about.ctaDesc')}</p>
        <Link to="/contact" className="btn-hero-primary">
          <i className="bi bi-calendar-check"></i> {t('hero.book')}
        </Link>
      </section>

    </div>
  );
}

export default About;