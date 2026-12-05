import React from 'react';
import { Link } from 'react-router-dom';
import { PAGIRVU_IMAGES } from '../../assets/images';

interface BrandLogoProps {
  to?: string;
  dark?: boolean;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ to = '/', dark = false, compact = false }) => {
  return (
    <Link
      to={to}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className="inline-flex items-center gap-2.5 group focus:outline-none select-none"
    >
      <div
        className={`flex items-center justify-center w-10 h-10 p-0.5 rounded-lg border transition-colors ${
          dark
            ? 'bg-[#F7F8F6] border-[#DDF3D7]/80 shadow-sm'
            : 'bg-white border-[#E5E9E6] shadow-[0_1px_2px_rgba(24,35,41,0.04)] group-hover:border-[#126B43]/40'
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
        <div className="leading-tight">
          <div
            className={`text-[15px] font-bold tracking-tight ${
              dark ? 'text-[#F1F5F3]' : 'text-[#182329]'
            }`}
          >
            PAGIRVU
          </div>
          <div
            className={`text-[11px] font-medium ${
              dark ? 'text-[#B9CFC8]' : 'text-[#64716D]'
            }`}
          >
            Resource Donation Platform
          </div>
        </div>
      )}
    </Link>
  );
};
