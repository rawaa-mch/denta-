// src/pages/Login.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import '../styles/auth.css';
import logo from '../assets/logo.png';
import toothImg from '../assets/hero1.png';
import { useLangue } from '../i18n/i18n.jsx';

function Login() {
  const { t } = useLangue();
  const navigate = useNavigate();
  
  // États pour les champs
  const [email, definirCourriel] = useState('');
  const [password, definirMotDePasse] = useState('');
  const [error, definirErreur] = useState('');

  // Fonction de connexion
  const gererConnexion = (e) => {
    e.preventDefault();
    definirErreur(''); // On réinitialise l'erreur

    try {
      // 1. Les utilisateurs par défaut demandés dans l'énoncé
      const defaultUsers = [
        { email: 'admin@app.com', password: 'admin123', role: 'admin', name: 'Dr. Admin' },
        { email: 'user@app.com', password: 'user123', role: 'user', name: 'Secrétaire' }
      ];

      // 2. On récupère les utilisateurs inscrits (depuis le localStorage)
      const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
      
      // 3. On fusionne les deux listes
      const allUsers = [...defaultUsers, ...registeredUsers];

      // 4. On cherche si l'utilisateur existe
      const user = allUsers.find(u => u.email === email && u.password === password);

      if (user) {
        // Succès : On sauvegarde la session
        localStorage.setItem('session', JSON.stringify(user));
        navigate(user.role === 'admin' ? '/dashboard' : '/');
      } else {
        // Échec
        definirErreur('login.errorInvalid');
      }
    } catch (err) {
      console.error(err);
      definirErreur('login.errorGeneric');
    }
  };

  return (
    <div className="auth-page">
      {/* Partie Gauche : Design */}
      <div className="auth-image">
        <img src={toothImg} alt={t('login.imageAlt')} />
        <h2>{t('login.welcome')}</h2>
        <p>{t('login.welcomeDesc')}</p>
      </div>

      {/* Partie Droite : Formulaire */}
      <div className="auth-form-container">
        <div className="auth-card">
          <img src={logo} alt={t('login.logoAlt')} className="auth-logo" />
          <h1 className="auth-title">{t('login.title')}</h1>
          <p className="auth-subtitle">{t('login.subtitle')}</p>

          <form className="auth-form" onSubmit={gererConnexion}>
            
            <div className="auth-input-group">
              <label>{t('form.email')}</label>
              <input 
                type="email" 
                placeholder={t('form.emailPlaceholder')}
                value={email}
                onChange={(e) => definirCourriel(e.target.value)}
                required 
              />
            </div>

            <div className="auth-input-group">
              <label>{t('form.password')}</label>
              <input 
                type="password" 
                placeholder={t('form.passwordPlaceholder')}
                value={password}
                onChange={(e) => definirMotDePasse(e.target.value)}
                required 
              />
            </div>

            {/* Message d'erreur */}
            {error && (
              <div className="error-message">
                <i className="bi bi-exclamation-circle-fill"></i> {t(error)}
              </div>
            )}

            <button type="submit" className="btn-auth">
              {t('login.submit')} <i className="bi bi-box-arrow-in-right"></i>
            </button>
          </form>

          <div className="auth-switch">
            {t('login.noAccount')} <Link to="/register">{t('login.registerLink')}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;