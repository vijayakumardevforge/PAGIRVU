import React from 'react';
import { FileText, ShieldCheck, Download } from 'lucide-react';
import { VerificationDocument } from '../../types';
import { DOCUMENT_TYPE_LABELS, formatDateTime, formatFileSize } from '../../utils/format';
import { StatusBadge } from '../common/StatusBadge';
import { Modal } from './Modal';
import { useToast } from '../../context/ToastContext';

interface DocumentPreviewModalProps {
  document: VerificationDocument | null;
  organisationName?: string;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  document,
  organisationName,
  onClose,
}) => {
  const { addToast } = useToast();
  if (!document) return null;

  return (
    <Modal
      open={Boolean(document)}
      onClose={onClose}
      title="Verification Document Preview (Private)"
      subtitle={organisationName ? `Organisation: ${organisationName}` : undefined}
      maxWidth="xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-900 text-white">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-navy-900">
                {document.originalFileName}
              </p>
              <p className="text-xs text-slate-500">
                {DOCUMENT_TYPE_LABELS[document.documentType]}
                {document.customDocumentLabel ? ` (${document.customDocumentLabel})` : ''} •{' '}
                {formatFileSize(document.fileSizeBytes)}
              </p>
            </div>
          </div>
          <StatusBadge status={document.reviewStatus} />
        </div>

        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-800">
            <ShieldCheck className="h-4 w-4" />
            Protected Backend Document Simulation
          </div>
          <div className="mt-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-navy-900">
              {document.mockPreviewSummary}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:grid-cols-2">
              <span>Content Type: {document.contentType}</span>
              <span>Submitted: {formatDateTime(document.submittedAt)}</span>
              <span>Reviewed: {formatDateTime(document.reviewedAt)}</span>
              <span>Access Policy: Owning Org &amp; Admin Only</span>
            </div>
            {document.reviewNote && (
              <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                <strong>Reviewer Note:</strong> {document.reviewNote}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <p className="text-xs text-slate-500">
            Manager / Owner accounts are restricted from opening private verification document files.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                addToast({
                  type: 'info',
                  title: 'Simulated private download',
                  description: `In production, "${document.originalFileName}" streams via authenticated backend verification endpoint.`,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-navy-900 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Simulate Secure Download
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-medium text-white hover:bg-forest-800"
            >
              Close Preview
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
