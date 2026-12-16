import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { OrganisationFullProfileSections } from '../../components/common/OrganisationFullProfileSections';
import { PageHeader } from '../../components/common/PageHeader';
import { DocumentPreviewModal } from '../../components/dialogs/DocumentPreviewModal';
import { ConfirmDialog, Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { OrganisationStatus, VerificationDocument } from '../../types';

export const AdminOrganisationProfilePage: React.FC = () => {
  const { orgId } = useParams<{ orgId: string }>();
  const { state, currentUser, runAsyncAction } = useDemoApp();

  const [previewDoc, setPreviewDoc] = useState<VerificationDocument | null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [statusTarget, setStatusTarget] = useState<OrganisationStatus | null>(null);
  const [statusNote, setStatusNote] = useState('');

  const organisation = useMemo(
    () => state.organisations.find((o) => o.id === orgId) ?? null,
    [state.organisations, orgId],
  );

  const documents = useMemo(
    () =>
      organisation
        ? state.verificationDocuments.filter((d) => d.organisationId === organisation.id)
        : [],
    [organisation, state.verificationDocuments],
  );

  const ownerUser = useMemo(
    () =>
      organisation
        ? state.users.find(
            (u) => u.organisationId === organisation.id || u.id === organisation.ownerUserId,
          ) ?? null
        : null,
    [organisation, state.users],
  );

  if (!organisation) {
    return (
      <div className="space-y-4">
        <EmptyState
          icon={Building2}
          title="Organisation Profile Not Found"
          description="The requested organisation or trust could not be found in the current directory."
        />
        <Link
          to="/admin/organisations"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DFDA] bg-white px-4 py-2 text-xs font-semibold text-[#182329] hover:bg-[#F7F8F6]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to All Organisations
        </Link>
      </div>
    );
  }

  const directoryPath =
    organisation.organisationType === 'NGO' ? '/admin/ngos' : '/admin/providers';
  const directoryLabel =
    organisation.organisationType === 'NGO' ? 'Registered NGOs' : 'Registered Providers';

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.adminVerifyDecision(
        organisation.organisationType,
        organisation.id,
        'REJECTED',
        rejectReason,
      ),
    );
    if (ok) {
      setRejectOpen(false);
      setRejectReason('');
    }
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !statusTarget || !ownerUser) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.adminUpdateUserStatus(ownerUser.id, statusTarget, statusNote),
    );
    if (ok) {
      setStatusTarget(null);
      setStatusNote('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            to={directoryPath}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 font-medium text-[#182329] hover:bg-[#F7F8F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {directoryLabel}
          </Link>
          <Link
            to="/admin/organisations"
            className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3 py-1.5 font-medium text-[#46524E] hover:bg-[#EEF2EE]"
          >
            All Organisations
          </Link>
          <Link
            to="/admin/verification"
            className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3 py-1.5 font-medium text-[#46524E] hover:bg-[#EEF2EE]"
          >
            Verification Queue
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(organisation.verificationStatus === 'PENDING' ||
            organisation.verificationStatus === 'UNDER_REVIEW') && (
            <>
              {organisation.verificationStatus === 'PENDING' && (
                <button
                  type="button"
                  onClick={() =>
                    currentUser &&
                    void runAsyncAction(() =>
                      pagirvuApiService.adminVerifyDecision(
                        organisation.organisationType,
                        organisation.id,
                        'UNDER_REVIEW',
                        '',
                      ),
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#C8DFF5] bg-[#E3EFFB] px-3 py-2 text-xs font-semibold text-[#285D99] hover:bg-[#D4E6F9]"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Mark Under Review
                </button>
              )}
              <button
                type="button"
                onClick={() => setApproveOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {organisation.isIndividualOrganizer ? 'Verify' : 'Approve'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRejectReason('');
                  setRejectOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <XCircle className="h-3.5 w-3.5" />
                Reject
              </button>
            </>
          )}

          {ownerUser &&
            organisation.organisationStatus === 'ACTIVE' &&
            organisation.verificationStatus === 'APPROVED' && (
              <button
                type="button"
                onClick={() => {
                  setStatusTarget('SUSPENDED');
                  setStatusNote('');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950 hover:bg-amber-100"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Suspend Account
              </button>
            )}

          {ownerUser && organisation.organisationStatus !== 'ACTIVE' && (
            <button
              type="button"
              onClick={() => {
                setStatusTarget('ACTIVE');
                setStatusNote('Reactivated after administrative review.');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
            >
              Reactivate Account
            </button>
          )}
        </div>
      </div>

      <PageHeader
        title={organisation.name}
        description={`Complete ${
          organisation.organisationType === 'NGO' ? 'Trust / NGO' : 'Provider'
        } profile, registration details, payment details, activity metrics, and private verification files.`}
      />

      <OrganisationFullProfileSections
        organisation={organisation}
        documents={documents}
        allowDocumentView
        onPreviewDocument={setPreviewDoc}
      />

      <DocumentPreviewModal
        document={previewDoc}
        organisationName={organisation.name}
        onClose={() => setPreviewDoc(null)}
      />

      <ConfirmDialog
        open={approveOpen}
        onClose={() => setApproveOpen(false)}
        onConfirm={() => {
          if (currentUser) {
            void runAsyncAction(() =>
              pagirvuApiService.adminVerifyDecision(
                organisation.organisationType,
                organisation.id,
                'APPROVED',
                'Verified by Admin',
              ),
            );
          }
        }}
        title="Approve Organisation?"
        message={`Approve ${organisation.name}? This unlocks full platform coordination for this organisation.`}
        confirmLabel="Confirm Approval"
        tone="primary"
      />

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={`Reject Application – ${organisation.name}`}
        subtitle="Provide a clear reason so the organisation can update details and resubmit."
        maxWidth="md"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Rejection Reason *</label>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder="Explain missing or invalid verification details..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectOpen(false)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Reject &amp; Notify
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title={`Update Organisation Status to ${statusTarget}`}
        subtitle={`${organisation.name} (verification status remains ${organisation.verificationStatus})`}
        maxWidth="md"
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Reason / Status Note *</label>
            <textarea
              rows={3}
              required
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder="Record administrative reason..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStatusTarget(null)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              Update Status
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
