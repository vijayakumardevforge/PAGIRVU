import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  page,
  totalPages,
  totalItems,
  onPageChange,
}) => {
  const { tr } = useLanguage();
  if (totalPages <= 1 && totalItems === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E9E6] pt-3.5 text-[13px] text-[#64716D]">
      <div>
        {tr('Showing page', 'பக்கம்')} <span className="font-semibold text-[#182329]">{page}</span>{' '}
        {tr('of', '/')}{' '}
        <span className="font-semibold text-[#182329]">{Math.max(1, totalPages)}</span> ({totalItems}{' '}
        {tr(`total record${totalItems === 1 ? '' : 's'}`, 'மொத்த பதிவுகள்')})
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#182329] hover:bg-[#F7F8F6] disabled:opacity-45 disabled:pointer-events-none"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          {tr('Previous', 'முந்தைய')}
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#182329] hover:bg-[#F7F8F6] disabled:opacity-45 disabled:pointer-events-none"
        >
          {tr('Next', 'அடுத்த')}
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
