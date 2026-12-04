import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

interface BrandLogoProps {
  to?: string;
  dark?: boolean;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ to = '/', dark = false, compact = false }) => {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div
        className={`flex items-center justify-center w-9 h-9 rounded-lg border transition-colors ${
          dark
            ? 'bg-[#DDF3D7] border-[#DDF3D7]/80 text-[#073B35]'
            : 'bg-[#126B43] border-[#0E5837] text-white shadow-[0_1px_2px_rgba(24,35,41,0.04)] group-hover:bg-[#0E5837]'
        }`}
      >
        <Leaf className="w-5 h-5" />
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
