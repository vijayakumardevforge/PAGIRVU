import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LucideIcon } from 'lucide-react';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'forest' | 'navy' | 'amber' | 'rose' | 'sky';
  to?: string;
}

const TONE_MAP: Record<
  NonNullable<StatCardProps['tone']>,
  { iconBox: string; arrow: string }
> = {
  forest: { iconBox: 'bg-[#DFF2E3] text-[#176B3C]', arrow: 'text-[#126B43]' },
  navy: { iconBox: 'bg-[#F1F5F3] text-[#182329]', arrow: 'text-[#182329]' },
  amber: { iconBox: 'bg-[#FFF0D2] text-[#94600A]', arrow: 'text-[#94600A]' },
  rose: { iconBox: 'bg-[#FCE5E3] text-[#B83D35]', arrow: 'text-[#B83D35]' },
  sky: { iconBox: 'bg-[#E3EFFB] text-[#285D99]', arrow: 'text-[#285D99]' },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'forest',
  to,
}) => {
  const colors = TONE_MAP[tone];
  const content = (
    <div
      className={`group flex items-center justify-between gap-3 rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)] transition-all ${
        to ? 'hover:border-[#C5D2CB] hover:shadow-[0_4px_12px_rgba(24,35,41,0.06)] cursor-pointer' : ''
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${colors.iconBox}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="text-[12px] font-medium text-[#64716D] truncate">{title}</div>
          <div className="mt-0.5 text-[24px] font-bold tracking-tight text-[#182329] tabular-nums leading-tight">
            {value}
          </div>
          {subtitle && (
            <div className="mt-0.5 text-[11px] font-medium text-[#64716D] truncate">{subtitle}</div>
          )}
        </div>
      </div>
      {to && (
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${colors.arrow}`}
        />
      )}
    </div>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="block rounded-[10px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#126B43]"
      >
        {content}
      </Link>
    );
  }

  return content;
};
