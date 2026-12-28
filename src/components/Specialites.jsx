// src/components/Specialites.jsx
import { useEffect, useRef } from 'react';
import '../styles/specialite.css';
import { useLangue } from '../i18n/i18n.jsx';

// Importation des images
import facette from '../assets/facette.jfif';
import blanchiment from '../assets/blanchiment.jfif';
import invisalign from '../assets/Invisalign.jpg';
import occlusodontie from '../assets/occlusodontie.jpg';
import soins from '../assets/soins.jpg';

function Specialites() {
  const { langue, t } = useLangue();
  const trackRef = useRef(null);

  useEffect(() => {
    const track = trackRef.current;
    const originalGroup = track?.querySelector('.marquee-group');
    if (!track || !originalGroup) return;

    // 1. Cloner le groupe pour l'effet infini
    const clone = originalGroup.cloneNode(true);
    track.appendChild(clone);

    let position = 0;
    const vitesse = 1;
    let animationEnPause = false;

    // Les cartes originales et clonées partagent ces événements délégués.
    const mettreEnPause = (event) => {
      if (event.target instanceof Element && event.target.closest('.specialty-card')) {
        animationEnPause = true;
      }
    };
    const reprendreAnimation = (event) => {
      if (!(event.relatedTarget instanceof Element) || !event.relatedTarget.closest('.specialty-card')) {
        animationEnPause = false;
      }
    };
    track.addEventListener('mouseover', mettreEnPause);
    track.addEventListener('mouseout', reprendreAnimation);

    // 2. Lancer l'animation
    const interval = setInterval(() => {
      if (animationEnPause) return;
      position -= vitesse;
      // Si on a défilé de la longueur d'un groupe, on remet à 0
      if (Math.abs(position) >= originalGroup.offsetWidth) {
        position = 0;
      }
      track.style.transform = `translateX(${position}px)`;
    }, 16);

    // 3. Nettoyer l'intervalle quand le composant est démonté
    return () => {
      clearInterval(interval);
      track.removeEventListener('mouseover', mettreEnPause);
      track.removeEventListener('mouseout', reprendreAnimation);
      clone.remove();
    };
  }, [langue]);

  return (
    <section id="specialites" className="specialties-section">
      
      {/* En-tête */}
      <div className="specialties-header">
        <div className="line"></div>
        <h2 className="specialties-title">{t('specialties.title')}</h2>
        <div className="line"></div>
      </div>
      <p className="specialties-subtitle">
        {t('specialties.subtitle')}
      </p>

      {/* Carrousel */}
      <div className="marquee-wrapper">
        <div className="marquee-track" ref={trackRef}>
          
          {/* Groupe original de cartes */}
          <div className="marquee-group">
            
            {/* Carte 1 : Facettes */}
            <div className="specialty-card">
              <div className="card-image-wrapper">
                <img src={facette} alt={t('specialties.facetteAlt')} />
              </div>
              <div className="card-content">
                <h3>{t('specialties.facetteTitle')}</h3>
                <p>{t('specialties.facetteDesc')}</p>
              </div>
            </div>

            {/* Carte 2 : Blanchiment */}
            <div className="specialty-card">
              <div className="card-image-wrapper">
                <img src={blanchiment} alt={t('specialties.blanchimentAlt')} />
              </div>
              <div className="card-content">
                <h3>{t('specialties.blanchimentTitle')}</h3>
                <p>{t('specialties.blanchimentDesc')}</p>
              </div>
            </div>

            {/* Carte 3 : Invisalign */}
            <div className="specialty-card">
              <div className="card-image-wrapper">
                <img src={invisalign} alt={t('specialties.invisalignAlt')} />
              </div>
              <div className="card-content">
                <h3>{t('specialties.invisalignTitle')}</h3>
                <p>{t('specialties.invisalignDesc')}</p>
              </div>
            </div>

            {/* Carte 4 : Occlusodontie */}
            <div className="specialty-card">
              <div className="card-image-wrapper">
                <img src={occlusodontie} alt={t('specialties.occlusodontieAlt')} />
              </div>
              <div className="card-content">
                <h3>{t('specialties.occlusodontieTitle')}</h3>
                <p>{t('specialties.occlusodontieDesc')}</p>
              </div>
            </div>

            {/* Carte 5 : Soins Courants */}
            <div className="specialty-card">
              <div className="card-image-wrapper">
                <img src={soins} alt={t('specialties.soinsAlt')} />
              </div>
              <div className="card-content">
                <h3>{t('specialties.soinsTitle')}</h3>
                <p>{t('specialties.soinsDesc')}</p>
              </div>
            </div>

          </div>
          {/* Fin du groupe original */}
          
        </div>
      </div>
    </section>
  );
}

export default Specialites;