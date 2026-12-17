import React from 'react';
import { Mail, Phone, UserCheck } from 'lucide-react';

interface DirectContactInfoBoxProps {
  roleLabel: 'Donor Contact Details' | 'Trust / NGO Contact Details';
  contactPerson?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  callPrompt: string;
}

/**
 * Compact direct-contact strip showing verified phone/email and a friendly note
 * encouraging organisations to call directly if they need extra pickup or serving details.
 */
export const DirectContactInfoBox: React.FC<DirectContactInfoBoxProps> = ({
  roleLabel,
  contactPerson,
  contactPhone,
  contactEmail,
  callPrompt,
}) => {
  const cleanPhone = contactPhone?.trim() || '';
  const cleanEmail = contactEmail?.trim() || '';
  const cleanPerson = contactPerson?.trim() || '';

  return (
    <div className="rounded-lg border border-[#DDE7E0] bg-[#FAFBF9] px-3 py-2.5 text-xs space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#182329]">
          <UserCheck className="h-3.5 w-3.5 text-[#126B43]" />
          {roleLabel}
        </span>
        {cleanPerson && (
          <span className="text-[11px] font-medium text-[#46524E]">
            Contact: <strong className="text-[#182329]">{cleanPerson}</strong>
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
        {cleanPhone ? (
          <a
            href={`tel:${cleanPhone.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-1.5 font-semibold text-[#126B43] hover:underline"
          >
            <Phone className="h-3.5 w-3.5" />
            {cleanPhone}
          </a>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[#64716D]">
            <Phone className="h-3.5 w-3.5" />
            Phone not listed
          </span>
        )}

        {cleanEmail && (
          <a
            href={`mailto:${cleanEmail}`}
            className="inline-flex items-center gap-1.5 text-[#46524E] hover:text-[#126B43] hover:underline break-all"
          >
            <Mail className="h-3.5 w-3.5" />
            {cleanEmail}
          </a>
        )}
      </div>

      <p className="text-[11px] text-[#5B6763]">{callPrompt}</p>
    </div>
  );
};
