// src/components/Navbar.jsx
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import '../styles/nav.css';
import logo from '../assets/logo.png';

function Navbar() {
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
          <img src={logo} alt="Logo Denta" className="logo-img" />
        </Link>

        <ul className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          <li><Link to="/" className={classeLien('/')}>Accueil</Link></li>
          <li><Link to="/about" className={classeLien('/about')}>À propos</Link></li>
          <li><Link to="/contact" className={classeLien('/contact')}>Contactez-nous</Link></li>
          {session?.role === 'admin' && (
            <li><Link to="/dashboard" className={classeLien('/dashboard')}>TableauDeBord</Link></li>
          )}
        </ul>

        <div className="navbar-actions">
          {/* Bouton pour changer entre mode clair et mode sombre */}
          <button
            type="button"
            className="btn-theme"
            onClick={() => definirModeSombre(!darkMode)}
            title={darkMode ? 'Mode clair' : 'Mode sombre'}
            aria-label={darkMode ? 'Activer le mode clair' : 'Activer le mode sombre'}
          >
            <i className={darkMode ? 'bi bi-sun-fill' : 'bi bi-moon-fill'}></i>
          </button>

          {session ? (
            // Si connecté
            <>
              <span className="user-greeting">Bonjour, {session.name}</span>
              <button onClick={deconnecterUtilisateur} className="btn-login btn-logout">
                <i className="bi bi-box-arrow-right"></i> Déconnexion
              </button>
            </> 
          ) : (
            // Si non connecté
            <Link to="/login" className="btn-login">
              <i className="bi bi-box-arrow-in-right"></i> Connexion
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