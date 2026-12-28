// src/components/Navbar.jsx
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import '../styles/nav.css';
import logo from '../assets/logo.png';
import SelecteurLangue from '../i18n/SelecteurLangue';
import { useLangue } from '../i18n/i18n.jsx';

function Navbar() {
  const { t } = useLangue();
  const [menuOpen, definirMenuOuvert] = useState(false);

  // État du mode sombre (Dark / Light), sauvegardé dans localStorage
  const [darkMode, definirModeSombre] = useState(
    localStorage.getItem('theme') === 'dark'
  );

  // À chaque changement de darkMode, on ajoute ou retire la classe "dark" sur <body>
  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const navigate = useNavigate();
  const location = useLocation();
  const savedSession = localStorage.getItem('session');
  const session = savedSession ? JSON.parse(savedSession) : null;
  const classeLien = (path) =>
    location.pathname === path ? 'nav-link active' : 'nav-link';

  // Fonction de déconnexion
  const deconnecterUtilisateur = () => {
    localStorage.removeItem('session'); // On supprime la session
    navigate('/login'); // On redirige vers login
  };

  return (
    <nav className="navbar" id="navbar">
      <div className="navbar-container">
        
        <Link to="/" className="navbar-logo">
          <img src={logo} alt={t('nav.logoAlt')} className="logo-img" />
        </Link>

        <ul className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          <li><Link to="/" className={classeLien('/')}>{t('nav.home')}</Link></li>
          <li><Link to="/about" className={classeLien('/about')}>{t('nav.about')}</Link></li>
          <li><Link to="/contact" className={classeLien('/contact')}>{t('nav.contact')}</Link></li>
          {session?.role === 'admin' && (
            <li><Link to="/dashboard" className={classeLien('/dashboard')}>{t('nav.dashboard')}</Link></li>
          )}
        </ul>

        <div className="navbar-actions">
          <SelecteurLangue />

          {/* Bouton pour changer entre mode clair et mode sombre */}
          <button
            type="button"
            className="btn-theme"
            onClick={() => definirModeSombre(!darkMode)}
            title={darkMode ? t('nav.lightMode') : t('nav.darkMode')}
            aria-label={darkMode ? t('nav.enableLight') : t('nav.enableDark')}
          >
            <i className={darkMode ? 'bi bi-sun-fill' : 'bi bi-moon-fill'}></i>
          </button>

          {session ? (
            // Si connecté
            <>
              <span className="user-greeting">{t('nav.hello')} {session.name}</span>
              <button onClick={deconnecterUtilisateur} className="btn-login btn-logout">
                <i className="bi bi-box-arrow-right"></i> {t('nav.logout')}
              </button>
            </> 
          ) : (
            // Si non connecté
            <Link to="/login" className="btn-login">
              <i className="bi bi-box-arrow-in-right"></i> {t('nav.login')}
            </Link>
          )}
        </div>

        <button className="navbar-toggle" onClick={() => definirMenuOuvert(!menuOpen)}>
          <span></span><span></span><span></span>
        </button>
      </div>
    </nav>
  );
}

export default Navbar;