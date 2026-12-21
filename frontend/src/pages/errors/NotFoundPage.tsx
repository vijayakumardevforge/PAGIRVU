import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

export const NotFoundPage: React.FC = () => {
  const { tr } = useLanguage();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-[#F7F8F6] px-4 text-center">
      <span className="rounded-full bg-[#FFF0D2] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#94600A] border border-[#F6DFB0]">
        {tr('404 • Route Not Found', '404 • பக்கம் கிடைக்கவில்லை')}
      </span>
      <h1 className="mt-3 text-[26px] font-bold text-[#182329]">
        {tr('Page Not Found', 'பக்கம் கிடைக்கவில்லை')}
      </h1>
      <p className="mt-2 max-w-md text-[14px] text-[#64716D]">
        {tr(
          'The requested Pagirvu page could not be found. Return to the home page or portal login.',
          'நீங்கள் கேட்ட Pagirvu பக்கம் கிடைக்கவில்லை. முகப்பு அல்லது Login பக்கத்திற்குத் திரும்பவும்.',
        )}
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="pg-btn-primary">
          <ArrowLeft className="h-4 w-4" />
          {tr('Back to Home', 'முகப்புக்குச் செல்லவும்')}
        </Link>
        <Link to="/login" className="pg-btn-secondary">
          Portal Login
        </Link>
      </div>
    </div>
  );
};
