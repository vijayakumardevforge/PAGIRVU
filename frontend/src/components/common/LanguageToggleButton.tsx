import React from 'react';
import { Languages } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface LanguageToggleButtonProps {
  compact?: boolean;
  className?: string;
}

export const LanguageToggleButton: React.FC<LanguageToggleButtonProps> = ({
  compact = false,
  className = '',
}) => {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language selection"
      className={`inline-flex h-9 items-center rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-0.5 shadow-sm ${className}`}
    >
      {!compact && (
        <Languages className="ml-1.5 mr-1 hidden h-3.5 w-3.5 text-[#126B43] sm:block" aria-hidden="true" />
      )}
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-all duration-150 ${
          language === 'en'
            ? 'bg-[#126B43] text-white shadow-sm'
            : 'text-[#46524E] hover:text-[#182329]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('ta')}
        aria-pressed={language === 'ta'}
        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-all duration-150 ${
          language === 'ta'
            ? 'bg-[#126B43] text-white shadow-sm'
            : 'text-[#46524E] hover:text-[#182329]'
        }`}
      >
        தமிழ்
      </button>
    </div>
  );
};
