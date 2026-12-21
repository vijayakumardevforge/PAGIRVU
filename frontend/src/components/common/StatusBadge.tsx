import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

const STATUS_STYLES: Record<string, string> = {
  // Success / Green
  APPROVED: 'bg-[#DFF2E3] text-[#176B3C] border-[#C6E6CC]',
  VERIFIED: 'bg-[#DFF2E3] text-[#176B3C] border-[#C6E6CC]',
  ACTIVE: 'bg-[#DFF2E3] text-[#176B3C] border-[#C6E6CC]',
  AVAILABLE: 'bg-[#DFF2E3] text-[#176B3C] border-[#C6E6CC]',
  OPEN: 'bg-[#DFF2E3] text-[#176B3C] border-[#C6E6CC]',
  ACCEPTED: 'bg-[#DFF2E3] text-[#176B3C] border-[#C6E6CC]',
  RECEIVED: 'bg-[#DFF2E3] text-[#176B3C] border-[#C6E6CC]',
  CONFIRMED: 'bg-[#DFF2E3] text-[#176B3C] border-[#C6E6CC]',
  FULFILLED: 'bg-[#DFF2E3] text-[#176B3C] border-[#C6E6CC]',
  DISCREPANCY_RESOLVED: 'bg-[#DFF2E3] text-[#176B3C] border-[#C6E6CC]',

  // Pending / Amber
  PENDING: 'bg-[#FFF0D2] text-[#94600A] border-[#F6DFB0]',
  REQUESTED: 'bg-[#FFF0D2] text-[#94600A] border-[#F6DFB0]',
  REVISION_PROPOSED: 'bg-[#FFF0D2] text-[#94600A] border-[#F6DFB0]',
  PARTIALLY_ALLOCATED: 'bg-[#FFF0D2] text-[#94600A] border-[#F6DFB0]',
  PARTIALLY_FULFILLED: 'bg-[#FFF0D2] text-[#94600A] border-[#F6DFB0]',
  PARTIALLY_RECEIVED: 'bg-[#FFF0D2] text-[#94600A] border-[#F6DFB0]',
  REPORTED: 'bg-[#FFF0D2] text-[#94600A] border-[#F6DFB0]',
  AWAITING_PROVIDER: 'bg-[#FFF0D2] text-[#94600A] border-[#F6DFB0]',

  // Info / Blue
  UNDER_REVIEW: 'bg-[#E3EFFB] text-[#285D99] border-[#C8DFF5]',
  HANDED_OVER: 'bg-[#E3EFFB] text-[#285D99] border-[#C8DFF5]',
  PLANNED: 'bg-[#E3EFFB] text-[#285D99] border-[#C8DFF5]',
  SURPLUS: 'bg-[#E3EFFB] text-[#285D99] border-[#C8DFF5]',

  // Rejected / Error / Red
  REJECTED: 'bg-[#FCE5E3] text-[#B83D35] border-[#F4C8C4]',
  DISPUTED: 'bg-[#FCE5E3] text-[#B83D35] border-[#F4C8C4]',
  DISCREPANCY_FLAGGED: 'bg-[#FCE5E3] text-[#B83D35] border-[#F4C8C4]',
  EXPIRED: 'bg-[#FCE5E3] text-[#B83D35] border-[#F4C8C4]',
  SUSPENDED: 'bg-[#FCE5E3] text-[#B83D35] border-[#F4C8C4]',

  // Neutral / Slate
  INACTIVE: 'bg-[#F1F5F3] text-[#64716D] border-[#DCE2DE]',
  CLOSED: 'bg-[#F1F5F3] text-[#64716D] border-[#DCE2DE]',
  CANCELLED: 'bg-[#F1F5F3] text-[#64716D] border-[#DCE2DE]',
  SUPERSEDED: 'bg-[#F1F5F3] text-[#64716D] border-[#DCE2DE]',
};

const DOT_COLORS: Record<string, string> = {
  APPROVED: 'bg-[#176B3C]',
  VERIFIED: 'bg-[#176B3C]',
  ACTIVE: 'bg-[#176B3C]',
  AVAILABLE: 'bg-[#176B3C]',
  OPEN: 'bg-[#176B3C]',
  ACCEPTED: 'bg-[#176B3C]',
  RECEIVED: 'bg-[#176B3C]',
  CONFIRMED: 'bg-[#176B3C]',
  FULFILLED: 'bg-[#176B3C]',
  DISCREPANCY_RESOLVED: 'bg-[#176B3C]',
  PENDING: 'bg-[#94600A]',
  REQUESTED: 'bg-[#94600A]',
  REVISION_PROPOSED: 'bg-[#94600A]',
  PARTIALLY_ALLOCATED: 'bg-[#94600A]',
  PARTIALLY_FULFILLED: 'bg-[#94600A]',
  PARTIALLY_RECEIVED: 'bg-[#94600A]',
  REPORTED: 'bg-[#94600A]',
  AWAITING_PROVIDER: 'bg-[#94600A]',
  UNDER_REVIEW: 'bg-[#285D99]',
  HANDED_OVER: 'bg-[#285D99]',
  PLANNED: 'bg-[#285D99]',
  SURPLUS: 'bg-[#285D99]',
  REJECTED: 'bg-[#B83D35]',
  DISPUTED: 'bg-[#B83D35]',
  DISCREPANCY_FLAGGED: 'bg-[#B83D35]',
  EXPIRED: 'bg-[#B83D35]',
  SUSPENDED: 'bg-[#B83D35]',
};

const STATUS_LABELS_TA: Record<string, string> = {
  APPROVED: 'அனுமதிக்கப்பட்டது',
  VERIFIED: 'சரிபார்க்கப்பட்டது',
  ACTIVE: 'செயலில்',
  AVAILABLE: 'கிடைக்கிறது',
  OPEN: 'திறந்துள்ளது',
  ACCEPTED: 'ஏற்கப்பட்டது',
  RECEIVED: 'பெறப்பட்டது',
  CONFIRMED: 'உறுதி செய்யப்பட்டது',
  FULFILLED: 'நிறைவேறியது',
  DISCREPANCY_RESOLVED: 'வேறுபாடு தீர்க்கப்பட்டது',
  PENDING: 'நிலுவையில்',
  REQUESTED: 'கோரப்பட்டது',
  REVISION_PROPOSED: 'மாற்றம் பரிந்துரை',
  PARTIALLY_ALLOCATED: 'பகுதி ஒதுக்கீடு',
  PARTIALLY_FULFILLED: 'பகுதி நிறைவு',
  PARTIALLY_RECEIVED: 'பகுதி பெறப்பட்டது',
  REPORTED: 'பதிவிடப்பட்டது',
  AWAITING_PROVIDER: 'Provider ஒப்புதலுக்காக',
  UNDER_REVIEW: 'ஆய்வில்',
  HANDED_OVER: 'ஒப்படைக்கப்பட்டது',
  PLANNED: 'திட்டமிடப்பட்டது',
  SURPLUS: 'உபரி உணவு',
  REJECTED: 'நிராகரிக்கப்பட்டது',
  DISPUTED: 'சர்ச்சைக்குரியது',
  DISCREPANCY_FLAGGED: 'வேறுபாடு குறிக்கப்பட்டது',
  EXPIRED: 'காலாவதியானது',
  SUSPENDED: 'நிறுத்தப்பட்டது',
  INACTIVE: 'செயலில் இல்லை',
  CLOSED: 'மூடப்பட்டது',
  CANCELLED: 'ரத்து செய்யப்பட்டது',
  SUPERSEDED: 'மாற்றப்பட்டது',
};

interface StatusBadgeProps {
  status: string;
  label?: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label, className = '' }) => {
  const { language } = useLanguage();
  const key = (status || '').toUpperCase();
  const style = STATUS_STYLES[key] || 'bg-[#F1F5F3] text-[#64716D] border-[#DCE2DE]';
  const dot = DOT_COLORS[key] || 'bg-[#64716D]';
  const displayText =
    label || (language === 'ta' ? STATUS_LABELS_TA[key] : undefined) || status.replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${style} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {displayText}
    </span>
  );
};
