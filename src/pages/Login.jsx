// src/pages/Login.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import '../styles/auth.css';
import logo from '../assets/logo.png';
import toothImg from '../assets/hero1.png';

function Login() {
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
        definirErreur("Email ou mot de passe incorrect.");
      }
    } catch (err) {
      console.error(err);
      definirErreur("Une erreur est survenue lors de la connexion.");
    }
  };

  return (
    <div className="auth-page">
      {/* Partie Gauche : Design */}
      <div className="auth-image">
        <img src={toothImg} alt="Dent 3D" />
        <h2>Bienvenue chez Denta</h2>
        <p>Connectez-vous pour accéder à votre espace sécurisé.</p>
      </div>

      {/* Partie Droite : Formulaire */}
      <div className="auth-form-container">
        <div className="auth-card">
          <img src={logo} alt="Logo" className="auth-logo" />
          <h1 className="auth-title">Connexion</h1>
          <p className="auth-subtitle">Entrez vos identifiants pour continuer.</p>

          <form className="auth-form" onSubmit={gererConnexion}>
            
            <div className="auth-input-group">
              <label>Email</label>
              <input 
                type="email" 
                placeholder="exemple@app.com"
                value={email}
                onChange={(e) => definirCourriel(e.target.value)}
                required 
              />
            </div>

            <div className="auth-input-group">
              <label>Mot de passe</label>
              <input 
                type="password" 
                placeholder="••••••••"
                value={password}
                onChange={(e) => definirMotDePasse(e.target.value)}
                required 
              />
            </div>

            {/* Message d'erreur */}
            {error && (
              <div className="error-message">
                <i className="bi bi-exclamation-circle-fill"></i> {error}
              </div>
            )}

            <button type="submit" className="btn-auth">
              Se connecter <i className="bi bi-box-arrow-in-right"></i>
            </button>
          </form>

          <div className="auth-switch">
            Pas encore de compte ? <Link to="/register">S'inscrire</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;