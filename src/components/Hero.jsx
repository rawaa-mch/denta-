// src/components/Hero.jsx
import '../styles/hero.css';
import heroImg from '../assets/hero1.png';

function Hero() {
  return (
    <section id="home" className="hero">
      <div className="bg-shape shape-1"></div>
      <div className="hero-container">
        <div className="hero-content">
          <div className="hero-badge">
            <i className="bi bi-emoji-smile"></i> Cabinet Dentaire
          </div>
          <h1 className="hero-title">
            Votre sourire,<br />
            notre <span className="text-accent">expertise.</span>
          </h1>
          <p className="hero-desc">
            Des soins dentaires de qualité, des technologies modernes et une équipe attentive pour vous accompagner à chaque étape.
          </p>
          <div className="hero-buttons">
            <a href="/login" className="btn-hero-primary">
              <i className="bi bi-calendar-check"></i> Prendre rendez-vous <i className="bi bi-arrow-right"></i>
            </a>
            <a href="#about" className="btn-hero-play">
              <div className="play-icon"><i className="bi bi-play-fill"></i></div> Découvrir le cabinet
            </a>
          </div>
        </div>
        <div className="hero-image">
          <img src={heroImg} alt="Dent 3D" className="tooth-img" />
        </div>
      </div>
    </section>
  );
}

export default Hero;