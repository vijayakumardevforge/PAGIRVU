import React from 'react';
import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { Organisation, VerificationDocument } from '../../types';
import { OrganisationFullProfileSections } from '../common/OrganisationFullProfileSections';
import { Modal } from './Modal';

interface OrgDetailModalProps {
  organisation: Organisation | null;
  documents: VerificationDocument[];
  allowDocumentView: boolean; // false for Manager/Owner, true for Admin
  onPreviewDocument?: (doc: VerificationDocument) => void;
  onClose: () => void;
}

export const OrgDetailModal: React.FC<OrgDetailModalProps> = ({
  organisation,
  documents,
  allowDocumentView,
  onPreviewDocument,
  onClose,
}) => {
  const { tr } = useLanguage();
  if (!organisation) return null;

  return (
    <Modal
      open={Boolean(organisation)}
      onClose={onClose}
      title={organisation.name}
      subtitle={
        organisation.isIndividualOrganizer
          ? `${tr('Event-Based Individual Organiser', 'தனிநபர் நிகழ்வு ஏற்பாட்டாளர்')} • ${tr('District:', 'மாவட்டம்:')} ${organisation.city}`
          : `${organisation.organisationType === 'NGO' ? 'Trust / NGO' : 'Donor / Provider'} • ${tr('District:', 'மாவட்டம்:')} ${organisation.city}${
              organisation.registrationNumber ? ` • Reg No: ${organisation.registrationNumber}` : ''
            }`
      }
      maxWidth="3xl"
    >
      <div className="space-y-4">
        <OrganisationFullProfileSections
          organisation={organisation}
          documents={documents}
          allowDocumentView={allowDocumentView}
          onPreviewDocument={onPreviewDocument}
          compact
        />

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E9E6] pt-3">
          {allowDocumentView && (
            <Link
              to={`/admin/organisations/${organisation.id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DFDA] bg-white px-3.5 py-2 text-xs font-semibold text-[#126B43] hover:bg-[#F7F8F6]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {tr('Open Full Page Profile', 'முழு Profile பக்கம் திற')}
            </Link>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
          >
            {tr('Close Details', 'மூடு')}
          </button>
        </div>
      </div>
    </Modal>
  );
};
