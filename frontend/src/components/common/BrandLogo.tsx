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
