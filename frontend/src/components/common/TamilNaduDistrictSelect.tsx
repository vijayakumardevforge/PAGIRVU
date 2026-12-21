import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, MapPin, Search } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { TAMIL_NADU_DISTRICTS } from '../../utils/tnDistricts';

interface TamilNaduDistrictSelectProps {
  value: string;
  onChange: (district: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export const TamilNaduDistrictSelect: React.FC<TamilNaduDistrictSelectProps> = ({
  value,
  onChange,
  placeholder,
  disabled = false,
  id,
  className = '',
}) => {
  const { tr } = useLanguage();
  const resolvedPlaceholder = placeholder ?? tr('Select Tamil Nadu District...', 'தமிழ்நாடு மாவட்டத்தைத் தேர்ந்தெடுக்கவும்...');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TAMIL_NADU_DISTRICTS;
    return TAMIL_NADU_DISTRICTS.filter((d) => d.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 10);
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleSelect = (district: string) => {
    onChange(district);
    setQuery('');
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-[#D8DFDA] bg-white px-3 text-left text-sm text-[#182329] transition-colors hover:border-[#9DB5A9] focus:border-[#126B43] focus:outline-none focus:ring-2 focus:ring-[#126B43]/15 disabled:cursor-not-allowed disabled:bg-[#F7F8F6] disabled:opacity-60"
      >
        <span className="flex min-w-0 items-center gap-2">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#64716D]" />
          <span className={`truncate ${value ? 'text-[#182329]' : 'text-[#85918D]'}`}>
            {value || resolvedPlaceholder}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#64716D] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Tamil Nadu Districts"
          className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-lg border border-[#D8DFDA] bg-white shadow-lg"
        >
          <div className="border-b border-[#E5E9E6] bg-[#F7F8F6] p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#7E8985]" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filtered.length > 0) {
                    e.preventDefault();
                    handleSelect(filtered[0]);
                  }
                }}
                placeholder={tr('Search Tamil Nadu district...', 'தமிழ்நாடு மாவட்டம் தேடுக...')}
                className="w-full rounded-md border border-[#D8DFDA] bg-white py-1.5 pl-8 pr-2.5 text-xs text-[#182329] placeholder:text-[#85918D] focus:border-[#126B43] focus:outline-none"
              />
            </div>
          </div>

          <ul className="max-h-56 overflow-y-auto py-1 text-xs">
            {filtered.length === 0 ? (
              <li className="px-3 py-2.5 text-center text-[#64716D]">
                {tr('No matching Tamil Nadu district found.', 'பொருத்தமான மாவட்டம் கிடைக்கவில்லை.')}
              </li>
            ) : (
              filtered.map((district) => {
                const isSelected = value.toLowerCase() === district.toLowerCase();
                return (
                  <li key={district}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(district)}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#DFF2E3] font-semibold text-[#176B3C]'
                          : 'text-[#182329] hover:bg-[#F7F8F6]'
                      }`}
                    >
                      <span>{district}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#126B43]" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
