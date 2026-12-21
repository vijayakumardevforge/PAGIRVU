import React, { useId } from 'react';
import { Link } from 'react-router-dom';
import { PAGIRVU_IMAGES } from '../../assets/images';
import { useLanguage } from '../../context/LanguageContext';

interface BrandLogoProps {
  to?: string;
  dark?: boolean;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ to = '/', dark = false, compact = false }) => {
  const strokeGradId = `pg-wordmark-${useId().replace(/:/g, '')}`;
  const { tr } = useLanguage();
  return (
    <Link
      to={to}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className="inline-flex items-center gap-2.5 group focus:outline-none select-none"
    >
      <div
        className={`flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-[1.03] ${
          dark
            ? 'w-10 h-10 p-1 rounded-lg border bg-[#F7F8F6] border-[#DDF3D7]/80 shadow-sm'
            : 'w-11 h-11'
        }`}
      >
        <img
          src={PAGIRVU_IMAGES.logoMark}
          alt="Pagirvu logo"
          draggable={false}
          className="pg-protected-media h-full w-full object-contain"
        />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <div className="pg-brand-wordmark text-[18px] font-extrabold tracking-[0.06em]">
            <span className={dark ? 'text-[#F8FBF8]' : 'text-[#182329]'}>PAGIR</span>
            <span className={dark ? 'text-[#8CE68D]' : 'text-[#126B43]'}>VU</span>
          </div>
          <svg
            viewBox="0 0 112 5"
            aria-hidden="true"
            className="mt-1 mb-0.5 h-[4px] w-[106px]"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient
                id={strokeGradId}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor={dark ? '#F8FBF8' : '#182329'} stopOpacity="0.9" />
                <stop offset="58%" stopColor={dark ? '#8CE68D' : '#126B43'} stopOpacity="0.95" />
                <stop offset="100%" stopColor={dark ? '#8CE68D' : '#126B43'} stopOpacity="0.15" />
              </linearGradient>
            </defs>
            <path
              d="M1 3.4 C32 1.1, 74 1.1, 111 3.1"
              fill="none"
              stroke={`url(#${strokeGradId})`}
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
          <div
            className={`text-[10.5px] font-medium tracking-[0.02em] ${
              dark ? 'text-[#B9D8CE]' : 'text-[#64716D]'
            }`}
          >
            {tr('Resource Donation Platform', 'உணவு & பொருள் நன்கொடை தளம்')}
          </div>
        </div>
      )}
    </Link>
  );
};
