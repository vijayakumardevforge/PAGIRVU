import React from 'react';
import { Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
  dark?: boolean;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  to = '/',
  dark = false,
  compact = false,
}) => {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest-900 text-white shadow-sm ring-1 ring-forest-800 group-hover:bg-forest-800 transition-colors">
        <Leaf className="h-5 w-5 text-amber-400" />
      </div>
      <div className="flex flex-col leading-tight">
        <span
          className={`text-lg font-bold tracking-tight ${
            dark ? 'text-white' : 'text-navy-900'
          }`}
        >
          PAGIRVU
        </span>
        {!compact && (
          <span
            className={`text-[11px] font-medium ${
              dark ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Resource Donation Platform
          </span>
        )}
      </div>
    </Link>
  );
};
