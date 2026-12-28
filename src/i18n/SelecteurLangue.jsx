import { LANGUES } from './translations';
import { useLangue } from './i18n.jsx';

const nomsLangues = {
  fr: 'FR',
  ar: 'العربية',
  en: 'EN',
};

export default function SelecteurLangue() {
  const { langue, definirLangue } = useLangue();

  return (
    <div className="language-selector" role="group" aria-label="Langue / اللغة / Language">
      {LANGUES.map((code) => (
        <button
          key={code}
          type="button"
          className={langue === code ? 'is-active' : ''}
          aria-pressed={langue === code}
          onClick={() => definirLangue(code)}
        >
          {nomsLangues[code]}
        </button>
      ))}
    </div>
  );
}
