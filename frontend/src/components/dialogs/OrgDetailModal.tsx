import React from 'react';
import { Eye, Lock } from 'lucide-react';
import { Organisation, VerificationDocument } from '../../types';
import {
  DOCUMENT_TYPE_LABELS,
  formatDate,
  formatDateTime,
  formatFileSize,
  getVerificationStatusLabel,
} from '../../utils/format';
import { StatusBadge } from '../common/StatusBadge';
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
  if (!organisation) return null;

  return (
    <Modal
      open={Boolean(organisation)}
      onClose={onClose}
      title={organisation.name}
      subtitle={
        organisation.isIndividualOrganizer
          ? `Event-Based Individual Organiser • District: ${organisation.city}`
          : `${organisation.organisationType} • Reg No: ${organisation.registrationNumber}`
      }
      maxWidth="2xl"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <StatusBadge
            status={organisation.verificationStatus}
            label={getVerificationStatusLabel(
              organisation.verificationStatus,
              organisation.isIndividualOrganizer,
            )}
          />
          <StatusBadge status={organisation.organisationStatus} />
          {organisation.organisationType === 'PROVIDER' && (
            <>
              {organisation.offersFood && (
                <span className="rounded-full bg-[#DFF2E3] px-2.5 py-0.5 text-xs font-medium text-[#176B3C] border border-[#C6E6CC]">
                  Offers Food
                </span>
              )}
              {organisation.offersGoods && (
                <span className="rounded-full bg-[#FFF0D2] px-2.5 py-0.5 text-xs font-medium text-[#94600A] border border-[#F6DFB0]">
                  Offers Goods
                </span>
              )}
              {organisation.providerClassification && (
                <span className="rounded-full bg-[#F1F5F3] px-2.5 py-0.5 text-xs font-medium text-[#46524E]">
                  Classification: {organisation.providerClassification}
                </span>
              )}
            </>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-[#64716D]">Primary Contact Person</p>
            <p className="font-medium text-navy-900">{organisation.contactPerson}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">Contact Phone</p>
            <p className="font-medium text-navy-900">{organisation.contactPhone}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">Official Contact Email</p>
            <p className="font-medium text-navy-900">{organisation.contactEmail}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">Submitted for Review</p>
            <p className="font-medium text-navy-900">
              {formatDateTime(organisation.submittedForReviewAt)}
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-[#64716D]">
              {organisation.isIndividualOrganizer ? 'Event Location & District' : 'Address'}
            </p>
            <p className="font-medium text-navy-900">
              {organisation.address} • District: {organisation.city}
            </p>
          </div>
          {organisation.isIndividualOrganizer && (
            <>
              <div>
                <p className="text-xs text-[#64716D]">Event Name</p>
                <p className="font-medium text-navy-900">{organisation.eventName || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[#64716D]">Event Date</p>
                <p className="font-medium text-navy-900">
                  {organisation.eventDate ? formatDate(organisation.eventDate) : '—'}
                </p>
              </div>
            </>
          )}
          {organisation.rejectionReason && (
            <div className="sm:col-span-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-800 border border-rose-200">
              <strong>Rejection Reason:</strong> {organisation.rejectionReason}
            </div>
          )}
          {organisation.statusNote && (
            <div className="sm:col-span-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 border border-amber-200">
              <strong>Account Status Note:</strong> {organisation.statusNote}
            </div>
          )}
        </div>

        <div>
          <h3 className="text-sm font-semibold text-navy-900">
            Verification Documents ({documents.length})
          </h3>
          {!allowDocumentView ? (
            <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>
                <strong>Privacy Rule Enforced:</strong> Manager / Owner accounts can review
                organisation verification status and audit trails, but cannot view or download
                private verification document files (restricted to owning organisation and Admin).
              </p>
            </div>
          ) : documents.length === 0 ? (
            <p className="mt-2 text-xs text-[#64716D]">No verification documents uploaded yet.</p>
          ) : (
            <div className="mt-2 space-y-2">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#E5E9E6] bg-white p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-navy-900">{doc.originalFileName}</p>
                    <p className="text-[#64716D]">
                      {DOCUMENT_TYPE_LABELS[doc.documentType]} • {formatFileSize(doc.fileSizeBytes)} •{' '}
                      {formatDateTime(doc.submittedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={doc.reviewStatus} />
                    {onPreviewDocument && (
                      <button
                        type="button"
                        onClick={() => onPreviewDocument(doc)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-2.5 py-1 font-medium text-navy-900 hover:bg-[#F7F8F6]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
