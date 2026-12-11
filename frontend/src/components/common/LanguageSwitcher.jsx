import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/domainServices';

export const LanguageSwitcher = () => {
  const { language, setLanguage } = useLanguage();
  const { user } = useAuth();

  const toggle = async (nextLang) => {
    setLanguage(nextLang);
    if (user) {
      try {
        await authApi.updatePreferences({ preferredLanguage: nextLang });
      } catch {
        // Ignore preference sync error
      }
    }
  };

  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
      <Globe className="w-3.5 h-3.5 text-forest-800 ml-1.5" />
      <button
        type="button"
        onClick={() => toggle('en')}
        className={`px-2 py-1 rounded-md font-medium transition ${
          language === 'en' ? 'bg-forest-800 text-white' : 'text-slate-600 hover:bg-slate-100'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => toggle('ta')}
        className={`px-2 py-1 rounded-md font-medium transition ${
          language === 'ta' ? 'bg-forest-800 text-white' : 'text-slate-600 hover:bg-slate-100'
        }`}
      >
        தமிழ்
      </button>
    </div>
  );
};
