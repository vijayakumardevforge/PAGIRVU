import React from 'react';
import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

interface VerificationLockedCardProps {
  title: string;
  description: string;
  profilePath: string;
}

/** Displays a clean verification gate panel whenever listings are hidden for unverified or inactive accounts. */
export const VerificationLockedCard: React.FC<VerificationLockedCardProps> = ({
  title,
  description,
  profilePath,
}) => {
  const { tr } = useLanguage();
  return (
    <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-8 text-center shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF0D2] text-[#94600A]">
        <Lock className="h-5 w-5" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-[#182329]">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-lg text-sm text-[#64716D]">{description}</p>
      <Link
        to={profilePath}
        className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
      >
        {tr('View Profile & Verification Status', 'Profile & Verification Status பார்க்க')}
      </Link>
    </div>
  );
};
