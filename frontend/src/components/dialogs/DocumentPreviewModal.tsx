import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { VerificationDocument } from '../../types';
import { DOCUMENT_TYPE_LABELS, formatDateTime, formatFileSize } from '../../utils/format';
import { fetchProtectedBlobUrl } from '../../services/api/apiClient';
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
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdObjectUrl: string | null = null;

    if (!document) {
      setResolvedUrl(null);
      setLoading(false);
      setLoadError(null);
      return;
    }

    if (document.previewDataUrl) {
      setResolvedUrl(document.previewDataUrl);
      setLoading(false);
      setLoadError(null);
      return;
    }

    setLoading(true);
    setLoadError(null);
    setResolvedUrl(null);

    fetchProtectedBlobUrl(
      `/providers/documents/${document.id}/download`,
      document.contentType,
    )
      .then((blobUrl) => {
        if (!active) {
          URL.revokeObjectURL(blobUrl);
          return;
        }
        createdObjectUrl = blobUrl;
        setResolvedUrl(blobUrl);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Could not retrieve file from backend storage.';
        setResolvedUrl(null);
        setLoadError(message);
        setLoading(false);
      });

    return () => {
      active = false;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [document]);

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
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#126B43] text-white">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-navy-900">
                {document.originalFileName}
              </p>
              <p className="text-xs text-[#64716D]">
                {DOCUMENT_TYPE_LABELS[document.documentType]}
                {document.customDocumentLabel ? ` (${document.customDocumentLabel})` : ''} •{' '}
                {formatFileSize(document.fileSizeBytes)}
              </p>
            </div>
          </div>
          <StatusBadge status={document.reviewStatus} />
        </div>

        <div className="rounded-xl border border-dashed border-[#D8DFDA] bg-[#F7F8F6] p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-800">
            <ShieldCheck className="h-4 w-4" />
            Private Verification Document
          </div>
          <div className="mt-3 rounded-lg border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            {loading && (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-xs text-[#64716D]">
                <Loader2 className="h-6 w-6 animate-spin text-[#126B43]" />
                <span>Loading verification document...</span>
              </div>
            )}

            {!loading && loadError && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div className="space-y-1">
                  <p className="font-semibold">File could not be retrieved from storage</p>
                  <p className="text-amber-900">
                    {loadError} If this document was uploaded before persistent database file
                    storage was enabled, please ask the organisation to re-upload it from their{' '}
                    <strong>Org Profile</strong> page.
                  </p>
                </div>
              </div>
            )}

            {!loading && !loadError && resolvedUrl && document.contentType.startsWith('image/') && (
              <div className="overflow-hidden rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-3 text-center">
                <img
                  src={resolvedUrl}
                  alt={document.originalFileName}
                  className="mx-auto max-h-[420px] w-auto max-w-full rounded object-contain"
                />
              </div>
            )}

            {!loading && !loadError && resolvedUrl && document.contentType === 'application/pdf' && (
              <div className="overflow-hidden rounded-lg border border-[#E5E9E6] bg-[#F7F8F6]">
                <iframe
                  src={resolvedUrl}
                  title={document.originalFileName}
                  className="h-[440px] w-full bg-white"
                />
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#F1F5F3] pt-3 text-xs text-[#64716D] sm:grid-cols-2">
              <span>Content Type: {document.contentType}</span>
              <span>Submitted: {formatDateTime(document.submittedAt)}</span>
              <span>Reviewed: {formatDateTime(document.reviewedAt)}</span>
              <span>Access Policy: Owning Org &amp; Admin Only</span>
            </div>
            {document.reviewNote && (
              <div className="mt-3 rounded-lg bg-[#F7F8F6] p-3 text-xs text-[#46524E]">
                <strong>Reviewer Note:</strong> {document.reviewNote}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <p className="text-xs text-[#64716D]">
            Private identity documents are restricted to the document owner and authorised Admins.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {resolvedUrl && (
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in Tab
              </a>
            )}
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                if (!resolvedUrl) {
                  addToast({
                    type: 'error',
                    title: 'Download unavailable',
                    description: loadError || 'Could not retrieve file from backend storage.',
                  });
                  return;
                }
                const a = window.document.createElement('a');
                a.href = resolvedUrl;
                a.download = document.originalFileName;
                a.click();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DFDA] bg-white px-3.5 py-2 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6] disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              Download File
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-medium text-white hover:bg-[#0E5837]"
            >
              Close Preview
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
