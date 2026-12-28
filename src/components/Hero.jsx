// src/components/Hero.jsx
import '../styles/hero.css';
import { Link } from 'react-router-dom';
import heroImg from '../assets/hero1.png';
import { useLangue } from '../i18n/i18n.jsx';

function Hero() {
  const { t } = useLangue();

  return (
    <section id="home" className="hero">
      <div className="bg-shape shape-1"></div>
      <div className="hero-container">
        <div className="hero-content">
          <div className="hero-badge">
            <i className="bi bi-emoji-smile"></i> {t('hero.badge')}
          </div>
          <h1 className="hero-title">
            {t('hero.title1')}<br />
            {t('hero.title2')} <span className="text-accent">{t('hero.titleAccent')}</span>
          </h1>
          <p className="hero-desc">
            {t('hero.desc')}
          </p>
          <div className="hero-buttons">
            <Link to="/contact" className="btn-hero-primary">
              <i className="bi bi-calendar-check"></i> {t('hero.book')} <i className="bi bi-arrow-right"></i>
            </Link>
            <a href="#about" className="btn-hero-play">
              <div className="play-icon"><i className="bi bi-play-fill"></i></div> {t('hero.discover')}
            </a>
          </div>
        </div>
        <div className="hero-image">
          <img src={heroImg} alt={t('hero.imageAlt')} className="tooth-img" />
        </div>
      </div>
    </section>
  );
}

export default Hero;